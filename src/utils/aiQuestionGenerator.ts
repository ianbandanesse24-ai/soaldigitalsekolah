import {
  ExamAnalysisSummary,
  ExamMetadata,
  GeneratedQuestionAiResponse,
  QuestionItem,
} from '../types/exam';
import {
  buildLocalAnalysisSummary,
  generateDefaultTujuanPembelajaran,
  generateSmartDraftContentForQuestion,
} from './autoFillAcuan';
import {
  sanitizeSvgMarkup,
  svgStringToDataUrl,
} from './imageHelpers';
import { convertAsciiMathToUnicode } from './mathSymbols';

class ApiHttpError extends Error {
  status: number;
  isHtml: boolean;

  constructor(message: string, status: number, isHtml = false) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
    this.isHtml = isHtml;
  }
}

function isBackendUnavailableError(err: unknown): boolean {
  if (
    err instanceof ApiHttpError &&
    (err.status === 405 || err.status === 404 || err.status === 501 || err.isHtml)
  ) {
    return true;
  }
  const msg = err instanceof Error ? err.message : String(err || '');
  return /HTTP 405|HTTP 404|Method Not Allowed|mengembalikan halaman HTML|Endpoint API tidak ditemukan|POST.*405/i.test(
    msg
  );
}

function escapeXmlText(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildLocalSvgDiagram(
  question: QuestionItem,
  metadata: ExamMetadata
): { kodeSvg: string; deskripsi: string } {
  const combined = `${question.indikator || ''} ${question.rumusanSoal || ''} ${question.materi || ''}`.toLowerCase();
  const titleText = escapeXmlText(
    (question.namaBab || question.materi || metadata.mataPelajaran || 'Stimulus Visual').slice(0, 46)
  );
  const noLabel = `Soal No. ${question.nomor}`;

  let inner = '';
  let deskripsi = `Diagram visual ${question.materi || metadata.mataPelajaran} untuk soal nomor ${question.nomor}.`;

  if (/tabel|data|frekuensi|nilai|statistik/i.test(combined)) {
    deskripsi = `Tabel data ringkas materi ${question.materi || metadata.mataPelajaran} untuk soal nomor ${question.nomor}.`;
    inner = `
      <rect x="44" y="64" width="432" height="212" rx="8" fill="#f8fafc" stroke="#334155" stroke-width="2"/>
      <rect x="44" y="64" width="432" height="42" rx="8" fill="#1e3a8a"/>
      <line x1="168" y1="64" x2="168" y2="276" stroke="#cbd5e1" stroke-width="1.5"/>
      <line x1="322" y1="64" x2="322" y2="276" stroke="#cbd5e1" stroke-width="1.5"/>
      <line x1="44" y1="148" x2="476" y2="148" stroke="#cbd5e1" stroke-width="1.5"/>
      <line x1="44" y1="191" x2="476" y2="191" stroke="#cbd5e1" stroke-width="1.5"/>
      <line x1="44" y1="234" x2="476" y2="234" stroke="#cbd5e1" stroke-width="1.5"/>
      <text x="106" y="90" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#ffffff">Kategori</text>
      <text x="245" y="90" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#ffffff">Parameter / Nilai</text>
      <text x="399" y="90" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#ffffff">Keterangan</text>
      <text x="106" y="132" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" fill="#0f172a">Data A</text>
      <text x="245" y="132" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#1d4ed8">12</text>
      <text x="399" y="132" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" fill="#475569">Kondisi Awal</text>
      <text x="106" y="175" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" fill="#0f172a">Data B</text>
      <text x="245" y="175" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#1d4ed8">18</text>
      <text x="399" y="175" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" fill="#475569">Peningkatan</text>
      <text x="106" y="218" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" fill="#0f172a">Data C</text>
      <text x="245" y="218" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#1d4ed8">24</text>
      <text x="399" y="218" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" fill="#475569">Puncak</text>
      <text x="106" y="260" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" fill="#0f172a">Data D</text>
      <text x="245" y="260" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#1d4ed8">16</text>
      <text x="399" y="260" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" fill="#475569">Stabil</text>
    `;
  } else if (/grafik|kurva|fungsi|koordinat|eksponen|logaritma|persamaan|garis/i.test(combined)) {
    deskripsi = `Grafik koordinat Kartesius materi ${question.materi || metadata.mataPelajaran} untuk soal nomor ${question.nomor}.`;
    inner = `
      <line x1="70" y1="260" x2="465" y2="260" stroke="#0f172a" stroke-width="2"/>
      <line x1="90" y1="58" x2="90" y2="280" stroke="#0f172a" stroke-width="2"/>
      <line x1="90" y1="210" x2="455" y2="210" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="4 4"/>
      <line x1="90" y1="160" x2="455" y2="160" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="4 4"/>
      <line x1="90" y1="110" x2="455" y2="110" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="4 4"/>
      <path d="M 90 250 Q 220 225, 300 160 T 430 72" fill="none" stroke="#2563eb" stroke-width="3.5"/>
      <circle cx="180" cy="215" r="5" fill="#dc2626"/>
      <circle cx="300" cy="160" r="5" fill="#dc2626"/>
      <circle cx="400" cy="95" r="5" fill="#dc2626"/>
      <text x="468" y="264" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#0f172a">x</text>
      <text x="86" y="48" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#0f172a">y</text>
      <text x="180" y="236" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#334155">(x₁, y₁)</text>
      <text x="300" y="148" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#334155">(x₂, y₂)</text>
      <text x="400" y="84" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#334155">(x₃, y₃)</text>
    `;
  } else if (/segitiga|lingkaran|sudut|trigonometri|bangun|geometri|vektor|gaya|rangkaian/i.test(combined)) {
    deskripsi = `Skema geometri/vektor materi ${question.materi || metadata.mataPelajaran} untuk soal nomor ${question.nomor}.`;
    inner = `
      <polygon points="120,255 390,255 120,95" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2.5"/>
      <rect x="120" y="235" width="20" height="20" fill="none" stroke="#1d4ed8" stroke-width="2"/>
      <circle cx="120" cy="95" r="4" fill="#0f172a"/>
      <circle cx="120" cy="255" r="4" fill="#0f172a"/>
      <circle cx="390" cy="255" r="4" fill="#0f172a"/>
      <text x="104" y="92" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="bold" fill="#0f172a">A</text>
      <text x="102" y="268" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="bold" fill="#0f172a">B</text>
      <text x="398" y="268" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="bold" fill="#0f172a">C</text>
      <text x="255" y="276" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" fill="#334155">alas = 12 satuan</text>
      <text x="82" y="180" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" fill="#334155">t = 9</text>
      <text x="275" y="162" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#1d4ed8">θ</text>
    `;
  } else {
    inner = `
      <rect x="44" y="124" width="122" height="76" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>
      <rect x="199" y="124" width="122" height="76" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
      <rect x="354" y="124" width="122" height="76" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
      <line x1="166" y1="162" x2="195" y2="162" stroke="#334155" stroke-width="2.5"/>
      <polygon points="199,162 190,157 190,167" fill="#334155"/>
      <line x1="321" y1="162" x2="350" y2="162" stroke="#334155" stroke-width="2.5"/>
      <polygon points="354,162 345,157 345,167" fill="#334155"/>
      <text x="105" y="156" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#1e3a8a">1. Stimulus</text>
      <text x="105" y="176" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#334155">Data / Fakta</text>
      <text x="260" y="156" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#065f46">2. Proses</text>
      <text x="260" y="176" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#334155">Analisis Konsep</text>
      <text x="415" y="156" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#92400e">3. Simpulan</text>
      <text x="415" y="176" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#334155">Hasil Evaluasi</text>
    `;
  }

  const rawSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 320" width="520" height="320">
    <rect x="0" y="0" width="520" height="320" fill="#ffffff"/>
    <rect x="12" y="12" width="496" height="296" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <text x="28" y="38" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#0f172a">${escapeXmlText(noLabel)} · ${titleText}</text>
    ${inner}
  </svg>`;

  return {
    kodeSvg: sanitizeSvgMarkup(rawSvg),
    deskripsi,
  };
}

export function buildApiUrl(apiPath: string): string {
  const cleanPath = apiPath.replace(/^\/+/, '');
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    try {
      return new URL(cleanPath, document.baseURI).toString();
    } catch {
      // fallback to root-relative
    }
  }
  return `/${cleanPath}`;
}

export async function parseJsonApiResponse<T>(
  res: Response,
  fallbackError: string
): Promise<T> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const rawText = await res.text();
  const trimmed = rawText.trim();

  if (
    /^<!doctype\b/i.test(trimmed) ||
    /^<html\b/i.test(trimmed) ||
    (!contentType.includes('application/json') && trimmed.startsWith('<'))
  ) {
    throw new ApiHttpError(
      `Layanan API belum siap atau mengembalikan halaman HTML (HTTP ${res.status}). Silakan muat ulang halaman lalu coba kembali.`,
      res.status,
      true
    );
  }

  if (!trimmed) {
    if (!res.ok) {
      if (res.status === 405) {
        throw new ApiHttpError(
          `${fallbackError} Server tidak mendukung metode POST pada tautan ini (HTTP 405).`,
          405
        );
      }
      throw new ApiHttpError(`${fallbackError} (HTTP ${res.status})`, res.status);
    }
    throw new ApiHttpError(`${fallbackError} (respons server kosong).`, res.status);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new ApiHttpError(
      `${fallbackError} Respons server tidak berformat JSON valid (HTTP ${res.status}).`,
      res.status
    );
  }

  if (!res.ok) {
    const errObj = parsed as { error?: string; message?: string };
    throw new ApiHttpError(
      errObj?.error || errObj?.message || `${fallbackError} (HTTP ${res.status})`,
      res.status
    );
  }

  return parsed as T;
}

function isHtmlPayloadText(text: string, contentType: string): boolean {
  const trimmed = text.trim();
  return (
    /^<!doctype\b/i.test(trimmed) ||
    /^<html\b/i.test(trimmed) ||
    (!contentType.toLowerCase().includes('application/json') && trimmed.startsWith('<'))
  );
}

function isRetryableHttpStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

export async function postJsonApi<T>(
  apiPath: string,
  payload: unknown,
  fallbackError: string,
  options?: {
    maxAttempts?: number;
    retryOnQuota429?: boolean;
  }
): Promise<T> {
  const cleanPath = apiPath.replace(/^\/+/, '');
  const primaryUrl = buildApiUrl(cleanPath);
  const rootUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/${cleanPath}`
      : `/${cleanPath}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  const body = JSON.stringify(payload);

  const sendPost = (url: string) =>
    fetch(url, {
      method: 'POST',
      headers,
      body,
    });

  const maxAttempts = options?.maxAttempts ?? 5;
  const retryOnQuota429 = options?.retryOnQuota429 ?? true;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      let res = await sendPost(primaryUrl);
      const clone = res.clone();
      const ct = clone.headers.get('content-type') || '';
      const txt = await clone.text();

      if (isHtmlPayloadText(txt, ct)) {
        if (/Starting Server|warmup/i.test(txt)) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          res = await sendPost(primaryUrl);
        } else if (primaryUrl !== rootUrl) {
          res = await sendPost(rootUrl);
        }
      } else if ((res.status === 405 || res.status === 404) && primaryUrl !== rootUrl) {
        res = await sendPost(rootUrl);
      }

      const isQuotaLimitMsg = /Kuota API Gemini tercapai|RESOURCE_EXHAUSTED/i.test(txt);
      const shouldRetryStatus =
        !res.ok &&
        isRetryableHttpStatus(res.status) &&
        (retryOnQuota429 || (res.status !== 429 && !isQuotaLimitMsg));

      if (shouldRetryStatus && attempt < maxAttempts) {
        const delayMs = 1400 * attempt + Math.floor(Math.random() * 600);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }

      return await parseJsonApiResponse<T>(res, fallbackError);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : '';
      const isQuotaLimitErr = /Kuota API Gemini tercapai|RESOURCE_EXHAUSTED/i.test(msg);
      const isTransientMsg =
        (retryOnQuota429 || !isQuotaLimitErr) &&
        /lonjakan|429|503|502|504|temporarily|UNAVAILABLE|RESOURCE_EXHAUSTED|Failed to fetch|NetworkError|warmup|HTML|ETIMEDOUT/i.test(
          msg
        );
      if (isTransientMsg && attempt < maxAttempts) {
        const delayMs = 1400 * attempt + Math.floor(Math.random() * 600);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error(fallbackError);
}

export function indicatorRequiresImage(
  indikator?: string,
  rumusan?: string
): boolean {
  const combined = `${indikator || ''} ${rumusan || ''}`;
  return /\b(gambar|diagram|grafik|tabel|peta|skema|rangkaian|ilustrasi|kurva|bagan|perhatikan gambar)\b/i.test(
    combined
  );
}

function parseAiOptionsToOpsiPg(
  opsi: string[],
  fallbackOpsi: QuestionItem['opsiPg'],
  useOptionE: boolean
): QuestionItem['opsiPg'] {
  const result: QuestionItem['opsiPg'] = {
    A: fallbackOpsi.A || '',
    B: fallbackOpsi.B || '',
    C: fallbackOpsi.C || '',
    D: fallbackOpsi.D || '',
    E: fallbackOpsi.E || '',
  };

  const keys: ('A' | 'B' | 'C' | 'D' | 'E')[] = ['A', 'B', 'C', 'D', 'E'];
  opsi.forEach((rawOpt, idx) => {
    const trimmed = convertAsciiMathToUnicode(String(rawOpt || '').trim());
    if (!trimmed) return;
    const explicitMatch = trimmed.match(/^([A-E])\s*[.):-]\s*([\s\S]+)$/i);
    if (explicitMatch) {
      const k = explicitMatch[1].toUpperCase() as 'A' | 'B' | 'C' | 'D' | 'E';
      result[k] = explicitMatch[2].trim();
    } else if (keys[idx]) {
      result[keys[idx]] = trimmed;
    }
  });

  if (!useOptionE) {
    result.E = '';
  }
  return result;
}

function extractPgKeyLetter(kunciRaw: string): 'A' | 'B' | 'C' | 'D' | 'E' {
  const m = String(kunciRaw || '')
    .trim()
    .toUpperCase()
    .match(/\b([A-E])\b/);
  return (m?.[1] as 'A' | 'B' | 'C' | 'D' | 'E') || 'A';
}

export async function callGeminiImageEndpoint(params: {
  deskripsi_gambar: string;
  soal?: string;
  mataPelajaran?: string;
  indikator?: string;
  variationHint?: string;
}): Promise<string> {
  const data = await postJsonApi<{ imageUrl?: string }>(
    '/api/gemini/generate-image',
    params,
    'Gagal membuat gambar dengan Gemini.',
    { maxAttempts: 1, retryOnQuota429: false }
  );
  if (!data?.imageUrl) {
    throw new Error('Server tidak mengembalikan URL gambar.');
  }
  return data.imageUrl;
}

export async function generateAiQuestionWithVisual(
  question: QuestionItem,
  metadata: ExamMetadata,
  options?: {
    forceImage?: boolean;
    preferredVisualType?: 'ai' | 'svg';
  }
): Promise<{
  patch: Partial<QuestionItem>;
  aiResponse: GeneratedQuestionAiResponse;
}> {
  let data: GeneratedQuestionAiResponse & { error?: string };
  try {
    data = await postJsonApi<GeneratedQuestionAiResponse & { error?: string }>(
      '/api/gemini/generate-question',
      {
        mataPelajaran: metadata.mataPelajaran,
        kelas: metadata.kelas,
        fase: metadata.fase,
        materi: question.materi,
        namaBab: question.namaBab,
        tujuanPembelajaran: question.tujuanPembelajaran,
        indikator: question.indikator,
        levelKognitif: question.levelKognitif,
        tingkatanSoal: question.tingkatanSoal,
        type: question.type,
        useOptionE: question.useOptionE,
        forceImage: Boolean(options?.forceImage),
        preferredVisualType: options?.preferredVisualType,
      },
      'Gagal membuat soal otomatis dengan Gemini.'
    );
  } catch (err) {
    if (!isBackendUnavailableError(err)) {
      throw err;
    }
    const tp =
      question.tujuanPembelajaran ||
      generateDefaultTujuanPembelajaran(question, metadata);
    const localDraft = generateSmartDraftContentForQuestion(
      { ...question, isAutoDraft: true },
      metadata,
      tp,
      true,
      true,
      Math.max(0, (question.nomor || 1) - 1)
    );
    const wantsVisual =
      Boolean(options?.forceImage) ||
      Boolean(question.butuhGambar) ||
      indicatorRequiresImage(localDraft.indikator, localDraft.rumusanSoal);
    const svgResult = wantsVisual ? buildLocalSvgDiagram(localDraft, metadata) : null;
    const localPatch: Partial<QuestionItem> = {
      kdCp: localDraft.kdCp,
      tujuanPembelajaran: localDraft.tujuanPembelajaran,
      indikator: localDraft.indikator,
      rumusanSoal: localDraft.rumusanSoal,
      opsiPg: localDraft.opsiPg,
      useOptionE: localDraft.useOptionE,
      kunciPg: localDraft.kunciPg,
      kunciSingkat: localDraft.kunciSingkat,
      kunciEsai: localDraft.kunciEsai,
      pasanganMenjodohkan: localDraft.pasanganMenjodohkan,
      pembahasan: localDraft.pembahasan,
      isAutoDraft: false,
      ...(svgResult
        ? {
            butuhGambar: true,
            jenisGambar: 'svg',
            deskripsiGambar: svgResult.deskripsi,
            kodeSvg: svgResult.kodeSvg,
            gambarUrl: svgStringToDataUrl(svgResult.kodeSvg),
            gambarPosisi: question.gambarPosisi || 'atas',
            gambarKeterangan: `Diagram/Skema soal nomor ${question.nomor}`,
          }
        : {}),
    };
    return {
      patch: localPatch,
      aiResponse: {
        soal: localDraft.rumusanSoal,
        butuh_gambar: Boolean(svgResult),
        jenis_gambar: 'svg',
        deskripsi_gambar: svgResult?.deskripsi || '',
        kode_svg: svgResult?.kodeSvg || '',
        opsi:
          localDraft.type === 'PG'
            ? [
                `A. ${localDraft.opsiPg.A}`,
                `B. ${localDraft.opsiPg.B}`,
                `C. ${localDraft.opsiPg.C}`,
                `D. ${localDraft.opsiPg.D}`,
                `E. ${localDraft.opsiPg.E}`,
              ]
            : [],
        kunci:
          localDraft.type === 'PG'
            ? localDraft.kunciPg
            : localDraft.type === 'JAWABAN_SINGKAT'
            ? localDraft.kunciSingkat
            : localDraft.kunciEsai,
        pembahasan: localDraft.pembahasan,
      },
    };
  }

  const cleanSoal = convertAsciiMathToUnicode(data.soal || '') || question.rumusanSoal;
  const cleanKunci = convertAsciiMathToUnicode(data.kunci || '');
  const cleanPembahasan = convertAsciiMathToUnicode(data.pembahasan || '');

  const patch: Partial<QuestionItem> = {
    rumusanSoal: cleanSoal,
    butuhGambar: Boolean(data.butuh_gambar),
    jenisGambar: data.jenis_gambar === 'svg' ? 'svg' : 'ai',
    deskripsiGambar: data.deskripsi_gambar || '',
    isAutoDraft: false,
    ...(cleanPembahasan ? { pembahasan: cleanPembahasan } : {}),
  };

  if (question.type === 'PG' && Array.isArray(data.opsi) && data.opsi.length > 0) {
    patch.opsiPg = parseAiOptionsToOpsiPg(
      data.opsi,
      question.opsiPg,
      question.useOptionE
    );
    patch.kunciPg = extractPgKeyLetter(cleanKunci);
  } else if (question.type === 'JAWABAN_SINGKAT' && cleanKunci) {
    patch.kunciSingkat = cleanKunci;
  } else if (question.type === 'ESAY' && cleanKunci) {
    patch.kunciEsai = cleanKunci;
  }

  if (data.butuh_gambar) {
    patch.gambarPosisi = 'atas';
    if (data.jenis_gambar === 'svg' && data.kode_svg) {
      const cleanSvg = sanitizeSvgMarkup(data.kode_svg);
      patch.kodeSvg = cleanSvg;
      patch.gambarUrl = svgStringToDataUrl(cleanSvg);
      patch.gambarKeterangan =
        data.deskripsi_gambar || `Diagram/Grafik soal nomor ${question.nomor}`;
    } else if (data.jenis_gambar === 'ai') {
      const desc =
        data.deskripsi_gambar ||
        `Ilustrasi buku pelajaran untuk soal ${metadata.mataPelajaran}: ${cleanSoal}`;
      try {
        const imageUrl = await callGeminiImageEndpoint({
          deskripsi_gambar: desc,
          soal: cleanSoal,
          mataPelajaran: metadata.mataPelajaran,
          indikator: question.indikator,
        });
        patch.kodeSvg = '';
        patch.gambarUrl = imageUrl;
        patch.gambarKeterangan = `Ilustrasi stimulus soal nomor ${question.nomor}`;
      } catch {
        // Jika model gambar raster terkena batas kuota/lonjakan, fallback otomatis ke diagram vektor SVG Gemini
        const svgPlan = await postJsonApi<{
          deskripsi_gambar?: string;
          kode_svg?: string;
        }>(
          '/api/gemini/regenerate-visual',
          {
            mataPelajaran: metadata.mataPelajaran,
            materi: question.materi,
            indikator: question.indikator,
            soal: cleanSoal,
            kunci: cleanKunci,
            jenis_gambar: 'svg',
            deskripsi_gambar: desc,
          },
          'Gagal membuat diagram SVG stimulus soal.'
        );
        if (svgPlan.kode_svg) {
          const cleanSvg = sanitizeSvgMarkup(convertAsciiMathToUnicode(svgPlan.kode_svg));
          if (cleanSvg) {
            patch.jenisGambar = 'svg';
            patch.kodeSvg = cleanSvg;
            patch.gambarUrl = svgStringToDataUrl(cleanSvg);
            patch.gambarKeterangan =
              convertAsciiMathToUnicode(svgPlan.deskripsi_gambar || '') ||
              `Diagram stimulus soal nomor ${question.nomor}`;
          }
        }
      }
    }
  } else {
    patch.butuhGambar = false;
    patch.kodeSvg = '';
    patch.gambarUrl = '';
    patch.gambarKeterangan = '';
  }

  return { patch, aiResponse: data };
}

export async function regenerateQuestionImage(
  question: QuestionItem,
  metadata: ExamMetadata
): Promise<Partial<QuestionItem>> {
  try {
    return await regenerateQuestionImageFromServer(question, metadata);
  } catch (err) {
    if (!isBackendUnavailableError(err)) {
      throw err;
    }
    const localSvg = buildLocalSvgDiagram(question, metadata);
    return {
      butuhGambar: true,
      jenisGambar: 'svg',
      deskripsiGambar: localSvg.deskripsi,
      kodeSvg: localSvg.kodeSvg,
      gambarUrl: svgStringToDataUrl(localSvg.kodeSvg),
      gambarPosisi: question.gambarPosisi || 'atas',
      gambarKeterangan:
        question.gambarKeterangan || `Diagram/Skema soal nomor ${question.nomor}`,
    };
  }
}

async function regenerateQuestionImageFromServer(
  question: QuestionItem,
  metadata: ExamMetadata
): Promise<Partial<QuestionItem>> {
  const isCurrentlySvg =
    question.jenisGambar === 'svg' ||
    (Boolean(question.kodeSvg) && question.jenisGambar !== 'ai');

  // Jika SVG, minta model menyusun ulang SVG yang akurat & konsisten dengan soal & kunci
  if (isCurrentlySvg) {
    const planData = await postJsonApi<{
      jenis_gambar?: string;
      deskripsi_gambar?: string;
      kode_svg?: string;
    }>(
      '/api/gemini/regenerate-visual',
      {
        mataPelajaran: metadata.mataPelajaran,
        materi: question.materi,
        indikator: question.indikator,
        soal: question.rumusanSoal,
        kunci:
          question.type === 'PG'
            ? `${question.kunciPg}. ${question.opsiPg[question.kunciPg]}`
            : question.kunciSingkat || question.kunciEsai,
        jenis_gambar: 'svg',
        deskripsi_gambar: question.deskripsiGambar,
      },
      'Gagal membuat ulang diagram SVG.'
    );
    if (planData.kode_svg) {
      const cleanSvg = sanitizeSvgMarkup(convertAsciiMathToUnicode(planData.kode_svg));
      return {
        butuhGambar: true,
        jenisGambar: 'svg',
        deskripsiGambar:
          convertAsciiMathToUnicode(planData.deskripsi_gambar || '') ||
          question.deskripsiGambar,
        kodeSvg: cleanSvg,
        gambarUrl: svgStringToDataUrl(cleanSvg),
        gambarPosisi: question.gambarPosisi || 'atas',
        gambarKeterangan:
          question.gambarKeterangan || `Diagram/Grafik soal nomor ${question.nomor}`,
      };
    }
  }

  // Jika AI sudah punya deskripsiGambar, coba panggil generator gambar raster lalu fallback otomatis ke diagram SVG bila kuota gambar penuh
  if (question.jenisGambar === 'ai' && question.deskripsiGambar?.trim()) {
    try {
      const imageUrl = await callGeminiImageEndpoint({
        deskripsi_gambar: question.deskripsiGambar,
        soal: question.rumusanSoal,
        mataPelajaran: metadata.mataPelajaran,
        indikator: question.indikator,
        variationHint: `Buat versi visual baru yang lebih rapi dan jelas (${Date.now() % 1000}).`,
      });
      return {
        butuhGambar: true,
        jenisGambar: 'ai',
        kodeSvg: '',
        gambarUrl: imageUrl,
        gambarPosisi: question.gambarPosisi || 'atas',
        gambarKeterangan:
          question.gambarKeterangan || `Ilustrasi stimulus soal nomor ${question.nomor}`,
      };
    } catch {
      // Lanjut ke generator SVG terstruktur di bawah agar visual tetap tersedia
    }
  }

  // Rencanakan visual (prioritaskan SVG vektor agar cepat, tajam, dan tidak terkendala kuota gambar raster)
  const planData = await postJsonApi<{
    jenis_gambar?: string;
    deskripsi_gambar?: string;
    kode_svg?: string;
  }>(
    '/api/gemini/regenerate-visual',
    {
      mataPelajaran: metadata.mataPelajaran,
      materi: question.materi,
      indikator: question.indikator,
      soal: question.rumusanSoal,
      kunci:
        question.type === 'PG'
          ? `${question.kunciPg}. ${question.opsiPg[question.kunciPg]}`
          : question.kunciSingkat || question.kunciEsai,
      ...(question.jenisGambar === 'ai' && question.deskripsiGambar?.trim()
        ? { jenis_gambar: 'svg', deskripsi_gambar: question.deskripsiGambar }
        : {}),
    },
    'Gagal merencanakan gambar soal.'
  );

  if (planData.kode_svg) {
    const cleanSvg = sanitizeSvgMarkup(convertAsciiMathToUnicode(planData.kode_svg));
    if (cleanSvg) {
      return {
        butuhGambar: true,
        jenisGambar: 'svg',
        deskripsiGambar: convertAsciiMathToUnicode(planData.deskripsi_gambar || ''),
        kodeSvg: cleanSvg,
        gambarUrl: svgStringToDataUrl(cleanSvg),
        gambarPosisi: question.gambarPosisi || 'atas',
        gambarKeterangan:
          question.gambarKeterangan || `Diagram/Grafik soal nomor ${question.nomor}`,
      };
    }
  }

  const desc =
    convertAsciiMathToUnicode(planData.deskripsi_gambar || '') ||
    `Ilustrasi buku pelajaran untuk soal ${metadata.mataPelajaran}: ${question.rumusanSoal}`;
  try {
    const imageUrl = await callGeminiImageEndpoint({
      deskripsi_gambar: desc,
      soal: question.rumusanSoal,
      mataPelajaran: metadata.mataPelajaran,
      indikator: question.indikator,
    });

    return {
      butuhGambar: true,
      jenisGambar: 'ai',
      deskripsiGambar: desc,
      kodeSvg: '',
      gambarUrl: imageUrl,
      gambarPosisi: question.gambarPosisi || 'atas',
      gambarKeterangan:
        question.gambarKeterangan || `Ilustrasi stimulus soal nomor ${question.nomor}`,
    };
  } catch {
    const svgFallback = await postJsonApi<{
      deskripsi_gambar?: string;
      kode_svg?: string;
    }>(
      '/api/gemini/regenerate-visual',
      {
        mataPelajaran: metadata.mataPelajaran,
        materi: question.materi,
        indikator: question.indikator,
        soal: question.rumusanSoal,
        kunci:
          question.type === 'PG'
            ? `${question.kunciPg}. ${question.opsiPg[question.kunciPg]}`
            : question.kunciSingkat || question.kunciEsai,
        jenis_gambar: 'svg',
        deskripsi_gambar: desc,
      },
      'Gagal membuat diagram SVG alternatif.'
    );
    const cleanSvg = sanitizeSvgMarkup(
      convertAsciiMathToUnicode(svgFallback.kode_svg || '')
    );
    if (!cleanSvg) {
      throw new Error('Gagal membuat visual soal otomatis. Silakan coba ulang atau upload gambar mandiri.');
    }
    return {
      butuhGambar: true,
      jenisGambar: 'svg',
      deskripsiGambar:
        convertAsciiMathToUnicode(svgFallback.deskripsi_gambar || '') || desc,
      kodeSvg: cleanSvg,
      gambarUrl: svgStringToDataUrl(cleanSvg),
      gambarPosisi: question.gambarPosisi || 'atas',
      gambarKeterangan:
        question.gambarKeterangan || `Diagram/Skema soal nomor ${question.nomor}`,
    };
  }
}

interface AnalyzeGenerateApiItem {
  nomor: number;
  indikator: string;
  rumusanSoal: string;
  opsi?: string[];
  kunciPg?: string;
  kunciSingkat?: string;
  pasanganMenjodohkan?: { premise: string; match: string }[];
  kunciEsai?: string;
  pembahasan: string;
  butuhGambar?: boolean;
  jenisGambar?: 'ai' | 'svg';
  deskripsiGambar?: string;
  kodeSvg?: string;
}

async function runWithConcurrency<T>(
  tasks: Array<() => Promise<T>>,
  concurrency: number
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < tasks.length) {
      const current = nextIndex++;
      results[current] = await tasks[current]();
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, tasks.length) },
    (_, workerIdx) => async () => {
      if (workerIdx > 0) {
        await new Promise((resolve) => setTimeout(resolve, workerIdx * 180));
      }
      await worker();
    }
  );
  await Promise.all(workers.map((fn) => fn()));
  return results;
}

export async function analyzeAndGenerateExamPackage(
  metadata: ExamMetadata,
  syncedQuestions: QuestionItem[],
  onProgress?: (completed: number, total: number) => void
): Promise<{
  questions: QuestionItem[];
  analysisSummary: ExamAnalysisSummary;
}> {
  const babList = metadata.babMateriList || [];
  const total = syncedQuestions.length;
  const CHUNK_SIZE = 7;
  const CHUNK_CONCURRENCY = 1;
  const itemMap = new Map<number, AnalyzeGenerateApiItem>();

  let overview = '';
  let perBabNotes: ExamAnalysisSummary['perBabNotes'] = [];
  let completedCount = 0;

  const chunks: { start: number; items: QuestionItem[] }[] = [];
  for (let start = 0; start < total; start += CHUNK_SIZE) {
    chunks.push({
      start,
      items: syncedQuestions.slice(start, start + CHUNK_SIZE),
    });
  }

  const chunkTasks = chunks.map(({ start, items: chunk }) => async () => {
    const questionSlots = chunk.map((q) => {
      const matchedBab = babList.find(
        (b) => b.id === q.babId || b.namaBab === q.namaBab
      );
      return {
        nomor: q.nomor,
        type: q.type,
        babId: matchedBab?.id || q.babId || '',
        namaBab: matchedBab?.namaBab || q.namaBab || q.materi,
        lingkupMateri: matchedBab?.lingkupMateri || q.materi,
        tujuanPembelajaran: q.tujuanPembelajaran || '',
        levelKognitif: q.levelKognitif,
        tingkatanSoal: q.tingkatanSoal,
        bobot: q.bobot,
        useOptionE: q.type === 'PG' ? true : q.useOptionE,
      };
    });

    const referencedBabIds = new Set(questionSlots.map((s) => s.babId));
    const relevantBabs =
      start === 0
        ? babList
        : babList.filter(
            (b) => referencedBabIds.has(b.id) || questionSlots.some((s) => s.namaBab === b.namaBab)
          );

    const data = await postJsonApi<{
      overview?: string;
      perBabNotes?: ExamAnalysisSummary['perBabNotes'];
      items?: AnalyzeGenerateApiItem[];
    }>(
      '/api/gemini/analyze-and-generate',
      {
        mataPelajaran: metadata.mataPelajaran,
        kelas: metadata.kelas,
        fase: metadata.fase,
        kurikulum: metadata.kurikulum,
        babMateriList: (relevantBabs.length > 0 ? relevantBabs : babList).map((b) => ({
          id: b.id,
          namaBab: b.namaBab,
          lingkupMateri: b.lingkupMateri,
          tpMode: b.tpMode || 'otomatis',
          tujuanPembelajaranList: b.tujuanPembelajaranList || [],
          jumlahSoal: b.jumlahSoal,
        })),
        questionSlots,
        includeOverview: start === 0,
      },
      'Gagal menganalisis Bab, Lingkup Materi & TP melalui Gemini.'
    );

    if (start === 0) {
      overview = convertAsciiMathToUnicode(String(data.overview || '').trim());
      if (Array.isArray(data.perBabNotes)) {
        perBabNotes = data.perBabNotes.map((n: ExamAnalysisSummary['perBabNotes'][number]) => ({
          babId: String(n.babId || ''),
          namaBab: convertAsciiMathToUnicode(String(n.namaBab || '')),
          lingkupMateri: convertAsciiMathToUnicode(String(n.lingkupMateri || '')),
          fokusKompetensi: convertAsciiMathToUnicode(String(n.fokusKompetensi || '')),
          cakupanKognitif: convertAsciiMathToUnicode(String(n.cakupanKognitif || '')),
          jumlahSoal: Number(n.jumlahSoal) || 0,
        }));
      }
    }

    if (Array.isArray(data.items)) {
      for (const item of data.items as AnalyzeGenerateApiItem[]) {
        if (item && Number(item.nomor)) {
          itemMap.set(Number(item.nomor), item);
        }
      }
    }

    completedCount += chunk.length;
    if (onProgress) {
      onProgress(Math.min(total, completedCount), total);
    }
  });

  try {
    await runWithConcurrency(chunkTasks, CHUNK_CONCURRENCY);
  } catch (err) {
    if (!isBackendUnavailableError(err)) {
      throw err;
    }
    const localQuestions = syncedQuestions.map((q, idx) => {
      const tp =
        q.tujuanPembelajaran || generateDefaultTujuanPembelajaran(q, metadata);
      const draft = generateSmartDraftContentForQuestion(
        { ...q, isAutoDraft: true },
        metadata,
        tp,
        true,
        true,
        idx
      );
      if (indicatorRequiresImage(draft.indikator, draft.rumusanSoal) || draft.butuhGambar) {
        const localSvg = buildLocalSvgDiagram(draft, metadata);
        return {
          ...draft,
          isAutoDraft: false,
          butuhGambar: true,
          jenisGambar: 'svg' as const,
          deskripsiGambar: localSvg.deskripsi,
          kodeSvg: localSvg.kodeSvg,
          gambarUrl: svgStringToDataUrl(localSvg.kodeSvg),
          gambarPosisi: draft.gambarPosisi || ('atas' as const),
          gambarKeterangan: `Diagram/Skema soal nomor ${draft.nomor}`,
        };
      }
      return { ...draft, isAutoDraft: false };
    });
    if (onProgress) {
      onProgress(total, total);
    }
    return {
      questions: localQuestions,
      analysisSummary: buildLocalAnalysisSummary(metadata, localQuestions),
    };
  }

  let updatedQuestions = syncedQuestions.map((q, idx) => {
    const generated = itemMap.get(q.nomor);
    if (!generated || !String(generated.rumusanSoal || '').trim()) {
      const tp =
        q.tujuanPembelajaran || generateDefaultTujuanPembelajaran(q, metadata);
      const draft = generateSmartDraftContentForQuestion(
        { ...q, isAutoDraft: true },
        metadata,
        tp,
        true,
        true,
        idx
      );
      if (indicatorRequiresImage(draft.indikator, draft.rumusanSoal) || draft.butuhGambar) {
        const localSvg = buildLocalSvgDiagram(draft, metadata);
        return {
          ...draft,
          isAutoDraft: false,
          butuhGambar: true,
          jenisGambar: 'svg' as const,
          deskripsiGambar: localSvg.deskripsi,
          kodeSvg: localSvg.kodeSvg,
          gambarUrl: svgStringToDataUrl(localSvg.kodeSvg),
          gambarPosisi: draft.gambarPosisi || ('atas' as const),
          gambarKeterangan: `Diagram/Skema soal nomor ${draft.nomor}`,
        };
      }
      return { ...draft, isAutoDraft: false };
    }

    const cleanIndikator =
      convertAsciiMathToUnicode(generated.indikator || '').trim() || q.indikator;
    const cleanRumusan =
      convertAsciiMathToUnicode(generated.rumusanSoal || '').trim() || q.rumusanSoal;
    const cleanPembahasan =
      convertAsciiMathToUnicode(generated.pembahasan || '').trim() || q.pembahasan;

    const nextQ: QuestionItem = {
      ...q,
      indikator: cleanIndikator,
      rumusanSoal: cleanRumusan,
      pembahasan: cleanPembahasan,
      isAutoDraft: false,
    };

    if (q.type === 'PG' && Array.isArray(generated.opsi) && generated.opsi.length > 0) {
      nextQ.useOptionE = true;
      nextQ.opsiPg = parseAiOptionsToOpsiPg(generated.opsi, q.opsiPg, true);
      nextQ.kunciPg = extractPgKeyLetter(generated.kunciPg || q.kunciPg);
    } else if (q.type === 'JAWABAN_SINGKAT' && generated.kunciSingkat?.trim()) {
      nextQ.kunciSingkat = convertAsciiMathToUnicode(generated.kunciSingkat.trim());
    } else if (
      q.type === 'MENJODOHKAN' &&
      Array.isArray(generated.pasanganMenjodohkan) &&
      generated.pasanganMenjodohkan.length > 0
    ) {
      nextQ.pasanganMenjodohkan = generated.pasanganMenjodohkan.map((p, idx) => ({
        id: `${q.id}_ai_p${idx + 1}`,
        premise: convertAsciiMathToUnicode(String(p.premise || '').trim()),
        match: convertAsciiMathToUnicode(String(p.match || '').trim()),
      }));
    } else if (q.type === 'ESAY' && generated.kunciEsai?.trim()) {
      nextQ.kunciEsai = convertAsciiMathToUnicode(generated.kunciEsai.trim());
    }

    if (generated.butuhGambar || indicatorRequiresImage(cleanIndikator, cleanRumusan)) {
      nextQ.butuhGambar = true;
      nextQ.jenisGambar = generated.jenisGambar === 'svg' ? 'svg' : 'ai';
      nextQ.deskripsiGambar = convertAsciiMathToUnicode(generated.deskripsiGambar || '');
      nextQ.gambarPosisi = nextQ.gambarPosisi || 'atas';
    }

    return nextQ;
  });

  // Render seluruh visual yang diminta soal (SVG tabel/grafik/skema & gambar AI) secara paralel
  const visualTargets = updatedQuestions.filter(
    (q) => q.butuhGambar && !q.gambarUrl && !q.kodeSvg
  );
  if (visualTargets.length > 0) {
    const visualPatches = new Map<string, Partial<QuestionItem>>();
    await runWithConcurrency(
      visualTargets.slice(0, 8).map((q) => async () => {
        try {
          const patch = await regenerateQuestionImage(q, metadata);
          visualPatches.set(q.id, patch);
        } catch {
          // Abaikan error visual individual agar paket soal teks tetap tersimpan; guru bisa buat ulang atau upload manual
        }
      }),
      1
    );
    if (visualPatches.size > 0) {
      updatedQuestions = updatedQuestions.map((q) => {
        const patch = visualPatches.get(q.id);
        return patch ? { ...q, ...patch } : q;
      });
    }
  }

  if (perBabNotes.length === 0) {
    perBabNotes = babList.map((b, idx) => {
      const babQs = updatedQuestions.filter((q) => q.babId === b.id || q.namaBab === b.namaBab);
      const levels = Array.from(new Set(babQs.map((q) => q.levelKognitif))).sort();
      return {
        babId: b.id,
        namaBab: b.namaBab || `Bab ${idx + 1}`,
        lingkupMateri: b.lingkupMateri || '-',
        fokusKompetensi: (b.tujuanPembelajaranList || []).slice(0, 2).join('; ') || b.lingkupMateri || '-',
        cakupanKognitif: levels.length > 0 ? levels.join(', ') : 'C1–C6',
        jumlahSoal: babQs.length,
      };
    });
  }

  return {
    questions: updatedQuestions,
    analysisSummary: {
      analyzedAt: new Date().toISOString(),
      mode: 'ai',
      overview:
        overview ||
        `Analisis AI selesai untuk ${babList.length} Bab/Lingkup Materi & TP: ${updatedQuestions.length} indikator kisi-kisi, kartu soal, dan butir soal telah disusun.`,
      perBabNotes,
    },
  };
}
