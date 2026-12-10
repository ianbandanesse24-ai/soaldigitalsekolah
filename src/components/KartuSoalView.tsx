import React, { useState } from 'react';
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileSpreadsheet,
  FileText,
  Plus,
  Printer,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CognitiveLevel,
  ExamMetadata,
  QuestionItem,
  QuestionTier,
  QuestionType,
  ReferenceColumnDef,
  UploadedFormatAcuan,
} from '../types/exam';
import {
  analyzeCpForSubjectAndPhase,
  cleanTujuanPembelajaranText,
} from '../data/cpReferences';
import {
  cognitiveLevelForTier,
  DEFAULT_KARTU_SOAL_FIELDS,
  LEVEL_KOGNITIF_OPTIONS,
  redistributeBobotTotal100,
  SHORT_LABEL_JENIS_SOAL,
  tierFromCognitiveLevel,
} from '../data/defaultExamData';
import {
  doesIndikatorMismatchType,
  generateAutoCustomFieldValue,
  generateDefaultPembahasan,
  generateDefaultTujuanPembelajaran,
  generateSmartDraftContentForQuestion,
  normalizeCustomFieldKey,
  syncIndikatorDenganBentukSoal,
  syncQuestionForTypeChange,
} from '../utils/autoFillAcuan';
import {
  applyVisualAdaptationToQuestion,
  indicatorRequiresImage,
} from '../utils/visualHelpers';
import { makeQuestionUniqueAgainstOthers } from '../utils/questionDeduplication';
import {
  downloadKartuSoalExcel,
  downloadKartuSoalPdf,
  downloadKartuSoalWord,
  downloadTemplateAcuanKartuSoal,
  resolveQuestionFieldValue,
} from '../utils/exportHelpers';
import {
  generateCodeExecutionChart,
  regenerateQuestionImage,
} from '../utils/aiQuestionGenerator';
import { useMathFieldEditor } from '../hooks/useMathFieldEditor';
import { DocumentSignatureBlock } from './DocumentSignatureBlock';
import { FormatAcuanUploader } from './FormatAcuanUploader';
import { MathSymbolBar } from './MathSymbolBar';
import { QuestionImageControl } from './QuestionImageControl';
import { QuestionVisualDisplay } from './QuestionVisualDisplay';

interface KartuSoalViewProps {
  metadata: ExamMetadata;
  questions: QuestionItem[];
  fields: ReferenceColumnDef[];
  acuan: UploadedFormatAcuan | null;
  onUpdateMetadata: (next: ExamMetadata) => void;
  onUpdateQuestions: (next: QuestionItem[]) => void;
  onApplyAcuan: (
    acuan: UploadedFormatAcuan | null,
    nextFields: ReferenceColumnDef[]
  ) => void;
  onUpdateFields: (nextFields: ReferenceColumnDef[]) => void;
  onSmartFill?: () => void;
  smartFillNotice?: string | null;
  onGoToDataSoal?: () => void;
}

