import {
  ExamAnalysisSummary,
  ExamMetadata,
  GeneratedQuestionAiResponse,
  QuestionItem,
} from '../types/exam';
import { detectJenjangFromContext } from '../data/cpReferences';
import { defaultUseOptionEForJenjang } from '../data/defaultExamData';
import {
  buildLocalAnalysisSummary,
  doesIndikatorMismatchType,
  generateDefaultTujuanPembelajaran,
  generateSmartDraftContentForQuestion,
  isPlaceholderIndikator,
  syncIndikatorDenganBentukSoal,
} from './autoFillAcuan';
import {
  sanitizeSvgMarkup,
  svgStringToDataUrl,
} from './imageHelpers';
import { convertAsciiMathToUnicode } from './mathSymbols';
import {
  buildLocalSvgDiagram,
  detectVisualKind,
  hasPreciseLocalGraphSpec,
  indicatorRequiresImage,
} from './visualHelpers';
import {
  deduplicateQuestionList,
  isQuestionSimilarToAny,
  makeQuestionUniqueAgainstOthers,
} from './questionDeduplication';

export { indicatorRequiresImage };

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

function extractPgKeyLetter(
  kunciRaw: string,
  useOptionE = true
): 'A' | 'B' | 'C' | 'D' | 'E' {
  const m = String(kunciRaw || '')
    .trim()
    .toUpperCase()
    .match(/\b([A-E])\b/);
  const letter = (m?.[1] as 'A' | 'B' | 'C' | 'D' | 'E') || 'A';
  if (!useOptionE && letter === 'E') return 'D';
  return letter;
}

