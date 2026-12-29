import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Plus, Trash2, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import {
  Badge, ConfirmDialog, EmptyRow, ErrorBox, Field, Modal, Pager, SearchInput, Spinner, btnGhost, btnPrimary, iconBtn, inputCls, td, th, useDebounced,
} from '../../pages/admin/ui';
import Rahasia from '../Rahasia';
import { passwordScratch } from './ScratchModal';

/** Stock of Scratch accounts: list, one by one, or many at once from CSV / a pasted table. */
export default function StokScratchModal({ onClose, toast }) {
  const [qInput, setQInput] = useState('');
  const q = useDebounced(qInput.trim(), 300);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(null); // null | 'satu' | 'impor'
  const [satu, setSatu] = useState({ username: '', password: '' });
  const [teks, setTeks] = useState('');
  const [hasil, setHasil] = useState(null);
  const [busy, setBusy] = useState(false);
  const [hapus, setHapus] = useState(null);
  const fileRef = useRef(null);
  const info = (t, m) => (t === 'error' ? toast.err(m) : toast.ok(m));

  const load = useCallback(() => api.get('/admin/scratch-akun', { q, status, page }).then((r) => { setData(r); setError(null); }).catch(setError), [q, status, page]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [q, status]);

  const jalan = async (fn) => {
    setBusy(true);
    try { await fn(); await load(); } catch (err) { toast.err(err); } finally { setBusy(false); }
  };
  const simpanSatu = (e) => { e.preventDefault(); jalan(async () => { const r = await api.post('/admin/scratch-akun', satu); toast.ok(r.message); setSatu({ username: '', password: '' }); }); };
  const impor = (file) => jalan(async () => {
    const body = new FormData();
    if (file) body.append('file', file); else body.append('teks', teks);
    const r = await api.post('/admin/scratch-akun/impor', body);
    setHasil(r);
    if (r.diimpor) { toast.ok(r.message); setTeks(''); } else toast.err(r.message);
  });

  return (
    <Modal open size="lg" title="Stok Akun Scratch" subtitle={data ? `${data.ringkasan.stok} tersedia · ${data.ringkasan.terpakai} dipakai siswa` : undefined} onClose={onClose} busy={busy}>
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <SearchInput value={qInput} onChange={setQInput} placeholder="Cari username atau siswa…" className="flex-1" />
          <select aria-label="Status akun" value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} sm:!w-40`}><option value="">Semua</option><option value="stok">Tersedia</option><option value="terpakai">Dipakai</option></select>
          <button type="button" className={btnGhost} aria-expanded={form === 'satu'} onClick={() => setForm(form === 'satu' ? null : 'satu')}><Plus className="w-4 h-4" />Tambah</button>
          <button type="button" className={btnGhost} aria-expanded={form === 'impor'} onClick={() => setForm(form === 'impor' ? null : 'impor')}><Upload className="w-4 h-4" />Impor</button>
        </div>

        {form === 'satu' && (
          <form onSubmit={simpanSatu} className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-end p-4 rounded-xl bg-slate-50 border border-slate-100">
            <Field label="Username" required><input value={satu.username} maxLength={20} autoComplete="off" onChange={(e) => setSatu({ ...satu, username: e.target.value.trim() })} className={inputCls} /></Field>
            <Field label="Password" required><input type="password" value={satu.password} maxLength={100} autoComplete="new-password" onChange={(e) => setSatu({ ...satu, password: e.target.value })} className={inputCls} /></Field>
            <button type="submit" className={btnPrimary} disabled={busy || !satu.username || !satu.password}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Simpan</button>
          </form>
        )}
        {form === 'impor' && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-3">
            <Field label="Tempel dari Excel / CSV" help="Urutan kolom: username, password, siswa (boleh kosong; isi NIS, email, atau ID siswa untuk langsung memasangkan).">
              <textarea rows={5} value={teks} onChange={(e) => setTeks(e.target.value)} placeholder={'username;password;siswa\nkelas5_01;rahasia123;'} className={`${inputCls} font-mono text-xs`} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnPrimary} disabled={busy || !teks.trim()} onClick={() => impor()}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Impor teks</button>
              <button type="button" className={btnGhost} disabled={busy} onClick={() => fileRef.current.click()}><Upload className="w-4 h-4" />Pilih file CSV / Excel</button>
              <input ref={fileRef} type="file" hidden accept=".csv,.txt,.xlsx,.xls" onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) impor(f); }} />
            </div>
            {hasil?.gagal.length > 0 && (
              <ul role="alert" className="text-xs text-red-700 bg-red-50 border border-red-100 rounded-xl p-3 max-h-36 overflow-y-auto space-y-1">
                {hasil.gagal.map((g) => <li key={g.baris}>Baris {g.baris}{g.username && ` (${g.username})`}: {g.alasan}</li>)}
              </ul>
            )}
          </div>
        )}

        <div className="border border-slate-100 rounded-xl overflow-hidden">
          {error ? <div className="p-3"><ErrorBox error={error} onRetry={load} /></div> : !data ? <Spinner /> : data.data.length === 0 ? <EmptyRow text={q || status ? 'Tidak ada akun yang cocok.' : 'Belum ada akun Scratch.'} /> : (
            <div className="overflow-x-auto max-h-[45vh]">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50 sticky top-0 z-10"><tr><th className={th}>Username</th><th className={th}>Password</th><th className={th}>Dipakai oleh</th><th className={th}><span className="sr-only">Aksi</span></th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {data.data.map((a) => (
                    <tr key={a.id}>
                      <td className={`${td} font-semibold`}>{a.username}</td>
                      <td className={td}>{a.punyaPassword ? <Rahasia ambil={passwordScratch(a.id)} onInfo={info} /> : '—'}</td>
                      <td className={td}>{a.siswa ? <>{a.siswa}<span className="block text-xs text-slate-400">{a.sekolah}</span></> : <Badge tone="green">Tersedia</Badge>}</td>
                      <td className={`${td} text-right`}>{!a.siswaId && <button type="button" aria-label={`Hapus akun ${a.username}`} className={iconBtn} onClick={() => setHapus(a)}><Trash2 className="w-4 h-4" /></button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager meta={data?.meta} onPage={setPage} />
        </div>
      </div>
      {hapus && <ConfirmDialog open danger title="Hapus akun dari stok?" message={`Akun ${hapus.username} dihapus permanen dari LMS. Akun di situs Scratch tidak berubah.`} confirmLabel="Hapus" onClose={() => setHapus(null)}
        onConfirm={async () => { await jalan(async () => { const r = await api.delete(`/admin/scratch-akun/${hapus.id}`); toast.ok(r.message); }); setHapus(null); }} />}
    </Modal>
  );
}
