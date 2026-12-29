import React, { useEffect, useState } from 'react';
import { ExternalLink, KeyRound, Loader2, Unlink } from 'lucide-react';
import { api } from '../../lib/api';
import { Badge, ErrorBox, Field, Modal, SearchInput, btnGhost, btnPrimary, inputCls, useDebounced } from '../../pages/admin/ui';
import Rahasia from '../Rahasia';

export const passwordScratch = (id) => () => api.get(`/admin/scratch-akun/${id}/password`).then((r) => r.password);

/** Badge "Terhubung: @nama" / "Belum terhubung"; opens the account window. */
export function ScratchBadge({ akun, nama, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label={`Akun Scratch ${nama}`} className="rounded-md hover:ring-2 hover:ring-[#6C63FF]/20">
      {akun ? <Badge tone="green">Terhubung: @{akun.username}</Badge> : <Badge tone="slate">Belum terhubung</Badge>}
    </button>
  );
}

/** Scratch account of one student. siswa = { id, nama, scratch } */
export default function ScratchModal({ siswa, onClose, onSaved, toast }) {
  const akun = siswa.scratch;
  const [mode, setMode] = useState(akun ? 'manual' : 'stok');
  const [username, setUsername] = useState(akun?.username || '');
  const [password, setPassword] = useState('');
  const [pilih, setPilih] = useState(null);
  const [qInput, setQInput] = useState('');
  const q = useDebounced(qInput.trim(), 300);
  const [stok, setStok] = useState(null);
  const [galatStok, setGalatStok] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null); // 'simpan' | 'lepas'

  useEffect(() => {
    if (mode !== 'stok') return undefined;
    let live = true;
    setGalatStok(null);
    api.get('/admin/scratch-akun', { status: 'stok', q }).then((r) => live && setStok(r)).catch((e) => live && setGalatStok(e));
    return () => { live = false; };
  }, [mode, q]);

  const kirim = async (aksi, body) => {
    setBusy(aksi);
    setErrors({});
    try {
      const r = await api.put(`/admin/siswa/${siswa.id}/scratch`, body);
      toast.ok(r.message);
      onSaved();
    } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]])));
      toast.err(err);
    } finally { setBusy(null); }
  };
  const simpan = (e) => {
    e.preventDefault();
    kirim('simpan', mode === 'stok' ? { mode, akun_id: pilih } : { mode, username: username.trim(), password: password || null });
  };

  return (
    <Modal open title="Akun Scratch" subtitle={siswa.nama} onClose={onClose} busy={busy !== null} size="sm" footer={(
      <>
        {akun && <button type="button" className={`${btnGhost} mr-auto`} disabled={busy !== null} onClick={() => kirim('lepas', { mode: 'lepas' })}>{busy === 'lepas' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unlink className="w-4 h-4" />}Lepaskan</button>}
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy !== null}>Batal</button>
        <button type="submit" form="scratch-form" className={btnPrimary} disabled={busy !== null || (mode === 'stok' ? !pilih : !username.trim())}>{busy === 'simpan' && <Loader2 className="w-4 h-4 animate-spin" />}Simpan</button>
      </>
    )}>
      <form id="scratch-form" onSubmit={simpan} className="space-y-4" noValidate>
        {akun && (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-700 space-y-1">
            <p className="flex flex-wrap items-center gap-2"><b>@{akun.username}</b><a href={akun.profil} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C63FF] hover:underline"><ExternalLink className="w-3 h-3" />Profil</a></p>
            {akun.punyaPassword ? <Rahasia ambil={passwordScratch(akun.id)} onInfo={(t, m) => (t === 'error' ? toast.err(m) : toast.ok(m))} /> : <p className="text-xs text-amber-700">Password belum diisi.</p>}
          </div>
        )}
        <div role="radiogroup" aria-label="Sumber akun" className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100">
          {[['stok', 'Dari stok'], ['manual', 'Isi manual']].map(([k, l]) => (
            <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => setMode(k)} className={`py-2 rounded-lg text-sm font-semibold ${mode === k ? 'bg-white text-[#6C63FF] shadow-sm' : 'text-slate-500'}`}>{l}</button>
          ))}
        </div>
        {mode === 'stok' ? (
          <div className="space-y-2">
            <SearchInput value={qInput} onChange={setQInput} placeholder="Cari username…" />
            {galatStok ? <ErrorBox error={galatStok} /> : !stok ? <p className="text-sm text-slate-400 py-4 text-center">Memuat stok…</p> : stok.data.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">{q ? 'Tidak ada username yang cocok.' : 'Stok kosong. Tambah lewat tombol "Stok Akun Scratch" di Data Kursus.'}</p>
            ) : (
              <ul className="border border-slate-100 rounded-xl divide-y divide-slate-100 max-h-60 overflow-y-auto">
                {stok.data.map((a) => (
                  <li key={a.id}><label className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"><input type="radio" name="akun" className="accent-[#6C63FF]" checked={pilih === a.id} onChange={() => setPilih(a.id)} /><KeyRound className="w-3.5 h-3.5 text-slate-400" />{a.username}</label></li>
                ))}
              </ul>
            )}
            {stok && <p className="text-xs text-slate-400">{stok.ringkasan.stok} akun tersedia.</p>}
          </div>
        ) : (
          <>
            <Field label="Username Scratch" required error={errors.username}><input value={username} maxLength={20} autoComplete="off" onChange={(e) => setUsername(e.target.value)} className={inputCls} /></Field>
            <Field label="Password" error={errors.password} help={akun ? 'Kosongkan jika tidak diubah. Jika username diganti, password lama dihapus.' : 'Disimpan terenkripsi.'}><input type="password" value={password} maxLength={100} autoComplete="new-password" onChange={(e) => setPassword(e.target.value)} className={inputCls} /></Field>
          </>
        )}
      </form>
    </Modal>
  );
}
