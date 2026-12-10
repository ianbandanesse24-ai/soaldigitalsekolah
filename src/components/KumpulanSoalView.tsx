import React, { useMemo, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  FileCode2,
  FileDown,
  FileSpreadsheet,
  FileText,
  ImagePlus,
  Loader2,
  Printer,
  RefreshCw,
  RotateCcw,
  Settings2,
  Shuffle,
  Sparkles,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  ExamMetadata,
  QuestionItem,
  QuestionType,
} from '../types/exam';
import { analyzeCpForSubjectAndPhase } from '../data/cpReferences';
import {
  SHORT_LABEL_JENIS_SOAL,
  tierFromCognitiveLevel,
} from '../data/defaultExamData';
import {
  analyzeAndGenerateExamPackage,
  generateAiQuestionWithVisual,
  generateCodeExecutionChart,
  indicatorRequiresImage,
  regenerateQuestionImage,
} from '../utils/aiQuestionGenerator';
import {
  buildLocalAnalysisSummary,
  generateDefaultTujuanPembelajaran,
  generateSmartDraftContentForQuestion,
} from '../utils/autoFillAcuan';
import {
  deduplicateQuestionList,
  findSimilarQuestionPairs,
  makeQuestionUniqueAgainstOthers,
} from '../utils/questionDeduplication';
import {
  readAndCompressImageFile,
  resolveQuestionImageForExport,
  sanitizeSvgMarkup,
} from '../utils/imageHelpers';
import {
  buildDocumentSignatureHtml,
  downloadKumpulanSoalExcel,
  downloadKumpulanSoalHtmlA4,
  downloadKumpulanSoalPdf,
  downloadWordDocument,
  escapeHtml,
  getShuffledRightColumn,
  resolveQuestionFieldValue,
} from '../utils/exportHelpers';
import { DocumentSignatureBlock } from './DocumentSignatureBlock';
import { QuestionVisualDisplay } from './QuestionVisualDisplay';

interface KumpulanSoalViewProps {
  metadata: ExamMetadata;
  questions: QuestionItem[];
  onUpdateMetadata: (next: ExamMetadata) => void;
  onUpdateQuestions: (next: QuestionItem[]) => void;
  onGoToDataSoal?: () => void;
}

const SECTION_META: {
  type: QuestionType;
  roman: string;
  title: string;
  instruction: string;
}[] = [
  {
    type: 'PG',
    roman: 'I',
    title: 'PILIHAN GANDA',
    instruction: 'Pilihlah satu jawaban yang paling tepat (A, B, C, D, atau E).',
  },
  {
    type: 'JAWABAN_SINGKAT',
    roman: 'II',
    title: 'JAWABAN SINGKAT',
    instruction: 'Isilah titik-titik di bawah ini dengan jawaban yang singkat dan tepat.',
  },
  {
    type: 'MENJODOHKAN',
    roman: 'III',
    title: 'MENJODOHKAN',
    instruction:
      'Pasangkan pernyataan pada kolom sebelah kiri dengan pilihan jawaban yang tepat pada kolom sebelah kanan.',
  },
  {
    type: 'ESAY',
    roman: 'IV',
    title: 'URAIAN / ESAI',
    instruction: 'Jawablah pertanyaan berikut ini dengan jelas, runtut, dan lengkap.',
  },
];

