import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, FileText, Loader2, Trash2, Upload, X } from 'lucide-react';
import { MATERI_ACCEPT, MAX_FILE_MB, MAX_VIDEO_MB, VIDEO_EXT, cekFile } from '../../lib/guruApi';

// ---------------------------------------------------------------- buttons

const VARIANT = {
  primary: 'text-white bg-[#6C63FF] hover:bg-[#5a52d5]',
  secondary: 'text-slate-700 bg-white border border-slate-200 hover:bg-slate-50',
  ghost: 'text-slate-600 hover:bg-slate-100',
  danger: 'text-white bg-red-600 hover:bg-red-700',
};

export function Btn({ variant = 'primary', icon: Icon, loading = false, disabled = false, type = 'button', className = '', children, ...rest }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${VARIANT[variant]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : Icon && <Icon className="w-3.5 h-3.5" />}
      {children}
    </button>
  );
}

/**
 * Runs an async action once at a time. State alone is not enough: two clicks can arrive
 * before React has re-rendered the button as disabled.
 */
export function useSekali() {
  const jalan = useRef(false);
  return useCallback(async (fn) => {
    if (jalan.current) return;
    jalan.current = true;
    try { await fn(); } finally { jalan.current = false; }
  }, []);
}

// ---------------------------------------------------------------- modal

const openModals = []; // Escape only closes the modal on top

/**
 * Modal frame of the facilitator pages. Forms live in the component that renders this frame,
 * never in the page behind it, so typing only re-renders the form.
 * dirty: ask before closing. busy: a request is running, closing is blocked.
 */
