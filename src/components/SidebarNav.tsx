import React, { useRef, useState } from 'react';
import {
  Archive,
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Download,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Layers,
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  Star,
  Upload,
  User,
  X,
} from 'lucide-react';
import { ActiveModule, ExamMetadata, QuestionItem } from '../types/exam';
import { tierFromCognitiveLevel } from '../data/defaultExamData';

interface SidebarNavProps {
  activeModule: ActiveModule;
  onSelectModule: (mod: ActiveModule) => void;
  metadata: ExamMetadata;
  questions: QuestionItem[];
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetDefault: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onAddNewBab?: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeModule,
  onSelectModule,
  metadata,
  questions,
  onExportJson,
  onImportJson,
  onResetDefault,
  mobileOpen,
  onCloseMobile,
  onAddNewBab,
}) => {
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [foldersOpen, setFoldersOpen] = useState(true);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const countByTier = {
    LOTS: questions.filter(
      (q) => (q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif)) === 'LOTS'
    ).length,
    MOTS: questions.filter(
      (q) => (q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif)) === 'MOTS'
    ).length,
    HOTS: questions.filter(
      (q) => (q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif)) === 'HOTS'
    ).length,
  };

  const navModules: {
    id: ActiveModule;
    index: string;
    label: string;
    tagColor: string;
    icon: React.ComponentType<{ className?: string }>;
    count: number;
  }[] = [
    {
      id: 'data_soal',
      index: '01',
      label: 'Data Soal & Bab',
      tagColor: 'bg-[#7BAE99]',
      icon: ClipboardList,
      count: (metadata.babMateriList || []).length,
    },
    {
      id: 'kisi_kisi',
      index: '02',
      label: 'Kisi-Kisi Soal',
      tagColor: 'bg-[#524E92]',
      icon: FileSpreadsheet,
      count: questions.length,
    },
    {
      id: 'kartu_soal',
      index: '03',
      label: 'Kartu Soal',
      tagColor: 'bg-[#E05D44]',
      icon: Layers,
      count: questions.filter((q) => q.butuhGambar || q.kodeSvg).length,
    },
    {
      id: 'kumpulan_soal',
      index: '04',
      label: 'Kumpulan Soal & Cetak',
      tagColor: 'bg-[#38BDF8]',
      icon: FileText,
      count: questions.length,
    },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#383F4A] text-slate-200 select-none">
      <div className="p-5 overflow-y-auto">
        {/* Halo Lab Style Brand Lockup */}
        <div className="flex items-center justify-between pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center">
              <svg className="h-7 w-7 text-white" viewBox="0 0 28 28" fill="none">
                <circle cx="10" cy="14" r="7" fill="currentColor" fillOpacity="0.85" />
                <circle cx="18" cy="14" r="7" fill="currentColor" />
              </svg>
            </div>
            <div className="leading-none">
              <span className="text-base font-extrabold tracking-tight text-white">
                gig share
              </span>
              <span className="block text-[10px] tracking-wider text-slate-400 font-medium uppercase mt-0.5">
                Naskah Uji SMA
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu navigasi"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-700 hover:text-white lg:hidden transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User Profile Card (Halo Lab Style: Circular Avatar + Name + Dot Matrix) */}
        <div
          onClick={() => setProfileModalOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && setProfileModalOpen(true)}
          className="group relative flex flex-col items-center justify-center rounded-2xl bg-slate-800/40 p-4 border border-slate-700/50 hover:bg-slate-800/70 hover:border-slate-600 transition-all cursor-pointer shadow-inner mb-6"
        >
          {/* Subtle dot matrix pattern in background */}
          <div className="absolute top-2 right-2 grid grid-cols-3 gap-1 opacity-20 group-hover:opacity-40 transition-opacity">
            <span className="h-1 w-1 rounded-full bg-white" />
            <span className="h-1 w-1 rounded-full bg-white" />
            <span className="h-1 w-1 rounded-full bg-white" />
            <span className="h-1 w-1 rounded-full bg-white" />
            <span className="h-1 w-1 rounded-full bg-white" />
            <span className="h-1 w-1 rounded-full bg-white" />
          </div>

          <div className="relative">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 via-orange-400 to-amber-200 text-slate-900 font-bold text-lg shadow-md ring-2 ring-slate-600 group-hover:ring-amber-400 transition-all">
              AL
            </div>
            <span
              className="absolute bottom-0 right-0 h-4 w-4 rounded-full bg-emerald-500 ring-2 ring-[#383F4A]"
              title="Status: Online & Terhubung"
            />
          </div>

          <div className="mt-3 text-center w-full px-1">
            <h4 className="text-xs font-bold text-white truncate group-hover:text-amber-300 transition-colors">
              Aspian La Ode Madimu
            </h4>
            <p className="mt-0.5 text-[11px] text-slate-400 truncate">
              Admin Master · Guru SMA
            </p>
          </div>
        </div>

        {/* Navigation Section */}
        <div className="space-y-4">
          {/* Modul Soal Folders Group */}
          <div>
            <div
              onClick={() => setFoldersOpen((v) => !v)}
              className="flex items-center justify-between text-xs font-bold tracking-wide uppercase text-slate-400 px-2 py-1.5 cursor-pointer hover:text-white transition-colors"
            >
              <div className="flex items-center gap-2">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Modul Soal</span>
              </div>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  foldersOpen ? 'rotate-0' : '-rotate-90'
                }`}
              />
            </div>

            {foldersOpen && (
              <div className="mt-1.5 space-y-1 pl-1">
                {navModules.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectModule(item.id);
                        onCloseMobile();
                      }}
                      className={`group flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-slate-700/80 text-white shadow-sm ring-1 ring-slate-600'
                          : 'text-slate-300 hover:bg-slate-700/40 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${item.tagColor}`}
                        />
                        <Icon className="h-3.5 w-3.5 text-slate-400 group-hover:text-white shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 bg-slate-800/60 px-1.5 py-0.5 rounded">
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Stats / Summary Section */}
          <div className="rounded-2xl bg-slate-800/35 border border-slate-700/40 p-3 text-xs space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
              <span className="truncate">{metadata.mataPelajaran}</span>
              <span className="font-mono text-emerald-400 font-bold shrink-0">
                {questions.length} Butir
              </span>
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>{metadata.kelas}</span>
              <span>{metadata.fase}</span>
              <span>{metadata.kurikulum}</span>
            </div>

            {/* Cognitive Distribution Bar */}
            <div className="space-y-1 pt-1 border-t border-slate-700/40">
              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-700/80">
                <div
                  style={{
                    width: `${(countByTier.LOTS / (questions.length || 1)) * 100}%`,
                  }}
                  className="bg-[#7BAE99] transition-all"
                  title={`LOTS: ${countByTier.LOTS} soal`}
                />
                <div
                  style={{
                    width: `${(countByTier.MOTS / (questions.length || 1)) * 100}%`,
                  }}
                  className="bg-[#EAB308] transition-all"
                  title={`MOTS: ${countByTier.MOTS} soal`}
                />
                <div
                  style={{
                    width: `${(countByTier.HOTS / (questions.length || 1)) * 100}%`,
                  }}
                  className="bg-[#E05D44] transition-all"
                  title={`HOTS: ${countByTier.HOTS} soal`}
                />
              </div>
              <div className="flex justify-between text-[9px] font-mono text-slate-400">
                <span className="text-[#7BAE99]">L:{countByTier.LOTS}</span>
                <span className="text-yellow-400">M:{countByTier.MOTS}</span>
                <span className="text-rose-400">H:{countByTier.HOTS}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Area: Dashed "Add files / Simpan / Import" Card matching Halo Lab */}
      <div className="p-4 border-t border-slate-700/40 space-y-2">
        <input
          ref={jsonInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportJson(file);
            e.target.value = '';
          }}
        />

        {/* Dashed Add Files Card */}
        <div
          onClick={() => jsonInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && jsonInputRef.current?.click()}
          className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-600/70 bg-slate-800/30 p-3.5 hover:border-slate-400 hover:bg-slate-800/60 transition-all cursor-pointer text-center"
        >
          <span className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors">
            Impor / Buka File
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5">
            JSON Paket Soal
          </span>

          <div className="mt-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-700 text-white group-hover:bg-[#7BAE99] group-hover:text-slate-900 transition-all shadow-sm">
            <Plus className="h-4 w-4" />
          </div>
        </div>

        {/* Quick Backup & Reset buttons */}
        <div className="flex items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={onExportJson}
            className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-slate-800/60 hover:bg-slate-700 py-1.5 px-2 text-[10px] font-semibold text-slate-300 hover:text-white transition-colors"
          >
            <Download className="h-3 w-3 text-sky-400" />
            <span>Cadangkan</span>
          </button>
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="flex items-center justify-center gap-1 rounded-xl bg-slate-800/60 hover:bg-rose-950/40 hover:text-rose-300 py-1.5 px-2 text-[10px] font-semibold text-slate-400 transition-colors"
            title="Muat ulang data contoh"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Modal Profile / Admin Info */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#383F4A] p-6 text-white border border-slate-600 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-600">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-amber-400" />
                <h3 className="text-sm font-bold">Profil Penulis & Admin</h3>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-400 text-slate-900 font-bold text-xl ring-4 ring-amber-300/30">
                AL
              </div>
              <h4 className="mt-2.5 font-bold text-white text-sm">
                Aspian La Ode Madimu, S.Pd .Gr
              </h4>
              <p className="text-xs text-slate-400">
                Guru Mata Pelajaran & Admin Master Soal
              </p>
            </div>

            <div className="mt-4 rounded-xl bg-slate-800/60 p-3 text-xs space-y-1.5 border border-slate-700">
              <div className="flex justify-between text-slate-400">
                <span>Sekolah:</span>
                <span className="font-semibold text-white">
                  {metadata.namaSekolah}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Kurikulum:</span>
                <span className="font-semibold text-white">
                  {metadata.kurikulum}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Total Butir Soal:</span>
                <span className="font-semibold text-white">
                  {questions.length} Soal
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Regulasi CP:</span>
                <span className="font-semibold text-white">
                  BSKAP 046 / BKPDM 020
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="mt-5 w-full rounded-xl bg-[#7BAE99] py-2 text-xs font-bold text-slate-900 hover:bg-[#6FA08C] transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Reset Default */}
      {resetConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#383F4A] p-6 text-white border border-slate-600 shadow-2xl">
            <h3 className="text-sm font-bold text-rose-300">
              Muat Ulang Data Contoh?
            </h3>
            <p className="mt-2 text-xs text-slate-300">
              Tindakan ini akan mengembalikan data soal, bab, dan kisi-kisi ke
              kondisi awal (default). Pastikan Anda telah mencadangkan data jika
              diperlukan.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="flex-1 rounded-xl bg-slate-700 py-2 text-xs font-semibold text-white hover:bg-slate-600"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDefault();
                  setResetConfirmOpen(false);
                }}
                className="flex-1 rounded-xl bg-[#E05D44] py-2 text-xs font-bold text-white hover:bg-[#c94c34] transition-colors"
              >
                Ya, Muat Ulang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Integrated smoothly in the Halo Lab rounded shell) */}
      <aside className="no-print hidden lg:block w-64 shrink-0 rounded-l-[32px] overflow-hidden bg-[#383F4A] shadow-md z-10">
        <div className="h-full">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-[#383F4A] shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
