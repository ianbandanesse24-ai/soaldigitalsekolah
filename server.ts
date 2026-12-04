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

  const candidates = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite', 'gemini-2.5-flash'] as const;
  const availableNow = candidates.filter((m) => !isModelOnCooldown(m));
  const activeModels: string[] =
    availableNow.length > 0 ? [...availableNow] : ['gemini-3.1-flash-lite', 'gemini-2.5-flash', 'gemini-4-hydrogen'];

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
    const usable = activeModels.filter((m) => !skippedForSession.has(m));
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
      console.warn(
        `[Gemini fallback] attempt=${i + 1}/${schedule.length} model=${model} status=${errStatus || 'ERR'} msg=${errMsg.slice(0, 180)}`
      );
      const isModelSpecificError =
        errStatus === 404 ||
        errStatus === 400 ||
        /NOT_FOUND|INVALID_ARGUMENT|not found for API version|not supported/i.test(errMsg);
      if (isModelSpecificError) {
        skippedForSession.add(model);
        markModelDegraded(model, err);
        continue;
      }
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

const QUESTION_SYSTEM_INSTRUCTION = `Anda adalah ahli pembuat soal dan penyaji konten matematika, sains, dan teknis SMA Kurikulum Deep Learning (Fase E & F) yang presisi, visual, rapi, dan akurat.

Keluarkan output HANYA dalam format JSON dengan struktur tepat berikut:
{
  "soal": "teks soal",
  "butuh_gambar": true/false,
  "jenis_gambar": "ai" atau "svg",
  "deskripsi_gambar": "deskripsi rinci gambar",
  "kode_svg": "kode SVG jika jenis_gambar = svg",
  "opsi": ["A. ...", "B. ...", "C. ...", "D. ...", "E. ..."],
  "kunci": "huruf jawaban benar",
  "pembahasan": "langkah penyelesaian lengkap"
}

ATURAN WAJIB PENYAJIAN MATEMATIKA, SAINS & VISUAL:
1. DILARANG MEMAKAI LATEX:
   - Jangan pernah memakai sintaks LaTeX: tanpa tanda $, $$, \\frac, \\sqrt, \\sum, \\(, \\[, atau sejenisnya di field mana pun (soal, opsi, kunci, pembahasan, maupun label SVG).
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

3. Deteksi Kebutuhan Gambar (butuh_gambar):
   - Jika indikator soal menyebut kata: "gambar", "diagram", "grafik", "tabel", "peta", "skema", "rangkaian", "kurva", "gaya", atau frasa "perhatikan gambar", WAJIB set "butuh_gambar": true.
   - Jika permintaan mengaktifkan mode soal bergambar, WAJIB set "butuh_gambar": true.
   - Jika soal murni verbal/hitungan aljabar tanpa visual dan tidak menyebut kata-kata di atas, set "butuh_gambar": false, "deskripsi_gambar": "", "kode_svg": "".

4. Penentuan jenis_gambar (hanya jika butuh_gambar = true):
   - Untuk GRAFIK fungsi/koordinat Kartesius/histogram/diagram batang-garis, TABEL data rapi, GEOMETRI (segitiga, lingkaran, sudut, bangun ruang, vektor), DIAGRAM GAYA fisika, atau RANGKAIAN LISTRIK sederhana:
     WAJIB pakai "jenis_gambar": "svg".
     Tulis "kode_svg" lengkap dan valid (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 320" width="520" height="320">...</svg>) dengan latar belakang persegi putih (#ffffff), warna kontras dan garis tegas, serta seluruh label angka/huruf/satuan Unicode terbaca jelas tanpa tumpang tindih.
     Isi "deskripsi_gambar" dengan ringkasan singkat isi SVG tersebut.
   - Untuk ilustrasi/diagram BIOLOGI (struktur sel, organel, jantung, nefron, daun, siklus air/karbon, jaring makanan), PETA geografis/sejarah, ilustrasi eksperimen laboratorium kimia/fisika non-skematik, atau ilustrasi kontekstual lainnya:
     WAJIB pakai "jenis_gambar": "ai".
     Tulis "deskripsi_gambar" yang SANGAT RINCI (dalam bahasa Inggris agar optimal untuk model pembuat gambar, sambil mempertahankan label angka/huruf persis sesuai soal): sebutkan objek utama, bagian-bagian yang diberi nomor/huruf secara eksplisit (misal "part 1 pointing to mitochondria, part 2 pointing to nucleus..."), gaya ilustrasi buku pelajaran ilmiah yang bersih ("clean flat educational science textbook diagram illustration, crisp black outlines, clear numbered callout lines 1, 2, 3, 4"), dan latar belakang putih polos ("pure solid white background, no cluttered text").
     Kosongkan "kode_svg": "".

5. Konsistensi Soal, Label Gambar, Opsi, Kunci, dan Indikator:
   - Rumusan soal, label gambar/SVG, opsi jawaban, kunci jawaban, dan pembahasan WAJIB 100% mengikuti petunjuk Indikator Soal serta konsisten satu sama lain.
   - Untuk Pilihan Ganda 5 opsi (A-E), buat array "opsi" berisi 5 item: ["A. ...", "B. ...", "C. ...", "D. ...", "E. ..."]. Untuk 4 opsi (A-D), buat 4 item.
   - Untuk Pilihan Ganda, "kunci" cukup berisi SATU HURUF kapital ("A", "B", "C", "D", atau "E").`;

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
      kelas = 'Kelas X (10)',
      fase = 'Fase E',
      materi = '',
      namaBab = '',
      tujuanPembelajaran = '',
      indikator = '',
      levelKognitif = 'C3',
      tingkatanSoal = 'MOTS',
      type = 'PG',
      useOptionE = true,
      forceImage = false,
      preferredVisualType,
    } = req.body || {};

    const ai = getGeminiClient();
    const isEnglishSubject = /\b(bahasa\s+inggris|english)\b/i.test(String(mataPelajaran));
    const needsByIndikator = /\b(gambar|diagram|grafik|tabel|peta|skema|rangkaian|ilustrasi|kurva|bagan|perhatikan gambar)\b/i.test(
      `${indikator} ${materi} ${tujuanPembelajaran}`
    );

    const userPrompt = [
      `Buatlah 1 butir soal berkualitas tinggi sesuai data berikut:`,
      `- Mata Pelajaran: ${mataPelajaran}`,
      `- Kelas / Fase: ${kelas} / ${fase}`,
      `- Bab / Lingkup Materi: ${namaBab ? `${namaBab} — ` : ''}${materi}`,
      `- Tujuan Pembelajaran: ${tujuanPembelajaran || '-'}`,
      `- Indikator Soal: ${indikator || '-'}`,
      `- Bentuk Soal: ${type === 'PG' ? `Pilihan Ganda (${useOptionE ? '5 opsi A-E' : '4 opsi A-D'})` : type}`,
      `- Level Kognitif & Tingkatan: ${levelKognitif} (${tingkatanSoal})`,
      isEnglishSubject
        ? `- ATURAN BAHASA MUTLAK (BAHASA INGGRIS): Karena mata pelajaran adalah ${mataPelajaran}, seluruh teks pada "soal", setiap pilihan jawaban pada "opsi" (A-E), dan "kunci" (untuk non-PG) WAJIB ditulis 100% dalam BAHASA INGGRIS SMA yang alami, baku, dan gramatikal—meskipun Indikator Soal atau Materi ditulis dalam bahasa Indonesia.`
        : '',
      forceImage || needsByIndikator
        ? `- STATUS GAMBAR: WAJIB "butuh_gambar": true (soal berbasis visual/gambar sesuai indikator atau mode soal bergambar).`
        : `- STATUS GAMBAR: Evaluasi indikator soal; set "butuh_gambar": true jika indikator menyebut gambar/diagram/grafik/tabel/peta/perhatikan gambar.`,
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
              description: 'Deskripsi sangat rinci tentang gambar (objek, nomor/huruf label, gaya buku pelajaran, latar putih).',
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
            pembahasan: {
              type: Type.STRING,
              description: 'Tulis pembahasan runtut tanpa LaTeX (rumus, keterangan variabel, langkah bernomor, Hasil akhir: ...) terlebih dahulu sebelum menentukan kunci.',
            },
            kunci: {
              type: Type.STRING,
              description: 'Huruf kunci jawaban benar untuk PG (A/B/C/D/E) yang 100% cocok dengan Hasil akhir pembahasan, atau teks kunci untuk isian/esai.',
            },
          },
          required: [
            'soal',
            'butuh_gambar',
            'jenis_gambar',
            'deskripsi_gambar',
            'kode_svg',
            'opsi',
            'pembahasan',
            'kunci',
          ],
        },
      },
    }));

    const rawText = (response.text ?? '').trim();
    const parsed = safeParseGeminiJson<{
      soal?: string;
      butuh_gambar?: boolean;
      jenis_gambar?: string;
      deskripsi_gambar?: string;
      kode_svg?: string;
      opsi?: unknown[];
      kunci?: string;
      pembahasan?: string;
    }>(rawText, 'pembuatan soal');
    const sanitizedSvg =
      parsed.jenis_gambar === 'svg' && parsed.kode_svg
        ? sanitizeSvgMarkup(stripLatexToUnicode(parsed.kode_svg))
        : '';

    const normalizedResult = {
      soal: stripLatexToUnicode(String(parsed.soal || '').trim()),
      butuh_gambar: Boolean(parsed.butuh_gambar || forceImage || needsByIndikator),
      jenis_gambar: parsed.jenis_gambar === 'svg' ? 'svg' : 'ai',
      deskripsi_gambar: stripLatexToUnicode(String(parsed.deskripsi_gambar || '').trim()),
      kode_svg: sanitizedSvg,
      opsi: Array.isArray(parsed.opsi)
        ? parsed.opsi.map((o: unknown) => stripLatexToUnicode(String(o)))
        : [],
      kunci: stripLatexToUnicode(String(parsed.kunci || '').trim()),
      pembahasan: stripLatexToUnicode(String(parsed.pembahasan || '').trim()),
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
      variationHint = '',
    } = req.body || {};

    const cleanDesc = String(deskripsi_gambar || '').trim();
    if (!cleanDesc && !soal && !indikator) {
      res.status(400).json({
        error: 'deskripsi_gambar atau teks soal diperlukan untuk membuat gambar.',
      });
      return;
    }

    const ai = getGeminiClient();
    const promptParts = [
      cleanDesc ||
        `Create a clean educational school textbook illustration for ${mataPelajaran || 'science'} exam question: ${soal || indikator}`,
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
      jenis_gambar,
      deskripsi_gambar = '',
    } = req.body || {};

    const ai = getGeminiClient();

    const visualPlanResponse = await generateTextWithFallback(ai, (model) => ({
      model,
      contents: [
        `Buat ulang komponen visual untuk butir soal berikut agar jelas, akurat, dan konsisten dengan kunci jawaban.`,
        `- Mata Pelajaran: ${mataPelajaran}`,
        `- Materi: ${materi}`,
        `- Indikator: ${indikator}`,
        `- Teks Soal: ${soal}`,
        `- Kunci Jawaban: ${kunci}`,
        jenis_gambar === 'svg' || jenis_gambar === 'ai'
          ? `- Gunakan jenis_gambar: "${jenis_gambar}"`
          : `- Tentukan jenis_gambar ("svg" untuk grafik/tabel/geometri/rangkaian listrik, atau "ai" untuk ilustrasi/diagram biologi/peta/lainnya).`,
        deskripsi_gambar ? `- Deskripsi sebelumnya: ${deskripsi_gambar}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
      config: {
        systemInstruction:
          jenis_gambar === 'svg'
            ? 'Keluarkan JSON dengan field jenis_gambar="svg", deskripsi_gambar (ringkas), dan kode_svg (WAJIB berisi kode SVG lengkap dan valid <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 320" width="520" height="320">...</svg> berlatar putih #ffffff, warna kontras tegas, label Unicode jelas tanpa tumpang tindih, dan DILARANG memakai LaTeX).'
            : 'Keluarkan JSON dengan field jenis_gambar ("ai" atau "svg"), deskripsi_gambar (deskripsi sangat rinci bergaya buku pelajaran berlatar putih dengan nomor/label jelas), dan kode_svg (SVG lengkap valid berlatar putih #ffffff, warna kontras tegas, label Unicode jelas tanpa tumpang tindih, dan DILARANG memakai sintaks LaTeX seperti $ atau \\frac jika jenis_gambar="svg").',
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
      kelas = 'Kelas X (10)',
      fase = 'Fase E',
      kurikulum = 'Kurikulum Deep Learning',
      babMateriList = [],
      questionSlots = [],
      includeOverview = true,
    } = req.body || {};

    if (!Array.isArray(questionSlots) || questionSlots.length === 0) {
      res.status(400).json({
        error: 'Daftar slot soal tidak boleh kosong untuk dianalisis.',
      });
      return;
    }

    const ai = getGeminiClient();
    const isEnglishSubject = /\b(bahasa\s+inggris|english)\b/i.test(String(mataPelajaran));
    const isCalcSubject = /matematika|fisika|kimia|ekonomi|akuntansi|informatika|statistika|ipa|ilmu pengetahuan alam/i.test(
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

    const slotLines = questionSlots
      .map(
        (s: {
          nomor?: number;
          type?: string;
          babId?: string;
          namaBab?: string;
          lingkupMateri?: string;
          tujuanPembelajaran?: string;
          levelKognitif?: string;
          tingkatanSoal?: string;
          bobot?: number;
          useOptionE?: boolean;
        }) =>
          `- Nomor ${s.nomor}: Jenis=${s.type}${s.type === 'PG' ? (s.useOptionE !== false ? ' (5 opsi A-E)' : ' (4 opsi A-D)') : ''}, Bab="${s.namaBab || '-'}", Lingkup="${s.lingkupMateri || '-'}", TP="${s.tujuanPembelajaran || '-'}", Level=${s.levelKognitif || 'C3'} (${s.tingkatanSoal || 'MOTS'}), Bobot=${s.bobot ?? 1}`
      )
      .join('\n');

    const systemInstruction = `Pakar asesmen SMA (${kurikulum}). Buat pemetaan analisis, indikator ABCD, dan soal akurat secara ringkas.

ATURAN:
1. 1-TO-1: Tiap soal wajib sesuai nomor slot, Bab, Lingkup Materi, TP, & Level (C1-C6). Semua soal unik.
2. INDIKATOR: Pola ABCD ("Disajikan ..., peserta didik dapat ... dengan tepat.").
3. BAHASA: ${
      isEnglishSubject
        ? 'MAPEL BAHASA INGGRIS: Seluruh rumusanSoal, opsi A-E, kunciSingkat, pasanganMenjodohkan, dan kunciEsai WAJIB 100% BAHASA INGGRIS SMA baku!'
        : 'Bahasa Indonesia baku dan jelas.'
    }
4. KONTEN: ${
      isCalcSubject
        ? 'Utamakan hitungan kontekstual terverifikasi akurat.'
        : 'Gunakan stimulus/kasus relevan.'
    }
5. TANPA LATEX (tanpa $, $$, \\frac, \\sqrt, \\(). Pakai Unicode: x², x₁, √x, ½, ¾, ± × ÷ ≠ ≈ ≤ ≥ π θ α β γ Δ Σ ∫ ° ⇌ H₂O H₂SO₄ Fe³⁺.
6. PENANDA VISUAL:
   - Set "butuhGambar": true hanya jika soal/indikator meminta gambar, tabel, grafik, diagram, skema, kurva, peta, atau rangkaian; selain itu false.
   - Jika butuhGambar=true: isi "jenisGambar" ("svg" untuk grafik/tabel/geometri/skema/rangkaian, atau "ai" untuk ilustrasi biologi/peta/eksperimen) dan "deskripsiGambar" (1 kalimat jelas untuk dirender).
7. LENGKAP & PADAT:
   - PG: 5 opsi ["A. ...","B. ...","C. ...","D. ...","E. ..."] (atau 4 jika diminta 4) & "kunciPg" 1 huruf.
   - JAWABAN_SINGKAT: "kunciSingkat" pasti & singkat.
   - MENJODOHKAN: 4 pasang { "premise", "match" }.
   - ESAY: "kunciEsai" rubrik bernomor dengan total skor = bobot.
   - "pembahasan": 2-3 baris padat (rumus Unicode + langkah singkat + "Hasil akhir: ...").`;

    const userPrompt = [
      `Mapel: ${mataPelajaran} | ${kelas} / ${fase}`,
      `BAB, MATERI & TP:\n${babSummaryText || '(Lihat slot)'}`,
      `HASILKAN ${questionSlots.length} BUTIR SOAL:\n${slotLines}`,
      includeOverview
        ? `Sertakan "overview" (1-2 kalimat) dan "perBabNotes".`
        : `Batch lanjutan: isi "overview":"" dan "perBabNotes":[], fokus pada array "items".`,
    ].join('\n\n');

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
        const butuhGambar = Boolean(item.butuhGambar);
        const jenisGambar = butuhGambar
          ? item.jenisGambar === 'svg'
            ? 'svg'
            : 'ai'
          : undefined;
        return {
          nomor: Number(item.nomor) || 0,
          indikator: stripLatexToUnicode(String(item.indikator || '').trim()),
          rumusanSoal: stripLatexToUnicode(String(item.rumusanSoal || '').trim()),
          opsi: Array.isArray(item.opsi)
            ? item.opsi.map((o) => stripLatexToUnicode(String(o || '').trim()))
            : [],
          kunciPg: String(item.kunciPg || 'A').trim().toUpperCase().slice(0, 1) || 'A',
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
          pembahasan: stripLatexToUnicode(String(item.pembahasan || '').trim()),
          butuhGambar,
          jenisGambar,
          deskripsiGambar: stripLatexToUnicode(String(item.deskripsiGambar || '').trim()),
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
