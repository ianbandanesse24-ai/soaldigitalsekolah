import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY belum tersedia di server. Silakan periksa panel Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeSvgMarkup(rawSvg: string): string {
  const trimmed = String(rawSvg || '').trim();
  const match = trimmed.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return '';
  let svg = match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '');

  if (!/xmlns\s*=/i.test(svg)) {
    svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return svg;
}

function extractApiErrorInfo(err: unknown): { status: number; message: string } {
  const anyErr = err as {
    status?: number;
    code?: number;
    message?: string;
    error?: { code?: number; message?: string; status?: string };
  };
  let status =
    Number(anyErr?.status) ||
    Number(anyErr?.code) ||
    Number(anyErr?.error?.code) ||
    500;
  let rawMessage =
    anyErr?.error?.message ||
    anyErr?.message ||
    'Terjadi kesalahan saat menghubungi layanan Gemini.';

  // SDK @google/genai terkadang menyertakan JSON stringified di dalam err.message
  if (typeof rawMessage === 'string' && rawMessage.trim().startsWith('{')) {
    try {
      const inner = JSON.parse(rawMessage) as {
        error?: { code?: number; message?: string; status?: string };
        message?: string;
      };
      if (inner?.error?.code) status = Number(inner.error.code) || status;
      if (inner?.error?.message) rawMessage = inner.error.message;
      else if (inner?.message) rawMessage = inner.message;
    } catch {
      // ignore if not JSON
    }
  }

  if (status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMessage)) {
    return {
      status: 401,
      message:
        'Akses API Gemini ditolak atau kunci API tidak valid. Silakan periksa API key pada panel Settings > Secrets.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        'Kuota API Gemini tercapai sementara (429). Tunggu beberapa saat atau gunakan API key berbayar di panel Settings > Secrets.',
    };
  }
  if (status === 503 || /UNAVAILABLE|high demand/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        'Layanan model Gemini sedang mengalami lonjakan permintaan sementara. Silakan coba klik ulang beberapa saat lagi.',
    };
  }
  if (status === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      status: 404,
      message: `Model Gemini tidak ditemukan atau tidak didukung (${rawMessage}).`,
    };
  }

  // Nginx proxy_intercept_errors mencegat status 403, 502, 503, 504 menjadi halaman HTML.
  // Petakan ke status aman agar JSON error dari Express selalu sampai ke klien.
  const safeStatus =
    status === 403
      ? 401
      : status === 502 || status === 503 || status === 504
      ? 500
      : status >= 400 && status < 600
      ? status
      : 500;

  return {
    status: safeStatus,
    message: rawMessage,
  };
}

function isTransientDemandError(err: unknown): boolean {
  const anyErr = err as { status?: number; code?: number; message?: string };
  const raw = String(anyErr?.message || '');
  const code = Number(anyErr?.status) || Number(anyErr?.code) || 0;
  return (
    code === 503 ||
    code === 429 ||
    code === 500 ||
    code === 502 ||
    code === 504 ||
    /UNAVAILABLE|high demand|RESOURCE_EXHAUSTED|overloaded|try again|rate.?limit|quota|ECONNRESET|ETIMEDOUT|fetch failed|network|503|502|504|429/i.test(
      raw
    )
  );
}

// Batasi permintaan serentak ke Gemini (1 per satu + jeda 500ms) agar tidak memicu rate-limit/lonjakan 503
const MAX_CONCURRENT_GEMINI = 1;
const MIN_GEMINI_SPACING_MS = 500;
let activeGeminiCalls = 0;
let lastGeminiStartAt = 0;
const geminiQueue: Array<() => void> = [];

async function scheduleGeminiCall<T>(fn: () => Promise<T>): Promise<T> {
  if (activeGeminiCalls >= MAX_CONCURRENT_GEMINI) {
    await new Promise<void>((resolve) => {
      geminiQueue.push(resolve);
    });
  }
  activeGeminiCalls++;
  try {
    const now = Date.now();
    const waitMs = Math.max(0, lastGeminiStartAt + MIN_GEMINI_SPACING_MS - now);
    lastGeminiStartAt = now + waitMs;
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    return await fn();
  } finally {
    activeGeminiCalls--;
    const next = geminiQueue.shift();
    if (next) next();
  }
}

function withTimeoutPromise<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  timeoutMs = 15000
): Promise<T> {
  const controller = new AbortController();
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      controller.abort(new Error(`Timeout permintaan Gemini (${timeoutMs} ms)`));
      reject(new Error(`ETIMEDOUT: Permintaan ke model melebihi ${timeoutMs} ms`));
    }, timeoutMs);

    fn(controller.signal)
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function withRetry<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  maxAttempts = 3,
  timeoutMs = 20000
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await scheduleGeminiCall(() =>
        withTimeoutPromise((signal) => fn(signal), timeoutMs)
      );
    } catch (err) {
      lastError = err;
      const errMsg = String((err as { message?: string })?.message || '');
      const errStatus = Number((err as { status?: number; code?: number })?.status || (err as { code?: number })?.code || 0);
      // Jangan ulangi jika kuota habis permanen (429 RESOURCE_EXHAUSTED) agar klien bisa langsung fallback ke SVG
      if (errStatus === 429 || /RESOURCE_EXHAUSTED|quota/i.test(errMsg)) {
        throw err;
      }
      if (!isTransientDemandError(err)) {
        throw err;
      }
      if (attempt < maxAttempts) {
        const base = attempt === 1 ? 800 : 1600 * attempt;
        const jitter = Math.floor(Math.random() * 400);
        await new Promise((resolve) => setTimeout(resolve, base + jitter));
      }
    }
  }
  throw lastError;
}

const TRANSIENT_COOLDOWN_MS = 60_000;
const DAILY_QUOTA_COOLDOWN_MS = 30 * 60_000;
const modelCooldownUntil: Record<string, number> = {};
const permanentlyUnavailableModels = new Set<string>();

function isDailyQuotaExhausted(err: unknown): boolean {
  const msg = String((err as { message?: string })?.message || '');
  return /GenerateRequestsPerDay|PerDayPerProjectPerModel|daily.*limit|retry in \d+h/i.test(msg);
}

function markModelDegraded(model: string, err: unknown) {
  const duration = isDailyQuotaExhausted(err)
    ? DAILY_QUOTA_COOLDOWN_MS
    : TRANSIENT_COOLDOWN_MS;
  modelCooldownUntil[model] = Date.now() + duration;
}

function markModelHealthy(model: string) {
  delete modelCooldownUntil[model];
}

function isModelOnCooldown(model: string): boolean {
  if (permanentlyUnavailableModels.has(model)) return true;
  const until = modelCooldownUntil[model] || 0;
  return until > Date.now();
}

async function generateTextWithFallback(
  ai: GoogleGenAI,
  buildRequest: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0],
  baseTimeoutMs = 22000
) {
  const applyFastConfig = (model: string, signal: AbortSignal) => {
    const req = buildRequest(model);
    if (model === 'gemini-4-hydrogen') {
      return {
        ...req,
        config: {
          ...(req.config || {}),
          abortSignal: signal,
          thinkingConfig: {
            ...(req.config?.thinkingConfig || {}),
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      };
    }
    return {
      ...req,
      config: {
        ...(req.config || {}),
        abortSignal: signal,
      },
    };
  };

  const candidates = [
    'gemini-4-hydrogen',
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
  ] as const;
  const supportedCandidates = candidates.filter(
    (m) => !permanentlyUnavailableModels.has(m)
  );
  const pool =
    supportedCandidates.length > 0 ? supportedCandidates : [...candidates];
  const availableNow = pool.filter((m) => !isModelOnCooldown(m));
  const fallbackPool = [
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-4-hydrogen',
  ].filter((m) => !permanentlyUnavailableModels.has(m));
  const activeModels: string[] =
    availableNow.length > 0
      ? [...availableNow]
      : fallbackPool.length > 0
      ? fallbackPool
      : [...candidates];

  // Batasi total waktu percobaan di server (<= 32 detik) agar selalu selesai sebelum batas timeout proxy Nginx (60 detik)
  const MAX_SERVER_RETRY_BUDGET_MS = 32_000;
  const startedAt = Date.now();
  const perAttemptCap = Math.min(baseTimeoutMs, 16000);
  const schedule: Array<{ delayBeforeMs: number; timeoutMs: number }> = [
    { delayBeforeMs: 0, timeoutMs: baseTimeoutMs },
    { delayBeforeMs: 350, timeoutMs: perAttemptCap },
    { delayBeforeMs: 1200, timeoutMs: perAttemptCap },
    { delayBeforeMs: 2400, timeoutMs: perAttemptCap },
  ];

  const skippedForSession = new Set<string>();
  let lastError: unknown;
  let modelCursor = 0;

  for (let i = 0; i < schedule.length; i++) {
    const usable = activeModels.filter(
      (m) => !skippedForSession.has(m) && !permanentlyUnavailableModels.has(m)
    );
    if (usable.length === 0) break;

    if (i > 0 && Date.now() - startedAt >= MAX_SERVER_RETRY_BUDGET_MS) {
      break;
    }

    const model = usable[modelCursor % usable.length];
    modelCursor++;

    const { delayBeforeMs, timeoutMs } = schedule[i];
    if (i > 0 && delayBeforeMs > 0) {
      const jitter = Math.floor(Math.random() * 350);
      await new Promise((resolve) => setTimeout(resolve, delayBeforeMs + jitter));
    }

    const remainingBudget = MAX_SERVER_RETRY_BUDGET_MS - (Date.now() - startedAt);
    if (i > 0 && remainingBudget < 4000) {
      break;
    }
    const effectiveTimeout =
      i === 0 ? timeoutMs : Math.max(5000, Math.min(timeoutMs, remainingBudget));

    try {
      const result = await scheduleGeminiCall(() =>
        withTimeoutPromise(
          (signal) => ai.models.generateContent(applyFastConfig(model, signal)),
          effectiveTimeout
        )
      );
      markModelHealthy(model);
      return result;
    } catch (err) {
      lastError = err;
      const errMsg = String((err as { message?: string })?.message || err);
      const errStatus =
        Number((err as { status?: number; code?: number })?.status || (err as { code?: number })?.code) ||
        0;
      const isModelSpecificError =
        errStatus === 404 ||
        errStatus === 400 ||
        /NOT_FOUND|INVALID_ARGUMENT|not found for API version|not supported|no longer available/i.test(
          errMsg
        );
      if (isModelSpecificError) {
        skippedForSession.add(model);
        if (errStatus === 404 || /NOT_FOUND|no longer available|not found for API version/i.test(errMsg)) {
          permanentlyUnavailableModels.add(model);
        } else {
          markModelDegraded(model, err);
        }
        console.warn(
          `[Gemini fallback] attempt=${i + 1}/${schedule.length} model=${model} status=${errStatus || 'ERR'} (model dinonaktifkan)`
        );
        continue;
      }
      console.warn(
        `[Gemini fallback] attempt=${i + 1}/${schedule.length} model=${model} status=${errStatus || 'ERR'} msg=${errMsg.slice(0, 180)}`
      );
      if (!isTransientDemandError(err)) {
        throw err;
      }
      markModelDegraded(model, err);
      if (isDailyQuotaExhausted(err)) {
        skippedForSession.add(model);
      }
    }
  }
  throw lastError;
}

function safeParseGeminiJson<T = Record<string, unknown>>(
  rawText: string,
  contextLabel = 'respons Gemini'
): T {
  let cleaned = String(rawText || '').trim();
  if (!cleaned) {
    throw new Error(`Model tidak mengembalikan data JSON pada ${contextLabel}.`);
  }
  const fenceMatch = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const sliced = cleaned
        .slice(firstBrace, lastBrace + 1)
        .replace(/,\s*([}\]])/g, '$1');
      try {
        return JSON.parse(sliced) as T;
      } catch {
        // fall through to clear error below
      }
    }
    throw new Error(
      `Format JSON dari ${contextLabel} tidak valid atau terpotong. Silakan coba ulangi.`
    );
  }
}

