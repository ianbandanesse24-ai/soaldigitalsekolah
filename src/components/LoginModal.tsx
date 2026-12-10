import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Lock,
  Shield,
  User,
  UserPlus,
} from 'lucide-react';

export interface AuthUserSession {
  username: string;
  role: 'admin' | 'guru';
  nama: string;
}

interface StoredUserRecord {
  username: string;
  password: string;
  nama: string;
  role: 'guru';
}

const USERS_STORAGE_KEY = 'naskahuji_registered_users_v1';

function getStoredUsers(): StoredUserRecord[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStoredUsers(users: StoredUserRecord[]): void {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // ignore storage quota errors
  }
}

interface LoginModalProps {
  onLoginSuccess: (user: AuthUserSession) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ onLoginSuccess }) => {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [namaInput, setNamaInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const u = usernameInput.trim();
    const p = passwordInput.trim();

    if (!u || !p) {
      setErrorMsg('Harap isi username dan password.');
      return;
    }

    if (
      (u.toLowerCase() === 'admin' && p.toLowerCase() === 'admin') ||
      (u === 'admin' && p === 'Guru')
    ) {
      onLoginSuccess({
        username: 'admin',
        role: 'admin',
        nama: 'Admin Penyusun',
      });
      return;
    }

    if (u === 'Guru' && p === 'SMAN30MALTENG') {
      onLoginSuccess({
        username: 'Guru',
        role: 'guru',
        nama: 'Guru Mata Pelajaran',
      });
      return;
    }

    const storedUsers = getStoredUsers();
    const matched = storedUsers.find(
      (item) => item.username.toLowerCase() === u.toLowerCase()
    );
    if (matched && matched.password === p) {
      onLoginSuccess({
        username: matched.username,
        role: matched.role,
        nama: matched.nama,
      });
      return;
    }

    setErrorMsg(
      'Username atau Password tidak valid. Jika Anda pengguna baru, silakan pilih tab Pengguna Baru untuk membuat akun.'
    );
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const nama = namaInput.trim();
    const u = usernameInput.trim();
    const p = passwordInput.trim();

    if (!nama || !u || !p) {
      setErrorMsg('Lengkapi nama lengkap, username, dan password terlebih dahulu.');
      return;
    }
    if (u.length < 3) {
      setErrorMsg('Username minimal terdiri dari 3 karakter.');
      return;
    }
    if (p.length < 4) {
      setErrorMsg('Password minimal terdiri dari 4 karakter.');
      return;
    }

    const reserved = new Set(['admin', 'guru']);
    const storedUsers = getStoredUsers();
    if (
      reserved.has(u.toLowerCase()) ||
      storedUsers.some((item) => item.username.toLowerCase() === u.toLowerCase())
    ) {
      setErrorMsg('Username sudah terdaftar. Gunakan username lain atau masuk lewat tab Masuk.');
      return;
    }

    const newUser: StoredUserRecord = {
      username: u,
      password: p,
      nama,
      role: 'guru',
    };
    saveStoredUsers([...storedUsers, newUser]);

    // Pastikan akun baru selalu memulai dari tampilan & paket soal kosong
    try {
      localStorage.removeItem(`naskahuji_paket_soal_v1_${u.toLowerCase()}`);
    } catch {
      // ignore
    }

    onLoginSuccess({
      username: newUser.username,
      role: 'guru',
      nama: newUser.nama,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#D6DADE] p-4">
      <div className="relative w-full max-w-md bg-white rounded-[28px] shadow-[0_28px_70px_-18px_rgba(30,41,59,0.22)] border border-slate-200/80 overflow-hidden">
        {/* Header Halo Lab slate banner */}
        <div className="bg-[#525B67] px-6 py-7 text-white text-center relative">
          <div className="absolute top-3.5 right-3.5 bg-[#383F4A]/85 px-3 py-1 rounded-xl text-[11px] font-bold text-white flex items-center gap-1.5 border border-white/15">
            <Shield className="w-3.5 h-3.5 text-[#7BAE99]" />
            <span>SD · SMP · SMA</span>
          </div>
          <div className="w-14 h-14 bg-[#383F4A] rounded-2xl mx-auto flex items-center justify-center mb-3 shadow-lg border border-white/15">
            <BookOpen className="w-7 h-7 text-[#7BAE99]" />
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">
            Naskah Uji Sekolah
          </h1>
          <p className="text-white/80 text-xs mt-1">
            Kurikulum Deep Learning · SD, SMP &amp; SMA
          </p>
        </div>

        {/* Tab Switcher: Masuk vs Pengguna Baru */}
        <div className="px-6 pt-6 sm:px-8">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#F6F7F9] p-1 border border-slate-200/70">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setErrorMsg(null);
              }}
              className={`min-h-[38px] rounded-xl text-xs font-bold transition-all cursor-pointer ${
                authTab === 'login'
                  ? 'bg-[#383F4A] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-[#2B313B]'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setErrorMsg(null);
              }}
              className={`min-h-[38px] rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                authTab === 'register'
                  ? 'bg-[#524E92] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-[#2B313B]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Pengguna Baru</span>
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8 sm:pt-5">
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 p-3.5 bg-[#FCEEEB] border border-[#E05D44]/30 rounded-2xl text-[#A63823] text-xs font-medium flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-[#E05D44] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form
            onSubmit={authTab === 'login' ? handleLogin : handleRegister}
            className="space-y-4"
          >
            {authTab === 'register' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={namaInput}
                    onChange={(e) => setNamaInput(e.target.value)}
                    placeholder="Contoh: Budi Santoso, S.Pd."
                    className="w-full pl-10 pr-4 py-2.5 bg-[#F6F7F9] border border-slate-200 rounded-2xl text-slate-800 text-sm focus:outline-none focus:border-[#524E92] focus:ring-2 focus:ring-[#524E92]/15 focus:bg-white transition-all"
                  />
                </div>
              </div>
            )}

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
              <span>
                {authTab === 'login'
                  ? 'Masuk ke Aplikasi'
                  : 'Buat Akun & Mulai Kosong'}
              </span>
            </button>
          </form>
        </div>

        {/* Footer info */}
        <div className="bg-[#F6F7F9] px-6 py-3.5 border-t border-slate-100 text-center text-[11px] text-slate-500">
          Setiap pengguna baru memulai dengan ruang kerja &amp; daftar soal kosong.
        </div>
      </div>
    </div>
  );
};
