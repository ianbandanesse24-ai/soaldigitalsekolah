import {
  ExamAnalysisSummary,
  ExamMetadata,
  GeneratedQuestionAiResponse,
  QuestionItem,
} from '../types/exam';
import {
  sanitizeSvgMarkup,
  svgStringToDataUrl,
} from './imageHelpers';
import { convertAsciiMathToUnicode } from './mathSymbols';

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
    throw new Error(
      `Layanan API belum siap atau mengembalikan halaman HTML (HTTP ${res.status}). Silakan muat ulang halaman lalu coba kembali.`
    );
  }

  if (!trimmed) {
    if (!res.ok) {
      throw new Error(`${fallbackError} (HTTP ${res.status})`);
    }
    throw new Error(`${fallbackError} (respons server kosong).`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error(
      `${fallbackError} Respons server tidak berformat JSON valid (HTTP ${res.status}).`
    );
  }

  if (!res.ok) {
    const errObj = parsed as { error?: string; message?: string };
    throw new Error(
      errObj?.error || errObj?.message || `${fallbackError} (HTTP ${res.status})`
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
  const data = await postJsonApi<GeneratedQuestionAiResponse & { error?: string }>(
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

  await runWithConcurrency(chunkTasks, CHUNK_CONCURRENCY);

  let updatedQuestions = syncedQuestions.map((q) => {
    const generated = itemMap.get(q.nomor);
    if (!generated) return q;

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
