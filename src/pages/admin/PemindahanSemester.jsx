import React, { useEffect, useState } from 'react';
import { ArrowRightLeft, Search, Loader2, CheckSquare, ListChecks } from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import {
  PageHeader, Card, Spinner, ErrorBox, Field, inputCls, btnPrimary, btnGhost, th, td, Stat, Note, EmptyRow,
  ConfirmDialog, useToast, Toasts,
} from './ui';
import Halaman from '../../components/Halaman';

/*
 * Admin: Pemindahan Semester Peserta (snapshot). Adds participants that have no record in a
 * semester yet, using the kelas/jenjang/sekolah of their profile (SemesterSnapshotController).
 *   GET  /api/v1/admin/pemindahan/meta
 *   POST /api/v1/admin/pemindahan/cek       {semester_id, sekolah_id?}
 *   POST /api/v1/admin/pemindahan/terapkan  {semester_id, sekolah_id?, mode: selected|all, user_ids[]}
 */

export default function PemindahanSemester() {
  const { data: meta, loading, error, reload } = useApi('/admin/pemindahan/meta');
  const [f, setF] = useState({ semester_id: '', sekolah_id: '' });
  const [hasil, setHasil] = useState(null);
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const toast = useToast();

  useEffect(() => {
    if (meta?.semesterAktif && !f.semester_id) setF((v) => ({ ...v, semester_id: String(meta.semesterAktif) }));
  }, [meta, f.semester_id]);

  const cek = async (form = f) => {
    setBusy(true);
    try {
      const r = await api.post('/admin/pemindahan/cek', form);
      setHasil(r.hasil);
      setPicked([]);
    } catch (err) { toast.err(err); setHasil(null); } finally { setBusy(false); }
  };

  const terapkan = (mode) => async () => {
    try {
      const r = await api.post('/admin/pemindahan/terapkan', { ...f, mode, user_ids: mode === 'selected' ? picked : [] });
      toast.ok(r.message);
      setConfirm(null);
      await cek();
    } catch (err) { toast.err(err); setConfirm(null); }
  };

  if (loading && !meta) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const semLabel = meta.semester.find((s) => String(s.value) === String(f.semester_id))?.label;
  const set = (k) => (e) => { setF((v) => ({ ...v, [k]: e.target.value })); setHasil(null); };

  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={ArrowRightLeft} title="Pemindahan Semester Peserta" subtitle="Masukkan peserta yang belum tercatat di sebuah semester (snapshot), memakai sekolah, jenjang, dan kelas di profil mereka." />

      <Card className="p-5 space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Semester tujuan" required>
            <select value={f.semester_id} onChange={set('semester_id')} className={inputCls}>
              <option value="">— Pilih —</option>
              {meta.semester.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Sekolah">
            <select value={f.sekolah_id} onChange={set('sekolah_id')} className={inputCls}>
              <option value="">Semua sekolah</option>
              {meta.sekolah.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
        </div>
        <button type="button" className={btnPrimary} disabled={busy || !f.semester_id} onClick={() => cek()}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}Cek peserta yang belum tercatat
        </button>
      </Card>

      {hasil && (
        <Card className="overflow-hidden">
          <div className="p-5 space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <Stat label={`Belum tercatat di ${semLabel || 'semester ini'}`} value={hasil.total} tone={hasil.total ? 'amber' : 'green'} icon={ListChecks} />
              <Stat label="Dipilih" value={picked.length} icon={CheckSquare} />
            </div>
            {hasil.terpotong && <Note tone="amber">Daftar menampilkan 500 peserta pertama. Gunakan “Masukkan semua” untuk memproses seluruh {hasil.total} peserta.</Note>}
          </div>
          {hasil.baris.length === 0 ? <EmptyRow text="Semua peserta sudah tercatat di semester ini." /> : (
            <Halaman rows={hasil.baris} awal={hasil}>{(tampil) => (
              <div className="overflow-x-auto max-h-[480px] border-t border-slate-100">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50 sticky top-0"><tr>
                    <th className={th}><input type="checkbox" aria-label="Pilih semua" className="accent-[#6C63FF]" checked={picked.length === hasil.baris.length} onChange={(e) => setPicked(e.target.checked ? tampil.map((b) => b.user_id) : [])} /></th>
                    <th className={th}>Peserta</th><th className={th}>Sekolah</th><th className={th}>Jenjang / Kelas</th><th className={th}>Daftar</th>
                  </tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {hasil.baris.map((b) => (
                      <tr key={b.user_id} className="hover:bg-slate-50/60">
                        <td className={td}><input type="checkbox" aria-label={`Pilih ${b.nama}`} className="accent-[#6C63FF]" checked={picked.includes(b.user_id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, b.user_id] : p.filter((x) => x !== b.user_id)))} /></td>
                        <td className={`${td} font-semibold text-slate-800`}>{b.nama}</td>
                        <td className={td}>{b.sekolah || <span className="text-xs text-amber-600">Tanpa sekolah</span>}</td>
                        <td className={td}>{[b.jenjang, b.kelas].filter(Boolean).join(' · ') || '—'}</td>
                        <td className={`${td} text-slate-500 whitespace-nowrap`}>{b.dibuat}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}</Halaman>
          )}
          {hasil.total > 0 && (
            <div className="p-4 border-t border-slate-100 flex flex-wrap justify-end gap-2">
              <button type="button" className={btnGhost} onClick={() => setConfirm({ title: 'Masukkan semua peserta?', message: `${hasil.total} peserta akan dicatat di ${semLabel}.`, run: terapkan('all') })}>Masukkan semua ({hasil.total})</button>
              <button type="button" className={btnPrimary} disabled={!picked.length} onClick={() => setConfirm({ title: 'Masukkan peserta terpilih?', message: `${picked.length} peserta akan dicatat di ${semLabel}.`, run: terapkan('selected') })}>Masukkan yang dicentang ({picked.length})</button>
            </div>
          )}
        </Card>
      )}

      {confirm && <ConfirmDialog open title={confirm.title} message={confirm.message} onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
      <Toasts {...toast} />
    </div>
  );
}
