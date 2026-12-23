import React, { useCallback, useEffect, useRef, useState } from 'react';
import { API_BASE, API_CREDENTIALS } from '../../lib/api';
import {
  X, ChevronLeft, ChevronRight, Search, Loader2, CheckCircle2, AlertTriangle, Inbox, Info,
} from 'lucide-react';

/*
 * Shared building blocks of the admin pages (purple-white design, #6C63FF).
 */

export const PURPLE = '#6C63FF';
export const inputCls = 'w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 bg-white placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-4 focus:ring-[#6C63FF]/10 outline-none disabled:bg-slate-50 disabled:text-slate-500';
export const btnPrimary = 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#6C63FF] text-white text-sm font-semibold hover:bg-[#5a52e0] disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
export const btnGhost = 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
export const btnDanger = 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors';
export const iconBtn = 'align-middle p-2 rounded-lg text-slate-400 hover:text-[#6C63FF] hover:bg-[#6C63FF]/10 transition-colors disabled:opacity-40';
export const th = 'px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500 whitespace-nowrap';
export const td = 'px-4 py-3 text-sm text-slate-700 align-top';
export const Dash = () => <span className="text-slate-300">—</span>;

export function PageHeader({ icon: Icon, title, subtitle, children }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center shadow-lg shadow-[#6C63FF]/20">
          <Icon className="w-6 h-6 text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-slate-800 truncate">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Card({ className = '', children }) {
  return <div className={`bg-white rounded-2xl border border-slate-100 shadow-sm ${className}`}>{children}</div>;
}

const TONES = {
  green: 'bg-emerald-50 text-emerald-700',
  red: 'bg-red-50 text-red-700',
  amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-sky-50 text-sky-700',
  purple: 'bg-[#6C63FF]/10 text-[#6C63FF]',
  slate: 'bg-slate-100 text-slate-600',
};

/** Status/category pill. tone: green | red | amber | blue | purple | slate */
export function Badge({ tone = 'slate', children, className = '' }) {
  return <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap ${TONES[tone] || TONES.slate} ${className}`}>{children}</span>;
}

/** Picks a tone from common status words. */
export function statusTone(s) {
  const v = String(s ?? '').toLowerCase();
  if (['aktif', 'hadir', 'diterbitkan', 'published', 'open', 'ready', 'approved', 'ya'].includes(v)) return v === 'open' ? 'blue' : 'green';
  if (['nonaktif', 'tidak hadir', 'rejected', 'closed'].includes(v)) return v === 'closed' ? 'slate' : 'red';
  if (['izin', 'sakit', 'draft', 'validating', 'pending', 'belum diterbitkan'].includes(v)) return 'amber';
  return 'slate';
}

export function StatusBadge({ value, label }) {
  if (value === null || value === undefined || value === '') return <Dash />;
  return <Badge tone={statusTone(value)}>{label ?? value}</Badge>;
}

export function SearchInput({ value, onChange, placeholder = 'Cari…', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="absolute left-3.5 top-[21px] -translate-y-1/2 w-4 h-4 text-slate-400" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${inputCls} pl-10`} />
    </div>
  );
}

