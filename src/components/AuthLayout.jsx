import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import logoAnagata from '../logo-anagata-academy.webp';
import logoCodingmu from '../logo-codingmu.webp';

/*
 * Shared look of Login, SignUp, LupaPassword and ResetPassword: logos and home button on top,
 * purple panel (#6C63FF) on the left of the card, form on the right.
 */

const FONT = { fontFamily: "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif" };

// 16px on phones: iOS zooms the page into smaller inputs.
export const inputCls = (err) =>
  `w-full h-(--field) px-4 rounded-xl border ${err ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-slate-200 focus:border-[#6C63FF] focus:ring-[#6C63FF]/15'} text-slate-900 text-base sm:text-[15px] focus:outline-none focus:ring-4 transition-all bg-white placeholder-slate-400 disabled:bg-slate-50 disabled:opacity-100`;

export const labelCls = 'block text-sm leading-5 font-semibold text-slate-700 mb-1';
export const titleCls = 'text-2xl sm:text-3xl leading-9 font-bold text-[#1E293B]';
export const subtitleCls = 'text-sm leading-6 text-slate-500';
export const linkCls = 'font-bold text-[#6C63FF] hover:underline';
export const buttonCls =
  'w-full h-(--field) mt-4 rounded-xl bg-[#6C63FF] hover:bg-[#5a51e8] disabled:opacity-60 disabled:cursor-not-allowed text-white text-[15px] font-bold shadow-lg shadow-[#6C63FF]/25 transition-colors flex items-center justify-center gap-2';

const TONES = {
  error: 'bg-red-50 border-red-200 text-red-700',
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
};

export function Notice({ tone, children }) {
  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div className={`mt-3 p-3 rounded-xl border text-sm flex items-start gap-2 ${TONES[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon className="w-[18px] h-[18px] mt-px shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function PasswordInput({ error, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input {...props} type={show ? 'text' : 'password'} className={`${inputCls(error)} pr-11`} />
      <button
        type="button" onClick={() => setShow((v) => !v)}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
        aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}
      >
        {show ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
      </button>
    </span>
  );
}

/**
 * items: [{ mark, text }], shown at the bottom of the panel from tablet width up.
 * wideForm: long forms (sign-up) get a narrow panel and tighter fields; the others split the card in half.
 */
export default function AuthLayout({ title, description, items, onHome, wideForm = false, children }) {
  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F0F2F8]" style={{ ...FONT, '--field': wideForm ? '44px' : '48px' }}>
      <header className="w-full flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-12 pt-3">
        <button type="button" onClick={onHome} className="flex items-center gap-4 sm:gap-6 min-w-0" aria-label="Ke beranda">
          {/* The file has a wide transparent margin, so it is scaled up inside a fixed box */}
          <span className="w-12 h-10 sm:w-16 sm:h-12 shrink-0 flex items-center justify-center">
            <img src={logoAnagata} alt="Logo Anagata Academy" className="h-10 sm:h-14 w-auto max-w-none scale-[1.9]" />
          </span>
          <img src={logoCodingmu} alt="Logo Codingmu" className="h-9 sm:h-11 w-auto object-contain" />
        </button>
        <button
          type="button" onClick={onHome}
          className="shrink-0 h-10 px-3 sm:px-6 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-bold shadow-sm transition-colors flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span><span className="hidden sm:inline">Kembali ke </span>Beranda</span>
        </button>
      </header>

      <div className="flex-1 w-full flex items-center justify-center px-4 sm:px-6 py-4">
        <main className="w-full max-w-md md:max-w-5xl md:min-h-[610px] bg-white rounded-3xl shadow-xl shadow-[#6C63FF]/10 flex flex-col md:flex-row overflow-hidden">
          <aside className={`${wideForm ? 'md:w-[240px] lg:w-[320px] md:p-6 lg:p-8' : 'md:w-1/2 md:p-8 lg:p-16'} shrink-0 relative overflow-hidden bg-gradient-to-br from-[#6C63FF] to-[#8B84FF] text-white p-5 flex flex-col justify-between`}>
            <div className="absolute -top-16 right-[-60px] w-48 h-48 rounded-full bg-white/10" />
            <div className="hidden md:block absolute -bottom-20 -left-10 w-56 h-56 rounded-full bg-white/10" />
            <div className="relative">
              <span className="inline-block bg-white/20 rounded-lg px-2.5 py-1 text-xs font-bold uppercase">Ruang Anagata</span>
              <h1 className={`text-xl ${wideForm ? 'md:text-2xl lg:text-3xl md:mt-5' : 'md:text-4xl lg:text-5xl md:mt-8'} leading-tight font-bold text-white mt-3`}>{title}</h1>
              <p className="text-sm lg:text-[15px] leading-6 text-white/80 mt-1.5 md:mt-4">{description}</p>
            </div>
            <ol className="relative hidden md:block space-y-3 text-sm lg:text-[15px]">
              {items.map(({ mark, text }) => (
                <li key={text} className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-white text-[#6C63FF] flex items-center justify-center text-[13px] font-bold shrink-0">{mark}</span>
                  <span className="text-white/90">{text}</span>
                </li>
              ))}
            </ol>
          </aside>

          <section className={`flex-1 min-w-0 flex flex-col justify-center p-5 sm:p-6 ${wideForm ? 'lg:p-8' : 'md:p-8 lg:p-16'}`}>{children}</section>
        </main>
      </div>
    </div>
  );
}
