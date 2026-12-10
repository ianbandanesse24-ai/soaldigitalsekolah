import React, { useRef, useState } from 'react';
import {
  ClipboardPaste,
  Code2,
  ImagePlus,
  Loader2,
  RefreshCw,
  Sparkles,
  Terminal,
  Trash2,
} from 'lucide-react';
import { readAndCompressImageFile, sanitizeSvgMarkup } from '../utils/imageHelpers';

interface QuestionImageControlProps {
  questionNumber: number;
  gambarUrl?: string;
  kodeSvg?: string;
  jenisGambar?: 'ai' | 'svg' | 'manual' | 'matplotlib';
  deskripsiGambar?: string;
  gambarKeterangan?: string;
  gambarPosisi?: 'atas' | 'bawah';
  codeExecutionPython?: string;
  codeExecutionOutput?: string;
  onChange: (patch: {
    butuhGambar?: boolean;
    jenisGambar?: 'ai' | 'svg' | 'manual' | 'matplotlib';
    deskripsiGambar?: string;
    kodeSvg?: string;
    gambarUrl?: string;
    gambarKeterangan?: string;
    gambarPosisi?: 'atas' | 'bawah';
    codeExecutionPython?: string;
    codeExecutionOutput?: string;
  }) => void;
  onRegenerateImage?: () => Promise<void>;
  onGenerateCodeExecutionChart?: () => Promise<void>;
  isGeneratingImage?: boolean;
  compact?: boolean;
}

