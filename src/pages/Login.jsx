import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import logoAnagata from '../logo-anagata-academy.webp';
import logoCodingmu from '../logo-codingmu.webp';
import { useAuth } from '../context/AuthContext';

export default function Login({ navigateTo, onLoginSuccess }) {
  const { login, logout, user } = useAuth();
  // Session that belongs to a Blade-only role (Admin/Karyawan) or an unverified account.
  const otherSession = user && (!user.role || !user.verified) ? user : null;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  // ?daftar=pending: arrived from the old Blade /register form.
  const pendingNotice = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('daftar') === 'pending';

  // ?reset=ok: arrived from the password reset form.
  const resetNotice = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('reset') === 'ok';

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSubmitting(true);

    try {
      const result = await login({ email: email.trim(), password, remember });
      if (result.redirected) {
        return;
      }
      if (onLoginSuccess) {
        onLoginSuccess(result.user);
      } else {
        navigateTo('dashboard');
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal masuk. Periksa kembali email dan password Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F3F6F9] font-sans">
      {/* HEADER: Logo dan Tombol Kembali */}
      <header className="w-full flex items-center justify-between px-6 md:px-12 pt-6 md:pt-8 z-10">
        <div className="flex items-center space-x-4 md:space-x-8">
          <img src={logoAnagata} alt="Logo Anagata" className="h-14 md:h-18 w-auto object-contain scale-125 md:scale-150 ml-2" />
          <img src={logoCodingmu} alt="Logo Codingmu" className="h-8 md:h-10 w-auto object-contain scale-110" />
        </div>

        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 md:px-6 py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-bold shadow-sm transition-colors"
        >
          Kembali ke Home
        </button>
      </header>

      {/* KONTEN UTAMA: Area Kartu Login */}
      <main className="flex-1 w-full flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl mx-auto bg-white rounded-3xl shadow-xl flex flex-col md:flex-row overflow-hidden border border-slate-100">
          {/* BAGIAN KIRI: Branding Biru */}
          <div className="w-full md:w-1/2 bg-[#2B5A9F] p-10 md:p-14 lg:p-16 flex flex-col justify-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-64 h-64 border-[1px] border-white/10 rounded-full -translate-x-1/2 -translate-y-1/2"></div>
            <div className="absolute bottom-10 right-10 w-48 h-48 border-[1px] border-white/20 rounded-full translate-x-1/4 translate-y-1/4"></div>

            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-10 md:mb-12">
                <span className="bg-white text-[#2B5A9F] font-bold text-xs px-3 py-1.5 rounded uppercase tracking-wider shadow-sm">ASN</span>
                <span className="text-white text-base md:text-lg font-medium">Kreator <span className="font-normal opacity-80">by Anagata</span></span>
              </div>

              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white leading-[1.15] mb-6 tracking-tight">
                Jadi Kreator di<br />Ruang Anagata<br />dan Kembangkan<br />Potensimu!
              </h1>

              <p className="text-white/80 text-xs md:text-sm leading-relaxed max-w-sm mt-4">
                Bergabunglah dengan ribuan kreator lainnya untuk membagikan modul, kelas, dan pembelajaran ke seluruh Nusantara.
              </p>
            </div>
          </div>

          {/* BAGIAN KANAN: Form Login Putih */}
          <div className="w-full md:w-1/2 p-10 md:p-14 lg:p-16 flex flex-col justify-center relative bg-white">
            <div className="max-w-[400px] w-full mx-auto">
              <h2 className="text-2xl md:text-3xl font-bold text-[#1E293B] mb-8 lg:mb-10 text-center tracking-tight">
                Welcome back, Creator!
              </h2>

              {otherSession && (
                <div className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs md:text-sm">
                  <p>
                    Anda masih login sebagai <strong>{otherSession.email}</strong> ({otherSession.role_label}).
                    Login di bawah akan mengganti sesi tersebut.
                  </p>
                  <div className="flex gap-4 mt-2 font-bold">
                    {otherSession.verified && otherSession.home && (
                      <a href={otherSession.home} className="text-[#2B5A9F] hover:underline">Buka dashboard {otherSession.role_label}</a>
                    )}
                    <button type="button" onClick={logout} className="text-red-600 hover:underline">Logout</button>
                  </div>
                </div>
              )}

              {pendingNotice && !errorMessage && (
                <div className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs md:text-sm">
                  Pendaftaran berhasil. Akun Anda menunggu persetujuan Admin sebelum bisa dipakai login.
                </div>
              )}

              {resetNotice && !errorMessage && (
                <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs md:text-sm">
                  Password berhasil diubah. Silakan login dengan password baru.
                </div>
              )}

              {errorMessage && (
                <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs md:text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label className="block text-xs md:text-sm font-bold text-slate-700 mb-1.5">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="username@gmail.com"
                    autoComplete="email"
                    required
                    disabled={submitting}
                    className="w-full px-4 py-3 md:py-3.5 rounded-xl border border-slate-200 text-slate-900 text-sm font-medium focus:outline-none focus:border-[#FCA341] focus:ring-1 focus:ring-[#FCA341] transition-all bg-white placeholder-slate-400 disabled:bg-slate-50"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs md:text-sm font-bold text-slate-700">Password</label>
                    <a
                      href="/forgot-password"
                      className="text-[10px] md:text-xs font-bold text-[#2B5A9F] hover:underline"
                    >
                      Forgot password?
                    </a>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                      disabled={submitting}
                      className="w-full px-4 py-3 md:py-3.5 pr-11 rounded-xl border border-slate-200 text-slate-900 text-sm font-medium focus:outline-none focus:border-[#FCA341] focus:ring-1 focus:ring-[#FCA341] transition-all bg-white placeholder-slate-400 disabled:bg-slate-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    disabled={submitting}
                    className="rounded border-slate-300 text-[#FCA341] focus:ring-[#FCA341]"
                  />
                  <span>Ingat saya</span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#FCA341] hover:bg-[#e89133] disabled:opacity-60 disabled:cursor-not-allowed text-white py-3 md:py-3.5 rounded-xl text-sm font-bold shadow-lg shadow-[#FCA341]/30 transition-all transform hover:-translate-y-0.5 mt-4 flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <span>Login</span>
                  )}
                </button>
              </form>

              <p className="text-center text-xs md:text-sm text-slate-500 mt-8">
                Belum punya akun?{' '}
                <button type="button" onClick={() => navigateTo('signup')} className="text-[#2B5A9F] font-bold hover:underline">
                  Daftar di sini
                </button>
              </p>

              <p className="text-center text-[9px] md:text-[10px] text-slate-400 mt-12 md:mt-16">
                Copyright Ruang Anagata © 2026. All rights reserved
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
