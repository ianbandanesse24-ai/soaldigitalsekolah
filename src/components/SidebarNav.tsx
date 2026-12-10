import React, { useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Download,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Layers,
  LayoutDashboard,
  LogOut,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { ActiveModule, ExamMetadata, QuestionItem } from '../types/exam';

interface SidebarNavProps {
  activeModule: ActiveModule;
  onSelectModule: (mod: ActiveModule) => void;
  metadata: ExamMetadata;
  questions: QuestionItem[];
  currentUserName?: string;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetDefault: () => void;
  onLogout?: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onAddNewBab?: () => void;
  onOpenProfile?: () => void;
  onSelectBab?: (babId: string) => void;
}

const BAB_MARKER_COLORS = ['#7BAE99', '#F2B441', '#E05D44', '#524E92'];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeModule,
  onSelectModule,
  metadata,
  questions,
  currentUserName,
  onExportJson,
  onImportJson,
  onResetDefault,
  onLogout,
  mobileOpen,
  onCloseMobile,
  onAddNewBab,
  onOpenProfile,
  onSelectBab,
}) => {
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [foldersExpanded, setFoldersExpanded] = useState(true);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  const totalBobot =
    Math.round(
      questions.reduce((sum, q) => sum + (Number(q.bobot) || 0), 0) * 100
    ) / 100;
  const isBobot100 = totalBobot === 100;
  const countVisual = questions.filter((q) =>
    Boolean(q.gambarUrl || q.kodeSvg || q.butuhGambar)
  ).length;
  const filledStems = questions.filter(
    (q) => Boolean(q.rumusanSoal?.trim()) && !q.isAutoDraft
  ).length;

  const babList = metadata.babMateriList || [];

  const navItems: {
    id: ActiveModule;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      shortLabel: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'profil_guru',
      label: 'Profil Guru',
      shortLabel: 'Profil',
      icon: UserCheck,
    },
    {
      id: 'kisi_kisi',
      label: 'Kisi-Kisi Soal',
      shortLabel: 'Kisi-Kisi',
      icon: BarChart3,
    },
    {
      id: 'kartu_soal',
      label: 'Kartu Soal',
      shortLabel: 'Kartu',
      icon: Layers,
    },
    {
      id: 'naskah_soal',
      label: 'Naskah Soal',
      shortLabel: 'Naskah',
      icon: FileText,
    },
  ];

  const handleSelectAndClose = (id: ActiveModule) => {
    onSelectModule(id);
    onCloseMobile();
    setMobileToolsOpen(false);
  };

  const displayProfileName =
    metadata.penyusun?.trim() || currentUserName?.trim() || 'Pengguna Baru';
  const initials =
    displayProfileName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'PB';
  const profileSubtitleParts = [
    metadata.jenjang?.trim(),
    metadata.mataPelajaran?.trim(),
    metadata.fase?.trim(),
  ].filter(Boolean);
  const profileSubtitle =
    profileSubtitleParts.length > 0
      ? profileSubtitleParts.join(' · ')
      : 'Ruang kerja kosong';

  const renderSidebarBody = (isMobileDrawer = false) => (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        {/* Top Brand Lockup matching Halo Lab "gig share" */}
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => handleSelectAndClose('dashboard')}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <svg
              viewBox="0 0 34 24"
              className="h-5 w-7 shrink-0 text-white"
              aria-hidden="true"
            >
              <circle cx="10" cy="12" r="8" fill="#ffffff" />
              <path
                d="M20 4.5 A8 8 0 0 1 20 19.5 Z"
                fill="#ffffff"
                fillOpacity="0.9"
              />
            </svg>
            <span className="font-display text-[15px] font-bold tracking-tight text-white">
              naskah soal
            </span>
          </button>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup menu navigasi"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Centered Profile Avatar with Dot Grid Accent */}
        <div className="relative flex flex-col items-center text-center pt-1 pb-1">
          {/* Subtle decorative dot grid like reference */}
          <svg
            viewBox="0 0 44 36"
            className="pointer-events-none absolute right-5 top-0 h-9 w-11 text-white/15"
            aria-hidden="true"
          >
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3, 4].map((c) => (
                <circle
                  key={`${r}_${c}`}
                  cx={4 + c * 9}
                  cy={4 + r * 9}
                  r="1.3"
                  fill="currentColor"
                />
              ))
            )}
          </svg>

          <button
            type="button"
            onClick={() => {
              onOpenProfile?.();
              onCloseMobile();
            }}
            title="Lihat & sunting profil penyusun"
            className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#7BAE99] to-[#524E92] text-sm font-extrabold text-white ring-2 ring-white/25 shadow-md hover:scale-105 transition-transform cursor-pointer"
          >
            {initials}
            <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#383F4A] text-[9px] font-bold text-[#7BAE99] ring-2 ring-[#525B67]">
              ✓
            </span>
          </button>

          <p className="mt-2.5 text-xs font-semibold text-white line-clamp-1 max-w-[190px]">
            {displayProfileName}
          </p>
          <p className="mt-0.5 text-[11px] text-white/60 truncate max-w-[190px]">
            {profileSubtitle}
          </p>
        </div>

        {/* Primary Navigation Links */}
        <nav aria-label="Menu perangkat soal" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectAndClose(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#383F4A] text-white shadow-xs'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#7BAE99]' : 'text-white/65'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          {/* Collapsible Bab & Materi Tree matching Halo Lab "Folders" */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setFoldersExpanded((v) => !v)}
              className="flex min-h-[36px] w-full items-center justify-between rounded-xl px-3 py-1.5 text-xs font-semibold text-white/85 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <FolderOpen className="h-4 w-4 text-white/65 shrink-0" />
                <span>Bab Materi ({babList.length})</span>
              </span>
              {foldersExpanded ? (
                <ChevronDown className="h-3.5 w-3.5 text-white/55" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-white/55" />
              )}
            </button>

            {foldersExpanded && (
              <div className="mt-1 space-y-0.5 pl-4">
                {babList.length === 0 ? (
                  <p className="px-2.5 py-1.5 text-[11px] text-white/45 italic">
                    Belum ada Bab materi
                  </p>
                ) : (
                  babList.slice(0, 5).map((bab, idx) => {
                    const dotColor =
                      BAB_MARKER_COLORS[idx % BAB_MARKER_COLORS.length];
                    return (
                      <button
                        key={bab.id}
                        type="button"
                        onClick={() => {
                          onSelectModule('profil_guru');
                          onSelectBab?.(bab.id);
                          onCloseMobile();
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            style={{ backgroundColor: dotColor }}
                            className="h-2 w-2 shrink-0 rounded-[2px]"
                          />
                          <span className="truncate">
                            {bab.namaBab || `Bab ${idx + 1}`}
                          </span>
                        </span>
                        <span className="font-mono text-[10px] text-white/50 tabular-nums shrink-0">
                          {bab.jumlahSoal}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <div className="pt-1 space-y-0.5">
            <button
              type="button"
              onClick={() => setStatusModalOpen(true)}
              className="flex min-h-[38px] w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-white/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <ShieldCheck className="h-4 w-4 text-white/65 shrink-0" />
                <span>Kelengkapan</span>
              </span>
              <span
                className={`font-mono text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded ${
                  isBobot100
                    ? 'bg-[#7BAE99]/25 text-[#A4D1BE]'
                    : 'bg-[#E05D44]/30 text-[#FFD0C7]'
                }`}
              >
                {totalBobot} Pt
              </span>
            </button>
          </div>
        </nav>
      </div>

      {/* Bottom Dashed Quick Action Card matching Halo Lab "Add files +" */}
      <div className="mt-6 space-y-2.5">
        <div className="rounded-2xl border border-dashed border-white/30 bg-white/8 p-4 text-center">
          <p className="text-xs font-semibold text-white">Kelola Paket Soal</p>
          <p className="mt-0.5 text-[10px] text-white/60">
            Impor JSON atau tambah Bab baru
          </p>

          <div className="mt-3 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              title="Impor file JSON paket soal"
              aria-label="Impor paket JSON"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#525B67] shadow-md hover:scale-105 transition-transform cursor-pointer"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
            </button>
            {onAddNewBab && (
              <button
                type="button"
                onClick={() => {
                  onAddNewBab();
                  onCloseMobile();
                }}
                title="Tambah Bab materi baru"
                className="rounded-xl bg-white/15 px-3 py-2 text-[11px] font-semibold text-white hover:bg-white/25 transition-colors cursor-pointer"
              >
                + Bab
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-1 px-1">
          <button
            type="button"
            onClick={() => {
              onExportJson();
              onCloseMobile();
            }}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Ekspor</span>
          </button>
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            title="Kosongkan seluruh paket soal"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-white/65 hover:bg-[#E05D44]/25 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          {onLogout && (
            <button
              type="button"
              onClick={() => {
                onLogout();
                onCloseMobile();
              }}
              title="Keluar atau ganti akun"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-white/75 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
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

      {/* Desktop Left Slate Sidebar (lg+) */}
      <aside
        aria-label="Navigasi utama aplikasi"
        className="no-print hidden lg:flex flex-col w-[240px] shrink-0 bg-[#525B67] px-5 py-6 text-white select-none"
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile & Tablet Fixed Bottom Tab Bar (< lg) */}
      <nav
        aria-label="Navigasi bawah seluler"
        className="no-print fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-6 items-center bg-[#525B67] border-t border-white/10 px-1 text-white shadow-[0_-8px_28px_-10px_rgba(30,41,59,0.4)] lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectAndClose(item.id)}
              className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 transition-all cursor-pointer"
            >
              <span
                className={`flex h-7 w-9 items-center justify-center rounded-xl transition-all ${
                  isActive
                    ? 'bg-[#383F4A] text-[#7BAE99] shadow-xs'
                    : 'text-white/80'
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span
                className={`whitespace-nowrap text-[9.5px] sm:text-[10px] leading-none tracking-tight ${
                  isActive
                    ? 'font-bold text-white'
                    : 'font-medium text-white/75'
                }`}
              >
                {item.shortLabel}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileToolsOpen(true)}
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-white/80 hover:text-white transition-all cursor-pointer"
        >
          <span className="flex h-7 w-9 items-center justify-center rounded-xl">
            <SlidersHorizontal className="h-4 w-4" />
          </span>
          <span className="whitespace-nowrap text-[9.5px] sm:text-[10px] leading-none font-medium text-white/80">
            Berkas
          </span>
        </button>
      </nav>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#383F4A]/55 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-[#525B67] px-5 py-6 text-white shadow-2xl overflow-y-auto">
            {renderSidebarBody(true)}
          </div>
        </div>
      )}

      {/* Mobile Bottom Sheet for Quick File & Bab Tools */}
      {mobileToolsOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-end lg:hidden">
          <div
            className="fixed inset-0 bg-[#383F4A]/55 backdrop-blur-xs"
            onClick={() => setMobileToolsOpen(false)}
          />
          <div className="relative z-10 w-full rounded-t-[28px] bg-white p-5 pb-8 shadow-2xl space-y-3">
            <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-slate-300" />
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-[#2B313B]">
                Berkas &amp; Alat Paket Soal
              </h3>
              <button
                type="button"
                onClick={() => setMobileToolsOpen(false)}
                aria-label="Tutup lembar alat"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {onAddNewBab && (
                <button
                  type="button"
                  onClick={() => {
                    onAddNewBab();
                    setMobileToolsOpen(false);
                  }}
                  className="flex min-h-[44px] items-center gap-3 rounded-2xl bg-[#F6F7F9] px-4 py-2.5 text-xs font-bold text-[#2B313B] hover:bg-[#EAF3EF] cursor-pointer"
                >
                  <ClipboardList className="h-4 w-4 text-[#524E92]" />
                  <span>Tambah Bab Materi Baru</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  jsonInputRef.current?.click();
                  setMobileToolsOpen(false);
                }}
                className="flex min-h-[44px] items-center gap-3 rounded-2xl bg-[#F6F7F9] px-4 py-2.5 text-xs font-bold text-[#2B313B] hover:bg-[#EAF3EF] cursor-pointer"
              >
                <Upload className="h-4 w-4 text-[#524E92]" />
                <span>Impor Berkas JSON Paket Soal</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportJson();
                  setMobileToolsOpen(false);
                }}
                className="flex min-h-[44px] items-center gap-3 rounded-2xl bg-[#F6F7F9] px-4 py-2.5 text-xs font-bold text-[#2B313B] hover:bg-[#EAF3EF] cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4 text-[#2D5E4B]" />
                <span>Cadangkan Paket ke File JSON</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileToolsOpen(false);
                  setStatusModalOpen(true);
                }}
                className="flex min-h-[44px] items-center gap-3 rounded-2xl bg-[#F6F7F9] px-4 py-2.5 text-xs font-bold text-[#2B313B] hover:bg-[#EAF3EF] cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4 text-[#7BAE99]" />
                <span>Cek Kelengkapan ({totalBobot} Pt)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileToolsOpen(false);
                  setResetConfirmOpen(true);
                }}
                className="flex min-h-[44px] items-center gap-3 rounded-2xl bg-[#FCEEEB] px-4 py-2.5 text-xs font-bold text-[#A63823] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Kosongkan Paket Soal</span>
              </button>
              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileToolsOpen(false);
                    onLogout();
                  }}
                  className="flex min-h-[44px] items-center gap-3 rounded-2xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Keluar / Ganti Akun</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Completeness Status Modal */}
      {statusModalOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#383F4A]/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-[24px] bg-white p-6 text-[#2B313B] border border-slate-200 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#7BAE99]" />
                <h3 className="text-sm font-extrabold">Kelengkapan Paket Soal</h3>
              </div>
              <button
                type="button"
                onClick={() => setStatusModalOpen(false)}
                aria-label="Tutup status kelengkapan"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5 rounded-2xl bg-[#F6F7F9] p-3">
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    isBobot100 ? 'text-[#2D5E4B]' : 'text-[#E05D44]'
                  }`}
                />
                <div>
                  <p className="font-bold text-[#2B313B]">Total Bobot Soal</p>
                  <p className="text-[11px] text-slate-600 tabular-nums">
                    {totalBobot} / 100 poin ({isBobot100 ? 'Tepat 100' : 'Menyesuaikan'})
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl bg-[#F6F7F9] p-3">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#7BAE99]" />
                <div>
                  <p className="font-bold text-[#2B313B]">Kesiapan Butir &amp; TP</p>
                  <p className="text-[11px] text-slate-600 tabular-nums">
                    {filledStems > 0 ? filledStems : questions.length} dari{' '}
                    {questions.length} butir terisi
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl bg-[#F6F7F9] p-3">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#524E92]" />
                <div>
                  <p className="font-bold text-[#2B313B]">Visual &amp; Grafik</p>
                  <p className="text-[11px] text-slate-600 tabular-nums">
                    {countVisual} soal memiliki visual/grafik siap cetak
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStatusModalOpen(false)}
              className="mt-5 w-full min-h-[44px] rounded-2xl bg-[#7BAE99] py-2 text-xs font-bold text-white hover:bg-[#6A9E89] transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal Reset Default */}
      {resetConfirmOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#383F4A]/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-[24px] bg-white p-6 text-[#2B313B] border border-slate-200 shadow-2xl">
            <h3 className="text-base font-extrabold text-[#2B313B]">
              Kosongkan Paket Soal?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Tindakan ini akan mengosongkan seluruh daftar soal, bab materi, kisi-kisi, dan identitas pada akun Anda. Pastikan Anda telah mencadangkan file JSON jika diperlukan.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="flex-1 min-h-[44px] rounded-2xl bg-[#F6F7F9] py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDefault();
                  setResetConfirmOpen(false);
                }}
                className="flex-1 min-h-[44px] rounded-2xl bg-[#E05D44] py-2 text-xs font-bold text-white hover:bg-[#C74B34] transition-colors cursor-pointer"
              >
                Ya, Kosongkan
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
