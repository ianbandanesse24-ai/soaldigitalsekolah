import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  Loader2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  MappedExamField,
  ReferenceColumnDef,
  UploadedFormatAcuan,
} from '../types/exam';
import { parseFormatAcuanFile } from '../utils/fileFormatParser';
import { convertAsciiMathToUnicode } from '../utils/mathSymbols';
import { postJsonApi } from '../utils/aiQuestionGenerator';

interface FormatAcuanUploaderProps {
  title: string;
  description: string;
  itemLabel: string;
  acuan: UploadedFormatAcuan | null;
  columns: ReferenceColumnDef[];
  defaultColumns: ReferenceColumnDef[];
  onApplyAcuan: (acuan: UploadedFormatAcuan | null, nextColumns: ReferenceColumnDef[]) => void;
  onUpdateColumns: (nextColumns: ReferenceColumnDef[]) => void;
  onDownloadSampleTemplate: () => void;
  onSmartFill?: () => void;
  smartFillNotice?: string | null;
}

const FIELD_MAPPING_OPTIONS: { value: MappedExamField; label: string }[] = [
  { value: 'nomor', label: 'Nomor Soal / Urut' },
  { value: 'kdCp', label: 'Capaian Pembelajaran / KD' },
  { value: 'tujuanPembelajaran', label: 'Tujuan Pembelajaran (TP / ATP)' },
  { value: 'materi', label: 'Materi Pokok / Bab' },
  { value: 'kelasSemester', label: 'Kelas / Fase / Semester' },
  { value: 'indikator', label: 'Indikator Soal' },
  { value: 'levelKognitif', label: 'Level Kognitif (C1–C6)' },
  { value: 'tingkatanSoal', label: 'Tingkatan Soal (LOTS/MOTS/HOTS)' },
  { value: 'type', label: 'Bentuk Soal' },
  { value: 'bobot', label: 'Bobot Skor' },
  { value: 'sumberBuku', label: 'Buku Sumber / Referensi' },
  { value: 'rumusanSoal', label: 'Rumusan Butir Soal' },
  { value: 'kunci', label: 'Kunci Jawaban / Pedoman' },
  { value: 'pembahasan', label: 'Pembahasan / Penyelesaian' },
  { value: 'catatanTelaah', label: 'Catatan Telaah / Keterangan' },
  { value: 'mataPelajaran', label: 'Mata Pelajaran (Otomatis)' },
  { value: 'kurikulum', label: 'Kurikulum (Otomatis)' },
  { value: 'namaSekolah', label: 'Satuan Pendidikan / Sekolah' },
  { value: 'penyusun', label: 'Penyusun / Guru' },
  { value: 'tahunAjaran', label: 'Tahun Ajaran' },
  { value: 'alokasiWaktu', label: 'Alokasi Waktu' },
  { value: 'custom', label: 'Isi Otomatis / Kustom Sesuai Label' },
];

