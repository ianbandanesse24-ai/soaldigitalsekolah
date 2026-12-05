import React, { useState } from 'react';
import {
  Calculator,
  FileDown,
  FileSpreadsheet,
  FileText,
  Printer,
  Sparkles,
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
  DEFAULT_KISI_KISI_COLUMNS,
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
import {
  downloadKisiKisiExcel,
  downloadKisiKisiPdf,
  downloadKisiKisiWord,
  downloadTemplateAcuanKisiKisi,
  resolveQuestionFieldValue,
} from '../utils/exportHelpers';
import { useMathFieldEditor } from '../hooks/useMathFieldEditor';
import { DocumentSignatureBlock } from './DocumentSignatureBlock';
import { FormatAcuanUploader } from './FormatAcuanUploader';
import { MathSymbolBar } from './MathSymbolBar';

interface KisiKisiViewProps {
  metadata: ExamMetadata;
  questions: QuestionItem[];
  columns: ReferenceColumnDef[];
  acuan: UploadedFormatAcuan | null;
  onUpdateMetadata: (next: ExamMetadata) => void;
  onUpdateQuestions: (next: QuestionItem[]) => void;
  onApplyAcuan: (
    acuan: UploadedFormatAcuan | null,
    nextColumns: ReferenceColumnDef[]
  ) => void;
  onUpdateColumns: (nextColumns: ReferenceColumnDef[]) => void;
  onSmartFill?: () => void;
  smartFillNotice?: string | null;
}

export const KisiKisiView: React.FC<KisiKisiViewProps> = ({
  metadata,
  questions,
  columns,
  acuan,
  onUpdateMetadata,
  onUpdateQuestions,
  onApplyAcuan,
  onUpdateColumns,
  onSmartFill,
  smartFillNotice,
}) => {
  const [showMathBar, setShowMathBar] = useState(true);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const {
    activeFieldLabel,
    bindMathField,
    insertAtCursor,
    convertActiveNotation,
  } = useMathFieldEditor();

  const totalBobot =
    Math.round(
      questions.reduce((sum, q) => sum + (Number(q.bobot) || 0), 0) * 100
    ) / 100;

  const updateQuestionField = (
    id: string,
    patch: Partial<QuestionItem>
  ) => {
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
      return generateSmartDraftContentForQuestion(
        prepared,
        metadata,
        tp,
        true,
        true,
        Math.max(0, prepared.nomor - 1)
      );
    });
    onUpdateQuestions(updated);
  };

  const cpReg =
    metadata.cpAcuanRegulasi ||
    analyzeCpForSubjectAndPhase(
      metadata.mataPelajaran,
      metadata.fase,
      metadata.kelas
    ).regulationFull;

  const handleExportPdf = async () => {
    setExportError(null);
    setIsExportingPdf(true);
    try {
      await downloadKisiKisiPdf(metadata, questions, columns);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal membuat berkas PDF Kisi-Kisi.'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportWord = () => {
    setExportError(null);
    try {
      downloadKisiKisiWord(metadata, questions, columns);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal membuat berkas Word Kisi-Kisi.'
      );
    }
  };

  const renderEditableCell = (q: QuestionItem, col: ReferenceColumnDef) => {
    switch (col.mappedField) {
      case 'nomor':
        return (
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {q.nomor}
          </span>
        );
      case 'kelasSemester':
        return (
          <span className="text-slate-700">
            {metadata.kelas} / {metadata.fase}
          </span>
        );
      case 'kdCp':
        return (
          <textarea
            rows={2}
            value={q.kdCp}
            onFocus={bindMathField(`Soal #${q.nomor} · Capaian Pembelajaran`, (next) =>
              updateQuestionField(q.id, { kdCp: next })
            )}
            onChange={(e) => updateQuestionField(q.id, { kdCp: e.target.value })}
            className="w-full min-w-[180px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
          />
        );
      case 'materi':
        return (
          <input
            type="text"
            value={q.materi}
            onFocus={bindMathField(`Soal #${q.nomor} · Materi`, (next) =>
              updateQuestionField(q.id, { materi: next })
            )}
            onChange={(e) =>
              updateQuestionField(q.id, { materi: e.target.value })
            }
            className="w-full min-w-[140px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0"
          />
        );
      case 'indikator': {
        const needsVisualCue = indicatorRequiresImage(q.indikator, q.rumusanSoal);
        const hasVisualReady = Boolean(q.gambarUrl || q.kodeSvg);
        return (
          <div className="space-y-1">
            <textarea
              rows={2}
              value={q.indikator}
              onFocus={bindMathField(`Soal #${q.nomor} · Indikator Soal`, (next) =>
                updateQuestionField(q.id, { indikator: next })
              )}
              onChange={(e) =>
                updateQuestionField(q.id, { indikator: e.target.value })
              }
              className="w-full min-w-[200px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
            />
            <div className="no-print flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => regenerateFromIndikator(q.id)}
                title="Buat atau perbarui butir soal dan gambar agar mengikuti petunjuk indikator ini"
                className="inline-flex items-center gap-1 rounded border border-indigo-200 bg-indigo-50/70 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
              >
                <Sparkles className="h-2.5 w-2.5" />
                Sesuaikan Soal
              </button>
              {needsVisualCue && (
                <span
                  className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    hasVisualReady
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {hasVisualReady ? '✓ Gambar sinkron' : 'Butuh gambar'}
                </span>
              )}
            </div>
          </div>
        );
      }
      case 'levelKognitif':
        return (
          <select
            value={q.levelKognitif}
            onChange={(e) => {
              const nextLevel = e.target.value as CognitiveLevel;
              updateQuestionField(q.id, {
                levelKognitif: nextLevel,
                tingkatanSoal: tierFromCognitiveLevel(nextLevel),
              });
            }}
            className="rounded border border-transparent bg-transparent px-1.5 py-1 font-mono text-xs font-semibold text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:appearance-none print:border-none print:p-0"
          >
            {LEVEL_KOGNITIF_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.value}
              </option>
            ))}
          </select>
        );
      case 'tingkatanSoal': {
        const currentTier =
          q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);
        return (
          <select
            value={currentTier}
            onChange={(e) => {
              const nextTier = e.target.value as QuestionTier;
              const levelFromTier =
                tierFromCognitiveLevel(q.levelKognitif) === nextTier
                  ? q.levelKognitif
                  : cognitiveLevelForTier(nextTier);
              updateQuestionField(q.id, {
                tingkatanSoal: nextTier,
                levelKognitif: levelFromTier,
              });
            }}
            className="rounded border border-transparent bg-transparent px-1.5 py-1 font-mono text-xs font-semibold text-blue-700 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:appearance-none print:border-none print:p-0"
          >
            <option value="LOTS">LOTS</option>
            <option value="MOTS">MOTS</option>
            <option value="HOTS">HOTS</option>
          </select>
        );
      }
      case 'type':
        return (
          <select
            value={q.type}
            onChange={(e) =>
              updateQuestionField(q.id, {
                type: e.target.value as QuestionType,
              })
            }
            className="rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:appearance-none print:border-none print:p-0"
          >
            {(Object.keys(SHORT_LABEL_JENIS_SOAL) as QuestionType[]).map((t) => (
              <option key={t} value={t}>
                {SHORT_LABEL_JENIS_SOAL[t]}
              </option>
            ))}
          </select>
        );
      case 'bobot':
        return (
          <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
            {q.bobot}
          </span>
        );
      case 'sumberBuku':
        return (
          <input
            type="text"
            value={q.sumberBuku}
            onFocus={bindMathField(`Soal #${q.nomor} · Buku Sumber`, (next) =>
              updateQuestionField(q.id, { sumberBuku: next })
            )}
            onChange={(e) =>
              updateQuestionField(q.id, { sumberBuku: e.target.value })
            }
            className="w-full min-w-[140px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0"
          />
        );
      case 'rumusanSoal':
        return (
          <textarea
            rows={2}
            value={q.rumusanSoal}
            onFocus={bindMathField(`Soal #${q.nomor} · Rumusan Soal`, (next) =>
              updateQuestionField(q.id, { rumusanSoal: next })
            )}
            onChange={(e) =>
              updateQuestionField(q.id, { rumusanSoal: e.target.value })
            }
            className="w-full min-w-[210px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
          />
        );
      case 'kunci':
        if (q.type === 'PG') {
          const keys = (['A', 'B', 'C', 'D', ...(q.useOptionE ? ['E'] : [])] as const);
          return (
            <select
              value={q.kunciPg}
              onChange={(e) =>
                updateQuestionField(q.id, {
                  kunciPg: e.target.value as 'A' | 'B' | 'C' | 'D' | 'E',
                })
              }
              className="rounded border border-transparent bg-transparent px-1.5 py-1 font-mono text-xs font-semibold text-emerald-700 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:appearance-none print:border-none print:p-0"
            >
              {keys.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          );
        }
        if (q.type === 'JAWABAN_SINGKAT') {
          return (
            <input
              type="text"
              value={q.kunciSingkat}
              onFocus={bindMathField(`Soal #${q.nomor} · Kunci Jawaban`, (next) =>
                updateQuestionField(q.id, { kunciSingkat: next })
              )}
              onChange={(e) =>
                updateQuestionField(q.id, { kunciSingkat: e.target.value })
              }
              className="w-full min-w-[140px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-900 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0"
            />
          );
        }
        if (q.type === 'ESAY') {
          return (
            <textarea
              rows={2}
              value={q.kunciEsai}
              onFocus={bindMathField(`Soal #${q.nomor} · Kunci Esai`, (next) =>
                updateQuestionField(q.id, { kunciEsai: next })
              )}
              onChange={(e) =>
                updateQuestionField(q.id, { kunciEsai: e.target.value })
              }
              className="w-full min-w-[180px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
            />
          );
        }
        return (
          <span className="whitespace-pre-line text-xs text-slate-800">
            {resolveQuestionFieldValue(q, metadata, col)}
          </span>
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
              `Soal #${q.nomor} · Tujuan Pembelajaran`,
              (next) => updateQuestionField(q.id, { tujuanPembelajaran: next })
            )}
            onChange={(e) =>
              updateQuestionField(q.id, { tujuanPembelajaran: e.target.value })
            }
            className="w-full min-w-[200px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
          />
        );
      }
      case 'pembahasan': {
        const pembVal =
          q.pembahasan || generateDefaultPembahasan(q, metadata);
        return (
          <textarea
            rows={2}
            value={pembVal}
            onFocus={bindMathField(`Soal #${q.nomor} · Pembahasan`, (next) =>
              updateQuestionField(q.id, { pembahasan: next })
            )}
            onChange={(e) =>
              updateQuestionField(q.id, { pembahasan: e.target.value })
            }
            className="w-full min-w-[180px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
          />
        );
      }
      case 'catatanTelaah':
        return (
          <input
            type="text"
            value={q.catatanTelaah}
            onFocus={bindMathField(`Soal #${q.nomor} · Catatan Telaah`, (next) =>
              updateQuestionField(q.id, { catatanTelaah: next })
            )}
            onChange={(e) =>
              updateQuestionField(q.id, { catatanTelaah: e.target.value })
            }
            className="w-full min-w-[150px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0"
          />
        );
      case 'mataPelajaran':
        return <span className="text-xs text-slate-800">{metadata.mataPelajaran}</span>;
      case 'kurikulum':
        return <span className="text-xs text-slate-800">{metadata.kurikulum}</span>;
      case 'namaSekolah':
        return (
          <input
            type="text"
            value={metadata.namaSekolah}
            onChange={(e) =>
              onUpdateMetadata({ ...metadata, namaSekolah: e.target.value })
            }
            className="w-full min-w-[150px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0"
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
            className="w-full min-w-[140px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0"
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
            className="w-full min-w-[110px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0"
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
            className="w-full min-w-[110px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0"
          />
        );
      case 'custom':
      default: {
        const normKey = normalizeCustomFieldKey(col.headerLabel);
        const currentVal =
          q.customFields?.[normKey] ||
          (col.customValue && col.customValue !== '-' ? col.customValue : '') ||
          generateAutoCustomFieldValue(col.headerLabel, q, metadata);
        return (
          <textarea
            rows={2}
            value={currentVal}
            onFocus={bindMathField(
              `Soal #${q.nomor} · ${col.headerLabel}`,
              (next) =>
                updateQuestionField(q.id, {
                  customFields: { ...(q.customFields || {}), [normKey]: next },
                })
            )}
            onChange={(e) =>
              updateQuestionField(q.id, {
                customFields: {
                  ...(q.customFields || {}),
                  [normKey]: e.target.value,
                },
              })
            }
            className="w-full min-w-[170px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none print:border-none print:p-0 print:resize-none"
          />
        );
      }
    }
  };

  return (
    <div className="space-y-6">
      <FormatAcuanUploader
        title="2. Kisi-Kisi Soal — Unggah Format Acuan"
        description="Unggah berkas format acuan Kisi-Kisi dari sekolah atau dinas (.xlsx, .csv, .docx, .pdf, atau gambar). Kolom tabel dan isian Tujuan Pembelajaran, Indikator, hingga kolom kustom akan terisi cerdas otomatis."
        itemLabel="Kolom"
        acuan={acuan}
        columns={columns}
        defaultColumns={DEFAULT_KISI_KISI_COLUMNS}
        onApplyAcuan={onApplyAcuan}
        onUpdateColumns={onUpdateColumns}
        onDownloadSampleTemplate={downloadTemplateAcuanKisiKisi}
        onSmartFill={onSmartFill}
        smartFillNotice={smartFillNotice}
      />

      {/* Dokumen Tabel Kisi-Kisi */}
      <section className="rounded-2xl border-t-4 border-t-indigo-600 border-x border-b border-slate-200/90 bg-white p-6 shadow-sm print:border-none print:p-0 print:shadow-none">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                Tabel Kisi-Kisi Penulisan Soal
              </h2>
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                KISI-KISI
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Klik langsung pada sel untuk menyunting CP, materi, indikator, rumus, tingkatan, atau kunci jawaban.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMathBar((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap shadow-2xs ${
                showMathBar
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-indigo-50/70 hover:text-indigo-700 hover:border-indigo-300'
              }`}
            >
              <Calculator className="h-3.5 w-3.5" />
              {showMathBar ? 'Tutup Simbol' : 'Simbol & Rumus'}
            </button>
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 hover:border-rose-300 disabled:opacity-60 whitespace-nowrap transition-all shadow-2xs"
            >
              <FileDown className="h-3.5 w-3.5 text-rose-600" />
              {isExportingPdf ? 'Menyiapkan PDF...' : 'Download PDF'}
            </button>
            <button
              type="button"
              onClick={handleExportWord}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/80 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 hover:border-blue-300 whitespace-nowrap transition-all shadow-2xs"
            >
              <FileText className="h-3.5 w-3.5 text-blue-600" />
              Download Word
            </button>
            <button
              type="button"
              onClick={() => downloadKisiKisiExcel(metadata, questions, columns)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 whitespace-nowrap transition-all shadow-2xs"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              Download Excel
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:shadow whitespace-nowrap transition-all"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak
            </button>
          </div>
        </div>

        {exportError && (
          <p
            role="alert"
            className="no-print mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800"
          >
            {exportError}
          </p>
        )}

        {showMathBar && (
          <div className="mb-5">
            <MathSymbolBar
              compact
              activeFieldLabel={activeFieldLabel}
              onInsertSymbol={insertAtCursor}
              onConvertActiveNotation={convertActiveNotation}
            />
          </div>
        )}

        {/* Kop Kisi-Kisi */}
        <div className="mb-5 text-center">
          <h3 className="text-base font-bold tracking-tight text-slate-900 uppercase">
            Kisi-Kisi Penulisan Soal
          </h3>
          <p className="text-sm font-medium text-slate-700">
            {metadata.judulUjian} · {metadata.kurikulum}
          </p>
          <p className="mt-0.5 text-xs font-medium text-blue-700">
            Acuan: {cpReg}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-1 gap-x-8 gap-y-1.5 rounded-lg border border-slate-200 bg-slate-50/50 p-4 text-xs sm:grid-cols-2 print:rounded-none print:bg-white">
          <div className="flex gap-2">
            <span className="w-36 font-semibold text-slate-700 shrink-0">
              Satuan Pendidikan
            </span>
            <span className="text-slate-900">: {metadata.namaSekolah}</span>
          </div>
          <div className="flex gap-2">
            <span className="w-32 font-semibold text-slate-700 shrink-0">
              Kurikulum
            </span>
            <span className="text-slate-900">: {metadata.kurikulum}</span>
          </div>
          <div className="flex gap-2">
            <span className="w-36 font-semibold text-slate-700 shrink-0">
              Mata Pelajaran
            </span>
            <span className="text-slate-900">: {metadata.mataPelajaran}</span>
          </div>
          <div className="flex gap-2">
            <span className="w-32 font-semibold text-slate-700 shrink-0">
              Alokasi Waktu
            </span>
            <span className="text-slate-900">: {metadata.alokasiWaktu}</span>
          </div>
          <div className="flex gap-2">
            <span className="w-36 font-semibold text-slate-700 shrink-0">
              Kelas / Fase
            </span>
            <span className="text-slate-900">
              : {metadata.kelas} / {metadata.fase}
            </span>
          </div>
          <div className="flex gap-2">
            <span className="w-32 font-semibold text-slate-700 shrink-0">
              Jumlah & Bobot
            </span>
            <span className="font-mono text-slate-900 tabular-nums">
              : {questions.length} Butir · Total Bobot {totalBobot}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-300">
          <table className="min-w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-900">
                {columns.map((col) => (
                  <th
                    key={col.id}
                    className="border-b border-r border-slate-300 px-3 py-2.5 text-left font-semibold last:border-r-0"
                  >
                    {col.headerLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {questions.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-10 text-center text-xs text-slate-500 bg-white"
                  >
                    Belum ada butir soal. Isi Bab &amp; Lingkup Materi pada menu{' '}
                    <strong className="text-slate-700">Data Soal</strong> untuk menghasilkan baris Kisi-Kisi secara otomatis.
                  </td>
                </tr>
              ) : (
                questions.map((q) => (
                  <tr
                    key={q.id}
                    className="bg-white hover:bg-slate-50/70 align-top print-break-inside-avoid"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.id}
                        className="border-r border-slate-200 px-2.5 py-2 last:border-r-0"
                      >
                        {renderEditableCell(q, col)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <DocumentSignatureBlock metadata={metadata} />
      </section>
    </div>
  );
};