/** Debounced text value for search boxes. */
export function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export function Pager({ meta, onPage, loading }) {
  if (!meta || meta.lastPage <= 1) {
    return meta?.total ? <div className="px-4 py-3 border-t border-slate-100 text-xs text-slate-500">{meta.total.toLocaleString('id-ID')} data</div> : null;
  }
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
      <span>Halaman {meta.page} dari {meta.lastPage} · {meta.total.toLocaleString('id-ID')} data</span>
      <div className="flex gap-2">
        <button type="button" aria-label="Halaman sebelumnya" disabled={meta.page <= 1 || loading} onClick={() => onPage(meta.page - 1)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 inline-flex items-center"><ChevronLeft className="w-4 h-4" /></button>
        <button type="button" aria-label="Halaman berikutnya" disabled={meta.page >= meta.lastPage || loading} onClick={() => onPage(meta.page + 1)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 inline-flex items-center"><ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

export function EmptyRow({ text = 'Tidak ada data yang cocok.' }) {
  return <div className="py-14 flex flex-col items-center text-slate-400"><Inbox className="w-9 h-9" /><p className="mt-2 text-sm">{text}</p></div>;
}

export function Spinner({ text = 'Memuat data…' }) {
  return <div className="py-16 flex flex-col items-center text-slate-400"><Loader2 className="w-7 h-7 animate-spin text-[#6C63FF]" /><p className="mt-2 text-sm">{text}</p></div>;
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-100 text-sm text-red-700">
      <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
      <div className="flex-1">{error.message || String(error)}</div>
      {onRetry && <button type="button" onClick={onRetry} className="font-semibold underline">Coba lagi</button>}
    </div>
  );
}

export function Note({ children, tone = 'purple' }) {
  const cls = tone === 'amber' ? 'bg-amber-50 border-amber-100 text-amber-800' : 'bg-[#6C63FF]/5 border-[#6C63FF]/10 text-slate-600';
  return <div className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-sm ${cls}`}><Info className="w-4 h-4 mt-0.5 shrink-0 text-[#6C63FF]" /><div>{children}</div></div>;
}

/** Centered dialog; closes on Escape and backdrop click (unless busy). */
export function Modal({ open, title, subtitle, onClose, children, footer, size = 'md', busy = false }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);
  if (!open) return null;
  const width = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-6xl' }[size];
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={() => !busy && onClose()} />
      <div className={`relative w-full ${width} max-h-[92vh] flex flex-col bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl`}>
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-800">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button type="button" aria-label="Tutup" onClick={onClose} disabled={busy} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-5 py-4 overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-3.5 border-t border-slate-100 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

/** Confirm dialog driven by a promise-returning action. */
export function ConfirmDialog({ open, title, message, confirmLabel = 'Ya, lanjutkan', danger = false, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { await onConfirm(); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} title={title} onClose={onClose} busy={busy} size="sm" footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="button" className={danger ? btnDanger : btnPrimary} onClick={run} disabled={busy}>
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}{confirmLabel}
        </button>
      </>
    )}>
      <p className="text-sm text-slate-600">{message}</p>
    </Modal>
  );
}

/** Toast messages: const toast = useToast(); toast.ok('Tersimpan'); toast.err(error); <Toasts {...toast} /> */
export function useToast() {
  const [items, setItems] = useState([]);
  const seq = useRef(0);
  const push = useCallback((type, text) => {
    const id = ++seq.current;
    setItems((l) => [...l, { id, type, text }]);
    setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), type === 'err' ? 6000 : 3500);
  }, []);
  return {
    items,
    ok: useCallback((t) => push('ok', t), [push]),
    err: useCallback((e) => push('err', e?.message || String(e)), [push]),
    dismiss: (id) => setItems((l) => l.filter((x) => x.id !== id)),
  };
}

export function Toasts({ items, dismiss }) {
  return (
    <div className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 w-[min(92vw,380px)]" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`flex items-start gap-2.5 p-3.5 rounded-xl shadow-lg border text-sm bg-white ${t.type === 'ok' ? 'border-emerald-100' : 'border-red-100'}`}>
          {t.type === 'ok' ? <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 mt-0.5 text-red-600 shrink-0" />}
          <p className="flex-1 text-slate-700">{t.text}</p>
          <button type="button" aria-label="Tutup" onClick={() => dismiss(t.id)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
        </div>
      ))}
    </div>
  );
}

/** Labelled form field wrapper with error text. */
export function Field({ label, required, error, help, span = 1, children }) {
  return (
    <label className={`block ${span === 2 ? 'sm:col-span-2' : ''}`}>
      <span className="block text-xs font-semibold text-slate-600 mb-1.5">{label}{required && <span className="text-red-500"> *</span>}</span>
      {children}
      {error ? <span className="block text-xs text-red-600 mt-1">{error}</span> : help ? <span className="block text-xs text-slate-400 mt-1">{help}</span> : null}
    </label>
  );
}

/** GET a file with the session; JSON answers (e.g. "Batch harus publish dulu") become a thrown Error. */
export async function fetchBlob(url, fallbackName = 'unduhan') {
  const res = await fetch(url, { credentials: API_CREDENTIALS, headers: { Accept: 'application/json, */*' } });
  const type = res.headers.get('content-type') || '';
  if (!res.ok || type.includes('application/json')) {
    let msg = `Unduhan gagal (${res.status}).`;
    try { const j = await res.json(); if (j?.message) msg = j.message; } catch { /* not json */ }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const cd = res.headers.get('content-disposition') || '';
  const m = cd.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i);
  return { blob, name: m ? decodeURIComponent(m[1] || m[2]) : fallbackName };
}

/** Download a file from an /api/v1 URL with the session cookie. */
export async function downloadFile(url, fallbackName = 'unduhan') {
  const { blob, name } = await fetchBlob(url, fallbackName);
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 2000);
}

/** Build "/api/v1/..." + query string (skips empty values). */
export function apiUrl(path, query = {}) {
  const p = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.append(k, String(v)); });
  const qs = p.toString();
  return `${API_BASE}${path}${qs ? `?${qs}` : ''}`;
}

/** Small stat tile. */
export function Stat({ label, value, tone = 'purple', icon: Icon }) {
  const ring = { purple: 'text-[#6C63FF] bg-[#6C63FF]/10', green: 'text-emerald-600 bg-emerald-50', amber: 'text-amber-600 bg-amber-50', red: 'text-red-600 bg-red-50', blue: 'text-sky-600 bg-sky-50', slate: 'text-slate-600 bg-slate-100' }[tone];
  return (
    <Card className="p-4 flex items-center gap-3">
      {Icon && <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${ring}`}><Icon className="w-5 h-5" /></div>}
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500 truncate">{label}</p>
        <p className="text-xl font-bold text-slate-800 tabular-nums">{value ?? '—'}</p>
      </div>
    </Card>
  );
}