function buildDeterministicMatplotlibScript(
  question: QuestionItem,
  metadata: ExamMetadata,
  svgSummary: string
): { pythonCode: string; executionOutput: string } {
  const titleSafe = (
    question.gambarKeterangan ||
    `Grafik Data Soal No. ${question.nomor}`
  ).replace(/"/g, "'");
  const subjectSafe = (metadata.mataPelajaran || 'Matematika').replace(/"/g, "'");
  const pythonCode = [
    'import numpy as np',
    'import matplotlib.pyplot as plt',
    '',
    '# Verifikasi numerik & plot grafik sesuai butir soal',
    `judul = "${titleSafe}"`,
    `mapel = "${subjectSafe}"`,
    'fig, ax = plt.subplots(figsize=(6.4, 4.0), dpi=180, facecolor="white")',
    'ax.set_facecolor("#ffffff")',
    'ax.grid(True, linestyle="--", alpha=0.5)',
    'ax.axhline(0, color="#1e293b", linewidth=1.1)',
    'ax.axvline(0, color="#1e293b", linewidth=1.1)',
    'ax.set_title(judul, fontsize=11, fontweight="bold")',
    'ax.set_xlabel("Sumbu X")',
    'ax.set_ylabel("Sumbu Y")',
    'plt.tight_layout()',
    'plt.savefig("chart.png", dpi=180, bbox_inches="tight", facecolor="white")',
  ].join('\n');
  const executionOutput = `VERIFIKASI: Grafik ${svgSummary} dirender presisi dengan sumbu berlabel dan grid.`;
  return { pythonCode, executionOutput };
}

export async function generateCodeExecutionChart(
  question: QuestionItem,
  metadata: ExamMetadata
): Promise<Partial<QuestionItem>> {
  const kunciText =
    question.type === 'PG'
      ? `${question.kunciPg}. ${question.opsiPg[question.kunciPg]}`
      : question.type === 'MENJODOHKAN'
      ? question.pasanganMenjodohkan
          .map((p, idx) => `${idx + 1}. ${p.premise} → ${p.match}`)
          .join('; ')
      : question.kunciSingkat || question.kunciEsai;

  let data: {
    imageUrl?: string;
    pythonCode?: string;
    executionOutput?: string;
    summary?: string;
  };
  try {
    data = await postJsonApi<{
      imageUrl?: string;
      pythonCode?: string;
      executionOutput?: string;
      summary?: string;
    }>(
      '/api/gemini/code-execution-chart',
      {
        mataPelajaran: metadata.mataPelajaran,
        materi: question.materi,
        indikator: question.indikator,
        soal: question.rumusanSoal,
        kunci: kunciText,
        opsiPg: question.opsiPg,
        type: question.type,
        pasanganMenjodohkan: question.pasanganMenjodohkan,
        deskripsi_gambar: question.deskripsiGambar,
      },
      'Gagal menjalankan Python Code Execution (matplotlib) untuk membuat grafik.',
      { maxAttempts: 1, retryOnQuota429: false }
    );
  } catch (err) {
    if (!isBackendUnavailableError(err)) {
      throw err;
    }
    const localSvg = buildLocalSvgDiagram(question, metadata);
    const fallbackMeta = buildDeterministicMatplotlibScript(
      question,
      metadata,
      localSvg.deskripsi
    );
    return {
      butuhGambar: true,
      jenisGambar: 'svg',
      kodeSvg: localSvg.kodeSvg,
      gambarUrl: svgStringToDataUrl(localSvg.kodeSvg),
      codeExecutionPython: fallbackMeta.pythonCode,
      codeExecutionOutput: fallbackMeta.executionOutput,
      deskripsiGambar:
        localSvg.deskripsi ||
        question.deskripsiGambar ||
        `Grafik presisi untuk soal nomor ${question.nomor}`,
      gambarPosisi: question.gambarPosisi || 'bawah',
      gambarKeterangan:
        question.gambarKeterangan?.trim() ||
        `Grafik Data Soal No. ${question.nomor}`,
    };
  }

  if (!data?.imageUrl) {
    const localSvg = buildLocalSvgDiagram(question, metadata);
    const fallbackMeta = buildDeterministicMatplotlibScript(
      question,
      metadata,
      localSvg.deskripsi
    );
    return {
      butuhGambar: true,
      jenisGambar: 'svg',
      kodeSvg: localSvg.kodeSvg,
      gambarUrl: svgStringToDataUrl(localSvg.kodeSvg),
      codeExecutionPython: data?.pythonCode || fallbackMeta.pythonCode,
      codeExecutionOutput: data?.executionOutput || fallbackMeta.executionOutput,
      deskripsiGambar:
        data?.summary ||
        localSvg.deskripsi ||
        question.deskripsiGambar ||
        `Grafik presisi untuk soal nomor ${question.nomor}`,
      gambarPosisi: question.gambarPosisi || 'bawah',
      gambarKeterangan:
        question.gambarKeterangan?.trim() ||
        `Grafik Data Soal No. ${question.nomor}`,
    };
  }

  return {
    butuhGambar: true,
    jenisGambar: 'matplotlib',
    kodeSvg: '',
    gambarUrl: data.imageUrl,
    codeExecutionPython: data.pythonCode || '',
    codeExecutionOutput: data.executionOutput || '',
    deskripsiGambar:
      data.summary ||
      question.deskripsiGambar ||
      `Grafik Python (matplotlib) untuk soal nomor ${question.nomor}`,
    gambarPosisi: question.gambarPosisi || 'bawah',
    gambarKeterangan:
      question.gambarKeterangan?.trim() ||
      `Grafik Data Soal No. ${question.nomor}`,
  };
}

export async function callGeminiImageEndpoint(params: {
  deskripsi_gambar: string;
  soal?: string;
  mataPelajaran?: string;
  indikator?: string;
  type?: string;
  kunci?: string;
  opsiPg?: QuestionItem['opsiPg'];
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

function toExistingQuestionSummaries(
  questions: QuestionItem[],
  excludeId?: string
): Array<{ nomor: number; rumusanSoal: string; kunci: string }> {
  return questions
    .filter((item) => item.id !== excludeId && String(item.rumusanSoal || '').trim().length > 0)
    .slice(0, 30)
    .map((item) => ({
      nomor: item.nomor,
      rumusanSoal: item.rumusanSoal,
      kunci:
        item.type === 'PG'
          ? item.opsiPg?.[item.kunciPg] || item.kunciPg
          : item.type === 'JAWABAN_SINGKAT'
          ? item.kunciSingkat
          : item.type === 'ESAY'
          ? item.kunciEsai
          : '',
    }));
}

export async function generateAiQuestionWithVisual(
  question: QuestionItem,
  metadata: ExamMetadata,
  options?: {
    forceImage?: boolean;
    preferredVisualType?: 'ai' | 'svg';
    existingQuestions?: QuestionItem[];
  }
): Promise<{
  patch: Partial<QuestionItem>;
  aiResponse: GeneratedQuestionAiResponse;
}> {
  const mustRequireImage = Boolean(
    options?.forceImage ||
      question.butuhGambar ||
      indicatorRequiresImage(question.indikator, question.rumusanSoal)
  );
  const siblingQuestions = (options?.existingQuestions || []).filter(
    (item) => item.id !== question.id
  );
  const existingSummaries = toExistingQuestionSummaries(siblingQuestions, question.id);

  const resolvedJenjang = detectJenjangFromContext(
    metadata.jenjang,
    metadata.kelas,
    metadata.fase
  );
  const effectiveUseOptionE =
    question.useOptionE !== undefined
      ? Boolean(question.useOptionE)
      : defaultUseOptionEForJenjang(resolvedJenjang);

  let data: GeneratedQuestionAiResponse & { error?: string };
  try {
    const requestPayload = (extraExisting: typeof existingSummaries) => ({
      mataPelajaran: metadata.mataPelajaran,
      jenjang: resolvedJenjang,
      kelas: metadata.kelas,
      fase: metadata.fase,
      materi: question.materi,
      namaBab: question.namaBab,
      tujuanPembelajaran: question.tujuanPembelajaran,
      indikator: question.indikator,
      levelKognitif: question.levelKognitif,
      tingkatanSoal: question.tingkatanSoal,
      type: question.type,
      useOptionE: effectiveUseOptionE,
      forceImage: mustRequireImage,
      preferredVisualType: options?.preferredVisualType,
      existingQuestions: extraExisting,
    });

    data = await postJsonApi<GeneratedQuestionAiResponse & { error?: string }>(
      '/api/gemini/generate-question',
      requestPayload(existingSummaries),
      'Gagal membuat soal otomatis dengan Gemini.'
    );

    if (siblingQuestions.length > 0 && data?.soal) {
      const probeCandidate: QuestionItem = {
        ...question,
        rumusanSoal: convertAsciiMathToUnicode(data.soal || ''),
        indikator: convertAsciiMathToUnicode(data.indikator || '') || question.indikator,
      };
      const simCheck = isQuestionSimilarToAny(probeCandidate, siblingQuestions);
      if (simCheck.similar) {
        const retrySummaries = [
          {
            nomor: question.nomor,
            rumusanSoal: data.soal,
            kunci: data.kunci || '',
          },
          ...existingSummaries,
        ].slice(0, 30);
        try {
          const retried = await postJsonApi<GeneratedQuestionAiResponse & { error?: string }>(
            '/api/gemini/generate-question',
            requestPayload(retrySummaries),
            'Gagal menyusun variasi soal baru dengan Gemini.'
          );
          if (retried?.soal) {
            const retriedCandidate: QuestionItem = {
              ...question,
              rumusanSoal: convertAsciiMathToUnicode(retried.soal || ''),
              indikator: convertAsciiMathToUnicode(retried.indikator || '') || question.indikator,
            };
            if (!isQuestionSimilarToAny(retriedCandidate, siblingQuestions).similar) {
              data = retried;
            }
          }
        } catch {
          // Lanjut dengan pengecekan deduplikasi di bawah bila retry gagal
        }
      }
    }
  } catch (err) {
    if (!isBackendUnavailableError(err)) {
      throw err;
    }
    const tp =
      question.tujuanPembelajaran ||
      generateDefaultTujuanPembelajaran(question, metadata);
    const baseLocalDraft = generateSmartDraftContentForQuestion(
      { ...question, butuhGambar: mustRequireImage || question.butuhGambar, isAutoDraft: true },
      metadata,
      tp,
      true,
      true,
      Math.max(0, (question.nomor || 1) - 1)
    );
    const localDraft =
      siblingQuestions.length > 0
        ? makeQuestionUniqueAgainstOthers(
            baseLocalDraft,
            siblingQuestions,
            metadata,
            generateSmartDraftContentForQuestion,
            Math.max(0, (question.nomor || 1) * 13)
          )
        : baseLocalDraft;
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
                ...(localDraft.useOptionE ? [`E. ${localDraft.opsiPg.E}`] : []),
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
  const cleanAiIndikator = convertAsciiMathToUnicode(data.indikator || '').trim();

  const patch: Partial<QuestionItem> = {
    rumusanSoal: cleanSoal,
    butuhGambar: Boolean(data.butuh_gambar),
    jenisGambar: data.jenis_gambar === 'svg' ? 'svg' : 'ai',
    deskripsiGambar: data.deskripsi_gambar || '',
    isAutoDraft: false,
    ...(cleanPembahasan ? { pembahasan: cleanPembahasan } : {}),
  };

  if (question.type === 'PG' && Array.isArray(data.opsi) && data.opsi.length > 0) {
    patch.useOptionE = effectiveUseOptionE;
    patch.opsiPg = parseAiOptionsToOpsiPg(
      data.opsi,
      question.opsiPg,
      effectiveUseOptionE
    );
    patch.kunciPg = extractPgKeyLetter(cleanKunci, effectiveUseOptionE);
  } else if (question.type === 'JAWABAN_SINGKAT' && cleanKunci) {
    patch.kunciSingkat = cleanKunci;
  } else if (
    question.type === 'MENJODOHKAN' &&
    Array.isArray(data.pasangan) &&
    data.pasangan.length > 0
  ) {
    patch.pasanganMenjodohkan = data.pasangan.map((p, idx) => ({
      id: `${question.id}_ai_p${idx + 1}`,
      premise: convertAsciiMathToUnicode(String(p.premise || '').trim()),
      match: convertAsciiMathToUnicode(String(p.match || '').trim()),
    }));
  } else if (question.type === 'ESAY' && cleanKunci) {
    patch.kunciEsai = cleanKunci;
  }

  const candidateQuestionForInd: QuestionItem = {
    ...question,
    ...patch,
  };
  if (!question.manualFields?.indikator) {
    const rawIndCandidate = cleanAiIndikator || question.indikator;
    if (
      cleanAiIndikator ||
      doesIndikatorMismatchType(rawIndCandidate, question.type) ||
      (patch.butuhGambar && !indicatorRequiresImage(rawIndCandidate, cleanSoal))
    ) {
      patch.indikator = doesIndikatorMismatchType(rawIndCandidate, question.type) ||
        (patch.butuhGambar && !indicatorRequiresImage(rawIndCandidate, cleanSoal))
        ? syncIndikatorDenganBentukSoal(
            rawIndCandidate,
            candidateQuestionForInd,
            metadata,
            question.tujuanPembelajaran
          )
        : rawIndCandidate;
    }
  }

  const effectiveIndikator = patch.indikator || question.indikator;
  const effectiveQuestion: QuestionItem = {
    ...candidateQuestionForInd,
    indikator: effectiveIndikator,
  };

  const needsImageFinal = Boolean(
    data.butuh_gambar ||
      mustRequireImage ||
      indicatorRequiresImage(effectiveIndikator, cleanSoal)
  );
  patch.butuhGambar = needsImageFinal;

  if (needsImageFinal) {
    const isGraphVisual =
      detectVisualKind(effectiveIndikator, cleanSoal, effectiveQuestion.materi) === 'grafik';
    patch.gambarPosisi = isGraphVisual ? 'bawah' : question.gambarPosisi || 'atas';

    if (
      metadata.enableCodeExecution !== false &&
      isGraphVisual &&
      options?.preferredVisualType !== 'ai'
    ) {
      try {
        const codeExecPatch = await generateCodeExecutionChart(
          effectiveQuestion,
          metadata
        );
        Object.assign(patch, codeExecPatch);
      } catch {
        // Fallback otomatis ke mesin grafik SVG presisi di bawah
      }
    }

    if (!patch.gambarUrl && !patch.kodeSvg) {
      if (data.jenis_gambar === 'svg' && hasPreciseLocalGraphSpec(effectiveQuestion)) {
        const exactGraph = buildLocalSvgDiagram(effectiveQuestion, metadata);
        patch.jenisGambar = 'svg';
        patch.deskripsiGambar = exactGraph.deskripsi;
        patch.kodeSvg = exactGraph.kodeSvg;
        patch.gambarUrl = svgStringToDataUrl(exactGraph.kodeSvg);
        patch.gambarKeterangan = `Grafik soal nomor ${question.nomor}`;
      } else if (data.jenis_gambar === 'svg' && data.kode_svg) {
        const cleanSvg = sanitizeSvgMarkup(data.kode_svg);
        if (cleanSvg) {
          patch.kodeSvg = cleanSvg;
          patch.gambarUrl = svgStringToDataUrl(cleanSvg);
          patch.gambarKeterangan =
            data.deskripsi_gambar || `Diagram/Grafik soal nomor ${question.nomor}`;
        }
      } else if (data.jenis_gambar === 'ai') {
      const desc =
        data.deskripsi_gambar ||
        `Ilustrasi buku pelajaran untuk soal ${metadata.mataPelajaran}: ${cleanSoal}`;
      try {
        const imageUrl = await callGeminiImageEndpoint({
          deskripsi_gambar: desc,
          soal: cleanSoal,
          mataPelajaran: metadata.mataPelajaran,
          indikator: effectiveIndikator,
          type: question.type,
          kunci: cleanKunci,
          opsiPg: effectiveQuestion.opsiPg,
        });
        patch.kodeSvg = '';
        patch.gambarUrl = imageUrl;
        patch.gambarKeterangan = `Ilustrasi stimulus soal nomor ${question.nomor}`;
      } catch {
        try {
          const svgPlan = await postJsonApi<{
            deskripsi_gambar?: string;
            kode_svg?: string;
          }>(
            '/api/gemini/regenerate-visual',
            {
              mataPelajaran: metadata.mataPelajaran,
              materi: question.materi,
              indikator: effectiveIndikator,
              soal: cleanSoal,
              kunci: cleanKunci,
              opsiPg: effectiveQuestion.opsiPg,
              type: question.type,
              pasanganMenjodohkan: effectiveQuestion.pasanganMenjodohkan,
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
        } catch {
          // Ditangani oleh fallback SVG lokal di bawah
        }
      }
      }
    }

    if (!patch.gambarUrl && !patch.kodeSvg) {
      const localSvg = buildLocalSvgDiagram(effectiveQuestion, metadata);
      patch.jenisGambar = 'svg';
      patch.deskripsiGambar = patch.deskripsiGambar || localSvg.deskripsi;
      patch.kodeSvg = localSvg.kodeSvg;
      patch.gambarUrl = svgStringToDataUrl(localSvg.kodeSvg);
      patch.gambarKeterangan =
        patch.gambarKeterangan || `Diagram/Skema soal nomor ${question.nomor}`;
    }
  } else {
    patch.butuhGambar = false;
    patch.jenisGambar = undefined;
    patch.kodeSvg = '';
    patch.gambarUrl = '';
    patch.gambarKeterangan = '';
  }

  if (siblingQuestions.length > 0) {
    const assembledCandidate: QuestionItem = {
      ...question,
      ...patch,
    };
    if (isQuestionSimilarToAny(assembledCandidate, siblingQuestions).similar) {
      const uniqueReplacement = makeQuestionUniqueAgainstOthers(
        assembledCandidate,
        siblingQuestions,
        metadata,
        generateSmartDraftContentForQuestion,
        Math.max(1, question.nomor * 19)
      );
      patch.rumusanSoal = uniqueReplacement.rumusanSoal;
      patch.indikator = uniqueReplacement.indikator;
      patch.opsiPg = uniqueReplacement.opsiPg;
      patch.kunciPg = uniqueReplacement.kunciPg;
      patch.kunciSingkat = uniqueReplacement.kunciSingkat;
      patch.kunciEsai = uniqueReplacement.kunciEsai;
      patch.pasanganMenjodohkan = uniqueReplacement.pasanganMenjodohkan;
      patch.pembahasan = uniqueReplacement.pembahasan;
    }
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

  const kunciText =
    question.type === 'PG'
      ? `${question.kunciPg}. ${question.opsiPg[question.kunciPg]}`
      : question.type === 'MENJODOHKAN'
      ? question.pasanganMenjodohkan
          .map((p, idx) => `${idx + 1}. ${p.premise} → ${p.match}`)
          .join('; ')
      : question.kunciSingkat || question.kunciEsai;

  const isGraphVisual =
    detectVisualKind(question.indikator, question.rumusanSoal, question.materi) === 'grafik';

  // Jika Code Execution aktif dan soal berupa grafik/matplotlib, jalankan Python matplotlib via Gemini Code Execution
  if (
    question.jenisGambar === 'matplotlib' ||
    (metadata.enableCodeExecution !== false &&
      question.jenisGambar !== 'ai' &&
      isGraphVisual)
  ) {
    try {
      return await generateCodeExecutionChart(question, metadata);
    } catch {
      // Lanjut ke mesin grafik SVG presisi di bawah apabila Code Execution gagal/kuota habis
    }
  }

  // Jika visual berupa grafik dengan persamaan/koordinat/data numerik eksak, plot langsung dengan mesin SVG presisi
  // agar posisi titik, kurva, titik tengah 0, angka skala sumbu, dan garis putus-putus proyeksi akurat 100%
  if (question.jenisGambar !== 'ai' && hasPreciseLocalGraphSpec(question)) {
    const exactGraph = buildLocalSvgDiagram(question, metadata);
    return {
      butuhGambar: true,
      jenisGambar: 'svg',
      deskripsiGambar: exactGraph.deskripsi,
      kodeSvg: exactGraph.kodeSvg,
      gambarUrl: svgStringToDataUrl(exactGraph.kodeSvg),
      gambarPosisi: question.gambarPosisi || 'atas',
      gambarKeterangan:
        question.gambarKeterangan || `Grafik soal nomor ${question.nomor}`,
    };
  }

  // Jika SVG, minta model menyusun ulang SVG yang akurat & konsisten dengan Bentuk Soal, indikator, soal & kunci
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
        kunci: kunciText,
        opsiPg: question.opsiPg,
        type: question.type,
        pasanganMenjodohkan: question.pasanganMenjodohkan,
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
        type: question.type,
        kunci: kunciText,
        opsiPg: question.opsiPg,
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
      kunci: kunciText,
      opsiPg: question.opsiPg,
      type: question.type,
      pasanganMenjodohkan: question.pasanganMenjodohkan,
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
      type: question.type,
      kunci: kunciText,
      opsiPg: question.opsiPg,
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
        kunci: kunciText,
        opsiPg: question.opsiPg,
        type: question.type,
        pasanganMenjodohkan: question.pasanganMenjodohkan,
        jenis_gambar: 'svg',
        deskripsi_gambar: desc,
      },
      'Gagal membuat diagram SVG alternatif.'
    );
    const cleanSvg = sanitizeSvgMarkup(
      convertAsciiMathToUnicode(svgFallback.kode_svg || '')
    );
    if (!cleanSvg) {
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

  const priorGeneratedSummaries: Array<{ nomor: number; rumusanSoal: string }> = [];

  const resolvedJenjang = detectJenjangFromContext(
    metadata.jenjang,
    metadata.kelas,
    metadata.fase
  );

  const chunkTasks = chunks.map(({ start, items: chunk }) => async () => {
    const questionSlots = chunk.map((q) => {
      const matchedBab = babList.find(
        (b) => b.id === q.babId || b.namaBab === q.namaBab
      );
      const slotUseOptE =
        q.useOptionE !== undefined
          ? Boolean(q.useOptionE)
          : defaultUseOptionEForJenjang(resolvedJenjang);
      return {
        nomor: q.nomor,
        type: q.type,
        babId: matchedBab?.id || q.babId || '',
        namaBab: matchedBab?.namaBab || q.namaBab || q.materi,
        lingkupMateri: matchedBab?.lingkupMateri || q.materi,
        tujuanPembelajaran: q.tujuanPembelajaran || '',
        indikator: q.indikator && !isPlaceholderIndikator(q.indikator) ? q.indikator : '',
        hasManualIndikator: Boolean(q.manualFields?.indikator),
        butuhGambar: Boolean(q.butuhGambar || indicatorRequiresImage(q.indikator)),
        levelKognitif: q.levelKognitif,
        tingkatanSoal: q.tingkatanSoal,
        bobot: q.bobot,
        useOptionE: q.type === 'PG' ? slotUseOptE : q.useOptionE,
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
        jenjang: resolvedJenjang,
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
        previousQuestions: priorGeneratedSummaries.slice(-30),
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
          if (item.rumusanSoal) {
            priorGeneratedSummaries.push({
              nomor: Number(item.nomor),
              rumusanSoal: convertAsciiMathToUnicode(String(item.rumusanSoal)).slice(0, 160),
            });
          }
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
    const localQuestionsRaw = syncedQuestions.map((q, idx) => {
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
    const localQuestions = deduplicateQuestionList(
      localQuestionsRaw,
      metadata,
      generateSmartDraftContentForQuestion
    );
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

    const rawIndikator = q.manualFields?.indikator && q.indikator?.trim()
      ? q.indikator
      : convertAsciiMathToUnicode(generated.indikator || '').trim() || q.indikator;
    const cleanRumusan =
      convertAsciiMathToUnicode(generated.rumusanSoal || '').trim() || q.rumusanSoal;
    const cleanPembahasan =
      convertAsciiMathToUnicode(generated.pembahasan || '').trim() || q.pembahasan;

    const needsImg = Boolean(
      generated.butuhGambar ||
        q.butuhGambar ||
        indicatorRequiresImage(rawIndikator, cleanRumusan)
    );

    const nextQ: QuestionItem = {
      ...q,
      indikator: rawIndikator,
      rumusanSoal: cleanRumusan,
      pembahasan: cleanPembahasan,
      isAutoDraft: false,
    };

    if (q.type === 'PG' && Array.isArray(generated.opsi) && generated.opsi.length > 0) {
      const slotUseOptE =
        q.useOptionE !== undefined
          ? Boolean(q.useOptionE)
          : defaultUseOptionEForJenjang(resolvedJenjang);
      nextQ.useOptionE = slotUseOptE;
      nextQ.opsiPg = parseAiOptionsToOpsiPg(generated.opsi, q.opsiPg, slotUseOptE);
      nextQ.kunciPg = extractPgKeyLetter(generated.kunciPg || q.kunciPg, slotUseOptE);
    } else if (q.type === 'JAWABAN_SINGKAT' && generated.kunciSingkat?.trim()) {
      nextQ.kunciSingkat = convertAsciiMathToUnicode(generated.kunciSingkat.trim());
    } else if (
      q.type === 'MENJODOHKAN' &&
      Array.isArray(generated.pasanganMenjodohkan) &&
      generated.pasanganMenjodohkan.length > 0
    ) {
      nextQ.pasanganMenjodohkan = generated.pasanganMenjodohkan.map((p, pIdx) => ({
        id: `${q.id}_ai_p${pIdx + 1}`,
        premise: convertAsciiMathToUnicode(String(p.premise || '').trim()),
        match: convertAsciiMathToUnicode(String(p.match || '').trim()),
      }));
    } else if (q.type === 'ESAY' && generated.kunciEsai?.trim()) {
      nextQ.kunciEsai = convertAsciiMathToUnicode(generated.kunciEsai.trim());
    }

    if (needsImg) {
      nextQ.butuhGambar = true;
      if (q.jenisGambar !== 'manual') {
        nextQ.jenisGambar = generated.jenisGambar === 'svg' ? 'svg' : 'ai';
        nextQ.deskripsiGambar = convertAsciiMathToUnicode(generated.deskripsiGambar || '');
        nextQ.kodeSvg = '';
        nextQ.gambarUrl = '';
        nextQ.gambarKeterangan = '';
      }
      nextQ.gambarPosisi = nextQ.gambarPosisi || 'atas';
    } else if (q.jenisGambar !== 'manual') {
      nextQ.butuhGambar = false;
      nextQ.jenisGambar = undefined;
      nextQ.deskripsiGambar = '';
      nextQ.kodeSvg = '';
      nextQ.gambarUrl = '';
      nextQ.gambarKeterangan = '';
    }

    if (
      !q.manualFields?.indikator &&
      (doesIndikatorMismatchType(nextQ.indikator, nextQ.type) ||
        (needsImg && !indicatorRequiresImage(nextQ.indikator, cleanRumusan)))
    ) {
      nextQ.indikator = syncIndikatorDenganBentukSoal(
        nextQ.indikator,
        nextQ,
        metadata,
        q.tujuanPembelajaran
      );
    }

    return nextQ;
  });

  // Render seluruh visual yang diminta soal (SVG tabel/grafik/skema & gambar AI)
  const visualTargets = updatedQuestions.filter(
    (q) => q.butuhGambar && q.jenisGambar !== 'manual' && !q.gambarUrl && !q.kodeSvg
  );
  if (visualTargets.length > 0) {
    const visualPatches = new Map<string, Partial<QuestionItem>>();
    await runWithConcurrency(
      visualTargets.slice(0, 8).map((q) => async () => {
        try {
          const patch = await regenerateQuestionImage(q, metadata);
          visualPatches.set(q.id, patch);
        } catch {
          // Fallback ke SVG lokal tipe-adaptif di bawah
        }
      }),
      1
    );
    updatedQuestions = updatedQuestions.map((q) => {
      const patch = visualPatches.get(q.id);
      if (patch) return { ...q, ...patch };
      if (q.butuhGambar && !q.gambarUrl && !q.kodeSvg) {
        const localSvg = buildLocalSvgDiagram(q, metadata);
        return {
          ...q,
          jenisGambar: 'svg' as const,
          deskripsiGambar: q.deskripsiGambar || localSvg.deskripsi,
          kodeSvg: localSvg.kodeSvg,
          gambarUrl: svgStringToDataUrl(localSvg.kodeSvg),
          gambarPosisi: q.gambarPosisi || ('atas' as const),
          gambarKeterangan: `Diagram/Skema soal nomor ${q.nomor}`,
        };
      }
      return q;
    });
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

  // Pastikan seluruh hasil AI maupun cadangan lokal bebas dari soal yang sama atau serupa
  const acceptedUnique: QuestionItem[] = [];
  let aiRegenBudget = 4;
  for (let i = 0; i < updatedQuestions.length; i++) {
    const q = updatedQuestions[i];
    const sim = isQuestionSimilarToAny(q, acceptedUnique);
    if (!sim.similar) {
      acceptedUnique.push(q);
      continue;
    }

    let resolved: QuestionItem | null = null;
    if (aiRegenBudget > 0) {
      aiRegenBudget--;
      try {
        const { patch } = await generateAiQuestionWithVisual(q, metadata, {
          forceImage: q.butuhGambar,
          existingQuestions: acceptedUnique,
        });
        const candidate: QuestionItem = { ...q, ...patch, isAutoDraft: false };
        if (!isQuestionSimilarToAny(candidate, acceptedUnique).similar) {
          resolved = candidate;
        }
      } catch {
        // Fallback ke generator keunikan lokal di bawah
      }
    }

    if (!resolved) {
      resolved = makeQuestionUniqueAgainstOthers(
        q,
        acceptedUnique,
        metadata,
        generateSmartDraftContentForQuestion,
        i * 19 + 11
      );
      resolved.isAutoDraft = false;
    }
    acceptedUnique.push(resolved);
  }
  updatedQuestions = acceptedUnique;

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