export const QuestionImageControl: React.FC<QuestionImageControlProps> = ({
  questionNumber,
  gambarUrl,
  kodeSvg,
  jenisGambar,
  deskripsiGambar,
  gambarKeterangan,
  gambarPosisi = 'atas',
  codeExecutionPython,
  codeExecutionOutput,
  onChange,
  onRegenerateImage,
  onGenerateCodeExecutionChart,
  isGeneratingImage = false,
  compact = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isRunningCodeExec, setIsRunningCodeExec] = useState(false);
  const [showPythonCode, setShowPythonCode] = useState(false);

  const cleanSvg =
    kodeSvg && (jenisGambar === 'svg' || !gambarUrl)
      ? sanitizeSvgMarkup(kodeSvg)
      : '';
  const hasImage = Boolean(cleanSvg || gambarUrl);
  const effectiveGenerating = isGeneratingImage || isRegenerating || isRunningCodeExec;
  const isBusy = isLoadingFile || effectiveGenerating;

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    setIsLoadingFile(true);
    try {
      const dataUrl = await readAndCompressImageFile(file);
      onChange({
        butuhGambar: true,
        jenisGambar: 'manual',
        kodeSvg: '',
        gambarUrl: dataUrl,
        gambarPosisi: gambarPosisi || 'atas',
        gambarKeterangan:
          gambarKeterangan?.trim() || `Gambar stimulus soal no. ${questionNumber}`,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memproses gambar.'
      );
    } finally {
      setIsLoadingFile(false);
    }
  };

  const handleRegenerateClick = async () => {
    if (!onRegenerateImage) return;
    setErrorMsg(null);
    setIsRegenerating(true);
    try {
      await onRegenerateImage();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membuat gambar otomatis.'
      );
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleCodeExecClick = async () => {
    if (!onGenerateCodeExecutionChart) return;
    setErrorMsg(null);
    setIsRunningCodeExec(true);
    try {
      await onGenerateCodeExecutionChart();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal menjalankan Python Code Execution (matplotlib).'
      );
    } finally {
      setIsRunningCodeExec(false);
    }
  };

  const handleDeleteImage = () => {
    setErrorMsg(null);
    onChange({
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

  const handlePasteEvent = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
          await handleFile(file);
        }
        return;
      }
    }
  };

  const handleClipboardButton = async () => {
    setErrorMsg(null);
    if (!navigator.clipboard || !navigator.clipboard.read) {
      setErrorMsg(
        'Klik area kotak gambar ini lalu tekan Ctrl+V (atau Cmd+V) untuk menempelkan gambar.'
      );
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imgType = item.types.find((t) => t.startsWith('image/'));
        if (imgType) {
          const blob = await item.getType(imgType);
          const file = new File([blob], 'clipboard-image.png', {
            type: imgType,
          });
          await handleFile(file);
          return;
        }
      }
      setErrorMsg(
        'Tidak ada gambar di clipboard. Salin gambar/tangkapan layar terlebih dahulu, lalu coba lagi.'
      );
    } catch {
      setErrorMsg(
        'Izin clipboard dibatasi browser. Klik area kotak gambar ini lalu tekan Ctrl+V.'
      );
    }
  };

  return (
    <div
      tabIndex={0}
      onPaste={handlePasteEvent}
      className="no-print rounded-2xl border border-slate-200/80 bg-[#F6F7F9] p-3.5 space-y-2.5 focus:border-[#524E92] focus:outline-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <ImagePlus className="h-4 w-4 text-[#524E92] shrink-0" />
          <span className="text-xs font-bold text-slate-800">
            Gambar / Grafik / Diagram Stimulus
          </span>
          {hasImage && (
            <span
              className={`rounded-lg px-2 py-0.5 font-mono text-[10px] font-bold ${
                jenisGambar === 'matplotlib'
                  ? 'bg-[#EAF3EF] text-[#2D5E4B]'
                  : 'bg-[#524E92]/15 text-[#524E92]'
              }`}
            >
              {jenisGambar === 'matplotlib'
                ? 'Python Matplotlib'
                : jenisGambar === 'svg'
                ? 'SVG Vektor'
                : jenisGambar === 'ai'
                ? 'Gemini Image'
                : 'Manual'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = '';
            }}
          />

          {onGenerateCodeExecutionChart && (
            <button
              type="button"
              disabled={isBusy}
              onClick={handleCodeExecClick}
              title="Hitung titik data & plot grafik akurat menggunakan Python matplotlib (Gemini Code Execution)"
              className="inline-flex items-center gap-1 rounded-xl border border-[#7BAE99]/50 bg-[#EAF3EF] px-2.5 py-1.5 text-xs font-bold text-[#2D5E4B] hover:bg-[#D5E8E0] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isRunningCodeExec ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Terminal className="h-3.5 w-3.5" />
              )}
              {isRunningCodeExec ? 'Menjalankan Python...' : 'Grafik Python'}
            </button>
          )}

          {onRegenerateImage && (
            <button
              type="button"
              disabled={isBusy}
              onClick={handleRegenerateClick}
              className="inline-flex items-center gap-1 rounded-xl border border-[#524E92]/30 bg-[#524E92]/10 px-2.5 py-1.5 text-xs font-bold text-[#524E92] hover:bg-[#524E92]/20 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {effectiveGenerating && !isRunningCodeExec ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : hasImage ? (
                <RefreshCw className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {effectiveGenerating && !isRunningCodeExec
                ? 'Membuat gambar...'
                : hasImage
                ? 'Buat ulang gambar'
                : 'Buat gambar otomatis'}
            </button>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <ImagePlus className="h-3.5 w-3.5 text-[#524E92]" />
            {isLoadingFile ? 'Memuat...' : 'Upload gambar sendiri'}
          </button>

          {!hasImage && (
            <button
              type="button"
              disabled={isBusy}
              onClick={handleClipboardButton}
              title="Tempel gambar dari clipboard (atau tekan Ctrl+V di kotak ini)"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <ClipboardPaste className="h-3.5 w-3.5 text-slate-600" />
              Tempel Gambar
            </button>
          )}

          {hasImage && (
            <button
              type="button"
              disabled={isBusy}
              onClick={handleDeleteImage}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E05D44]/30 bg-white px-2.5 py-1.5 text-xs font-bold text-[#A63823] hover:bg-[#FCEEEB] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus gambar
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <p className="rounded-xl border border-[#E05D44]/30 bg-[#FCEEEB] px-3 py-1.5 text-[11px] font-bold text-[#A63823]">
          {errorMsg}
        </p>
      )}

      {hasImage ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-start">
          <div className="sm:col-span-5 rounded-xl border border-slate-200 bg-white p-2.5 flex items-center justify-center">
            {cleanSvg ? (
              <div
                className={`${
                  compact ? '[&_svg]:max-h-36' : '[&_svg]:max-h-48'
                } [&_svg]:w-auto [&_svg]:max-w-full flex justify-center overflow-x-auto`}
                dangerouslySetInnerHTML={{ __html: cleanSvg }}
              />
            ) : (
              <img
                src={gambarUrl}
                alt={gambarKeterangan || `Gambar soal ${questionNumber}`}
                className={`${
                  compact ? 'max-h-36' : 'max-h-48'
                } w-auto max-w-full object-contain rounded`}
              />
            )}
          </div>

          <div className="sm:col-span-7 space-y-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-700">
                Keterangan / Judul Gambar (Opsional)
              </label>
              <input
                type="text"
                placeholder="Contoh: Gambar 1. Diagram struktur sel hewan"
                value={gambarKeterangan || ''}
                onChange={(e) => onChange({ gambarKeterangan: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-[#524E92] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700">
                Letak Gambar pada Naskah Soal
              </label>
              <select
                value={gambarPosisi}
                onChange={(e) =>
                  onChange({
                    gambarPosisi: e.target.value as 'atas' | 'bawah',
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-[#524E92] focus:outline-none"
              >
                <option value="atas">
                  Di Atas Teks Soal (Stimulus Pembuka)
                </option>
                <option value="bawah">
                  Di Bawah Teks Soal (Sebelum Pilihan Jawaban)
                </option>
              </select>
            </div>

            {deskripsiGambar && (
              <p className="text-[11px] text-slate-500 line-clamp-2">
                <strong className="text-slate-700">Deskripsi visual:</strong>{' '}
                {deskripsiGambar}
              </p>
            )}

            {(codeExecutionPython || codeExecutionOutput) && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowPythonCode((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2D5E4B] hover:underline cursor-pointer"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  {showPythonCode
                    ? 'Sembunyikan Kode Python & Output'
                    : 'Lihat Kode Python & Verifikasi (Code Execution)'}
                </button>
                {showPythonCode && (
                  <div className="mt-1.5 space-y-1.5 rounded-xl border border-slate-200 bg-[#383F4A] p-2.5 text-[10px] font-mono text-slate-100">
                    {codeExecutionOutput && (
                      <div className="rounded-lg bg-black/25 px-2 py-1 text-[#A4D1BE] whitespace-pre-wrap">
                        {codeExecutionOutput}
                      </div>
                    )}
                    {codeExecutionPython && (
                      <pre className="max-h-40 overflow-auto whitespace-pre-wrap leading-relaxed">
                        {codeExecutionPython}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <p className="text-[11px] text-slate-500">
          Klik <strong className="text-[#524E92]">Buat gambar otomatis</strong> untuk membuat diagram SVG/gambar Gemini sesuai soal &amp; indikator, atau unggah manual (PNG, JPG, WebP, SVG) / tempel <span className="font-mono font-bold text-slate-700">Ctrl+V</span>.
        </p>
      )}
    </div>
  );
};