export const FormatAcuanUploader: React.FC<FormatAcuanUploaderProps> = ({
  title,
  description,
  itemLabel,
  acuan,
  columns,
  defaultColumns,
  onApplyAcuan,
  onUpdateColumns,
  onDownloadSampleTemplate,
  onSmartFill,
  smartFillNotice,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showMapper, setShowMapper] = useState(false);

  const handleTranscribeAcuan = async () => {
    if (!acuan?.dataUrl) return;
    setErrorMsg(null);
    setIsTranscribing(true);
    try {
      const data = await postJsonApi<{ text?: string }>(
        '/api/gemini/transcribe-acuan',
        {
          dataUrl: acuan.dataUrl,
          fileName: acuan.fileName,
        },
        'Gagal mentranskripsi isi berkas acuan.'
      );
      const cleanText = convertAsciiMathToUnicode(String(data.text || '').trim());
      onApplyAcuan({ ...acuan, rawText: cleanText }, columns);
      setShowPreview(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal membaca isi gambar/PDF acuan.'
      );
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    setIsParsing(true);
    try {
      const parsed = await parseFormatAcuanFile(file, defaultColumns);
      onApplyAcuan(parsed, parsed.columns);
      setShowMapper(true);
      if (parsed.previewRows.length > 0 || parsed.dataUrl || parsed.rawHtml) {
        setShowPreview(true);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal memproses berkas format acuan. Pastikan format berkas valid.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleMoveColumn = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= columns.length) return;
    const copy = [...columns];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    onUpdateColumns(copy);
  };

  const handleAddColumn = () => {
    onUpdateColumns([
      ...columns,
      {
        id: `col_${Date.now()}`,
        headerLabel: `${itemLabel} Baru`,
        mappedField: 'custom',
        customValue: '-',
      },
    ]);
  };

  return (
    <section className="no-print rounded-[24px] border border-slate-200/70 bg-white p-5 sm:p-7 shadow-xs">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-base font-extrabold tracking-tight text-slate-900">{title}</h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">{description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onSmartFill && (
            <button
              type="button"
              onClick={onSmartFill}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[#524E92]/30 bg-[#524E92]/10 px-3.5 py-2 text-xs font-bold text-[#524E92] hover:bg-[#524E92]/20 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Isi Cerdas Semua Sesuai Acuan
            </button>
          )}
          <button
            type="button"
            onClick={onDownloadSampleTemplate}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-[#F6F7F9] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            Unduh Contoh Acuan (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => setShowMapper((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              showMapper
                ? 'border-[#383F4A] bg-[#383F4A] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F6F7F9]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Atur {itemLabel} ({columns.length})
          </button>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) handleFile(file);
        }}
        className={`mt-4 flex flex-col items-center justify-between gap-4 rounded-2xl border-2 border-dashed px-5 py-4 sm:flex-row transition-colors ${
          isDragging
            ? 'border-[#7BAE99] bg-[#EAF3EF]/60'
            : 'border-slate-300/80 bg-[#F6F7F9]/90'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv,.docx,.html,.htm,.txt,.md,.pdf,.png,.jpg,.jpeg,.webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = '';
          }}
        />

        {acuan ? (
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF3EF] text-[#2D5E4B]">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {acuan.fileName}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {acuan.fileType} · {formatBytes(acuan.fileSize)} ·{' '}
                {acuan.detectedHeaders.length > 0
                  ? `${acuan.detectedHeaders.length} kolom/field terdeteksi & diisi cerdas ke seluruh soal`
                  : 'Acuan visual aktif · Seluruh field terstruktur disiapkan cerdas'}
              </p>
              {acuan.detectedHeaders.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {acuan.detectedHeaders.slice(0, 10).map((h, i) => (
                    <span
                      key={i}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                    >
                      {h}
                    </span>
                  ))}
                  {acuan.detectedHeaders.length > 10 && (
                    <span className="px-1.5 py-0.5 text-[11px] text-slate-500">
                      +{acuan.detectedHeaders.length - 10} lainnya
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white border border-slate-200/80 text-slate-400">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">
                Seret &amp; lepas berkas Format Acuan di sini, atau pilih berkas
              </p>
              <p className="text-xs text-slate-500">
                Mendukung Excel (.xlsx, .xls, .csv), Word (.docx), PDF, HTML, Teks (.txt), atau Gambar (.png, .jpg)
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {acuan && (
            <>
              <button
                type="button"
                onClick={() => setShowPreview((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 whitespace-nowrap transition-colors"
              >
                {showPreview ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    Tutup Pratinjau Acuan
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    Lihat Pratinjau Acuan
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyAcuan(null, defaultColumns);
                  setShowPreview(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E05D44]/30 bg-white px-3 py-2 text-xs font-bold text-[#A63823] hover:bg-[#FCEEEB] whitespace-nowrap transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Hapus Acuan
              </button>
            </>
          )}
          <button
            type="button"
            disabled={isParsing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[#7BAE99] hover:bg-[#6A9E89] px-4 py-2 text-xs font-bold text-white disabled:opacity-60 transition-colors whitespace-nowrap shadow-xs cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            {isParsing ? 'Memproses...' : acuan ? 'Ganti Format Acuan' : 'Unggah Format Acuan'}
          </button>
        </div>
      </div>

      {smartFillNotice && (
        <p className="mt-3 flex items-center gap-2 rounded-2xl border border-[#7BAE99]/40 bg-[#EAF3EF] px-4 py-2.5 text-xs font-bold text-[#2D5E4B]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{smartFillNotice}</span>
        </p>
      )}

      {errorMsg && (
        <p className="mt-3 rounded-xl border border-[#E05D44]/30 bg-[#FCEEEB] px-3.5 py-2 text-xs font-bold text-[#A63823]" role="alert">
          Terjadi kendala: {errorMsg}
        </p>
      )}

      {/* Preview Dokumen Acuan */}
      {acuan && showPreview && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-xs font-extrabold text-slate-800">
              Pratinjau Dokumen Acuan: {acuan.fileName}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              {acuan.dataUrl && (
                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={handleTranscribeAcuan}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#524E92]/30 bg-[#524E92]/10 px-3 py-1.5 text-[11px] font-bold text-[#524E92] hover:bg-[#524E92]/20 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isTranscribing ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  {isTranscribing
                    ? 'Membaca Tabel & Rumus...'
                    : 'Transkripsi Tabel & Rumus (Unicode)'}
                </button>
              )}
              <span className="text-xs text-slate-500">
                Gunakan sebagai referensi langsung saat menyusun struktur
              </span>
            </div>
          </div>

          {acuan.dataUrl && acuan.fileType === 'PDF' ? (
            <iframe
              src={acuan.dataUrl}
              title={`Pratinjau ${acuan.fileName}`}
              className="h-80 w-full rounded-2xl border border-slate-200 bg-[#F6F7F9]"
            />
          ) : acuan.dataUrl ? (
            <div className="max-h-96 overflow-auto rounded-2xl border border-slate-200 bg-[#F6F7F9] p-3">
              <img
                src={acuan.dataUrl}
                alt={`Pratinjau format acuan ${acuan.fileName}`}
                referrerPolicy="no-referrer"
                className="mx-auto max-h-80 object-contain rounded-xl"
              />
            </div>
          ) : acuan.rawHtml ? (
            <div
              className="max-h-72 overflow-auto rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-800 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-slate-300 [&_td]:p-1.5 [&_th]:border [&_th]:border-slate-300 [&_th]:bg-[#F6F7F9] [&_th]:p-1.5"
              dangerouslySetInnerHTML={{ __html: acuan.rawHtml }}
            />
          ) : acuan.previewRows.length > 0 || acuan.detectedHeaders.length > 0 ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
              <table className="min-w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F6F7F9] text-slate-800">
                    {acuan.detectedHeaders.map((h, i) => (
                      <th
                        key={i}
                        className="border-b border-r border-slate-200 px-3 py-2.5 text-left font-bold last:border-r-0"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {acuan.previewRows.map((row, rIdx) => (
                    <tr key={rIdx} className="border-b border-slate-100 last:border-b-0">
                      {acuan.detectedHeaders.map((_, cIdx) => (
                        <td
                          key={cIdx}
                          className="border-r border-slate-100 px-3 py-2 text-slate-700 last:border-r-0"
                        >
                          {row[cIdx] || '-'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <pre className="max-h-60 overflow-auto rounded-2xl border border-slate-200 bg-[#F6F7F9] p-3.5 font-mono text-xs text-slate-700 whitespace-pre-wrap">
              {acuan.rawText || 'Tidak ada pratinjau teks yang tersedia untuk berkas ini.'}
            </pre>
          )}
          {acuan.dataUrl && acuan.rawText && (
            <div className="mt-3 rounded-2xl border border-slate-200 bg-[#F6F7F9] p-3.5">
              <p className="mb-1.5 text-[11px] font-bold text-slate-700">
                Hasil Transkripsi Tabel &amp; Rumus (Unicode):
              </p>
              <pre className="max-h-60 overflow-auto font-mono text-xs text-slate-800 whitespace-pre-wrap">
                {acuan.rawText}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Pemetaan Kolom / Field Format Acuan */}
      {showMapper && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Pemetaan {itemLabel} Format Acuan
              </h3>
              <p className="text-xs text-slate-500">
                Sesuaikan nama {itemLabel.toLowerCase()} dan data sumbernya agar hasil ekspor mengikuti format acuan yang diunggah.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdateColumns(defaultColumns)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-[#F6F7F9] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Standar Baku
              </button>
              <button
                type="button"
                onClick={handleAddColumn}
                className="inline-flex items-center gap-1 rounded-xl bg-[#383F4A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#2C323B] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah {itemLabel}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
            <table className="min-w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#F6F7F9] text-slate-800">
                  <th className="border-b border-slate-200 px-3.5 py-2.5 text-left font-bold w-14">
                    Urut
                  </th>
                  <th className="border-b border-slate-200 px-3.5 py-2.5 text-left font-bold">
                    Label {itemLabel} pada Dokumen
                  </th>
                  <th className="border-b border-slate-200 px-3.5 py-2.5 text-left font-bold">
                    Sumber Data Soal
                  </th>
                  <th className="border-b border-slate-200 px-3.5 py-2.5 text-right font-bold w-28">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {columns.map((col, idx) => (
                  <tr key={col.id} className="bg-white hover:bg-[#F6F7F9]/80 transition-colors">
                    <td className="px-3.5 py-2.5 font-mono font-bold text-slate-500 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <input
                        type="text"
                        value={col.headerLabel}
                        onChange={(e) => {
                          const next = columns.map((c) =>
                            c.id === col.id ? { ...c, headerLabel: e.target.value } : c
                          );
                          onUpdateColumns(next);
                        }}
                        className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-[#524E92] focus:outline-none"
                      />
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="flex flex-col gap-1.5 sm:flex-row">
                        <select
                          value={col.mappedField}
                          onChange={(e) => {
                            const mappedField = e.target.value as MappedExamField;
                            const next = columns.map((c) =>
                              c.id === col.id ? { ...c, mappedField } : c
                            );
                            onUpdateColumns(next);
                          }}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-[#524E92] focus:outline-none"
                        >
                          {FIELD_MAPPING_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        {col.mappedField === 'custom' && (
                          <input
                            type="text"
                            placeholder="Kosongkan untuk isi otomatis sesuai label..."
                            value={col.customValue && col.customValue !== '-' ? col.customValue : ''}
                            onChange={(e) => {
                              const next = columns.map((c) =>
                                c.id === col.id
                                  ? { ...c, customValue: e.target.value }
                                  : c
                              );
                              onUpdateColumns(next);
                            }}
                            className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-[#524E92] focus:outline-none"
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveColumn(idx, -1)}
                          title="Geser naik"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-[#F6F7F9] disabled:opacity-30 transition-colors cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === columns.length - 1}
                          onClick={() => handleMoveColumn(idx, 1)}
                          title="Geser turun"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-[#F6F7F9] disabled:opacity-30 transition-colors cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={columns.length <= 1}
                          onClick={() =>
                            onUpdateColumns(columns.filter((c) => c.id !== col.id))
                          }
                          title="Hapus kolom"
                          className="rounded-lg p-1.5 text-[#E05D44] hover:bg-[#FCEEEB] disabled:opacity-30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