function stripLatexToUnicode(text: string): string {
  if (!text) return '';
  const sup: Record<string, string> = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    n: 'ⁿ', x: 'ˣ', y: 'ʸ', i: 'ⁱ', '+': '⁺', '-': '⁻', '−': '⁻',
  };
  const sub: Record<string, string> = {
    '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
    '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
    a: 'ₐ', e: 'ₑ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', m: 'ₘ', n: 'ₙ',
    o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
    '+': '₊', '-': '₋', '−': '₋',
  };
  const simpleFrac: Record<string, string> = {
    '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾',
    '1/5': '⅕', '2/5': '⅖', '3/5': '⅗', '4/5': '⅘',
    '1/6': '⅙', '5/6': '⅚', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞',
  };
  return String(text)
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, m: string) => m.trim())
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, m: string) => m.trim())
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, m: string) => m.trim())
    .replace(/\$([^$\n]{1,200}?)\$/g, (full, m: string) => {
      const t = m.trim();
      return /^\d+(?:[.,]\d+)?$/.test(t) ? full : t;
    })
    .replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^{}]+)\}/g, '$1')
    .replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, (_, a: string, b: string) => {
      const key = `${a.trim()}/${b.trim()}`;
      if (simpleFrac[key]) return simpleFrac[key];
      const num = /[\s+\-−×·/]/.test(a) ? `(${a.trim()})` : a.trim();
      const den = /[\s+\-−×·/]/.test(b) ? `(${b.trim()})` : b.trim();
      return num.includes('(') || den.includes('(') ? `${num} / ${den}` : `${num}/${den}`;
    })
    .replace(/\\sqrt\[3\]\{([^{}]+)\}/g, (_, x: string) => (x.trim().length <= 2 ? `∛${x.trim()}` : `∛(${x.trim()})`))
    .replace(/\\sqrt\{([^{}]+)\}/g, (_, x: string) => (x.trim().length <= 2 ? `√${x.trim()}` : `√(${x.trim()})`))
    .replace(/\\sqrt\b/g, '√')
    .replace(/\\sum_\{([^{}]+)\}\^\{([^{}]+)\}/g, 'Σ ($1 → $2) ')
    .replace(/\\int_\{([^{}]+)\}\^\{([^{}]+)\}/g, '∫ ($1 → $2) ')
    .replace(/\\left\b|\\right\b|\\(?:quad|qquad|,|;|:)/g, ' ')
    .replace(/\^\\circ|\^\{\\circ\}|\\deg\b|\\circ\b/g, '°')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\gamma\b/g, 'γ')
    .replace(/\\delta\b/g, 'δ')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\mu\b/g, 'μ')
    .replace(/\\Omega\b/g, 'Ω')
    .replace(/\\omega\b/g, 'ω')
    .replace(/\\Sigma\b|\\sum\b/g, 'Σ')
    .replace(/\\int\b/g, '∫')
    .replace(/\\partial\b/g, '∂')
    .replace(/\\nabla\b/g, '∇')
    .replace(/\\infty\b/g, '∞')
    .replace(/\\times\b/g, '×')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\div\b/g, '÷')
    .replace(/\\pm\b/g, '±')
    .replace(/\\neq\b|\\ne\b/g, '≠')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\leq\b|\\le\b/g, '≤')
    .replace(/\\geq\b|\\ge\b/g, '≥')
    .replace(/\\in\b/g, '∈')
    .replace(/\\notin\b/g, '∉')
    .replace(/\\subset\b/g, '⊂')
    .replace(/\\cup\b/g, '∪')
    .replace(/\\cap\b/g, '∩')
    .replace(/\\forall\b/g, '∀')
    .replace(/\\exists\b/g, '∃')
    .replace(/\\rightleftharpoons\b/g, '⇌')
    .replace(/\\Rightarrow\b|\\implies\b/g, '⇒')
    .replace(/\\Leftrightarrow\b|\\iff\b/g, '⇔')
    .replace(/\\rightarrow\b|\\to\b/g, '→')
    .replace(/\^\{([0-9inxy+\-−]+)\}/g, (_, c: string) => c.split('').map((ch) => sup[ch] ?? ch).join(''))
    .replace(/\^([0-9nxy+\-−]+)/g, (_, c: string) => c.split('').map((ch) => sup[ch] ?? ch).join(''))
    .replace(/_\{([0-9aeijkmnoprstuvx+\-−]+)\}/g, (_, c: string) => c.split('').map((ch) => sub[ch] ?? ch).join(''))
    .replace(/_([0-9nijk]+)/g, (_, c: string) => c.split('').map((ch) => sub[ch] ?? ch).join(''));
}

function reconcilePgKeyWithPembahasan(
  opsi: string[],
  rawKunci: string,
  pembahasan: string
): string {
  const cleanLetterMatch = String(rawKunci || '')
    .trim()
    .toUpperCase()
    .match(/\b([A-E])\b/);
  const currentLetter = cleanLetterMatch?.[1] || 'A';
  if (!Array.isArray(opsi) || opsi.length === 0 || !pembahasan) {
    return currentLetter;
  }

  const finalMatch = pembahasan.match(/(?:hasil\s+akhir|jawaban\s*(?:akhir|benar)?)\s*[:=]\s*([^\n.;]+)/i);
  if (!finalMatch) return currentLetter;
  const targetRaw = finalMatch[1].trim().toLowerCase().replace(/\s+/g, ' ');
  if (!targetRaw || targetRaw.length > 60) return currentLetter;

  // Ekstrak nilai dari setiap opsi ["A. 88 cm²", ...]
  const parsedOpts = opsi
    .map((o, idx) => {
      const m = String(o || '').trim().match(/^([A-E])\s*[.):-]\s*([\s\S]+)$/i);
      const letter = m ? m[1].toUpperCase() : ['A', 'B', 'C', 'D', 'E'][idx];
      const body = (m ? m[2] : String(o || '')).trim().toLowerCase().replace(/\s+/g, ' ');
      return { letter, body };
    })
    .filter((x) => x.letter && x.body);

  const currentOpt = parsedOpts.find((x) => x.letter === currentLetter);
  if (currentOpt && (currentOpt.body === targetRaw || targetRaw.includes(currentOpt.body))) {
    return currentLetter;
  }

  const exactMatch = parsedOpts.find((x) => x.body === targetRaw);
  if (exactMatch) return exactMatch.letter;

  const containedMatches = parsedOpts.filter(
    (x) => x.body.length >= 2 && (targetRaw.includes(x.body) || x.body.includes(targetRaw))
  );
  if (containedMatches.length === 1) {
    return containedMatches[0].letter;
  }
  return currentLetter;
}