export const KartuSoalView: React.FC<KartuSoalViewProps> = ({
  metadata,
  questions,
  fields,
  acuan,
  onUpdateMetadata,
  onUpdateQuestions,
  onApplyAcuan,
  onUpdateFields,
  onSmartFill,
  smartFillNotice,
  onGoToDataSoal,
}) => {
  const [viewMode, setViewMode] = useState<'single' | 'all'>('single');
  const [activeIndex, setActiveIndex] = useState(0);
  const [showMathBar, setShowMathBar] = useState(true);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const {
    activeFieldLabel,
    bindMathField,
    insertAtCursor,
    convertActiveNotation,
  } = useMathFieldEditor();

  const safeIndex = Math.min(activeIndex, Math.max(0, questions.length - 1));
  const displayedQuestions =
    viewMode === 'all'
      ? questions
      : questions[safeIndex]
      ? [questions[safeIndex]]
      : [];

  const updateQuestion = (id: string, patch: Partial<QuestionItem>) => {
    const updated = questions.map((q) => {
      if (q.id !== id) return q;

      const nextManualFields = { ...(q.manualFields || {}) };
      if (patch.kdCp !== undefined) nextManualFields.kdCp = true;
      if (patch.tujuanPembelajaran !== undefined) nextManualFields.tujuanPembelajaran = true;
      if (patch.indikator !== undefined) nextManualFields.indikator = true;
      if (patch.pembahasan !== undefined) nextManualFields.pembahasan = true;
      if (patch.sumberBuku !== undefined) nextManualFields.sumberBuku = true;
      if (patch.customFields !== undefined) {
        const prevCustom = q.customFields || {};
        const changedKeys = Object.keys(patch.customFields).filter(
          (k) => patch.customFields![k] !== prevCustom[k]
        );
        if (changedKeys.length > 0) {
          nextManualFields.customKeys = Array.from(
            new Set([...(nextManualFields.customKeys || []), ...changedKeys])
          );
        }
      }

      const editedDraftContent =
        patch.rumusanSoal !== undefined ||
        patch.opsiPg !== undefined ||
        patch.kunciPg !== undefined ||
        patch.kunciSingkat !== undefined ||
        patch.kunciEsai !== undefined ||
        patch.pasanganMenjodohkan !== undefined;

      const merged: QuestionItem = {
        ...q,
        ...patch,
        manualFields: nextManualFields,
        ...(editedDraftContent ? { isAutoDraft: false } : {}),
      };

      if (
        (patch.levelKognitif !== undefined || patch.tingkatanSoal !== undefined) &&
        patch.tujuanPembelajaran === undefined &&
        !nextManualFields.tujuanPembelajaran
      ) {
        merged.tujuanPembelajaran = generateDefaultTujuanPembelajaran(
          merged,
          metadata
        );
      }

      if (patch.type !== undefined) {
        return syncQuestionForTypeChange(merged, patch.type, metadata);
      }

      const contentChanged =
        patch.indikator !== undefined ||
        patch.rumusanSoal !== undefined ||
        patch.opsiPg !== undefined ||
        patch.kunciSingkat !== undefined ||
        patch.pasanganMenjodohkan !== undefined;
      if (contentChanged) {
        const needsVisual =
          Boolean(merged.butuhGambar) ||
          indicatorRequiresImage(merged.indikator, merged.rumusanSoal);
        if (needsVisual && merged.jenisGambar !== 'manual') {
          return applyVisualAdaptationToQuestion(
            { ...merged, butuhGambar: true },
            metadata,
            true,
            merged.jenisGambar === 'svg' || patch.indikator !== undefined
          );
        }
      }
      return merged;
    });
    const shouldRedistributeBobot =
      patch.type !== undefined ||
      patch.tingkatanSoal !== undefined ||
      patch.levelKognitif !== undefined;
    onUpdateQuestions(
      shouldRedistributeBobot ? redistributeBobotTotal100(updated) : updated
    );
  };

  const regenerateFromIndikator = (id: string) => {
    const updated = questions.map((q) => {
      if (q.id !== id) return q;
      const tp =
        q.tujuanPembelajaran || generateDefaultTujuanPembelajaran(q, metadata);
      const syncedInd =
        q.indikator?.trim() && doesIndikatorMismatchType(q.indikator, q.type)
          ? syncIndikatorDenganBentukSoal(q.indikator, q, metadata, tp)
          : q.indikator;
      const keepsVisual =
        Boolean(q.butuhGambar) || indicatorRequiresImage(syncedInd, q.rumusanSoal);
      const prepared: QuestionItem = {
        ...q,
        indikator: syncedInd,
        butuhGambar: keepsVisual,
        ...(q.jenisGambar !== 'manual'
          ? { jenisGambar: undefined, kodeSvg: '', gambarUrl: '', deskripsiGambar: '' }
          : {}),
        isAutoDraft: true,
        manualFields: {
          ...(q.manualFields || {}),
          indikator: Boolean(syncedInd?.trim()),
        },
      };
      const draft = generateSmartDraftContentForQuestion(
        prepared,
        metadata,
        tp,
        true,
        true,
        Math.max(0, prepared.nomor - 1)
      );
      return makeQuestionUniqueAgainstOthers(
        draft,
        questions.filter((item) => item.id !== id),
        metadata,
        generateSmartDraftContentForQuestion,
        Math.max(1, prepared.nomor * 17)
      );
    });
    onUpdateQuestions(updated);
  };

  const handleToggleOptionE = (q: QuestionItem) => {
    const nextUseE = !q.useOptionE;
    updateQuestion(q.id, {
      useOptionE: nextUseE,
      kunciPg: !nextUseE && q.kunciPg === 'E' ? 'A' : q.kunciPg,
    });
  };

  const handleAddMatchingPair = (q: QuestionItem) => {
    const nextIdx = q.pasanganMenjodohkan.length + 1;
    updateQuestion(q.id, {
      pasanganMenjodohkan: [
        ...q.pasanganMenjodohkan,
        {
          id: `pair_${Date.now()}_${nextIdx}`,
          premise: `Pernyataan ${nextIdx}`,
          match: `Pasangan ${nextIdx}`,
        },
      ],
    });
  };

  const handleRemoveMatchingPair = (q: QuestionItem, pairId: string) => {
    if (q.pasanganMenjodohkan.length <= 1) return;
    updateQuestion(q.id, {
      pasanganMenjodohkan: q.pasanganMenjodohkan.filter((p) => p.id !== pairId),
    });
  };

  const handleExportPdf = async () => {
    setExportError(null);
    setIsExportingPdf(true);
    try {
      await downloadKartuSoalPdf(metadata, questions, fields);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal membuat berkas PDF Kartu Soal.'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportWord = async () => {
    setExportError(null);
    try {
      await downloadKartuSoalWord(metadata, questions, fields);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal membuat berkas Word Kartu Soal.'
      );
    }
  };

  const renderFieldValueControl = (q: QuestionItem, f: ReferenceColumnDef) => {
    switch (f.mappedField) {
      case 'kdCp':
        return (
          <textarea
            rows={2}
            value={q.kdCp}
            onFocus={bindMathField(`Kartu #${q.nomor} · ${f.headerLabel}`, (next) =>
              updateQuestion(q.id, { kdCp: next })
            )}
            onChange={(e) => updateQuestion(q.id, { kdCp: e.target.value })}
            className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
          />
        );
      case 'tujuanPembelajaran': {
        const tpVal = cleanTujuanPembelajaranText(
          q.tujuanPembelajaran ||
            generateDefaultTujuanPembelajaran(q, metadata)
        );
        return (
          <textarea
            rows={2}
            value={tpVal}
            onFocus={bindMathField(
              `Kartu #${q.nomor} · ${f.headerLabel}`,
              (next) => updateQuestion(q.id, { tujuanPembelajaran: next })
            )}
            onChange={(e) =>
              updateQuestion(q.id, { tujuanPembelajaran: e.target.value })
            }
            className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
          />
        );
      }
      case 'materi':
        return (
          <input
            type="text"
            value={q.materi}
            onFocus={bindMathField(`Kartu #${q.nomor} · ${f.headerLabel}`, (next) =>
              updateQuestion(q.id, { materi: next })
            )}
            onChange={(e) => updateQuestion(q.id, { materi: e.target.value })}
            className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:p-0"
          />
        );
      case 'indikator':
        return (
          <textarea
            rows={2}
            value={q.indikator}
            onFocus={bindMathField(`Kartu #${q.nomor} · ${f.headerLabel}`, (next) =>
              updateQuestion(q.id, { indikator: next })
            )}
            onChange={(e) => updateQuestion(q.id, { indikator: e.target.value })}
            className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
          />
        );
      case 'tingkatanSoal': {
        const currentTier =
          q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);
        return (
          <select
            value={currentTier}
            onChange={(e) => {
              const nextTier = e.target.value as QuestionTier;
              const nextLevel =
                tierFromCognitiveLevel(q.levelKognitif) === nextTier
                  ? q.levelKognitif
                  : cognitiveLevelForTier(nextTier);
              updateQuestion(q.id, {
                tingkatanSoal: nextTier,
                levelKognitif: nextLevel,
              });
            }}
            className="rounded-lg border border-transparent bg-transparent px-1.5 py-1 font-mono text-xs font-semibold text-[#524E92] hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:appearance-none print:border-none print:p-0 cursor-pointer"
          >
            <option value="LOTS">LOTS</option>
            <option value="MOTS">MOTS</option>
            <option value="HOTS">HOTS</option>
          </select>
        );
      }
      case 'levelKognitif':
        return (
          <select
            value={q.levelKognitif}
            onChange={(e) => {
              const nextLevel = e.target.value as CognitiveLevel;
              updateQuestion(q.id, {
                levelKognitif: nextLevel,
                tingkatanSoal: tierFromCognitiveLevel(nextLevel),
              });
            }}
            className="rounded border border-transparent bg-transparent px-1.5 py-1 font-mono text-xs font-semibold text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:appearance-none print:border-none print:p-0"
          >
            {LEVEL_KOGNITIF_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        );
      case 'type':
        return (
          <select
            value={q.type}
            onChange={(e) =>
              updateQuestion(q.id, { type: e.target.value as QuestionType })
            }
            className="rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:appearance-none print:border-none print:p-0"
          >
            {(Object.keys(SHORT_LABEL_JENIS_SOAL) as QuestionType[]).map((t) => (
              <option key={t} value={t}>
                {SHORT_LABEL_JENIS_SOAL[t]}
              </option>
            ))}
          </select>
        );
      case 'sumberBuku':
        return (
          <input
            type="text"
            value={q.sumberBuku}
            onFocus={bindMathField(`Kartu #${q.nomor} · ${f.headerLabel}`, (next) =>
              updateQuestion(q.id, { sumberBuku: next })
            )}
            onChange={(e) => updateQuestion(q.id, { sumberBuku: e.target.value })}
            className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:p-0"
          />
        );
      case 'pembahasan': {
        const pembVal =
          q.pembahasan || generateDefaultPembahasan(q, metadata);
        return (
          <textarea
            rows={2}
            value={pembVal}
            onFocus={bindMathField(`Kartu #${q.nomor} · ${f.headerLabel}`, (next) =>
              updateQuestion(q.id, { pembahasan: next })
            )}
            onChange={(e) => updateQuestion(q.id, { pembahasan: e.target.value })}
            className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
          />
        );
      }
      case 'namaSekolah':
        return (
          <input
            type="text"
            value={metadata.namaSekolah}
            onChange={(e) =>
              onUpdateMetadata({ ...metadata, namaSekolah: e.target.value })
            }
            className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:p-0"
          />
        );
      case 'penyusun':
        return (
          <input
            type="text"
            value={metadata.penyusun}
            onChange={(e) =>
              onUpdateMetadata({ ...metadata, penyusun: e.target.value })
            }
            className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:p-0"
          />
        );
      case 'tahunAjaran':
        return (
          <input
            type="text"
            value={metadata.tahunAjaran}
            onChange={(e) =>
              onUpdateMetadata({ ...metadata, tahunAjaran: e.target.value })
            }
            className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:p-0"
          />
        );
      case 'alokasiWaktu':
        return (
          <input
            type="text"
            value={metadata.alokasiWaktu}
            onChange={(e) =>
              onUpdateMetadata({ ...metadata, alokasiWaktu: e.target.value })
            }
            className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:p-0"
          />
        );
      case 'custom': {
        const normKey = normalizeCustomFieldKey(f.headerLabel);
        const currentVal =
          q.customFields?.[normKey] ||
          (f.customValue && f.customValue !== '-' ? f.customValue : '') ||
          generateAutoCustomFieldValue(f.headerLabel, q, metadata);
        return (
          <textarea
            rows={2}
            value={currentVal}
            onFocus={bindMathField(
              `Kartu #${q.nomor} · ${f.headerLabel}`,
              (next) =>
                updateQuestion(q.id, {
                  customFields: { ...(q.customFields || {}), [normKey]: next },
                })
            )}
            onChange={(e) =>
              updateQuestion(q.id, {
                customFields: {
                  ...(q.customFields || {}),
                  [normKey]: e.target.value,
                },
              })
            }
            className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
          />
        );
      }
      default:
        return (
          <span className="whitespace-pre-line text-slate-900">
            {resolveQuestionFieldValue(q, metadata, f)}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <FormatAcuanUploader
        title="4. Kartu Soal — Unggah Format Acuan"
        description="Unggah format acuan Kartu Soal (.docx, .xlsx, .csv, .pdf, atau gambar). Susunan field dan seluruh isian Kartu Soal, Rumusan, Kunci, serta Pembahasan akan terisi cerdas mengikuti acuan Anda."
        itemLabel="Field Kartu"
        acuan={acuan}
        columns={fields}
        defaultColumns={DEFAULT_KARTU_SOAL_FIELDS}
        onApplyAcuan={onApplyAcuan}
        onUpdateColumns={onUpdateFields}
        onDownloadSampleTemplate={downloadTemplateAcuanKartuSoal}
        onSmartFill={onSmartFill}
        smartFillNotice={smartFillNotice}
      />

      {/* Toolbar Navigasi, Simbol Matematika & Download Kartu Soal */}
      <section className="no-print rounded-[24px] border border-slate-200/80 bg-white px-5 py-5 sm:px-7 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-2xl bg-[#F6F7F9] p-1 border border-slate-200/60">
              <button
                type="button"
                onClick={() => setViewMode('single')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === 'single'
                    ? 'bg-[#383F4A] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#2B313B]'
                }`}
              >
                Satu Kartu
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === 'all'
                    ? 'bg-[#383F4A] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#2B313B]'
                }`}
              >
                Semua Kartu ({questions.length})
              </button>
            </div>

            {viewMode === 'single' && questions.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeIndex <= 0}
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  aria-label="Kartu sebelumnya"
                  className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-[#F6F7F9] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <select
                  value={safeIndex}
                  onChange={(e) => setActiveIndex(Number(e.target.value))}
                  className="max-w-[240px] sm:max-w-xs rounded-xl border border-slate-200 bg-[#F6F7F9] px-3 py-2 font-mono text-xs font-bold text-[#2B313B] focus:border-[#524E92] focus:bg-white focus:outline-none cursor-pointer"
                >
                  {questions.map((q, idx) => (
                    <option key={q.id} value={idx}>
                      Kartu #{q.nomor} — {SHORT_LABEL_JENIS_SOAL[q.type]} ({q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={safeIndex >= questions.length - 1}
                  onClick={() =>
                    setActiveIndex((i) => Math.min(questions.length - 1, i + 1))
                  }
                  aria-label="Kartu berikutnya"
                  className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-[#F6F7F9] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMathBar((v) => !v)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                showMathBar
                  ? 'border-[#383F4A] bg-[#383F4A] text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F6F7F9]'
              }`}
            >
              <Calculator className="h-3.5 w-3.5" />
              {showMathBar ? 'Tutup Simbol' : 'Simbol & Rumus'}
            </button>
            <button
              type="button"
              disabled={isExportingPdf || questions.length === 0}
              onClick={handleExportPdf}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#E05D44]/35 bg-[#FCEEEB] px-3.5 py-2 text-xs font-bold text-[#A63823] hover:bg-[#FADFD9] disabled:opacity-50 whitespace-nowrap transition-all cursor-pointer"
            >
              <FileDown className="h-3.5 w-3.5" />
              {isExportingPdf ? 'Menyiapkan PDF...' : 'Download PDF'}
            </button>
            <button
              type="button"
              disabled={questions.length === 0}
              onClick={handleExportWord}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#524E92]/30 bg-[#524E92]/10 px-3.5 py-2 text-xs font-bold text-[#524E92] hover:bg-[#524E92]/20 disabled:opacity-50 whitespace-nowrap transition-all cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              Download Word
            </button>
            <button
              type="button"
              disabled={questions.length === 0}
              onClick={() => downloadKartuSoalExcel(metadata, questions, fields)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#7BAE99]/40 bg-[#EAF3EF] px-3.5 py-2 text-xs font-bold text-[#2D5E4B] hover:bg-[#D5E8E0] disabled:opacity-50 whitespace-nowrap transition-all cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Download Excel
            </button>
            <button
              type="button"
              disabled={questions.length === 0}
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-[#7BAE99] hover:bg-[#6A9E89] px-4 py-2 text-xs font-bold text-white shadow-xs disabled:opacity-50 whitespace-nowrap transition-all cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak
            </button>
          </div>
        </div>

        {exportError && (
          <p
            role="alert"
            className="rounded-2xl border border-[#E05D44]/35 bg-[#FCEEEB] px-4 py-2.5 text-xs font-bold text-[#A63823]"
          >
            {exportError}
          </p>
        )}

        {showMathBar && (
          <MathSymbolBar
            activeFieldLabel={activeFieldLabel}
            onInsertSymbol={insertAtCursor}
            onConvertActiveNotation={convertActiveNotation}
          />
        )}
      </section>

      {/* Lembar Kartu Soal */}
      <div className="space-y-6">
        {displayedQuestions.length === 0 && (
          <div className="rounded-[24px] border border-slate-200/80 bg-white px-6 py-12 text-center shadow-xs">
            <p className="text-sm font-bold text-slate-800">
              Belum ada Kartu Soal aktif.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Tambahkan Bab &amp; Lingkup Materi pada menu <strong className="text-slate-700">Profil Guru</strong> untuk membuat Kartu Soal secara otomatis.
            </p>
            {onGoToDataSoal && (
              <button
                type="button"
                onClick={onGoToDataSoal}
                className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-[#524E92] hover:bg-[#433F7A] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
              >
                Buka Profil Guru &amp; Tambah Bab
              </button>
            )}
          </div>
        )}
        {displayedQuestions.map((q, cardIdx) => {
          const kunciText = resolveQuestionFieldValue(q, metadata, {
            id: 'kunci_preview',
            headerLabel: 'Kunci',
            mappedField: 'kunci',
          });

          return (
            <article
              key={q.id}
              className={`rounded-[24px] border border-slate-200/80 bg-white p-5 sm:p-7 shadow-xs print:rounded-none print:border-slate-800 print:p-5 print:shadow-none print-break-inside-avoid ${
                viewMode === 'all' && cardIdx < displayedQuestions.length - 1
                  ? 'print-break-after'
                  : ''
              }`}
            >
              {/* Kop Kartu Soal */}
              <div className="border-b-2 border-slate-800 pb-3.5 text-center">
                <h3 className="text-base font-extrabold tracking-wide text-slate-900 uppercase">
                  Kartu Soal {SHORT_LABEL_JENIS_SOAL[q.type]}
                </h3>
                <p className="text-xs font-medium text-slate-700">
                  {metadata.namaSekolah} · {metadata.kurikulum} · Tahun Ajaran{' '}
                  {metadata.tahunAjaran}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#524E92] print:text-slate-700">
                  {metadata.cpAcuanRegulasi ||
                    analyzeCpForSubjectAndPhase(
                      metadata.mataPelajaran,
                      metadata.fase,
                      metadata.kelas
                    ).regulationFull}
                </p>
              </div>

              {/* Identitas Kartu */}
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-1.5 rounded-2xl border border-slate-200/80 bg-[#F6F7F9] p-4 text-xs sm:grid-cols-2 print:rounded-none print:border-slate-300 print:bg-white">
                <div className="flex gap-2">
                  <span className="w-32 font-bold text-slate-700 shrink-0">
                    Mata Pelajaran
                  </span>
                  <span className="text-slate-900">: {metadata.mataPelajaran}</span>
                </div>
                <div className="flex gap-2">
                  <span className="w-32 font-bold text-slate-700 shrink-0">
                    Kurikulum
                  </span>
                  <span className="text-slate-900">: {metadata.kurikulum}</span>
                </div>
                <div className="flex gap-2">
                  <span className="w-32 font-bold text-slate-700 shrink-0">
                    Kelas / Fase
                  </span>
                  <span className="text-slate-900">
                    : {metadata.kelas} / {metadata.fase}
                  </span>
                </div>
                <div className="flex gap-2">
                  <span className="w-32 font-bold text-slate-700 shrink-0">
                    Nomor Soal
                  </span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    : {q.nomor}
                  </span>
                </div>
                <div className="flex gap-2">
                  <span className="w-32 font-bold text-slate-700 shrink-0">
                    Penyusun
                  </span>
                  <span className="text-slate-900">: {metadata.penyusun}</span>
                </div>
                <div className="flex gap-2">
                  <span className="w-32 font-bold text-slate-700 shrink-0">
                    Bentuk Soal
                  </span>
                  <span className="text-slate-900">
                    : {SHORT_LABEL_JENIS_SOAL[q.type]}
                  </span>
                </div>
                <div className="flex gap-2">
                  <span className="w-32 font-bold text-slate-700 shrink-0">
                    Tingkatan Soal
                  </span>
                  <span className="font-mono font-bold text-[#524E92] print:text-slate-900">
                    : {q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif)}
                  </span>
                </div>
              </div>

              {/* Tabel Field Acuan Kartu Soal */}
              <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200/80 print:rounded-none print:border-slate-300">
                <table className="w-full border-collapse text-xs">
                  <tbody>
                    {fields.map((f) => (
                      <tr key={f.id} className="border-b border-slate-200 last:border-b-0 align-top print:border-slate-300">
                        <th className="w-1/3 border-r border-slate-200 bg-[#F6F7F9] px-3.5 py-2.5 text-left font-bold text-slate-800 print:bg-white print:border-slate-300">
                          {f.headerLabel}
                        </th>
                        <td className="px-3 py-2 text-slate-900">
                          {renderFieldValueControl(q, f)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Kotak Rumusan Butir Soal */}
              <div className="mt-4 rounded-2xl border border-slate-200/80 overflow-hidden print:rounded-none print:border-slate-300">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-[#F6F7F9] px-4 py-2.5 print:bg-slate-50 print:border-slate-300">
                  <span className="text-xs font-extrabold text-slate-900 uppercase">
                    Rumusan Butir Soal (Nomor {q.nomor})
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => regenerateFromIndikator(q.id)}
                      title="Buat atau perbarui butir soal mengikuti petunjuk Indikator Soal"
                      className="no-print inline-flex items-center gap-1 rounded-xl border border-[#524E92]/30 bg-[#524E92]/10 px-2.5 py-1 text-[11px] font-bold text-[#524E92] hover:bg-[#524E92]/20 transition-colors cursor-pointer"
                    >
                      <Sparkles className="h-3 w-3" />
                      Buat Soal Sesuai Indikator
                    </button>
                    <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">
                      Tingkatan {q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif)} · Level {q.levelKognitif} · Bobot {q.bobot}
                    </span>
                  </div>
                </div>
                <div className="p-4 text-sm text-slate-900 space-y-3">
                  {q.gambarPosisi !== 'bawah' && (
                    <QuestionVisualDisplay
                      questionNumber={q.nomor}
                      gambarUrl={q.gambarUrl}
                      kodeSvg={q.kodeSvg}
                      jenisGambar={q.jenisGambar}
                      gambarKeterangan={q.gambarKeterangan}
                    />
                  )}

                  <textarea
                    rows={3}
                    value={q.rumusanSoal}
                    onFocus={bindMathField(
                      `Kartu #${q.nomor} · Rumusan Soal`,
                      (next) => updateQuestion(q.id, { rumusanSoal: next })
                    )}
                    onChange={(e) =>
                      updateQuestion(q.id, { rumusanSoal: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200/80 p-2.5 text-sm text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:ring-2 focus:ring-[#524E92]/15 focus:outline-none print:border-none print:p-0 print:resize-none"
                  />

                  {q.gambarPosisi === 'bawah' && (
                    <QuestionVisualDisplay
                      questionNumber={q.nomor}
                      gambarUrl={q.gambarUrl}
                      kodeSvg={q.kodeSvg}
                      jenisGambar={q.jenisGambar}
                      gambarKeterangan={q.gambarKeterangan}
                    />
                  )}

                  <div className="no-print pt-2 border-t border-slate-100">
                    <QuestionImageControl
                      questionNumber={q.nomor}
                      gambarUrl={q.gambarUrl}
                      kodeSvg={q.kodeSvg}
                      jenisGambar={q.jenisGambar}
                      gambarKeterangan={q.gambarKeterangan}
                      gambarPosisi={q.gambarPosisi}
                      codeExecutionPython={q.codeExecutionPython}
                      codeExecutionOutput={q.codeExecutionOutput}
                      onChange={(patch) => updateQuestion(q.id, patch)}
                      onRegenerateImage={async () => {
                        const patch = await regenerateQuestionImage(q, metadata);
                        updateQuestion(q.id, patch);
                      }}
                      onGenerateCodeExecutionChart={async () => {
                        const patch = await generateCodeExecutionChart(q, metadata);
                        updateQuestion(q.id, patch);
                      }}
                    />
                  </div>

                  {q.type === 'PG' && (
                    <div className="space-y-2 pl-1 text-sm">
                      {(['A', 'B', 'C', 'D', ...(q.useOptionE ? ['E'] : [])] as const).map(
                        (optKey) => (
                          <div key={optKey} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`ks-kunci-${q.id}`}
                              checked={q.kunciPg === optKey}
                              onChange={() =>
                                updateQuestion(q.id, {
                                  kunciPg: optKey as 'A' | 'B' | 'C' | 'D' | 'E',
                                })
                              }
                              title={`Jadikan ${optKey} sebagai kunci`}
                              className="no-print accent-[#524E92] text-[#524E92] cursor-pointer"
                            />
                            <span className="font-mono font-bold text-slate-800">
                              {optKey}.
                            </span>
                            <input
                              type="text"
                              value={q.opsiPg[optKey as 'A' | 'B' | 'C' | 'D' | 'E']}
                              onFocus={bindMathField(
                                `Kartu #${q.nomor} · Opsi ${optKey}`,
                                (next) =>
                                  updateQuestion(q.id, {
                                    opsiPg: {
                                      ...q.opsiPg,
                                      [optKey]: next,
                                    },
                                  })
                              )}
                              onChange={(e) =>
                                updateQuestion(q.id, {
                                  opsiPg: {
                                    ...q.opsiPg,
                                    [optKey]: e.target.value,
                                  },
                                })
                              }
                              className="flex-1 rounded-xl border border-slate-200/80 px-2.5 py-1.5 text-sm text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:ring-2 focus:ring-[#524E92]/15 focus:outline-none print:border-none print:p-0"
                            />
                          </div>
                        )
                      )}

                      <div className="no-print pt-1">
                        <button
                          type="button"
                          onClick={() => handleToggleOptionE(q)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-[#F6F7F9] transition-colors cursor-pointer"
                        >
                          {q.useOptionE ? 'Hapus Opsi E' : '+ Tambah Opsi E'}
                        </button>
                      </div>
                    </div>
                  )}

                  {q.type === 'JAWABAN_SINGKAT' && (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 text-xs text-slate-600 print:rounded-none print:bg-white">
                      Area Jawaban Siswa: ........................................................................
                    </div>
                  )}

                  {q.type === 'MENJODOHKAN' && (
                    <div className="space-y-2">
                      <div className="overflow-x-auto rounded-xl border border-slate-200/80 print:rounded-none print:border-slate-300">
                        <table className="w-full border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#F6F7F9] print:bg-slate-50">
                              <th className="border-b border-r border-slate-200 px-3 py-2 text-left font-bold print:border-slate-300">
                                Premis / Pernyataan (Kolom A)
                              </th>
                              <th className="border-b border-r border-slate-200 px-3 py-2 text-left font-bold print:border-slate-300 last:border-r-0">
                                Pasangan Benar (Kolom B)
                              </th>
                              <th className="no-print w-12 border-b border-slate-200 px-2 py-2 text-center font-bold">
                                Hapus
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {q.pasanganMenjodohkan.map((pair, idx) => (
                              <tr key={pair.id} className="border-b border-slate-200 last:border-b-0 print:border-slate-300">
                                <td className="border-r border-slate-200 px-2.5 py-1.5 print:border-slate-300">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono text-slate-500">
                                      {idx + 1}.
                                    </span>
                                    <input
                                      type="text"
                                      value={pair.premise}
                                      onFocus={bindMathField(
                                        `Kartu #${q.nomor} · Premis ${idx + 1}`,
                                        (next) =>
                                          updateQuestion(q.id, {
                                            pasanganMenjodohkan:
                                              q.pasanganMenjodohkan.map((p) =>
                                                p.id === pair.id
                                                  ? { ...p, premise: next }
                                                  : p
                                              ),
                                          })
                                      )}
                                      onChange={(e) =>
                                        updateQuestion(q.id, {
                                          pasanganMenjodohkan:
                                            q.pasanganMenjodohkan.map((p) =>
                                              p.id === pair.id
                                                ? { ...p, premise: e.target.value }
                                                : p
                                            ),
                                        })
                                      }
                                      className="w-full rounded-lg border border-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:outline-none print:border-none print:p-0"
                                    />
                                  </div>
                                </td>
                                <td className="border-r border-slate-200 px-2.5 py-1.5 print:border-slate-300 last:border-r-0">
                                  <input
                                    type="text"
                                    value={pair.match}
                                    onFocus={bindMathField(
                                      `Kartu #${q.nomor} · Pasangan ${idx + 1}`,
                                      (next) =>
                                        updateQuestion(q.id, {
                                          pasanganMenjodohkan:
                                            q.pasanganMenjodohkan.map((p) =>
                                              p.id === pair.id
                                                ? { ...p, match: next }
                                                : p
                                            ),
                                        })
                                    )}
                                    onChange={(e) =>
                                      updateQuestion(q.id, {
                                        pasanganMenjodohkan:
                                          q.pasanganMenjodohkan.map((p) =>
                                            p.id === pair.id
                                              ? { ...p, match: e.target.value }
                                              : p
                                          ),
                                      })
                                    }
                                    className="w-full rounded-lg border border-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:outline-none print:border-none print:p-0"
                                  />
                                </td>
                                <td className="no-print px-2 py-1.5 text-center">
                                  <button
                                    type="button"
                                    disabled={q.pasanganMenjodohkan.length <= 1}
                                    onClick={() =>
                                      handleRemoveMatchingPair(q, pair.id)
                                    }
                                    title="Hapus pasangan"
                                    className="rounded-lg p-1 text-[#E05D44] hover:bg-[#FCEEEB] disabled:opacity-30 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="no-print">
                        <button
                          type="button"
                          onClick={() => handleAddMatchingPair(q)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-[#F6F7F9] transition-colors cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Tambah Pasangan
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Kunci, Pembahasan & Catatan Telaah */}
              <div className="mt-4 grid grid-cols-1 rounded-2xl border border-slate-200/80 sm:grid-cols-2 overflow-hidden print:rounded-none print:border-slate-300">
                <div className="border-b border-slate-200/80 p-4 sm:border-b-0 sm:border-r space-y-2.5 print:border-slate-300">
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">
                      Kunci Jawaban / Pedoman Penskoran
                    </p>
                    {q.type === 'JAWABAN_SINGKAT' ? (
                      <input
                        type="text"
                        value={q.kunciSingkat}
                        onFocus={bindMathField(
                          `Kartu #${q.nomor} · Kunci Jawaban Singkat`,
                          (next) => updateQuestion(q.id, { kunciSingkat: next })
                        )}
                        onChange={(e) =>
                          updateQuestion(q.id, { kunciSingkat: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F6F7F9] p-2.5 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:bg-white print:p-0"
                      />
                    ) : q.type === 'ESAY' ? (
                      <textarea
                        rows={3}
                        value={q.kunciEsai}
                        onFocus={bindMathField(
                          `Kartu #${q.nomor} · Pedoman Jawaban Esai`,
                          (next) => updateQuestion(q.id, { kunciEsai: next })
                        )}
                        onChange={(e) =>
                          updateQuestion(q.id, { kunciEsai: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F6F7F9] p-2.5 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:bg-white print:p-0 print:resize-none"
                      />
                    ) : (
                      <p className="mt-1.5 whitespace-pre-line text-xs font-medium text-slate-900">
                        {kunciText}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Pembahasan / Langkah Penyelesaian
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Tulis langkah perhitungan, rumus, atau pembahasan singkat..."
                      value={q.pembahasan || ''}
                      onFocus={bindMathField(
                        `Kartu #${q.nomor} · Pembahasan`,
                        (next) => updateQuestion(q.id, { pembahasan: next })
                      )}
                      onChange={(e) =>
                        updateQuestion(q.id, { pembahasan: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F7F9] p-2.5 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:bg-white print:p-0 print:resize-none"
                    />
                  </div>
                </div>

                <div className="p-4">
                  <label className="block text-xs font-extrabold text-slate-800">
                    Catatan Telaah &amp; Keputusan
                  </label>
                  <textarea
                    rows={5}
                    value={q.catatanTelaah}
                    onFocus={bindMathField(
                      `Kartu #${q.nomor} · Catatan Telaah`,
                      (next) => updateQuestion(q.id, { catatanTelaah: next })
                    )}
                    onChange={(e) =>
                      updateQuestion(q.id, { catatanTelaah: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F6F7F9] p-2.5 text-xs text-slate-900 hover:border-slate-300 focus:border-[#524E92] focus:bg-white focus:outline-none print:border-none print:bg-white print:p-0 print:resize-none"
                  />
                </div>
              </div>
            </article>
          );
        })}

        {questions.length > 0 && (
          <section className="rounded-[24px] border border-slate-200/80 bg-white px-6 pb-6 pt-2 shadow-xs print:rounded-none print:border-0 print:px-0 print:shadow-none">
            <DocumentSignatureBlock
              metadata={metadata}
              className="mt-2 border-t-0 pt-4"
            />
          </section>
        )}
      </div>
    </div>
  );
};
