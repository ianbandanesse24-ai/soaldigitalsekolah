import React from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage:
        error instanceof Error
          ? error.message
          : 'Terjadi kesalahan tampilan yang tidak terduga.',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('[App ErrorBoundary]', error);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetAndReload = () => {
    try {
      localStorage.removeItem('naskahuji_paket_soal_v1_admin');
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#D6DADE] p-6 text-[#2B313B]">
        <div className="w-full max-w-md rounded-[28px] border border-slate-200/80 bg-white p-6 shadow-xl space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FCEEEB] text-[#E05D44]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-[#2B313B]">
                Terjadi Gangguan Tampilan Aplikasi
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {this.state.errorMessage ||
                  'Halaman mengalami kesalahan sementara. Anda dapat memuat ulang halaman atau memulihkan paket awal.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-[#F6F7F9] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Pulihkan Default
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-[#7BAE99] px-4 py-2 text-xs font-bold text-white hover:bg-[#6A9E89] transition-colors shadow-xs cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      </div>
    );
  }
}