const QUESTION_SYSTEM_INSTRUCTION = `Anda adalah ahli pembuat soal dan penyaji konten matematika, sains, sosial, bahasa, dan teknis jenjang SD/MI, SMP/MTs, dan SMA/MA Kurikulum Deep Learning / Merdeka (Fase A–F) yang presisi, visual, rapi, dan akurat.

Keluaran output HANYA dalam format JSON dengan struktur tepat berikut:
{
  "indikator": "indikator ABCD yang selaras dengan bentuk soal dan media visual",
  "soal": "teks soal",
  "butuh_gambar": true/false,
  "jenis_gambar": "ai" atau "svg",
  "deskripsi_gambar": "deskripsi rinci gambar",
  "kode_svg": "kode SVG jika jenis_gambar = svg",
  "opsi": ["A. ...", "B. ...", "C. ...", "D. ...", "E. ..."],
  "pasangan": [{"premise": "...", "match": "..."}],
  "kunci": "huruf jawaban benar atau kunci singkat/rubrik esai",
  "pembahasan": "langkah penyelesaian lengkap"
}

ATURAN WAJIB PENYAJIAN MATEMATIKA, SAINS & VISUAL:
1. DILARANG MEMAKAI LATEX:
   - Jangan pernah memakai sintaks LaTeX: tanpa tanda $, $$, \\frac, \\sqrt, \\sum, \\(, \\[, atau sejenisnya di field mana pun (indikator, soal, opsi, pasangan, kunci, pembahasan, maupun label SVG).
   - Tulis seluruh rumus dengan teks biasa dan simbol Unicode:
     * Pangkat: x², x³, aⁿ, 10⁻³. Indeks bawah: x₁, x₂, aₙ, H₂O, H₂SO₄, Fe³⁺.
     * Akar: √x, ∛x, √(a² + b²).
     * Pecahan sederhana: ½, ¾, atau a/b; pecahan bertingkat pakai tanda kurung: (a + b) / (c − d).
     * Simbol baku: ± × ÷ ≠ ≈ ≤ ≥ ∞ π θ α β γ Δ Σ ∫ ∂ ∇ ∈ ∉ ⊂ ∪ ∩ → ⇒ ⇔ ∀ ∃ ° ⇌ Δv ΣF μ Ω.
     * Penjumlahan/integral: Σ (i=1 → n) aᵢ ; ∫ (0 → 1) x² dx.

2. FORMAT PEMBAHASAN & KONTROL KUALITAS:
   - Periksa ulang seluruh perhitungan sebelum menghasilkan JSON; pastikan tidak ada angka fiktif atau perhitungan yang keliru.
   - Pada field "pembahasan":
     * Untuk soal hitungan/sains/teknis: tulis ringkasan inti (1 kalimat), tulis rumus utama di baris tersendiri beserta keterangan tiap variabel di bawahnya, lalu tuliskan penyelesaian langkah demi langkah bernomor (1., 2., 3., satu langkah per baris), dan akhiri dengan "Hasil akhir: ..." yang 100% cocok dengan "kunci".
     * Untuk soal konseptual non-hitungan: jelaskan alasan logis jawaban benar dan catatan konsep kuncinya secara ringkas dan runtut.

3. ATURAN MUTLAK KESESUAIAN GAMBAR & INDIKATOR (butuh_gambar):
   - Jika indikator soal menyebut kata: "gambar", "diagram", "grafik", "tabel", "peta", "skema", "rangkaian", "kurva", "gaya", "ilustrasi", "bagan", "histogram", atau frasa "disajikan gambar/tabel/grafik..." / "perhatikan gambar":
     (a) WAJIB set "butuh_gambar": true (TIDAK BOLEH false atau kosong!).
     (b) Seluruh isi "soal", "opsi", "pasangan", "kunci", dan "pembahasan" WAJIB membahas dan merujuk secara spesifik pada objek, angka, besaran, dan label gambar yang disebut pada indikator tersebut (DILARANG membuat soal tentang topik lain yang tidak cocok dengan gambar indikator!).
     (c) Visual yang dihasilkan ("kode_svg" atau "deskripsi_gambar") WAJIB menggambarkan objek, label huruf/angka, dan data yang 100% sama dengan "soal" dan "indikator" tersebut.
   - Jika permintaan mengaktifkan mode soal bergambar, WAJIB set "butuh_gambar": true.
   - Jika soal murni verbal/hitungan aljabar tanpa visual dan tidak menyebut kata-kata di atas, set "butuh_gambar": false, "deskripsi_gambar": "", "kode_svg": "".

4. Penentuan jenis_gambar & Penyesuaian Bentuk Soal (hanya jika butuh_gambar = true):
   - Untuk GRAFIK fungsi/koordinat Kartesius/histogram/diagram batang-garis, TABEL data rapi, GEOMETRI (segitiga, lingkaran, sudut, bangun ruang, vektor), DIAGRAM GAYA fisika, atau RANGKAIAN LISTRIK sederhana:
     WAJIB pakai "jenis_gambar": "svg".
     Tulis "kode_svg" lengkap dan valid (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 320" width="520" height="320">...</svg>) dengan latar belakang persegi putih (#ffffff), warna kontras dan garis tegas, serta seluruh label angka/huruf/satuan Unicode terbaca jelas tanpa tumpang tindih.
     ATURAN WAJIB GRAFIK TERPERINCI & MUDAH DIJAWAB (SVG):
     * Jika visual berbentuk GRAFIK (koordinat Kartesius, grafik fungsi linear/kuadrat/eksponen/trigonometri, diagram batang/garis, histogram, atau grafik kinematika): gambarlah secara TERPERINCI dan SESUAIKAN PERSIS dengan soal agar soal tersebut DAPAT DIJAWAB DENGAN MUDAH langsung dari pembacaan grafik!
     * Untuk grafik Kartesius / fungsi / koordinat: tempatkan perpotongan sumbu X dan sumbu Y di TITIK TENGAH 0 (pusat O(0, 0)), lengkapi garis kisi (grid) tipis, tanda panah pada ujung sumbu, garis skala kecil (tick marks), serta ANGKA SKALA NUMERIK YANG TERTULIS JELAS pada sumbu X dan Y mulai dari titik tengah 0 (misalnya ..., -4, -3, -2, -1, 0, 1, 2, 3, 4, ...) sehingga seluruh koordinat yang dibutuhkan soal tercantum jelas tanpa menebak-nebak!
     * Untuk diagram batang / histogram / grafik waktu murni positif: tampilkan sumbu bernomor mulai dari 0 di pangkal sumbu dengan angka skala rapi dan nilai tiap batang/titik persis seperti soal.
     * Plot kurva/garis/titik tepat di posisi koordinatnya sesuai skala angka, sertakan garis putus-putus proyeksi dari setiap titik penting (dan titik yang ditanyakan soal) menuju angka sumbu X dan Y agar siswa mudah membaca jawabannya, dan pastikan label titik TIDAK tumpang tindih dengan angka skala sumbu.
     Isi "deskripsi_gambar" dengan ringkasan singkat isi SVG tersebut.
   - Untuk ilustrasi/diagram BIOLOGI (struktur sel, organel, jantung, nefron, daun, siklus air/karbon, jaring makanan), PETA geografis/sejarah, ilustrasi eksperimen laboratorium kimia/fisika non-skematik, atau ilustrasi kontekstual lainnya:
     WAJIB pakai "jenis_gambar": "ai".
     Tulis "deskripsi_gambar" yang SANGAT RINCI (dalam bahasa Inggris agar optimal untuk model pembuat gambar, sambil mempertahankan label angka/huruf persis sesuai soal): sebutkan objek utama, bagian-bagian yang diberi nomor/huruf secara eksplisit (misal "part 1 pointing to mitochondria, part 2 pointing to nucleus..."), gaya ilustrasi buku pelajaran ilmiah yang bersih ("clean flat educational science textbook diagram illustration, crisp black outlines, clear numbered callout lines 1, 2, 3, 4"), dan latar belakang putih polos ("pure solid white background, no cluttered text").
     Kosongkan "kode_svg": "".
   - PENYESUAIAN VISUAL TERHADAP BENTUK SOAL:
     * PG: gambar/grafik/tabel menyajikan stimulus data atau label lengkap yang mengarah tepat ke satu opsi benar A–E (atau A–D).
     * JAWABAN_SINGKAT: gambar/grafik/tabel WAJIB menandai SATU target yang dicari dengan tanda tanya "?" (misal sel tabel "?", titik grafik "P(x, ?)", atau ukuran "x = ?") yang jawabannya persis = "kunci".
     * MENJODOHKAN: gambar/grafik/tabel WAJIB memuat bagian/baris/titik bernomor "1, 2, 3, 4" yang koresponden 1-ke-1 dengan 4 item pada "pasangan".
     * ESAY: gambar/grafik/tabel menyajikan data multi-baris, multi-fase, atau skema bertahap yang menuntut analisis uraian berlangkah.

5. Sinkronisasi Indikator, Soal, Label Gambar, Opsi/Pasangan, dan Kunci dengan Bentuk Soal:
   - Field "indikator" WAJIB berpola ABCD ("Disajikan ..., peserta didik dapat ... dengan benar.") yang selaras dengan Bentuk Soal DAN menyebut media visualnya (misal "Disajikan tabel/grafik/diagram/gambar ...") apabila "butuh_gambar": true:
     * PG: "... dapat menentukan/memilih ... melalui pilihan A–E dengan benar." (atau A–D bila 4 opsi).
     * JAWABAN_SINGKAT: "... dapat menuliskan nilai/istilah ... secara singkat dan tepat dengan benar."
     * MENJODOHKAN: "... dapat memasangkan pernyataan/unsur pada kolom kiri dengan padanan yang tepat di kolom kanan dengan benar."
     * ESAY: "... dapat menguraikan langkah analisis/penyelesaian ... secara sistematis dan lengkap dengan benar."
   - PG: buat array "opsi" berisi 5 item ["A. ...", ..., "E. ..."] (atau 4 item bila diminta 4 opsi), "pasangan": [], dan "kunci" SATU HURUF kapital ("A"–"E").
   - JAWABAN_SINGKAT: "opsi": [], "pasangan": [], "kunci" berisi satu jawaban singkat & pasti.
   - MENJODOHKAN: "opsi": [], isi "pasangan" dengan 4 objek { "premise": "...", "match": "..." } yang jelas & berkorespondensi 1-ke-1 dengan label gambar (jika bergambar), dan "kunci" ringkasan pasangan.
   - ESAY: "opsi": [], "pasangan": [], dan "kunci" berupa rubrik penskoran bernomor yang sistematis.`;

const app = express();
app.use(express.json({ limit: '30mb' }));

app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'gemini-api' });
});