export const KumpulanSoalView: React.FC<KumpulanSoalViewProps> = ({
  metadata,
  questions,
  onUpdateMetadata,
  onUpdateQuestions,
  onGoToDataSoal,
}) => {
  const [filterType, setFilterType] = useState<'ALL' | QuestionType>('ALL');
  const [groupByType, setGroupByType] = useState(true);
  const [showAnswerKey, setShowAnswerKey] = useState(true);
  const [showStudentHeader, setShowStudentHeader] = useState(true);
  const [showTierLabel, setShowTierLabel] = useState(true);
  const [showKopEditor, setShowKopEditor] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingWord, setIsExportingWord] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [failedQuestionId, setFailedQuestionId] = useState<string | null>(null);
  const [generatingQuestionIds, setGeneratingQuestionIds] = useState<
    Record<string, boolean>
  >({});
  const [generatingImageIds, setGeneratingImageIds] = useState<
    Record<string, boolean>
  >({});
  const [isBulkGenerating, setIsBulkGenerating] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [uploadTargetId, setUploadTargetId] = useState<string | null>(null);
  const manualUploadRef = useRef<HTMLInputElement>(null);

  const updateSingleQuestion = (id: string, patch: Partial<QuestionItem>) => {
    onUpdateQuestions(
      questions.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleBulkFastGenerate = async (onlyDrafts = false) => {
    const targets = onlyDrafts
      ? visibleQuestions.filter((q) => q.isAutoDraft)
      : visibleQuestions;
    if (targets.length === 0) return;

    setExportError(null);
    setIsBulkGenerating(true);
    setBulkProgress({ done: 0, total: targets.length });
    try {
      const { questions: generatedList, analysisSummary } =
        await analyzeAndGenerateExamPackage(metadata, targets, (done, total) => {
          setBulkProgress({ done, total });
        });
      const generatedMap = new Map(generatedList.map((item) => [item.id, item]));
      onUpdateQuestions(
        questions.map((item) => generatedMap.get(item.id) || item)
      );
      onUpdateMetadata({
        ...metadata,
        lastAnalysisSummary: analysisSummary,
      });
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Gagal menyusun soal secara paralel dengan AI.'
      );
    } finally {
      setIsBulkGenerating(false);
      setBulkProgress(null);
    }
  };

  const handleBulkLocalFallback = () => {
    const targetIds = new Set(visibleQuestions.map((q) => q.id));
    const generatedRaw = questions.map((q, idx) => {
      if (!targetIds.has(q.id)) return q;
      const tp =
        q.tujuanPembelajaran || generateDefaultTujuanPembelajaran(q, metadata);
      const prepared: QuestionItem = {
        ...q,
        butuhGambar: Boolean(q.butuhGambar || indicatorRequiresImage(q.indikator)),
        ...(q.jenisGambar !== 'manual'
          ? { jenisGambar: undefined, kodeSvg: '', gambarUrl: '', deskripsiGambar: '' }
          : {}),
        isAutoDraft: true,
      };
      return generateSmartDraftContentForQuestion(
        prepared,
        metadata,
        tp,
        true,
        true,
        idx
      );
    });
    const nextQuestions = deduplicateQuestionList(
      generatedRaw,
      metadata,
      generateSmartDraftContentForQuestion
    );
    const localSummary = buildLocalAnalysisSummary(metadata, nextQuestions);
    onUpdateQuestions(nextQuestions);
    onUpdateMetadata({
      ...metadata,
      lastAnalysisSummary: localSummary,
    });
    setExportError(null);
  };

  const handleSingleLocalFallback = (q: QuestionItem) => {
    setExportError(null);
    setFailedQuestionId(null);
    const tp =
      q.tujuanPembelajaran || generateDefaultTujuanPembelajaran(q, metadata);
    const prepared: QuestionItem = {
      ...q,
      butuhGambar: Boolean(q.butuhGambar || indicatorRequiresImage(q.indikator)),
      ...(q.jenisGambar !== 'manual'
        ? { jenisGambar: undefined, kodeSvg: '', gambarUrl: '', deskripsiGambar: '' }
        : {}),
      isAutoDraft: true,
    };
    const localDraft = generateSmartDraftContentForQuestion(
      prepared,
      metadata,
      tp,
      true,
      true,
      Math.max(0, (q.nomor || 1) - 1)
    );
    const uniqueLocal = makeQuestionUniqueAgainstOthers(
      localDraft,
      questions.filter((item) => item.id !== q.id),
      metadata,
      generateSmartDraftContentForQuestion,
      Math.max(1, (q.nomor || 1) * 17)
    );
    updateSingleQuestion(q.id, { ...uniqueLocal, isAutoDraft: false });
  };

  const handleGenerateAiQuestion = async (q: QuestionItem) => {
    setExportError(null);
    setFailedQuestionId(null);
    setGeneratingQuestionIds((prev) => ({ ...prev, [q.id]: true }));
    try {
      const { patch } = await generateAiQuestionWithVisual(q, metadata, {
        existingQuestions: questions,
      });
      updateSingleQuestion(q.id, patch);
    } catch (err) {
      setFailedQuestionId(q.id);
      setExportError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat soal & gambar otomatis dengan Gemini.'
      );
    } finally {
      setGeneratingQuestionIds((prev) => ({ ...prev, [q.id]: false }));
    }
  };

  const handleRegenerateImage = async (q: QuestionItem) => {
    setExportError(null);
    setGeneratingImageIds((prev) => ({ ...prev, [q.id]: true }));
    try {
      const patch = await regenerateQuestionImage(q, metadata);
      updateSingleQuestion(q.id, patch);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal membuat ulang gambar soal.'
      );
    } finally {
      setGeneratingImageIds((prev) => ({ ...prev, [q.id]: false }));
    }
  };

  const handleGenerateCodeExecutionChart = async (q: QuestionItem) => {
    setExportError(null);
    setGeneratingImageIds((prev) => ({ ...prev, [q.id]: true }));
    try {
      const patch = await generateCodeExecutionChart(q, metadata);
      updateSingleQuestion(q.id, patch);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat grafik Python (Code Execution).'
      );
    } finally {
      setGeneratingImageIds((prev) => ({ ...prev, [q.id]: false }));
    }
  };

  const handleDeleteImage = (q: QuestionItem) => {
    setExportError(null);
    updateSingleQuestion(q.id, {
      butuhGambar: false,
      jenisGambar: undefined,
      deskripsiGambar: '',
      kodeSvg: '',
      gambarUrl: '',
      gambarKeterangan: '',
      codeExecutionPython: '',
      codeExecutionOutput: '',
    });
  };

  const handleManualUploadFile = async (file: File) => {
    if (!uploadTargetId) return;
    const target = questions.find((item) => item.id === uploadTargetId);
    setUploadTargetId(null);
    if (!target) return;

    setExportError(null);
    setGeneratingImageIds((prev) => ({ ...prev, [target.id]: true }));
    try {
      const dataUrl = await readAndCompressImageFile(file);
      updateSingleQuestion(target.id, {
        butuhGambar: true,
        jenisGambar: 'manual',
        kodeSvg: '',
        gambarUrl: dataUrl,
        gambarPosisi: target.gambarPosisi || 'atas',
        gambarKeterangan:
          target.gambarKeterangan?.trim() ||
          `Gambar stimulus soal no. ${target.nomor}`,
      });
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal mengunggah gambar manual.'
      );
    } finally {
      setGeneratingImageIds((prev) => ({ ...prev, [target.id]: false }));
    }
  };

  const visibleQuestions = useMemo(() => {
    if (filterType === 'ALL') return questions;
    return questions.filter((q) => q.type === filterType);
  }, [questions, filterType]);

  const similarPairs = useMemo(
    () => findSimilarQuestionPairs(questions),
    [questions]
  );

  const handleDeduplicateAllSimilar = () => {
    const deduped = deduplicateQuestionList(
      questions,
      metadata,
      generateSmartDraftContentForQuestion
    );
    onUpdateQuestions(deduped);
  };

  const handleShuffleQuestions = () => {
    const copy = [...questions];
    const grouped: Record<QuestionType, QuestionItem[]> = {
      PG: [],
      JAWABAN_SINGKAT: [],
      MENJODOHKAN: [],
      ESAY: [],
    };
    copy.forEach((q) => grouped[q.type].push(q));
    (['PG', 'JAWABAN_SINGKAT', 'MENJODOHKAN', 'ESAY'] as QuestionType[]).forEach(
      (t) => {
        const arr = grouped[t];
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
      }
    );

    const reordered = [
      ...grouped.PG,
      ...grouped.JAWABAN_SINGKAT,
      ...grouped.MENJODOHKAN,
      ...grouped.ESAY,
    ].map((q, idx) => ({ ...q, nomor: idx + 1 }));

    onUpdateQuestions(reordered);
  };

  const handleRenumberSequential = () => {
    const renumbered = questions.map((q, idx) => ({ ...q, nomor: idx + 1 }));
    onUpdateQuestions(renumbered);
  };

  const handleExportPdf = async () => {
    setExportError(null);
    setIsExportingPdf(true);
    try {
      await downloadKumpulanSoalPdf(metadata, visibleQuestions, {
        groupByType,
        showAnswerKey,
        showStudentHeader,
        showTierLabel,
      });
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat berkas PDF Kumpulan Soal.'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const renderQuestionHtmlForWord = async (
    q: QuestionItem,
    displayNo: number
  ): Promise<string> => {
    const tier = q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);
    const tierTag = showTierLabel ? `[${tier}] ` : '';
    const resolvedImgSrc = await resolveQuestionImageForExport(q);
    const imageHtml = resolvedImgSrc
      ? `<div style="margin:6pt 0; text-align:center;">
          <img src="${resolvedImgSrc}" alt="Gambar Soal ${displayNo}" style="max-width:360px; max-height:210px; height:auto; display:block; margin:0 auto;" />
          ${
            q.gambarKeterangan?.trim()
              ? `<div style="margin-top:3pt; font-size:10pt; font-style:italic; color:#475569;">${escapeHtml(
                  q.gambarKeterangan.trim()
                )}</div>`
              : ''
          }
        </div>`
      : '';

    const imgTop = q.gambarPosisi !== 'bawah' ? imageHtml : '';
    const imgBottom = q.gambarPosisi === 'bawah' ? imageHtml : '';

    if (q.type === 'PG') {
      const keys = (['A', 'B', 'C', 'D', ...(q.useOptionE ? ['E'] : [])] as const);
      return `
        <div style="margin-bottom:10pt;">
          ${imgTop}
          <div><strong>${displayNo}.</strong> ${tierTag}${escapeHtml(q.rumusanSoal)}</div>
          ${imgBottom}
          <div style="margin-left:18pt; margin-top:4pt;">
            ${keys
              .map(
                (k) =>
                  `<div>${k}. ${escapeHtml(
                    q.opsiPg[k as 'A' | 'B' | 'C' | 'D' | 'E']
                  )}</div>`
              )
              .join('')}
          </div>
        </div>
      `;
    }

    if (q.type === 'JAWABAN_SINGKAT') {
      return `
        <div style="margin-bottom:10pt;">
          ${imgTop}
          <div><strong>${displayNo}.</strong> ${tierTag}${escapeHtml(q.rumusanSoal)}</div>
          ${imgBottom}
          <div style="margin-left:18pt; margin-top:4pt;">Jawaban: ............................................................</div>
        </div>
      `;
    }

    if (q.type === 'MENJODOHKAN') {
      const rightCol = getShuffledRightColumn(q);
      const rows = q.pasanganMenjodohkan
        .map((pair, idx) => {
          const r = rightCol[idx];
          return `<tr>
            <td style="width:45%;">${idx + 1}. ${escapeHtml(pair.premise)}</td>
            <td style="width:10%; text-align:center;">( .... )</td>
            <td style="width:45%;">${r ? `${r.letter}. ${escapeHtml(r.match)}` : ''}</td>
          </tr>`;
        })
        .join('');
      return `
        <div style="margin-bottom:12pt;">
          ${imgTop}
          <div style="margin-bottom:4pt;"><strong>${displayNo}.</strong> ${tierTag}${escapeHtml(
        q.rumusanSoal
      )}</div>
          ${imgBottom}
          <table>
            <thead><tr><th>Pernyataan</th><th>Jodoh</th><th>Pilihan Jawaban</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
    }

    return `
      <div style="margin-bottom:12pt;">
        ${imgTop}
        <div><strong>${displayNo}.</strong> ${tierTag}${escapeHtml(q.rumusanSoal)}</div>
        ${imgBottom}
        <div style="height:42pt; border-bottom:1px dotted #94a3b8; margin-left:18pt;"></div>
      </div>
    `;
  };

  const handleExportWord = async () => {
    setExportError(null);
    setIsExportingWord(true);
    try {
      let contentHtml = '';
      if (groupByType) {
        let runningNo = 1;
        for (const sec of SECTION_META) {
          const items = visibleQuestions.filter((q) => q.type === sec.type);
          if (items.length === 0) continue;
          contentHtml += `<h3 style="margin-top:12pt;">BAGIAN ${sec.roman}. ${sec.title}</h3>`;
          contentHtml += `<p style="font-style:italic; margin-bottom:8pt;">${escapeHtml(
            sec.instruction
          )}</p>`;
          for (const item of items) {
            contentHtml += await renderQuestionHtmlForWord(item, runningNo++);
          }
        }
      } else {
        for (let idx = 0; idx < visibleQuestions.length; idx++) {
          contentHtml += await renderQuestionHtmlForWord(
            visibleQuestions[idx],
            idx + 1
          );
        }
      }

      const answerKeyRows = visibleQuestions
        .map((q, idx) => {
          const tier = q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);
          const kunci = resolveQuestionFieldValue(q, metadata, {
            id: 'k',
            headerLabel: 'Kunci',
            mappedField: 'kunci',
          });
          return `<tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="text-align:center;">${escapeHtml(tier)}</td>
            <td>${escapeHtml(SHORT_LABEL_JENIS_SOAL[q.type])}</td>
            <td>${escapeHtml(kunci)}</td>
            <td style="text-align:center;">${q.bobot}</td>
          </tr>`;
        })
        .join('');

      const htmlBody = `
        <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:8pt; margin-bottom:10pt;">
          <h2 style="margin:0;">${escapeHtml(metadata.namaSekolah.toUpperCase())}</h2>
          <h3 style="margin:2pt 0;">${escapeHtml(metadata.judulUjian.toUpperCase())}</h3>
          <div>${escapeHtml(metadata.kurikulum)} · Tahun Ajaran ${escapeHtml(metadata.tahunAjaran)}</div>
        </div>
        <table class="no-border" style="margin-bottom:10pt;">
          <tr>
            <td style="width:20%;"><strong>Mata Pelajaran</strong></td>
            <td style="width:30%;">: ${escapeHtml(metadata.mataPelajaran)}</td>
            <td style="width:20%;"><strong>Alokasi Waktu</strong></td>
            <td style="width:30%;">: ${escapeHtml(metadata.alokasiWaktu)}</td>
          </tr>
          <tr>
            <td><strong>Kelas / Fase</strong></td>
            <td>: ${escapeHtml(metadata.kelas)} / ${escapeHtml(metadata.fase)}</td>
            <td><strong>Jumlah Soal</strong></td>
            <td>: ${visibleQuestions.length} Butir</td>
          </tr>
        </table>
        ${
          showStudentHeader
            ? `<table style="margin-bottom:10pt;">
                <tr>
                  <td style="width:50%;">Nama Siswa : ........................................</td>
                  <td style="width:50%;">No. Peserta / Kelas : ............................</td>
                </tr>
              </table>`
            : ''
        }
        <div style="border:1px solid #334155; padding:8pt; margin-bottom:12pt;">
          <strong>Petunjuk Umum:</strong><br/>
          ${escapeHtml(metadata.petunjukUmum)}
        </div>
        ${contentHtml}
        ${
          showAnswerKey
            ? `<div class="page-break">
                <h3 style="text-align:center;">KUNCI JAWABAN & PEDOMAN PENSKORAN</h3>
                <table>
                  <thead>
                    <tr>
                      <th style="width:10%;">No.</th>
                      <th style="width:14%;">Tingkatan</th>
                      <th style="width:20%;">Jenis Soal</th>
                      <th>Kunci Jawaban / Pedoman</th>
                      <th style="width:12%;">Bobot</th>
                    </tr>
                  </thead>
                  <tbody>${answerKeyRows}</tbody>
                </table>
              </div>`
            : ''
        }
        ${buildDocumentSignatureHtml(metadata)}
      `;

      const safeSubject = (metadata.mataPelajaran || 'Umum').replace(
        /[^a-zA-Z0-9]+/g,
        '_'
      );
      downloadWordDocument(
        `Kumpulan_Soal_${safeSubject}.doc`,
        `Naskah Soal ${metadata.mataPelajaran || 'Umum'}`,
        htmlBody
      );
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat berkas Word Kumpulan Soal.'
      );
    } finally {
      setIsExportingWord(false);
    }
  };

  const renderQuestionBlock = (q: QuestionItem, displayNumber: number) => {
    const rightCol =
      q.type === 'MENJODOHKAN' ? getShuffledRightColumn(q) : [];
    const tier = q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);
    const cleanSvg =
      q.kodeSvg && (q.jenisGambar === 'svg' || !q.gambarUrl)
        ? sanitizeSvgMarkup(q.kodeSvg)
        : '';
    const hasVisual = Boolean(cleanSvg || q.gambarUrl);
    const isImgBusy = Boolean(generatingImageIds[q.id]);
    const isAiBusy = Boolean(generatingQuestionIds[q.id]);
    const shouldSuggestImage = indicatorRequiresImage(q.indikator, q.rumusanSoal);

    return (
      <div
        key={q.id}
        className="print-break-inside-avoid border-b border-slate-100 pb-4 last:border-b-0"
      >
        <div className="flex items-start gap-2.5 text-sm text-slate-900">
          <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
            {displayNumber}.
          </span>
          <div className="min-w-0 flex-1 space-y-2.5">
            {hasVisual && q.gambarPosisi !== 'bawah' && (
              <QuestionVisualDisplay
                questionNumber={displayNumber}
                gambarUrl={q.gambarUrl}
                kodeSvg={q.kodeSvg}
                jenisGambar={q.jenisGambar}
                gambarKeterangan={q.gambarKeterangan}
              />
            )}

            <p className="whitespace-pre-line leading-relaxed">
              {showTierLabel && (
                <span className="mr-1.5 font-mono text-xs font-bold text-[#524E92] print:text-slate-800">
                  [{tier}]
                </span>
              )}
              {q.rumusanSoal}
            </p>

            {hasVisual && q.gambarPosisi === 'bawah' && (
              <QuestionVisualDisplay
                questionNumber={displayNumber}
                gambarUrl={q.gambarUrl}
                kodeSvg={q.kodeSvg}
                jenisGambar={q.jenisGambar}
                gambarKeterangan={q.gambarKeterangan}
              />
            )}

            {hasVisual ? (
              <div className="no-print flex flex-wrap items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  disabled={isImgBusy || isAiBusy}
                  onClick={() => handleGenerateCodeExecutionChart(q)}
                  title="Buat ulang grafik dengan Python matplotlib (Gemini Code Execution)"
                  className="inline-flex items-center gap-1 rounded-xl border border-[#7BAE99]/40 bg-[#EAF3EF] px-2.5 py-1 text-[11px] font-bold text-[#2D5E4B] hover:bg-[#D5E8E0] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isImgBusy ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Terminal className="h-3 w-3" />
                  )}
                  Grafik Python
                </button>

                <button
                  type="button"
                  disabled={isImgBusy || isAiBusy}
                  onClick={() => handleRegenerateImage(q)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#524E92]/30 bg-[#524E92]/10 px-2.5 py-1 text-[11px] font-bold text-[#524E92] hover:bg-[#524E92]/20 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isImgBusy ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3" />
                  )}
                  {isImgBusy ? 'Membuat ulang...' : 'Buat ulang gambar'}
                </button>

                <button
                  type="button"
                  disabled={isImgBusy || isAiBusy}
                  onClick={() => {
                    setUploadTargetId(q.id);
                    manualUploadRef.current?.click();
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-[#F6F7F9] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <ImagePlus className="h-3 w-3 text-[#524E92]" />
                  Upload gambar sendiri
                </button>

                <button
                  type="button"
                  disabled={isImgBusy || isAiBusy}
                  onClick={() => handleDeleteImage(q)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E05D44]/30 bg-white px-2.5 py-1 text-[11px] font-bold text-[#E05D44] hover:bg-[#FCEEEB] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Hapus gambar
                </button>
              </div>
            ) : (
              shouldSuggestImage && (
                <div className="no-print flex flex-wrap items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    disabled={isImgBusy || isAiBusy}
                    onClick={() => handleGenerateAiQuestion(q)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#524E92]/30 bg-[#524E92]/10 px-2.5 py-1 text-[11px] font-bold text-[#524E92] hover:bg-[#524E92]/20 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {isAiBusy ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="h-3 w-3" />
                    )}
                    {isAiBusy
                      ? 'Membuat soal & gambar AI...'
                      : 'Buat Soal & Gambar AI'}
                  </button>
                  <button
                    type="button"
                    disabled={isImgBusy || isAiBusy}
                    onClick={() => handleGenerateCodeExecutionChart(q)}
                    title="Buat grafik terhitung Python matplotlib (Gemini Code Execution)"
                    className="inline-flex items-center gap-1 rounded-xl border border-[#7BAE99]/40 bg-[#EAF3EF] px-2.5 py-1 text-[11px] font-bold text-[#2D5E4B] hover:bg-[#D5E8E0] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {isImgBusy ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Terminal className="h-3 w-3" />
                    )}
                    Grafik Python
                  </button>
                  <button
                    type="button"
                    disabled={isImgBusy || isAiBusy}
                    onClick={() => handleRegenerateImage(q)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E05D44]/35 bg-[#FCEEEB] px-2.5 py-1 text-[11px] font-bold text-[#A63823] hover:bg-[#FADFD9] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {isImgBusy ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3 w-3" />
                    )}
                    {isImgBusy ? 'Membuat gambar...' : 'Buat Gambar Otomatis'}
                  </button>
                  <button
                    type="button"
                    disabled={isImgBusy || isAiBusy}
                    onClick={() => {
                      setUploadTargetId(q.id);
                      manualUploadRef.current?.click();
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-[#F6F7F9] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <ImagePlus className="h-3 w-3 text-[#524E92]" />
                    Upload gambar sendiri
                  </button>
                </div>
              )
            )}

            {q.type === 'PG' && (
              <div className="grid grid-cols-1 gap-1.5 pl-1 sm:grid-cols-2">
                {(['A', 'B', 'C', 'D', ...(q.useOptionE ? ['E'] : [])] as const).map(
                  (optKey) => (
                    <div key={optKey} className="flex items-start gap-2 text-sm">
                      <span className="font-mono font-semibold text-slate-800">
                        {optKey}.
                      </span>
                      <span
                        className={`whitespace-pre-line ${
                          showAnswerKey && q.kunciPg === optKey
                            ? 'font-semibold text-[#2D5E4B] print:font-normal print:text-slate-900'
                            : 'text-slate-800'
                        }`}
                      >
                        {q.opsiPg[optKey as 'A' | 'B' | 'C' | 'D' | 'E']}
                      </span>
                    </div>
                  )
                )}
              </div>
            )}

            {q.type === 'JAWABAN_SINGKAT' && (
              <div className="pt-1 text-sm text-slate-600">
                Jawaban: ....................................................................................
              </div>
            )}

            {q.type === 'MENJODOHKAN' && (
              <div className="overflow-x-auto pt-1">
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-800">
                      <th className="border border-slate-300 px-3 py-1.5 text-left font-semibold">
                        Pernyataan (Kolom A)
                      </th>
                      <th className="w-20 border border-slate-300 px-2 py-1.5 text-center font-semibold">
                        Pasangan
                      </th>
                      <th className="border border-slate-300 px-3 py-1.5 text-left font-semibold">
                        Pilihan Jawaban (Kolom B)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {q.pasanganMenjodohkan.map((pair, pIdx) => {
                      const rightItem = rightCol[pIdx];
                      return (
                        <tr key={pair.id}>
                          <td className="border border-slate-300 px-3 py-1.5 whitespace-pre-line text-slate-900">
                            {pIdx + 1}. {pair.premise}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-mono text-slate-500">
                            ( ...... )
                          </td>
                          <td className="border border-slate-300 px-3 py-1.5 whitespace-pre-line text-slate-900">
                            {rightItem
                              ? `${rightItem.letter}. ${rightItem.match}`
                              : ''}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {q.type === 'ESAY' && (
              <div className="space-y-2 pt-2">
                <div className="h-5 border-b border-dotted border-slate-300" />
                <div className="h-5 border-b border-dotted border-slate-300" />
                <div className="h-5 border-b border-dotted border-slate-300" />
              </div>
            )}

            {showAnswerKey && (
              <div className="no-print mt-2 rounded-2xl border border-slate-200/80 bg-[#F6F7F9] px-3.5 py-2.5 text-xs text-slate-700">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#524E92]">
                  <span>Materi: {q.materi || q.namaBab || '-'}</span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {q.tingkatanSoal || 'MOTS'} · {q.levelKognitif}
                  </span>
                </div>
                <span className="font-bold text-[#2D5E4B] whitespace-pre-line">
                  Kunci:{' '}
                  {resolveQuestionFieldValue(q, metadata, {
                    id: 'k',
                    headerLabel: 'Kunci',
                    mappedField: 'kunci',
                  })}
                </span>
                {q.pembahasan && (
                  <p className="mt-1 whitespace-pre-line text-slate-600">
                    Pembahasan: {q.pembahasan}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <input
        ref={manualUploadRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleManualUploadFile(file);
          e.target.value = '';
        }}
      />
      {/* Toolbar Kumpulan Soal */}
      <section className="no-print rounded-[24px] border border-slate-200/80 bg-white p-5 sm:p-7 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold tracking-tight text-[#2B313B]">
                5. Naskah Soal — Siap Unduh &amp; Cetak A4
              </h2>
              <span className="text-xs text-slate-400">·</span>
              <span className="font-mono text-xs font-bold text-[#524E92]">
                Modul 05 · Naskah Soal
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Unduh naskah soal lengkap dalam format PDF, Word, Excel, atau HTML A4 beserta kunci jawaban dan pembahasan (simbol &amp; rumus terjaga utuh).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isBulkGenerating || visibleQuestions.length === 0}
              onClick={() => handleBulkFastGenerate(false)}
              title="Susun seluruh soal pada tampilan ini secara paralel dan cepat"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#524E92]/30 bg-[#524E92]/10 px-3.5 py-2 text-xs font-bold text-[#524E92] hover:bg-[#524E92]/20 disabled:opacity-60 whitespace-nowrap transition-all cursor-pointer"
            >
              {isBulkGenerating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {isBulkGenerating && bulkProgress
                ? `Menyusun (${bulkProgress.done}/${bulkProgress.total})...`
                : 'Susun Cepat AI (Semua Soal)'}
            </button>
            <button
              type="button"
              disabled={isExportingPdf || visibleQuestions.length === 0}
              onClick={handleExportPdf}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#E05D44]/35 bg-[#FCEEEB] px-3.5 py-2 text-xs font-bold text-[#A63823] hover:bg-[#FADFD9] disabled:opacity-50 whitespace-nowrap transition-all cursor-pointer"
            >
              <FileDown className="h-3.5 w-3.5" />
              {isExportingPdf ? 'Menyiapkan PDF...' : 'Download PDF'}
            </button>
            <button
              type="button"
              disabled={isExportingWord || visibleQuestions.length === 0}
              onClick={handleExportWord}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#524E92]/30 bg-[#524E92]/10 px-3.5 py-2 text-xs font-bold text-[#524E92] hover:bg-[#524E92]/20 disabled:opacity-50 whitespace-nowrap transition-all cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              {isExportingWord ? 'Menyiapkan Word...' : 'Download Word'}
            </button>
            <button
              type="button"
              disabled={visibleQuestions.length === 0}
              onClick={() =>
                downloadKumpulanSoalExcel(metadata, visibleQuestions, showAnswerKey)
              }
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#7BAE99]/40 bg-[#EAF3EF] px-3.5 py-2 text-xs font-bold text-[#2D5E4B] hover:bg-[#D5E8E0] disabled:opacity-50 whitespace-nowrap transition-all cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Download Excel
            </button>
            <button
              type="button"
              disabled={visibleQuestions.length === 0}
              onClick={() =>
                void downloadKumpulanSoalHtmlA4(metadata, visibleQuestions, {
                  groupByType,
                  showAnswerKey,
                  showStudentHeader,
                  showTierLabel,
                })
              }
              title="Unduh satu file HTML lengkap siap cetak A4 (MathJax, SVG inline, grafik matplotlib, kisi-kisi, kunci & pembahasan)"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#383F4A]/20 bg-[#383F4A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#2C323B] disabled:opacity-50 whitespace-nowrap transition-all cursor-pointer"
            >
              <FileCode2 className="h-3.5 w-3.5 text-[#A4D1BE]" />
              Download HTML (A4)
            </button>
            <button
              type="button"
              disabled={visibleQuestions.length === 0}
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-[#7BAE99] hover:bg-[#6A9E89] px-4 py-2 text-xs font-bold text-white shadow-xs disabled:opacity-50 whitespace-nowrap transition-all cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak
            </button>
          </div>
        </div>

        {exportError && (() => {
          const failedQ = failedQuestionId
            ? questions.find((item) => item.id === failedQuestionId)
            : undefined;
          return (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E05D44]/35 bg-[#FCEEEB] px-4 py-3 text-xs font-bold text-[#A63823]"
            >
              <span>{exportError}</span>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {failedQ ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSingleLocalFallback(failedQ)}
                      className="rounded-xl border border-[#7BAE99]/40 bg-white px-3 py-1.5 text-[11px] font-bold text-[#2D5E4B] hover:bg-[#EAF3EF] cursor-pointer"
                    >
                      Susun Soal No. {failedQ.nomor} Lokal
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(generatingQuestionIds[failedQ.id])}
                      onClick={() => void handleGenerateAiQuestion(failedQ)}
                      className="rounded-xl bg-[#E05D44] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#C74B34] cursor-pointer"
                    >
                      Coba Ulang Soal No. {failedQ.nomor}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isBulkGenerating || visibleQuestions.length === 0}
                      onClick={handleBulkLocalFallback}
                      className="rounded-xl border border-[#7BAE99]/40 bg-white px-3 py-1.5 text-[11px] font-bold text-[#2D5E4B] hover:bg-[#EAF3EF] cursor-pointer"
                    >
                      Susun Otomatis Lokal
                    </button>
                    <button
                      type="button"
                      disabled={isBulkGenerating || visibleQuestions.length === 0}
                      onClick={() => void handleBulkFastGenerate(false)}
                      className="rounded-xl bg-[#E05D44] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#C74B34] cursor-pointer"
                    >
                      Coba Ulang AI
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setExportError(null);
                    setFailedQuestionId(null);
                  }}
                  className="rounded-xl border border-[#E05D44]/35 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#A63823] hover:bg-[#FCEEEB] cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          );
        })()}

        {similarPairs.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E05D44]/35 bg-[#FCEEEB] px-4 py-2.5 text-xs font-semibold text-[#A63823]">
            <span>
              Terdeteksi {similarPairs.length} pasang butir soal yang sama atau mirip (contoh: Soal No. {similarPairs[0].nomorA} &amp; No. {similarPairs[0].nomorB} — {similarPairs[0].reason}).
            </span>
            <button
              type="button"
              onClick={handleDeduplicateAllSimilar}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E05D44] hover:bg-[#C74B34] px-3 py-1.5 text-[11px] font-bold text-white whitespace-nowrap transition-colors cursor-pointer"
            >
              <Sparkles className="h-3 w-3" />
              Bedakan Soal Serupa
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-[#F6F7F9] p-1 border border-slate-200/60">
            {(
              [
                { id: 'ALL', label: `Semua (${questions.length})` },
                { id: 'PG', label: 'PG' },
                { id: 'JAWABAN_SINGKAT', label: 'Jawaban Singkat' },
                { id: 'MENJODOHKAN', label: 'Menjodohkan' },
                { id: 'ESAY', label: 'Esai' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  filterType === tab.id
                    ? 'bg-[#383F4A] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#2B313B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowKopEditor((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                showKopEditor
                  ? 'border-[#524E92] bg-[#524E92]/10 text-[#524E92]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F6F7F9]'
              }`}
            >
              <Settings2 className="h-3.5 w-3.5" />
              Sunting Kop Naskah
            </button>

            <button
              type="button"
              onClick={() => setGroupByType((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                groupByType
                  ? 'border-[#524E92] bg-[#524E92]/10 text-[#524E92]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F6F7F9]'
              }`}
            >
              {groupByType ? 'Dikelompokkan per Jenis' : 'Urutan Gabungan'}
            </button>

            <button
              type="button"
              onClick={() => setShowStudentHeader((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                showStudentHeader
                  ? 'border-[#524E92] bg-[#524E92]/10 text-[#524E92]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F6F7F9]'
              }`}
            >
              Identitas Siswa
            </button>

            <button
              type="button"
              onClick={() => setShowTierLabel((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                showTierLabel
                  ? 'border-[#524E92] bg-[#524E92]/10 text-[#524E92]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F6F7F9]'
              }`}
            >
              Keterangan LOTS/MOTS/HOTS
            </button>

            <button
              type="button"
              onClick={() => setShowAnswerKey((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                showAnswerKey
                  ? 'border-[#7BAE99] bg-[#EAF3EF] text-[#2D5E4B]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F6F7F9]'
              }`}
            >
              {showAnswerKey ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Kunci Jawaban Aktif
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Kunci Disembunyikan
                </>
              )}
            </button>

            <button
              type="button"
              disabled={questions.length === 0}
              onClick={handleShuffleQuestions}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-[#F6F7F9] disabled:opacity-50 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Acak Soal
            </button>

            <button
              type="button"
              disabled={questions.length === 0}
              onClick={handleRenumberSequential}
              title="Urutkan ulang nomor 1..N"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-[#F6F7F9] disabled:opacity-50 whitespace-nowrap transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Rapikan Nomor
            </button>
          </div>
        </div>

        {showKopEditor && (
          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Nama Sekolah
              </label>
              <input
                type="text"
                value={metadata.namaSekolah}
                onChange={(e) =>
                  onUpdateMetadata({ ...metadata, namaSekolah: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F7F9]/80 px-3 py-2 text-xs text-slate-900 focus:border-[#524E92] focus:bg-white focus:ring-2 focus:ring-[#524E92]/15 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Judul Ujian
              </label>
              <input
                type="text"
                value={metadata.judulUjian}
                onChange={(e) =>
                  onUpdateMetadata({ ...metadata, judulUjian: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F7F9]/80 px-3 py-2 text-xs text-slate-900 focus:border-[#524E92] focus:bg-white focus:ring-2 focus:ring-[#524E92]/15 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Tahun Ajaran
              </label>
              <input
                type="text"
                value={metadata.tahunAjaran}
                onChange={(e) =>
                  onUpdateMetadata({ ...metadata, tahunAjaran: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F7F9]/80 px-3 py-2 text-xs text-slate-900 focus:border-[#524E92] focus:bg-white focus:ring-2 focus:ring-[#524E92]/15 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Alokasi Waktu
              </label>
              <input
                type="text"
                value={metadata.alokasiWaktu}
                onChange={(e) =>
                  onUpdateMetadata({ ...metadata, alokasiWaktu: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F7F9]/80 px-3 py-2 text-xs text-slate-900 focus:border-[#524E92] focus:bg-white focus:ring-2 focus:ring-[#524E92]/15 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Nama Penyusun
              </label>
              <input
                type="text"
                value={metadata.penyusun}
                onChange={(e) =>
                  onUpdateMetadata({ ...metadata, penyusun: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F7F9]/80 px-3 py-2 text-xs text-slate-900 focus:border-[#524E92] focus:bg-white focus:ring-2 focus:ring-[#524E92]/15 focus:outline-none"
              />
            </div>
          </div>
        )}
      </section>

      {/* Lembar Kertas Naskah Soal A4 */}
      <article className="mx-auto max-w-[840px] rounded-[24px] border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs print:max-w-none print:rounded-none print:border-none print:p-0 print:shadow-none">
        <header className="border-b-2 border-slate-900 pb-4 text-center">
          <p className="text-xs font-bold tracking-wider text-slate-700 uppercase">
            {metadata.namaSekolah?.trim() || 'Satuan Pendidikan Belum Diisi'}
          </p>
          <h3 className="mt-1 text-lg font-extrabold tracking-tight text-slate-900 uppercase">
            {metadata.judulUjian?.trim() || 'Naskah Asesmen'}
          </h3>
          <p className="mt-0.5 text-xs font-medium text-slate-700">
            {metadata.kurikulum}
            {metadata.tahunAjaran?.trim()
              ? ` · Tahun Ajaran ${metadata.tahunAjaran}`
              : ''}
          </p>
        </header>

        <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-1.5 border-b border-slate-200 pb-4 text-xs sm:grid-cols-2 print:border-slate-300">
          <div className="flex gap-2">
            <span className="w-32 font-bold text-slate-700">Mata Pelajaran</span>
            <span className="text-slate-900">: {metadata.mataPelajaran?.trim() || '-'}</span>
          </div>
          <div className="flex gap-2">
            <span className="w-32 font-bold text-slate-700">Alokasi Waktu</span>
            <span className="text-slate-900">: {metadata.alokasiWaktu?.trim() || '-'}</span>
          </div>
          <div className="flex gap-2">
            <span className="w-32 font-bold text-slate-700">Kelas / Fase</span>
            <span className="text-slate-900">
              : {metadata.kelas?.trim() || '-'} / {metadata.fase?.trim() || '-'}
            </span>
          </div>
          <div className="flex gap-2">
            <span className="w-32 font-bold text-slate-700">Jumlah Soal</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              : {visibleQuestions.length} Butir
            </span>
          </div>
        </div>

        {showStudentHeader && (
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 p-3.5 text-xs sm:grid-cols-2 print:rounded-none print:border-slate-300">
            <div>Nama Lengkap : .........................................................</div>
            <div>Kelas / No. Absen : .................................................</div>
          </div>
        )}

        <div className="mt-4 rounded-2xl border border-slate-200/80 bg-[#F6F7F9] p-4 print:rounded-none print:border-slate-300 print:bg-white">
          <p className="text-xs font-extrabold text-slate-900 uppercase">
            Petunjuk Pengerjaan:
          </p>
          <textarea
            rows={4}
            placeholder="Tuliskan petunjuk pengerjaan untuk peserta didik..."
            value={metadata.petunjukUmum}
            onChange={(e) =>
              onUpdateMetadata({ ...metadata, petunjukUmum: e.target.value })
            }
            className="mt-1.5 w-full rounded-xl border border-transparent bg-transparent text-xs leading-relaxed text-slate-800 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
          />
        </div>

        <div className="mt-6 space-y-6">
          {visibleQuestions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-bold text-slate-800">
                {questions.length === 0
                  ? 'Belum ada naskah soal.'
                  : 'Belum ada butir soal untuk kategori yang dipilih.'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {questions.length === 0
                  ? 'Isi mata pelajaran, Bab, dan komposisi soal pada menu Profil Guru untuk menyusun naskah soal.'
                  : 'Pilih filter "Semua" atau ubah komposisi jenis soal pada menu Profil Guru.'}
              </p>
              {questions.length === 0 && onGoToDataSoal && (
                <button
                  type="button"
                  onClick={onGoToDataSoal}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-[#383F4A] hover:bg-[#2C323B] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
                >
                  Buka Profil Guru &amp; Tambah Bab
                </button>
              )}
            </div>
          ) : groupByType ? (
            (() => {
              let runningNumber = 1;
              return SECTION_META.map((sec) => {
                const items = visibleQuestions.filter((q) => q.type === sec.type);
                if (items.length === 0) return null;
                return (
                  <div key={sec.type} className="space-y-4">
                    <div className="border-b border-slate-300 pb-1.5">
                      <h4 className="text-sm font-extrabold text-slate-900">
                        BAGIAN {sec.roman}. {sec.title}
                      </h4>
                      <p className="text-xs italic text-slate-600">
                        {sec.instruction}
                      </p>
                    </div>
                    <div className="space-y-4">
                      {items.map((item) =>
                        renderQuestionBlock(item, runningNumber++)
                      )}
                    </div>
                  </div>
                );
              });
            })()
          ) : (
            <div className="space-y-4">
              {visibleQuestions.map((item, idx) =>
                renderQuestionBlock(item, idx + 1)
              )}
            </div>
          )}
        </div>

        {showAnswerKey && visibleQuestions.length > 0 && (
          <section className="mt-10 border-t-2 border-slate-900 pt-6 print-break-after">
            <h4 className="text-center text-sm font-extrabold text-slate-900 uppercase">
              Kunci Jawaban &amp; Pedoman Penskoran
            </h4>
            <p className="mt-0.5 text-center text-xs text-slate-600">
              {metadata.mataPelajaran} · {metadata.kelas} ({metadata.fase}) ·{' '}
              {metadata.kurikulum} ·{' '}
              {
                analyzeCpForSubjectAndPhase(
                  metadata.mataPelajaran,
                  metadata.fase,
                  metadata.kelas
                ).regulationShort
              }
            </p>

            <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200/80 print:rounded-none print:border-slate-300">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F6F7F9] text-slate-900 print:bg-slate-100">
                    <th className="w-12 border-b border-r border-slate-200 px-2.5 py-2.5 text-center font-bold print:border-slate-300">
                      No.
                    </th>
                    <th className="w-24 border-b border-r border-slate-200 px-2.5 py-2.5 text-center font-bold print:border-slate-300">
                      Tingkatan
                    </th>
                    <th className="w-36 border-b border-r border-slate-200 px-3 py-2.5 text-left font-bold print:border-slate-300">
                      Jenis Soal
                    </th>
                    <th className="border-b border-r border-slate-200 px-3 py-2.5 text-left font-bold print:border-slate-300">
                      Kunci Jawaban / Pedoman
                    </th>
                    <th className="w-16 border-b border-slate-200 px-2.5 py-2.5 text-center font-bold print:border-slate-300">
                      Bobot
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleQuestions.map((q, idx) => {
                    const tier =
                      q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);
                    const displayNum = groupByType
                      ? (() => {
                          let count = 0;
                          for (const sec of SECTION_META) {
                            const items = visibleQuestions.filter(
                              (x) => x.type === sec.type
                            );
                            for (const it of items) {
                              count++;
                              if (it.id === q.id) return count;
                            }
                          }
                          return idx + 1;
                        })()
                      : idx + 1;

                    return (
                      <tr key={q.id} className="align-top border-b border-slate-200 last:border-b-0 print:border-slate-300">
                        <td className="border-r border-slate-200 px-2.5 py-2 text-center font-mono font-bold tabular-nums print:border-slate-300">
                          {displayNum}
                        </td>
                        <td className="border-r border-slate-200 px-2.5 py-2 text-center font-mono font-bold text-[#524E92] print:text-slate-900 print:border-slate-300">
                          {tier}
                        </td>
                        <td className="border-r border-slate-200 px-3 py-2 text-slate-700 print:border-slate-300">
                          {SHORT_LABEL_JENIS_SOAL[q.type]}
                        </td>
                        <td className="border-r border-slate-200 px-3 py-2 whitespace-pre-line text-slate-900 print:border-slate-300">
                          {resolveQuestionFieldValue(q, metadata, {
                            id: 'key_row',
                            headerLabel: 'Kunci',
                            mappedField: 'kunci',
                          })}
                        </td>
                        <td className="px-2.5 py-2 text-center font-mono font-semibold tabular-nums">
                          {q.bobot}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <DocumentSignatureBlock metadata={metadata} />
      </article>
    </div>
  );
};
