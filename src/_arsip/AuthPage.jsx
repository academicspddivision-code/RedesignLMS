// ARSIP: tidak dipakai lagi (2026-12-17). Diganti src/pages/SignUp.jsx (daftar akun + ACC admin).
import React from 'react';
import { ArrowRight, UserPlus } from 'lucide-react';
import logoAnagata from '../logo-anagata-academy.webp';
import logoCodingmu from '../logo-codingmu.webp';
import Login from './Login';

/**
 * AuthPage handles /app/signup (bridging to Laravel's /register route, since
 * /api/v1/* does not expose a registration endpoint) and falls back to Login
 * when rendered with type="login".
 */
export default function AuthPage({ type = 'signup', navigateTo }) {
  if (type === 'login') {
    return <Login navigateTo={navigateTo} />;
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F3F6F9] font-sans">
      <header className="w-full flex items-center justify-between px-6 md:px-12 pt-6 md:pt-8 z-10">
        <div className="flex items-center space-x-4 md:space-x-8 cursor-pointer" onClick={() => navigateTo('home')}>
          <img src={logoAnagata} alt="Logo Anagata Academy" className="h-14 md:h-18 w-auto object-contain scale-125 md:scale-150 ml-2" />
          <img src={logoCodingmu} alt="Codingmu" className="h-8 md:h-10 w-auto object-contain scale-110" />
        </div>
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 md:px-6 py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-bold shadow-sm transition-colors"
        >
          Kembali ke Home
        </button>
      </header>

      <main className="flex-1 w-full flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl mx-auto bg-white rounded-3xl shadow-xl flex flex-col md:flex-row overflow-hidden border border-slate-100">
          <div className="hidden md:flex w-1/2 bg-[#2B5A9F] p-12 lg:p-16 flex-col justify-center relative overflow-hidden text-white">
            <div className="absolute -top-20 -left-20 w-64 h-64 border border-white/20 rounded-full"></div>
            <div className="absolute bottom-10 right-10 w-32 h-32 border border-white/20 rounded-full"></div>

            <div className="relative z-10 space-y-6">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-white text-[#2B5A9F] rounded-lg flex items-center justify-center font-bold text-xs">ASN</div>
                <span className="font-medium text-lg">Kreator <span className="font-light">by Anagata</span></span>
              </div>
              <h1 className="text-4xl font-bold leading-tight">
                Daftar Akun Baru di Ruang Anagata!
              </h1>
              <p className="text-blue-100/80 text-sm leading-relaxed max-w-sm mt-4">
                Lengkapi data peserta, sekolah, dan jenjang melalui portal pendaftaran resmi Ruang Anagata.
              </p>
            </div>
          </div>

          <div className="w-full md:w-1/2 bg-white p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
            <div className="max-w-[400px] w-full mx-auto space-y-6">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center">
                <UserPlus className="w-6 h-6" />
              </div>

              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#1E293B] mb-2">
                  Buat Akun Baru
                </h2>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Pendaftaran akun baru memerlukan pemilihan data sekolah, jenjang, dan verifikasi email melalui halaman registrasi sistem.
                </p>
              </div>

              <a
                href="/register"
                className="w-full py-3.5 px-6 rounded-xl bg-[#FCA341] hover:bg-[#e89133] text-white font-bold text-sm shadow-lg shadow-[#FCA341]/30 transition-all flex items-center justify-center gap-2"
              >
                <span>Lanjut ke Halaman Registrasi</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <div className="pt-2 text-center">
                <p className="text-xs font-medium text-slate-500">
                  Sudah punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => navigateTo('login')}
                    className="text-[#2B5A9F] font-bold hover:underline"
                  >
                    Login di sini
                  </button>
                </p>
              </div>

              <p className="text-center text-[10px] text-slate-400 pt-6">
                Copyright Ruang Anagata © 2026. All rights reserved
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