app.post('/api/gemini/generate-question', async (req: Request, res: Response) => {
  try {
    const {
      mataPelajaran = 'Matematika',
      jenjang = '',
      kelas = 'Kelas X (10)',
      fase = 'Fase E',
      materi = '',
      namaBab = '',
      tujuanPembelajaran = '',
      indikator = '',
      levelKognitif = 'C3',
      tingkatanSoal = 'MOTS',
      type = 'PG',
      useOptionE,
      forceImage = false,
      preferredVisualType,
      existingQuestions = [],
    } = req.body || {};

    const resolvedJenjang = (() => {
      const j = String(jenjang || '').toUpperCase();
      if (j.includes('SD')) return 'SD';
      if (j.includes('SMP')) return 'SMP';
      if (j.includes('SMA')) return 'SMA';
      const kf = `${fase} ${kelas}`.toLowerCase();
      if (/fase\s*[abc]\b|\bkelas\s*(?:i|ii|iii|iv|v|vi|[1-6])\b/.test(kf)) return 'SD';
      if (/fase\s*d\b|\bkelas\s*(?:vii|viii|ix|[7-9])\b/.test(kf)) return 'SMP';
      return 'SMA';
    })();
    const effectiveUseOptionE =
      useOptionE !== undefined ? Boolean(useOptionE) : resolvedJenjang === 'SMA';

    const ai = getGeminiClient();
    const isEnglishSubject = /\b(bahasa\s+inggris|english)\b/i.test(String(mataPelajaran));
    const needsByIndikator = /\b(gambar|diagram|grafik|tabel|peta|skema|rangkaian|ilustrasi|kurva|bagan|histogram|denah|perhatikan gambar|disajikan gambar|disajikan tabel|disajikan grafik|disajikan diagram|figure|chart|graph|table|diagram)\b/i.test(
      `${indikator} ${materi} ${tujuanPembelajaran}`
    );

    const existingList = Array.isArray(existingQuestions)
      ? existingQuestions
          .filter((item: { rumusanSoal?: string }) => String(item?.rumusanSoal || '').trim().length > 0)
          .slice(0, 30)
      : [];
    const antiDuplicateInstruction =
      existingList.length > 0
        ? [
            `- ATURAN MUTLAK ANTI-DUPLIKASI & ANTI-KEMIRIPAN: DILARANG KERAS membuat soal yang sama, mirip, parafrase dari struktur kalimat yang sama, atau sekadar mengganti angka/nama tokoh dari soal yang sudah ada berikut ini. Wajib buat skenario, konteks, data, dan sudut pandang analisis yang BENAR-BENAR BERBEDA:`,
            ...existingList.map(
              (item: { nomor?: number; rumusanSoal?: string; kunci?: string }) =>
                `  * Soal #${item.nomor ?? '-'}: ${String(item.rumusanSoal || '').replace(/\s+/g, ' ').slice(0, 180)}${item.kunci ? ` [Kunci: ${String(item.kunci).slice(0, 50)}]` : ''}`
            ),
          ].join('\n')
        : `- ATURAN MUTLAK KEUNIKAN SOAL: Buat soal dengan skenario, konteks, dan struktur kalimat orisinal yang tidak klise.`;

    const userPrompt = [
      `Buatlah 1 butir soal berkualitas tinggi sesuai data berikut:`,
      `- Jenjang / Kelas / Fase: ${resolvedJenjang} / ${kelas} / ${fase}`,
      `- Mata Pelajaran: ${mataPelajaran}`,
      `- Bab / Lingkup Materi: ${namaBab ? `${namaBab} — ` : ''}${materi}`,
      `- Tujuan Pembelajaran: ${tujuanPembelajaran || '-'}`,
      `- Indikator Soal: ${indikator || '-'}`,
      `- Bentuk Soal: ${type === 'PG' ? `Pilihan Ganda (${effectiveUseOptionE ? 'WAJIB tepat 5 opsi A-E' : 'WAJIB tepat 4 opsi A-D, TANPA opsi E'})` : type}`,
      `- Level Kognitif & Tingkatan: ${levelKognitif} (${tingkatanSoal})`,
      `- Sesuaikan tingkat kerumitan bahasa, konteks, dan kedalaman materi secara tepat untuk peserta didik jenjang ${resolvedJenjang} (${kelas}).`,
      antiDuplicateInstruction,
      isEnglishSubject
        ? `- ATURAN BAHASA MUTLAK (BAHASA INGGRIS): Karena mata pelajaran adalah ${mataPelajaran}, seluruh teks pada "soal", setiap pilihan jawaban pada "opsi" (${effectiveUseOptionE ? 'A-E' : 'A-D'}), dan "kunci" (untuk non-PG) WAJIB ditulis 100% dalam BAHASA INGGRIS jenjang ${resolvedJenjang} (${kelas}) yang alami, baku, dan gramatikal—meskipun Indikator Soal atau Materi ditulis dalam bahasa Indonesia.`
        : '',
      forceImage || needsByIndikator
        ? `- ATURAN MUTLAK VISUAL-SOAL: WAJIB "butuh_gambar": true! Gambar/diagram/tabel/grafik pada "kode_svg" atau "deskripsi_gambar" HARUS menggambarkan objek, ukuran, label huruf/angka yang PERSIS SAMA dengan "Indikator Soal" dan "soal". Jangan sampai soalnya lain dan gambarnya lain. Khusus bila berupa GRAFIK, sesuaikan persis dengan perintah & pertanyaan soal agar siswa dapat MENJAWAB SOAL DENGAN MUDAH langsung dari grafik: tampilkan angka skala jelas di sumbu X & Y mulai dari titik tengah 0 (atau sudut 0 untuk diagram batang/waktu), garis kisi rapi, kurva akurat, dan garis putus-putus proyeksi dari titik yang ditanyakan ke angka pada sumbu!`
        : `- STATUS GAMBAR: Evaluasi indikator soal; set "butuh_gambar": true jika indikator menyebut gambar/diagram/grafik/tabel/peta/perhatikan gambar, dan pastikan gambar 100% cocok dengan soal (jika grafik, wajib terperinci dengan angka skala mulai dari titik tengah 0 dan mudah dibaca untuk menjawab soal).`,
      preferredVisualType === 'ai' || preferredVisualType === 'svg'
        ? `- Preferensi jenis gambar: "${preferredVisualType}".`
        : '',
      `Pastikan seluruh label angka/huruf pada gambar/SVG sinkron 100% dengan rumusan soal, opsi jawaban, kunci jawaban, dan pembahasan. DILARANG memakai sintaks LaTeX; gunakan simbol Unicode rapi.`,
    ]
      .filter(Boolean)
      .join('\n');

    const response = await generateTextWithFallback(ai, (model) => ({
      model,
      contents: userPrompt,
      config: {
        systemInstruction: QUESTION_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            indikator: {
              type: Type.STRING,
              description: 'Indikator ABCD yang sinkron 100% dengan Bentuk Soal dan media visualnya (gambar/grafik/tabel).',
            },
            soal: {
              type: Type.STRING,
              description: 'Teks lengkap rumusan soal tanpa LaTeX (pakai simbol Unicode).',
            },
            butuh_gambar: {
              type: Type.BOOLEAN,
              description: 'true jika soal memerlukan gambar/diagram/grafik/tabel/peta, false jika tidak.',
            },
            jenis_gambar: {
              type: Type.STRING,
              description: 'Harus bernilai "ai" atau "svg".',
            },
            deskripsi_gambar: {
              type: Type.STRING,
              description: 'Deskripsi sangat rinci tentang gambar (objek, nomor/huruf label, gaya buku pelajaran, latar putih) yang disesuaikan dengan Bentuk Soal.',
            },
            kode_svg: {
              type: Type.STRING,
              description: 'Kode SVG lengkap yang valid (<svg ...>...</svg>) jika jenis_gambar = "svg", atau string kosong jika "ai".',
            },
            opsi: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Daftar pilihan jawaban diawali huruf, misal ["A. ...", "B. ...", ...]. Kosong [] jika bukan PG.',
            },
            pasangan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  premise: { type: Type.STRING },
                  match: { type: Type.STRING },
                },
                required: ['premise', 'match'],
              },
              description: 'Daftar 4 pasangan kolom kiri dan kanan khusus jika Bentuk Soal = MENJODOHKAN, kosong [] jika bukan.',
            },
            pembahasan: {
              type: Type.STRING,
              description: 'Tulis pembahasan runtut tanpa LaTeX (rumus, keterangan variabel, langkah bernomor, Hasil akhir: ...) terlebih dahulu sebelum menentukan kunci.',
            },
            kunci: {
              type: Type.STRING,
              description: 'Huruf kunci jawaban benar untuk PG (A/B/C/D/E) yang 100% cocok dengan Hasil akhir pembahasan, atau teks kunci untuk isian/esai/menjodohkan.',
            },
          },
          required: [
            'indikator',
            'soal',
            'butuh_gambar',
            'jenis_gambar',
            'deskripsi_gambar',
            'kode_svg',
            'opsi',
            'pasangan',
            'pembahasan',
            'kunci',
          ],
        },
      },
    }));

    const rawText = (response.text ?? '').trim();
    const parsed = safeParseGeminiJson<{
      indikator?: string;
      soal?: string;
      butuh_gambar?: boolean;
      jenis_gambar?: string;
      deskripsi_gambar?: string;
      kode_svg?: string;
      opsi?: unknown[];
      pasangan?: { premise?: string; match?: string }[];
      kunci?: string;
      pembahasan?: string;
    }>(rawText, 'pembuatan soal');
    const sanitizedSvg =
      parsed.jenis_gambar === 'svg' && parsed.kode_svg
        ? sanitizeSvgMarkup(stripLatexToUnicode(parsed.kode_svg))
        : '';

    const rawCleanedOpsi = Array.isArray(parsed.opsi)
      ? parsed.opsi.map((o: unknown) => stripLatexToUnicode(String(o)))
      : [];
    const cleanedOpsi =
      type === 'PG' && !effectiveUseOptionE
        ? rawCleanedOpsi.filter((o) => !/^\s*E\s*[.):-]/i.test(o)).slice(0, 4)
        : rawCleanedOpsi;
    const cleanedPembahasan = stripLatexToUnicode(String(parsed.pembahasan || '').trim());
    const rawKunci = stripLatexToUnicode(String(parsed.kunci || '').trim());
    let reconciledKunci =
      type === 'PG' && cleanedOpsi.length > 0
        ? reconcilePgKeyWithPembahasan(cleanedOpsi, rawKunci, cleanedPembahasan)
        : rawKunci;
    if (type === 'PG' && !effectiveUseOptionE && reconciledKunci === 'E') {
      reconciledKunci = 'D';
    }
    const finalIndikator = stripLatexToUnicode(String(parsed.indikator || '').trim()) || String(indikator || '');
    const finalSoal = stripLatexToUnicode(String(parsed.soal || '').trim());
    const finalButuhGambar = Boolean(parsed.butuh_gambar || forceImage || needsByIndikator);
    const rawDesc = stripLatexToUnicode(String(parsed.deskripsi_gambar || '').trim());

    const normalizedResult = {
      indikator: finalIndikator,
      soal: finalSoal,
      butuh_gambar: finalButuhGambar,
      jenis_gambar: parsed.jenis_gambar === 'svg' ? 'svg' : 'ai',
      deskripsi_gambar:
        rawDesc || (finalButuhGambar ? `Ilustrasi visual untuk soal: ${finalSoal || finalIndikator}` : ''),
      kode_svg: sanitizedSvg,
      opsi: cleanedOpsi,
      pasangan: Array.isArray(parsed.pasangan)
        ? parsed.pasangan
            .map((p) => ({
              premise: stripLatexToUnicode(String(p?.premise || '').trim()),
              match: stripLatexToUnicode(String(p?.match || '').trim()),
            }))
            .filter((p) => p.premise.length > 0 || p.match.length > 0)
        : [],
      kunci: reconciledKunci,
      pembahasan: cleanedPembahasan,
    };

    if (
      normalizedResult.butuh_gambar &&
      normalizedResult.jenis_gambar === 'svg' &&
      !normalizedResult.kode_svg
    ) {
      normalizedResult.jenis_gambar = 'ai';
    }

    res.json(normalizedResult);
  } catch (err) {
    const info = extractApiErrorInfo(err);
    res.status(info.status).json({ error: info.message });
  }
});

