import React from 'react';
import { ArrowLeft } from 'lucide-react';

/** Square back button, placed left of the page title on every detail page. */
export default function BackButton({ onClick, label = 'Kembali', className = '' }) {
  return (
    <button
      type="button" onClick={onClick} aria-label={label} title={label}
      className={`w-10 h-10 shrink-0 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 hover:text-[#6C63FF] flex items-center justify-center text-slate-600 transition-colors ${className}`}
    >
      <ArrowLeft className="w-5 h-5" />
    </button>
  );
}
