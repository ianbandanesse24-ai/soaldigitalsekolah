import React, { useState } from 'react';
import { Lock, User, Shield, BookOpen, AlertCircle } from 'lucide-react';

interface LoginModalProps {
  onLoginSuccess: (user: { username: string; role: 'admin' | 'guru'; nama: string }) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ onLoginSuccess }) => {
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const u = usernameInput.trim();
    const p = passwordInput.trim();

    if (
      (u.toLowerCase() === 'admin' && p.toLowerCase() === 'admin') ||
      (u === 'admin' && p === 'Guru')
    ) {
      onLoginSuccess({
        username: 'admin',
        role: 'admin',
        nama: 'Aspian La Ode Madimu, S.Pd .Gr (Admin Master)',
      });
      return;
    }

    if (u === 'Guru' && p === 'SMAN30MALTENG') {
      onLoginSuccess({
        username: 'Guru',
        role: 'guru',
        nama: 'Guru Mata Pelajaran (SMAN 30 Maluku Tengah)',
      });
      return;
    }

    setErrorMsg('Username atau Password tidak valid. Periksa kembali kredensial Anda.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#383F4A]/80 backdrop-blur-md p-4">
      <div className="relative w-full max-w-md bg-white rounded-[28px] shadow-2xl border border-slate-200/80 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header Halo Lab slate banner */}
        <div className="bg-[#525B67] px-6 py-8 text-white text-center relative">
          <div className="absolute top-3.5 right-3.5 bg-[#383F4A]/80 px-3 py-1 rounded-xl text-[11px] font-bold text-white flex items-center gap-1.5 border border-white/15">
            <Shield className="w-3.5 h-3.5 text-[#7BAE99]" />
            <span>SMA Fase E &amp; F</span>
          </div>
          <div className="w-16 h-16 bg-[#383F4A] rounded-2xl mx-auto flex items-center justify-center mb-3.5 shadow-lg border border-white/15">
            <BookOpen className="w-8 h-8 text-[#7BAE99]" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Naskah Uji SMA</h1>
          <p className="text-white/80 text-xs mt-1">
            Kurikulum Deep Learning &amp; CP Terbaru · SMAN 30 Maluku Tengah
          </p>
        </div>

        {/* Login Form Body */}
        <div className="p-6 sm:p-8">
          {errorMsg && (
            <div className="mb-5 p-3.5 bg-[#FCEEEB] border border-[#E05D44]/30 rounded-2xl text-[#A63823] text-xs font-medium flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#E05D44] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Username / Pengguna
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Masukkan username"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F6F7F9] border border-slate-200 rounded-2xl text-slate-800 text-sm focus:outline-none focus:border-[#524E92] focus:ring-2 focus:ring-[#524E92]/15 focus:bg-white transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F6F7F9] border border-slate-200 rounded-2xl text-slate-800 text-sm focus:outline-none focus:border-[#524E92] focus:ring-2 focus:ring-[#524E92]/15 focus:bg-white transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-2 bg-[#7BAE99] hover:bg-[#6A9E89] text-white font-bold py-3 px-4 rounded-2xl shadow-sm transition-all text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Masuk ke Aplikasi</span>
            </button>
          </form>
        </div>

        {/* Footer info */}
        <div className="bg-[#F6F7F9] px-6 py-3.5 border-t border-slate-100 text-center text-xs text-slate-500">
          Admin Master: <span className="font-bold text-slate-700">Aspian La Ode Madimu, S.Pd .Gr</span>
        </div>
      </div>
    </div>
  );
};