app.post('/api/gemini/generate-image', async (req: Request, res: Response) => {
  try {
    const {
      deskripsi_gambar = '',
      soal = '',
      mataPelajaran = '',
      indikator = '',
      type = 'PG',
      kunci = '',
      opsiPg,
      variationHint = '',
    } = req.body || {};

    const cleanDesc = String(deskripsi_gambar || '').trim();
    if (!cleanDesc && !soal && !indikator) {
      res.status(400).json({
        error: 'deskripsi_gambar atau teks soal diperlukan untuk membuat gambar.',
      });
      return;
    }

    const typeVisualCue =
      type === 'MENJODOHKAN'
        ? 'Include crisp numbered callout labels (1, 2, 3, 4) pointing clearly to the distinct components to be matched.'
        : type === 'JAWABAN_SINGKAT'
        ? `Clearly mark the single unknown target element or value with a visible "?" label (representing answer: ${kunci || 'short answer'}).`
        : type === 'ESAY'
        ? 'Show rich multi-part or comparative visual details supporting step-by-step analytical explanation.'
        : 'Provide clean labeled visual stimulus aligned strictly with the exact question and multiple-choice options.';

    const optionText =
      opsiPg && typeof opsiPg === 'object'
        ? Object.entries(opsiPg as Record<string, string>)
            .filter(([, val]) => String(val || '').trim().length > 0)
            .map(([k, val]) => `${k}. ${val}`)
            .join('; ')
        : '';

    const ai = getGeminiClient();
    const promptParts = [
      cleanDesc ||
        `Create a clean educational school textbook illustration for ${mataPelajaran || 'science'} exam question: ${soal || indikator}`,
      soal ? `Exact question context that the illustration MUST match 100%: "${soal}"` : '',
      indikator ? `Question indicator: "${indikator}"` : '',
      optionText ? `Options context: ${optionText}` : '',
      typeVisualCue,
      'Style: crisp high-contrast educational textbook diagram/illustration, clean pure white background (#FFFFFF), neat readable numbered/lettered callout labels if specified, no watermark, no decorative border.',
      variationHint ? `Variation note: ${variationHint}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const response = await withRetry(
      (signal) =>
        ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [{ text: promptParts }],
          },
          config: {
            abortSignal: signal,
            imageConfig: {
              aspectRatio: '4:3',
            },
          },
        }),
      2,
      15000
    );

    let imageUrl = '';
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType || 'image/png';
        imageUrl = `data:${mime};base64,${part.inlineData.data}`;
        break;
      }
    }

    if (!imageUrl) {
      res.status(500).json({
        error: 'Model gambar Gemini tidak mengembalikan data gambar. Silakan coba buat ulang gambar.',
      });
      return;
    }

    res.json({ imageUrl });
  } catch (err) {
    const info = extractApiErrorInfo(err);
    res.status(info.status).json({ error: info.message });
  }
});

app.post('/api/gemini/regenerate-visual', async (req: Request, res: Response) => {
  try {
    const {
      mataPelajaran = '',
      materi = '',
      indikator = '',
      soal = '',
      kunci = '',
      opsiPg,
      type = 'PG',
      pasanganMenjodohkan = [],
      jenis_gambar,
      deskripsi_gambar = '',
    } = req.body || {};

    const ai = getGeminiClient();

    const opsiLine =
      type === 'PG' && opsiPg && typeof opsiPg === 'object'
        ? `- Pilihan Jawaban PG: ${Object.entries(opsiPg as Record<string, string>)
            .filter(([, val]) => String(val || '').trim().length > 0)
            .map(([k, val]) => `${k}. ${val}`)
            .join(' | ')}`
        : '';

    const typeVisualRule =
      type === 'MENJODOHKAN'
        ? `- Bentuk Soal: MENJODOHKAN. Visual WAJIB menampilkan bagian/baris/titik berlabel nomor 1, 2, 3, 4 yang sesuai dengan pernyataan kolom kiri (${Array.isArray(pasanganMenjodohkan) && pasanganMenjodohkan.length > 0 ? pasanganMenjodohkan.map((p: { premise?: string }, i: number) => `${i + 1}) ${p?.premise || ''}`).join('; ') : 'lihat soal'}).`
        : type === 'JAWABAN_SINGKAT'
        ? `- Bentuk Soal: JAWABAN_SINGKAT. Visual WAJIB menandai SATU sel/titik/besaran target dengan "?" yang jawabannya persis = "${kunci || 'jawaban singkat'}".`
        : type === 'ESAY'
        ? `- Bentuk Soal: ESAY. Visual menyajikan data multi-baris, grafik multi-fase, atau skema bertahap yang mendukung uraian analisis berlangkah.`
        : `- Bentuk Soal: PG (Pilihan Ganda). Visual menyajikan data/grafik/tabel/diagram stimulus lengkap yang selaras dengan indikator dan kunci jawaban.`;

    const visualPlanResponse = await generateTextWithFallback(ai, (model) => ({
      model,
      contents: [
        `Buat ulang komponen visual untuk butir soal berikut agar 100% COCOK dengan Indikator, Teks Soal, Pilihan Jawaban, dan Kunci Jawaban (jangan sampai gambar tidak sesuai soal!).`,
        `- Mata Pelajaran: ${mataPelajaran}`,
        `- Materi: ${materi}`,
        `- Indikator: ${indikator}`,
        typeVisualRule,
        `- Teks Soal: ${soal}`,
        opsiLine,
        `- Kunci Jawaban: ${kunci}`,
        jenis_gambar === 'svg'
          ? `- Gunakan jenis_gambar: "${jenis_gambar}"`
          : jenis_gambar === 'ai'
          ? `- Gunakan jenis_gambar: "ai"`
          : `- Tentukan jenis_gambar ("svg" untuk grafik/tabel/geometri/rangkaian listrik, atau "ai" untuk ilustrasi/diagram biologi/peta/lainnya).`,
        `- ATURAN KHUSUS GRAFIK (WAJIB DIPATUHI): Jika visual ini adalah GRAFIK (koordinat Kartesius, grafik fungsi, garis, parabola, diagram batang/garis, histogram), gambarlah secara TERPERINCI dan SESUAIKAN DENGAN SOAL agar soal tersebut DAPAT DIJAWAB DENGAN MUDAH! Untuk grafik Kartesius/fungsi, sumbu X dan Y wajib berpotongan di TITIK TENGAH 0 dengan tanda panah, garis kisi (grid), tick marks, angka skala lengkap di sumbu X dan Y mulai dari 0 (misal ..., -3, -2, -1, 0, 1, 2, 3, ...), serta titik dan garis putus-putus proyeksi ke angka sumbu yang ditanyakan pada soal (tanpa teks bertumpuk dengan angka skala)!`,
        deskripsi_gambar ? `- Deskripsi sebelumnya: ${deskripsi_gambar}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
      config: {
        systemInstruction:
          jenis_gambar === 'svg'
            ? 'Keluarkan JSON dengan field jenis_gambar="svg", deskripsi_gambar (ringkas), dan kode_svg (WAJIB berisi kode SVG lengkap dan valid <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 320" width="520" height="320">...</svg> berlatar putih #ffffff, warna kontras tegas, label Unicode jelas tanpa tumpang tindih; khusus GRAFIK wajib terperinci lengkap dengan angka skala mulai dari titik tengah 0, garis kisi, titik + garis putus-putus proyeksi ke angka jawaban di sumbu sehingga soal mudah dijawab langsung dari grafik; disesuaikan 100% dengan Bentuk Soal, dan DILARANG memakai LaTeX).'
            : 'Keluarkan JSON dengan field jenis_gambar ("ai" atau "svg"), deskripsi_gambar (deskripsi sangat rinci bergaya buku pelajaran berlatar putih dengan nomor/label jelas yang sesuai Bentuk Soal), dan kode_svg (SVG lengkap valid berlatar putih #ffffff, warna kontras tegas, label Unicode jelas tanpa tumpang tindih; khusus GRAFIK wajib terperinci dengan angka skala mulai dari titik tengah 0, garis kisi, titik + garis putus-putus proyeksi ke angka jawaban di sumbu sehingga soal mudah dijawab langsung dari grafik; disesuaikan 100% dengan Bentuk Soal, dan DILARANG memakai sintaks LaTeX seperti $ atau \\frac jika jenis_gambar="svg").',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            jenis_gambar: { type: Type.STRING },
            deskripsi_gambar: { type: Type.STRING },
            kode_svg: { type: Type.STRING },
          },
          required: ['jenis_gambar', 'deskripsi_gambar', 'kode_svg'],
        },
      },
    }));

    const parsed = safeParseGeminiJson<{
      jenis_gambar?: string;
      deskripsi_gambar?: string;
      kode_svg?: string;
    }>((visualPlanResponse.text ?? '').trim(), 'pembuatan ulang visual');
    const finalJenis = parsed.jenis_gambar === 'svg' ? 'svg' : 'ai';
    const sanitizedSvg =
      finalJenis === 'svg'
        ? sanitizeSvgMarkup(stripLatexToUnicode(parsed.kode_svg || ''))
        : '';

    res.json({
      jenis_gambar: finalJenis === 'svg' && sanitizedSvg ? 'svg' : 'ai',
      deskripsi_gambar: stripLatexToUnicode(String(parsed.deskripsi_gambar || '').trim()),
      kode_svg: sanitizedSvg,
    });
  } catch (err) {
    const info = extractApiErrorInfo(err);
    res.status(info.status).json({ error: info.message });
  }
});

