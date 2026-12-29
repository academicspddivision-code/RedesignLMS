import React, { useState } from 'react';
import { Copy, Eye, EyeOff, Loader2 } from 'lucide-react';

const BTN = 'p-1.5 rounded-lg text-slate-400 hover:text-[#6C63FF] hover:bg-[#6C63FF]/10 disabled:opacity-40';

export async function salin(teks) {
  try { await navigator.clipboard.writeText(teks); return true; } catch { /* no permission, or not https */ }
  const el = document.createElement('textarea');
  el.value = teks;
  el.style.cssText = 'position:fixed;opacity:0';
  document.body.appendChild(el);
  el.select();
  const ok = document.execCommand('copy');
  el.remove();
  return ok;
}

/**
 * Password shown as dots with "lihat" and "salin". ambil() returns the password (or a promise);
 * it is only called when the user asks for it. onInfo('success'|'error', text)
 */
export default function Rahasia({ ambil, onInfo }) {
  const [nilai, setNilai] = useState(null);
  const [lihat, setLihat] = useState(false);
  const [busy, setBusy] = useState(false);

  const muat = async () => {
    if (nilai !== null) return nilai;
    setBusy(true);
    try {
      const v = (await ambil()) || '';
      setNilai(v);
      return v;
    } catch (err) { onInfo('error', err.message); return null; } finally { setBusy(false); }
  };
  const toggle = async () => { if (lihat || (await muat()) !== null) setLihat(!lihat); };
  const copy = async () => {
    const v = await muat();
    if (v === null) return;
    if (await salin(v)) onInfo('success', 'Password disalin.');
    else onInfo('error', 'Password tidak bisa disalin otomatis. Klik ikon mata lalu salin manual.');
  };

  return (
    <span className="inline-flex items-center gap-0.5 max-w-full">
      <code className="text-xs text-slate-700 break-all mr-1">{lihat ? nilai : '••••••'}</code>
      <button type="button" className={BTN} disabled={busy} onClick={toggle} aria-pressed={lihat} aria-label={lihat ? 'Sembunyikan password' : 'Lihat password'} title={lihat ? 'Sembunyikan' : 'Lihat'}>
        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : lihat ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
      </button>
      <button type="button" className={BTN} disabled={busy} onClick={copy} aria-label="Salin password" title="Salin"><Copy className="w-3.5 h-3.5" /></button>
    </span>
  );
}