export function ModalShell({ title, subtitle, icon: Icon, onClose, dirty = false, busy = false, size = 'max-w-3xl', footer, children }) {
  const [asking, setAsking] = useState(false);
  const boxRef = useRef(null);
  const titleId = useId();

  const requestClose = useCallback(() => {
    if (busy) return;
    if (dirty) setAsking(true);
    else onClose();
  }, [busy, dirty, onClose]);

  const latest = useRef(null);
  latest.current = () => (asking ? setAsking(false) : requestClose());

  useEffect(() => {
    const me = {};
    openModals.push(me);
    const before = document.activeElement;
    if (!boxRef.current?.contains(before)) boxRef.current?.focus();
    const onKey = (e) => {
      if (openModals[openModals.length - 1] !== me) return;
      if (e.key === 'Escape') { e.stopPropagation(); latest.current(); }
      if (e.key === 'Tab') {
        const items = [...boxRef.current.querySelectorAll('button, a[href], input, select, textarea')]
          .filter((el) => !el.disabled && el.offsetParent !== null);
        const edge = e.shiftKey ? items[0] : items[items.length - 1];
        if (items.length && (document.activeElement === edge || !boxRef.current.contains(document.activeElement))) {
          e.preventDefault();
          (e.shiftKey ? items[items.length - 1] : items[0]).focus();
        }
      }
    };
    // Capture phase: Escape closes only this window, not an admin dialog underneath
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      openModals.splice(openModals.indexOf(me), 1);
      before?.focus?.();
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 bg-black/60 z-[110] flex items-center justify-center p-3 sm:p-4 font-sans text-slate-800"
      onMouseDown={(e) => { if (e.target === e.currentTarget) requestClose(); }}
    >
      <div
        ref={boxRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className={`bg-white rounded-3xl ${size} w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col outline-none`}
      >
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
              {Icon && <Icon className="w-5 h-5 text-[#6C63FF]" />}
            </div>
            <div className="min-w-0">
              <h3 id={titleId} className="font-bold text-slate-800">{title}</h3>
              {subtitle && <p className="text-xs text-slate-500 truncate">{subtitle}</p>}
            </div>
          </div>
          <button type="button" onClick={requestClose} disabled={busy} aria-label="Tutup" className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 disabled:opacity-50 flex-shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">{children}</div>

        <div className="px-5 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/50">
          {asking ? (
            <div role="alertdialog" aria-label="Konfirmasi tutup" className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-700">Isian belum disimpan. Buang isian ini?</p>
              <div className="flex items-center gap-2">
                <Btn variant="secondary" onClick={() => setAsking(false)} autoFocus>Lanjut Mengisi</Btn>
                <Btn variant="danger" onClick={onClose}>Buang</Btn>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Btn variant="ghost" onClick={requestClose} disabled={busy}>Tutup</Btn>
              <div className="flex flex-wrap items-center gap-2">{footer}</div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

// ---------------------------------------------------------------- form fields

export const inputClass = (error) => `w-full px-4 py-3 rounded-xl border bg-white text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 disabled:bg-slate-50 disabled:text-slate-400 ${
  error ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : 'border-slate-200 focus:border-[#6C63FF] focus:ring-[#6C63FF]/10'}`;

/** Label + control + error. children is a function that receives the props of the control. */
export function Field({ label, required = false, error, hint, className = '', children }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">
        {label}{required && <span className="text-red-500"> *</span>}
      </label>
      {children({ id, className: inputClass(error), 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-e` : undefined })}
      {error
        ? <p id={`${id}-e`} className="text-xs text-red-600 mt-1.5">{error}</p>
        : hint && <p className="text-[11px] text-slate-500 mt-1.5">{hint}</p>}
    </div>
  );
}

/** Two or three exclusive options, drawn as buttons. */
export function Pilihan({ label, value, options, onChange, disabled }) {
  return (
    <div>
      <p className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">{label}</p>
      <div role="radiogroup" aria-label={label} className="flex gap-2">
        {options.map(([id, text]) => (
          <button
            key={id} type="button" role="radio" aria-checked={value === id} disabled={disabled} onClick={() => onChange(id)}
            className={`flex-1 px-3 py-[11px] rounded-xl border-2 text-sm font-bold transition-colors disabled:opacity-60 ${
              value === id ? 'border-[#6C63FF] bg-indigo-50 text-[#6C63FF]' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

const ukuran = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/** File input with drag & drop, extension/size check and a preview of the chosen name. video: also MP4/WebM. */
export function PilihFile({ file, error, disabled, onPick, video = false }) {
  const [salah, setSalah] = useState(null);
  const [over, setOver] = useState(false);
  const pesan = salah || error;

  const pilih = (f) => {
    if (!f) return;
    const masalah = cekFile(f, video);
    setSalah(masalah && `${f.name}: ${masalah}`);
    onPick(masalah ? null : f);
  };

  return (
    <div>
      {file ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center flex-shrink-0">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-emerald-900 truncate">{file.name}</p>
            <p className="text-[11px] text-emerald-700">{ukuran(file.size)}</p>
          </div>
          <button type="button" disabled={disabled} onClick={() => { setSalah(null); onPick(null); }} aria-label={`Hapus file ${file.name}`} className="p-2 rounded-lg text-red-500 hover:bg-red-50 disabled:opacity-50">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <label
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); if (!disabled) pilih(e.dataTransfer.files[0]); }}
          className={`block border-2 border-dashed rounded-xl p-5 text-center transition-colors cursor-pointer focus-within:border-[#6C63FF] ${
            pesan ? 'border-red-300' : over ? 'border-[#6C63FF] bg-indigo-50' : 'border-slate-200 hover:border-[#6C63FF]/40 hover:bg-indigo-50/30'}`}
        >
          <input type="file" accept={video ? `${MATERI_ACCEPT},${VIDEO_EXT.map((e) => `.${e}`).join(',')}` : MATERI_ACCEPT} disabled={disabled} className="sr-only" onChange={(e) => { pilih(e.target.files[0]); e.target.value = ''; }} />
          <Upload className="w-6 h-6 text-slate-400 mx-auto mb-2" />
          <span className="block text-xs font-bold text-slate-600">Klik atau tarik file ke sini</span>
          <span className="block text-[11px] text-slate-500 mt-1">PDF, DOC, PPT, XLS, ZIP (maks. {MAX_FILE_MB} MB){video && ` atau video MP4/WebM (maks. ${MAX_VIDEO_MB} MB)`}</span>
        </label>
      )}
      {pesan && !file && <p role="alert" className="text-xs text-red-600 mt-1.5">{pesan}</p>}
    </div>
  );
}

export function Progres({ value }) {
  if (value === null || value === undefined) return null;
  return (
    <div>
      <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
        <span>{value < 100 ? 'Mengunggah…' : 'Menyimpan di server…'}</span><span>{value}%</span>
      </div>
      <div role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label="Progres unggah" className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] transition-all" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function GalatKotak({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

/** Laravel 422 errors -> { field: first message } */
export const galatServer = (err) =>
  Object.fromEntries(Object.entries(err?.errors || {}).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)]));