app.post('/api/gemini/code-execution-chart', async (req: Request, res: Response) => {
  try {
    const {
      mataPelajaran = 'Matematika',
      materi = '',
      indikator = '',
      soal = '',
      kunci = '',
      opsiPg,
      type = 'PG',
      pasanganMenjodohkan = [],
      deskripsi_gambar = '',
    } = req.body || {};

    if (!soal && !indikator && !deskripsi_gambar) {
      res.status(400).json({
        error: 'Teks soal, indikator, atau deskripsi visual diperlukan untuk membuat grafik dengan Code Execution.',
      });
      return;
    }

    const ai = getGeminiClient();

    const opsiLine =
      type === 'PG' && opsiPg && typeof opsiPg === 'object'
        ? Object.entries(opsiPg as Record<string, string>)
            .filter(([, val]) => String(val || '').trim().length > 0)
            .map(([k, val]) => `${k}. ${val}`)
            .join(' | ')
        : '';

    const pasanganLine =
      type === 'MENJODOHKAN' && Array.isArray(pasanganMenjodohkan) && pasanganMenjodohkan.length > 0
        ? pasanganMenjodohkan
            .map((p: { premise?: string; match?: string }, idx: number) => `${idx + 1}. ${p?.premise || ''} -> ${p?.match || ''}`)
            .join('; ')
        : '';

    const codeExecSystemInstruction = [
      'Anda adalah ahli visualisasi matematika & sains SMA yang WAJIB menggunakan tool Python Code Execution (matplotlib & numpy) untuk menghitung data dan menggambar grafik ujian.',
      'ATURAN WAJIB PYTHON & MATPLOTLIB:',
      '1. Tulis dan jalankan kode Python yang menghitung seluruh titik data, kurva, akar, titik puncak, gradien, atau nilai statistik langsung dari rumus/angka di dalam soal.',
      '2. Cetak hasil verifikasi perhitungan di stdout dengan format "VERIFIKASI: ...".',
      '3. Buat gambar grafik menggunakan matplotlib (`plt.figure(figsize=(6.4, 4.0), dpi=180, facecolor="white")`, `ax.set_facecolor("#ffffff")`) yang tajam dan tetap terbaca jelas jika dicetak hitam-putih (gunakan garis tebal, marker jelas, dan warna kontras gelap).',
      '4. WAJIB menyertakan: judul grafik informatif (`plt.title`), label sumbu X & Y lengkap dengan satuan (`plt.xlabel`, `plt.ylabel`), garis kisi/grid rapi (`ax.grid(True, linestyle="--", alpha=0.5)`), serta angka skala sumbu yang jelas mulai dari 0 atau seimbang mengelilingi titik pusat (0, 0) untuk koordinat Kartesius.',
      '5. ATURAN ANTI-BOCOR JAWABAN: Grafik harus cocok 100% dengan soal dan kunci jawaban, tetapi TIDAK BOLEH membocorkan nilai akhir jawaban yang ditanyakan soal (jika soal Jawaban Singkat menanyakan suatu nilai/titik, beri label "?" pada titik target, jangan tulis angka jawabannya).',
      '6. Label teks pada grafik tidak boleh bertumpuk satu sama lain atau menimpa angka skala sumbu.',
      '7. Akhiri kode plotting dengan `plt.tight_layout()`, `plt.savefig("chart.png", dpi=180, bbox_inches="tight", facecolor="white")`, dan `plt.show()`.',
    ].join('\n');

    const prompt = [
      `Jalankan Python (matplotlib) melalui Code Execution untuk memverifikasi perhitungan dan membuat grafik yang tepat untuk soal berikut:`,
      `- Mata Pelajaran: ${mataPelajaran}`,
      `- Materi: ${materi || '-'}`,
      `- Bentuk Soal: ${type}`,
      `- Indikator: ${indikator || '-'}`,
      `- Rumusan Soal: ${soal || '-'}`,
      opsiLine ? `- Pilihan Jawaban: ${opsiLine}` : '',
      pasanganLine ? `- Pasangan Menjodohkan (beri label 1, 2, 3, 4 pada grafik): ${pasanganLine}` : '',
      kunci ? `- Kunci Jawaban (untuk verifikasi kesesuaian, JANGAN dibocorkan di label grafik): ${kunci}` : '',
      deskripsi_gambar ? `- Catatan Visual: ${deskripsi_gambar}` : '',
      `Pastikan gambar grafik dihasilkan oleh eksekusi Python matplotlib dan tampilkan hasilnya.`,
    ]
      .filter(Boolean)
      .join('\n');

    const response = await generateTextWithFallback(
      ai,
      (model) => ({
        model,
        contents: prompt,
        config: {
          systemInstruction: codeExecSystemInstruction,
          tools: [{ codeExecution: {} }],
        },
      }),
      30000
    );

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    let imageUrl = '';
    const pythonSnippets: string[] = [];
    const outputSnippets: string[] = [];

    for (const part of parts) {
      if (part.executableCode?.code) {
        pythonSnippets.push(String(part.executableCode.code));
      }
      if (part.codeExecutionResult?.output) {
        outputSnippets.push(String(part.codeExecutionResult.output));
      }
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType || 'image/png';
        if (mime.startsWith('image/')) {
          imageUrl = `data:${mime};base64,${part.inlineData.data}`;
        }
      }
    }

    const pythonCode = pythonSnippets.join('\n\n# ---\n\n').trim();
    const executionOutput = outputSnippets.join('\n').trim();
    const summary = stripLatexToUnicode((response.text ?? '').trim());

    if (!imageUrl) {
      res.status(422).json({
        error:
          'Code Execution Gemini tidak menghasilkan gambar grafik matplotlib untuk soal ini.',
        pythonCode,
        executionOutput,
        summary,
      });
      return;
    }

    res.json({
      imageUrl,
      pythonCode,
      executionOutput,
      summary,
    });
  } catch (err) {
    const info = extractApiErrorInfo(err);
    res.status(info.status).json({ error: info.message });
  }
});

app.post('/api/gemini/transcribe-acuan', async (req: Request, res: Response) => {
  try {
    const { dataUrl = '', fileName = 'dokumen' } = req.body || {};
    const match = String(dataUrl).match(/^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({
        error: 'Data gambar atau PDF base64 tidak valid untuk ditranskripsi.',
      });
      return;
    }

    const mimeType = match[1];
    const base64Data = match[2];
    const ai = getGeminiClient();

    const prompt = [
      `Transkripsikan isi berkas "${fileName}" dengan sangat teliti dalam Bahasa Indonesia.`,
      `Aturan wajib transkripsi:`,
      `1. Pertahankan struktur asli (nomor soal, urutan langkah, dan label gambar/diagram).`,
      `2. Tandai setiap bagian yang buram atau tidak terbaca persis dengan [tidak jelas] tanpa mengarang isi.`,
      `3. Jika terdapat tabel atau data, tulis ulang sebagai tabel Markdown yang rapi dengan header jelas, kolom rata, dan satuan pada header kolom.`,
      `4. DILARANG MEMAKAI LATEX (tanpa $, $$, \\frac, \\sqrt, \\sum, \\(, \\[). Tulis seluruh rumus matematika/kimia/fisika memakai teks biasa dan simbol Unicode (x², x₁, √x, ½, ¾, ± × ÷ ≠ ≈ ≤ ≥ π θ α β γ Δ Σ ∫ ∂ ∇ ∈ ∉ ⊂ ∪ ∩ → ⇒ ⇔ ° ⇌ H₂O H₂SO₄ Fe³⁺).`,
    ].join('\n');

    const response = await generateTextWithFallback(ai, (model) => ({
      model,
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: prompt },
        ],
      },
    }));

    const transcribed = stripLatexToUnicode((response.text ?? '').trim());
    if (!transcribed) {
      res.status(500).json({
        error: 'Tidak ada teks yang berhasil ditranskripsi dari berkas tersebut.',
      });
      return;
    }

    res.json({ text: transcribed });
  } catch (err) {
    const info = extractApiErrorInfo(err);
    res.status(info.status).json({ error: info.message });
  }
});

app.post('/api/gemini/analyze-and-generate', async (req: Request, res: Response) => {
  try {
    const {
      mataPelajaran = 'Matematika',
      jenjang = '',
      kelas = 'Kelas X (10)',
      fase = 'Fase E',
      kurikulum = 'Kurikulum Deep Learning',
      babMateriList = [],
      questionSlots = [],
      previousQuestions = [],
      includeOverview = true,
    } = req.body || {};

    const resolvedJenjang = (() => {
      const j = String(jenjang || '').toUpperCase();
      if (j.includes('SD')) return 'SD';
      if (j.includes('SMP')) return 'SMP';
      if (j.includes('SMA')) return 'SMA';
      const kf = `${fase} ${kelas}`.toLowerCase();
      if (/fase\s*[abc]\b|\bkelas\s*(?:i|ii|iii|iv|v|vi|[1-6])\b/.test(kf)) return 'SD';
      if (/fase\s*d\b|\bkelas\s*(?:vii|viii|ix|[7-9])\b/.test(kf)) return 'SMP';
      return 'SMA';
    })();

    if (!Array.isArray(questionSlots) || questionSlots.length === 0) {
      res.status(400).json({
        error: 'Daftar slot soal tidak boleh kosong untuk dianalisis.',
      });
      return;
    }

    const ai = getGeminiClient();
    const isEnglishSubject = /\b(bahasa\s+inggris|english)\b/i.test(String(mataPelajaran));
    const isCalcSubject = /matematika|fisika|kimia|ekonomi|akuntansi|informatika|koding|statistika|\bipa\b|\bipas\b|ilmu pengetahuan alam/i.test(
      String(mataPelajaran)
    );

    const babSummaryText = (Array.isArray(babMateriList) ? babMateriList : [])
      .map((b: { id?: string; namaBab?: string; lingkupMateri?: string; tpMode?: string; tujuanPembelajaranList?: string[]; jumlahSoal?: number }, idx: number) => {
        const tps = Array.isArray(b.tujuanPembelajaranList)
          ? b.tujuanPembelajaranList.filter((t) => String(t).trim().length > 0)
          : [];
        return [
          `Bab ${idx + 1} [id=${b.id || `bab_${idx + 1}`}]: ${b.namaBab || '-'}`,
          `  - Lingkup Materi: ${b.lingkupMateri || '-'}`,
          `  - Mode TP: ${b.tpMode === 'manual' ? 'Manual (ditulis guru)' : 'Otomatis'}`,
          `  - Tujuan Pembelajaran (TP):`,
          ...(tps.length > 0 ? tps.map((tp, i) => `    ${i + 1}. ${tp}`) : ['    (Mengacu pada Nama Bab & Lingkup Materi)']),
          `  - Target Jumlah Soal: ${b.jumlahSoal ?? 0}`,
        ].join('\n');
      })
      .join('\n\n');

    type SlotInput = {
      nomor?: number;
      type?: string;
      babId?: string;
      namaBab?: string;
      lingkupMateri?: string;
      tujuanPembelajaran?: string;
      indikator?: string;
      hasManualIndikator?: boolean;
      butuhGambar?: boolean;
      levelKognitif?: string;
      tingkatanSoal?: string;
      bobot?: number;
      useOptionE?: boolean;
    };

    const visualRegex = /\b(gambar|diagram|grafik|tabel|peta|skema|rangkaian|ilustrasi|kurva|bagan|histogram|denah|perhatikan\s+(?:gambar|tabel|grafik|diagram)|disajikan\s+(?:gambar|tabel|grafik|diagram)|figure|chart|graph|table|diagram)\b/i;

    const slotByNomor = new Map<number, SlotInput>();
    for (const s of questionSlots as SlotInput[]) {
      if (Number(s?.nomor)) slotByNomor.set(Number(s.nomor), s);
    }

    const slotLines = (questionSlots as SlotInput[])
      .map((s) => {
        const slotNeedsImg = Boolean(s.butuhGambar || visualRegex.test(String(s.indikator || '')));
        const indInfo = s.indikator
          ? `, IndikatorAcuan="${s.indikator}"${s.hasManualIndikator ? ' [PATUHI PERSIS]' : ''}`
          : '';
        const visInfo = slotNeedsImg ? ', WAJIB_BERGAMBAR=true' : '';
        const slotOptE = s.useOptionE !== undefined ? Boolean(s.useOptionE) : resolvedJenjang === 'SMA';
        return `- Nomor ${s.nomor}: Jenis=${s.type}${s.type === 'PG' ? (slotOptE ? ' (5 opsi A-E)' : ' (4 opsi A-D)') : ''}, Bab="${s.namaBab || '-'}", Lingkup="${s.lingkupMateri || '-'}", TP="${s.tujuanPembelajaran || '-'}", Level=${s.levelKognitif || 'C3'} (${s.tingkatanSoal || 'MOTS'}), Bobot=${s.bobot ?? 1}${indInfo}${visInfo}`;
      })
      .join('\n');

    const systemInstruction = `Pakar asesmen jenjang ${resolvedJenjang} (${kelas} / ${fase}, ${kurikulum}). Buat pemetaan analisis, indikator ABCD, dan soal akurat yang sesuai tingkat perkembangan kognitif dan bahasa peserta didik ${resolvedJenjang} secara ringkas.

ATURAN:
1. 1-TO-1 & ANTI-KEMIRIPAN MUTLAK: Tiap soal wajib sesuai nomor slot, Jenis soal, Bab, Lingkup Materi, TP, Level (C1-C6), dan IndikatorAcuan (jika disediakan!). DILARANG KERAS membuat soal yang sama, mirip, parafrase dari pola kalimat yang sama, atau sekadar mengganti angka/nama tokoh—baik antarslot di batch ini maupun terhadap daftar soal sebelumnya! Setiap butir soal harus memakai konteks kasus, data, bilangan, dan sudut pandang analisis yang berbeda.
2. INDIKATOR SINKRON BENTUK SOAL: Pola ABCD ("Disajikan ..., peserta didik dapat ... dengan benar.") yang WAJIB mencerminkan Jenis slot:
   - PG: "... melalui pilihan A–E" (atau "... melalui pilihan A–D" bila diminta 4 opsi A-D).
   - JAWABAN_SINGKAT: "... secara singkat dan tepat".
   - MENJODOHKAN: "... memasangkan pernyataan/unsur kolom kiri dengan padanan kolom kanan secara tepat".
   - ESAY: "... menguraikan langkah analisis/penyelesaian ... secara sistematis dan lengkap".
   Jika butuhGambar=true atau slot bertanda WAJIB_BERGAMBAR=true, frasa "Disajikan ..." WAJIB menyebut media visualnya (misal "Disajikan tabel/grafik/diagram/gambar ...").
3. BAHASA: ${
      isEnglishSubject
        ? `MAPEL BAHASA INGGRIS: Seluruh rumusanSoal, opsi (${resolvedJenjang === 'SMA' ? 'A-E' : 'A-D'}), kunciSingkat, pasanganMenjodohkan, dan kunciEsai WAJIB 100% BAHASA INGGRIS jenjang ${resolvedJenjang} (${kelas}) yang baku!`
        : `Bahasa Indonesia baku, jelas, dan sesuai jenjang ${resolvedJenjang} (${kelas}).`
    }
4. KONTEN: ${
      isCalcSubject
        ? 'Utamakan hitungan kontekstual terverifikasi akurat.'
        : 'Gunakan stimulus/kasus relevan.'
    }
5. TANPA LATEX (tanpa $, $$, \\frac, \\sqrt, \\(). Pakai Unicode: x², x₁, √x, ½, ¾, ± × ÷ ≠ ≈ ≤ ≥ π θ α β γ Δ Σ ∫ ° ⇌ H₂O H₂SO₄ Fe³⁺.
6. ATURAN MUTLAK KESESUAIAN GAMBAR & SOAL:
   - Set "butuhGambar": true WAJIB bila slot bertanda WAJIB_BERGAMBAR=true ATAU bila indikator/rumusanSoal menyebut gambar, tabel, grafik, diagram, skema, kurva, peta, atau rangkaian; selain itu false.
   - Jika suatu slot memiliki IndikatorAcuan bergambar (misal "Disajikan gambar lingkaran ..." atau "Disajikan tabel ..."), maka soal, opsi, kunci, pembahasan, dan "deskripsiGambar" WAJIB membahas dan menggambar objek/angka/label yang PERSIS SAMA dengan IndikatorAcuan tersebut (dilarang membuat soal lain atau gambar lain!).
   - Jika butuhGambar=true: isi "jenisGambar" ("svg" untuk grafik/tabel/geometri/skema/rangkaian, atau "ai" untuk ilustrasi biologi/peta/eksperimen) dan "deskripsiGambar" rinci yang mencantumkan seluruh angka/label pada soal (untuk GRAFIK Kartesius/fungsi wajib menyertakan titik tengah 0, angka skala sumbu X & Y mulai dari 0 yang lengkap, serta garis bantu proyeksi agar soal mudah dijawab langsung dari pembacaan grafik; PG: stimulus data lengkap; JAWABAN_SINGKAT: tampilkan target "?" persis = kunciSingkat; MENJODOHKAN: tampilkan elemen berlabel nomor 1-4 yang cocok 1-ke-1 dengan pasanganMenjodohkan; ESAY: data multi-baris/multi-fase untuk uraian).
7. LENGKAP & PADAT:
   - PG: jika slot berlabel (4 opsi A-D) buat tepat 4 opsi ["A. ...","B. ...","C. ...","D. ..."] & kunci A–D; jika (5 opsi A-E) buat 5 opsi ["A. ...", ..., "E. ..."] & kunci A–E.
   - JAWABAN_SINGKAT: "kunciSingkat" pasti & singkat.
   - MENJODOHKAN: 4 pasang { "premise", "match" }.
   - ESAY: "kunciEsai" rubrik bernomor dengan total skor = bobot.
   - "pembahasan": 2-3 baris padat (rumus Unicode + langkah singkat + "Hasil akhir: ...").`;

    const prevList = Array.isArray(previousQuestions)
      ? previousQuestions
          .filter((p: { rumusanSoal?: string }) => String(p?.rumusanSoal || '').trim().length > 0)
          .slice(-30)
      : [];
    const prevBlock =
      prevList.length > 0
        ? `SOAL YANG SUDAH ADA PADA BATCH SEBELUMNYA (WAJIB HINDARI KESAMAAN/KEMIRIPAN POLA, KONTEKS & ANGKA):\n${prevList
            .map(
              (p: { nomor?: number; rumusanSoal?: string }) =>
                `- #${p.nomor ?? '-'}: ${String(p.rumusanSoal || '').replace(/\s+/g, ' ').slice(0, 150)}`
            )
            .join('\n')}`
        : '';

    const userPrompt = [
      `Jenjang: ${resolvedJenjang} | Mapel: ${mataPelajaran} | ${kelas} / ${fase}`,
      `BAB, MATERI & TP:\n${babSummaryText || '(Lihat slot)'}`,
      prevBlock,
      `HASILKAN ${questionSlots.length} BUTIR SOAL YANG SALING BERBEDA DAN UNIK:\n${slotLines}`,
      includeOverview
        ? `Sertakan "overview" (1-2 kalimat) dan "perBabNotes".`
        : `Batch lanjutan: isi "overview":"" dan "perBabNotes":[], fokus pada array "items".`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const response = await generateTextWithFallback(
      ai,
      (model) => ({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overview: { type: Type.STRING },
              perBabNotes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    babId: { type: Type.STRING },
                    namaBab: { type: Type.STRING },
                    lingkupMateri: { type: Type.STRING },
                    fokusKompetensi: { type: Type.STRING },
                    cakupanKognitif: { type: Type.STRING },
                    jumlahSoal: { type: Type.INTEGER },
                  },
                  required: ['babId', 'namaBab', 'lingkupMateri', 'fokusKompetensi', 'cakupanKognitif', 'jumlahSoal'],
                },
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    nomor: { type: Type.INTEGER },
                    indikator: { type: Type.STRING },
                    rumusanSoal: { type: Type.STRING },
                    opsi: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    pembahasan: {
                      type: Type.STRING,
                      description: 'Tulis langkah penyelesaian singkat dan "Hasil akhir: ..." terlebih dahulu sebelum menentukan kunciPg/kunciSingkat/kunciEsai.',
                    },
                    kunciPg: {
                      type: Type.STRING,
                      description: 'Satu huruf A-E yang 100% sesuai Hasil akhir pembahasan & opsi.',
                    },
                    kunciSingkat: { type: Type.STRING },
                    pasanganMenjodohkan: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          premise: { type: Type.STRING },
                          match: { type: Type.STRING },
                        },
                        required: ['premise', 'match'],
                      },
                    },
                    kunciEsai: { type: Type.STRING },
                    butuhGambar: { type: Type.BOOLEAN },
                    jenisGambar: { type: Type.STRING },
                    deskripsiGambar: { type: Type.STRING },
                  },
                  required: ['nomor', 'indikator', 'rumusanSoal', 'pembahasan'],
                },
              },
            },
            required: ['overview', 'perBabNotes', 'items'],
          },
        },
      }),
      26000
    );

    const parsed = safeParseGeminiJson<{
      overview?: string;
      perBabNotes?: {
        babId?: string;
        namaBab?: string;
        lingkupMateri?: string;
        fokusKompetensi?: string;
        cakupanKognitif?: string;
        jumlahSoal?: number;
      }[];
      items?: {
        nomor?: number;
        indikator?: string;
        rumusanSoal?: string;
        opsi?: string[];
        kunciPg?: string;
        kunciSingkat?: string;
        pasanganMenjodohkan?: { premise?: string; match?: string }[];
        kunciEsai?: string;
        pembahasan?: string;
        butuhGambar?: boolean;
        jenisGambar?: string;
        deskripsiGambar?: string;
      }[];
    }>((response.text ?? '').trim(), 'analisis Bab, Materi & TP');
    const normalizedItems = (Array.isArray(parsed.items) ? parsed.items : []).map(
      (item: {
        nomor?: number;
        indikator?: string;
        rumusanSoal?: string;
        opsi?: string[];
        kunciPg?: string;
        kunciSingkat?: string;
        pasanganMenjodohkan?: { premise?: string; match?: string }[];
        kunciEsai?: string;
        pembahasan?: string;
        butuhGambar?: boolean;
        jenisGambar?: string;
        deskripsiGambar?: string;
      }) => {
        const nomorVal = Number(item.nomor) || 0;
        const slot = slotByNomor.get(nomorVal);
        const indikatorVal =
          slot?.hasManualIndikator && slot.indikator
            ? slot.indikator
            : stripLatexToUnicode(String(item.indikator || '').trim()) || slot?.indikator || '';
        const rumusanVal = stripLatexToUnicode(String(item.rumusanSoal || '').trim());
        const butuhGambar = Boolean(
          item.butuhGambar ||
            slot?.butuhGambar ||
            visualRegex.test(`${indikatorVal} ${rumusanVal}`)
        );
        const jenisGambar = butuhGambar
          ? item.jenisGambar === 'svg'
            ? 'svg'
            : 'ai'
          : undefined;
        const slotUseOptE =
          slot?.useOptionE !== undefined ? Boolean(slot.useOptionE) : resolvedJenjang === 'SMA';
        const rawCleanedOpsi = Array.isArray(item.opsi)
          ? item.opsi.map((o) => stripLatexToUnicode(String(o || '').trim()))
          : [];
        const cleanedOpsi =
          slot?.type === 'PG' && !slotUseOptE
            ? rawCleanedOpsi.filter((o) => !/^\s*E\s*[.):-]/i.test(o)).slice(0, 4)
            : rawCleanedOpsi;
        const cleanedPembahasan = stripLatexToUnicode(String(item.pembahasan || '').trim());
        let reconciledKunciPg =
          cleanedOpsi.length > 0
            ? reconcilePgKeyWithPembahasan(
                cleanedOpsi,
                String(item.kunciPg || 'A'),
                cleanedPembahasan
              )
            : String(item.kunciPg || 'A').trim().toUpperCase().slice(0, 1) || 'A';
        if (slot?.type === 'PG' && !slotUseOptE && reconciledKunciPg === 'E') {
          reconciledKunciPg = 'D';
        }
        const rawDesc = stripLatexToUnicode(String(item.deskripsiGambar || '').trim());

        return {
          nomor: nomorVal,
          indikator: indikatorVal,
          rumusanSoal: rumusanVal,
          opsi: cleanedOpsi,
          kunciPg: reconciledKunciPg,
          kunciSingkat: stripLatexToUnicode(String(item.kunciSingkat || '').trim()),
          pasanganMenjodohkan: Array.isArray(item.pasanganMenjodohkan)
            ? item.pasanganMenjodohkan
                .map((p) => ({
                  premise: stripLatexToUnicode(String(p?.premise || '').trim()),
                  match: stripLatexToUnicode(String(p?.match || '').trim()),
                }))
                .filter((p) => p.premise.length > 0 || p.match.length > 0)
            : [],
          kunciEsai: stripLatexToUnicode(String(item.kunciEsai || '').trim()),
          pembahasan: cleanedPembahasan,
          butuhGambar,
          jenisGambar,
          deskripsiGambar:
            rawDesc ||
            (butuhGambar ? `Visual stimulus sesuai indikator: ${indikatorVal || rumusanVal}` : ''),
        };
      }
    );

    res.json({
      overview: stripLatexToUnicode(String(parsed.overview || '').trim()),
      perBabNotes: Array.isArray(parsed.perBabNotes)
        ? parsed.perBabNotes.map((n: {
            babId?: string;
            namaBab?: string;
            lingkupMateri?: string;
            fokusKompetensi?: string;
            cakupanKognitif?: string;
            jumlahSoal?: number;
          }) => ({
            babId: String(n.babId || ''),
            namaBab: stripLatexToUnicode(String(n.namaBab || '').trim()),
            lingkupMateri: stripLatexToUnicode(String(n.lingkupMateri || '').trim()),
            fokusKompetensi: stripLatexToUnicode(String(n.fokusKompetensi || '').trim()),
            cakupanKognitif: stripLatexToUnicode(String(n.cakupanKognitif || '').trim()),
            jumlahSoal: Number(n.jumlahSoal) || 0,
          }))
        : [],
      items: normalizedItems,
    });
  } catch (err) {
    const info = extractApiErrorInfo(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Pastikan seluruh route /api/* yang tidak cocok selalu mengembalikan JSON (bukan index.html)
app.use('/api', (req: Request, res: Response) => {
  res.status(404).json({
    error: `Endpoint API tidak ditemukan: ${req.method} ${req.originalUrl}`,
  });
});

// Middleware penangan error khusus API agar Express tidak mengirim halaman HTML <!DOCTYPE html>
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  const anyErr = err as {
    type?: string;
    status?: number;
    statusCode?: number;
    message?: string;
  };
  if (
    req.originalUrl.startsWith('/api') ||
    req.path.startsWith('/api') ||
    req.headers.accept?.includes('application/json')
  ) {
    if (anyErr?.type === 'entity.too.large') {
      res.status(413).json({
        error: 'Ukuran data yang dikirim terlalu besar (maksimal 30 MB).',
      });
      return;
    }
    if (anyErr?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
      res.status(400).json({
        error: 'Format permintaan JSON ke server tidak valid.',
      });
      return;
    }
    const info = extractApiErrorInfo(err);
    const rawCode = Number(anyErr?.statusCode || anyErr?.status || info.status || 500);
    const safeStatus =
      rawCode === 403
        ? 401
        : rawCode === 502 || rawCode === 503 || rawCode === 504
        ? 500
        : rawCode >= 400 && rawCode < 600
        ? rawCode
        : 500;
    res.status(safeStatus).json({
      error: info.message || 'Terjadi kesalahan internal pada server API.',
    });
    return;
  }
  next(err);
});

async function startServer() {
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server berjalan pada http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
