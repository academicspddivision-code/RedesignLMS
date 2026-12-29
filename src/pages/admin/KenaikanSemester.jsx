import React, { useMemo, useState } from 'react';
import { TrendingUp, Eye, Play, Power, Loader2, ArrowRight } from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import {
  PageHeader, Card, Spinner, ErrorBox, Field, inputCls, btnPrimary, btnGhost, th, td, Badge, Stat, Note,
  ConfirmDialog, useToast, Toasts,
} from './ui';
import Halaman from '../../components/Halaman';

/*
 * Admin: Kenaikan Kelas/Semester (same rules as the classic SemesterPromotionController).
 *   GET  /api/v1/admin/kenaikan/meta
 *   POST /api/v1/admin/kenaikan/preview  {from_semester_id, to_semester_id, sekolah_id}
 *   POST /api/v1/admin/kenaikan/run      {..., user_ids[], update_users_kelas, mark_graduates}
 *   POST /api/v1/admin/kenaikan/aktivasi {semester_id, from_semester_id?, sekolah_id?}
 */

export default function KenaikanSemester() {
  const { data: meta, loading, error, reload } = useApi('/admin/kenaikan/meta');
  const [f, setF] = useState({ from_semester_id: '', to_semester_id: '', sekolah_id: '' });
  const [preview, setPreview] = useState(null);
  const [picked, setPicked] = useState([]);
  const [opsi, setOpsi] = useState({ update_users_kelas: true, mark_graduates: false });
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [akt, setAkt] = useState({ semester_id: '', from_semester_id: '', sekolah_id: '' });
  const toast = useToast();

  const semLabel = useMemo(() => Object.fromEntries((meta?.semester || []).map((s) => [String(s.value), s.label])), [meta]);
  const set = (k) => (e) => { setF((v) => ({ ...v, [k]: e.target.value })); setPreview(null); };

  const doPreview = async () => {
    setBusy(true);
    try {
      const r = await api.post('/admin/kenaikan/preview', f);
      setPreview(r.preview);
      setPicked(r.preview.baris.map((b) => b.user_id));
    } catch (err) { toast.err(err); setPreview(null); } finally { setBusy(false); }
  };

  const run = async () => {
    try {
      const r = await api.post('/admin/kenaikan/run', { ...f, user_ids: picked, ...opsi });
      toast.ok(r.message);
      setConfirm(null);
      setPreview(null);
      reload();
    } catch (err) { toast.err(err); setConfirm(null); }
  };

  const aktivasi = async () => {
    try {
      const r = await api.post('/admin/kenaikan/aktivasi', akt);
      toast.ok(r.message);
      setConfirm(null);
      reload();
    } catch (err) { toast.err(err); setConfirm(null); }
  };

  if (loading && !meta) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const opsSemester = meta.semester.map((s) => <option key={s.value} value={s.value}>{s.label}</option>);
  const opsSekolah = meta.sekolah.map((s) => <option key={s.value} value={s.value}>{s.label}</option>);
  const allPicked = preview && picked.length === preview.baris.length;

  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={TrendingUp} title="Kenaikan Kelas/Semester" subtitle="Pindahkan peserta ke semester berikutnya beserta kelas barunya (sesuai pemetaan kelas), lalu aktifkan semester baru." />

      <div className="grid sm:grid-cols-3 gap-3">
        <Stat label="Semester aktif" value={semLabel[String(meta.semesterAktif)] || '—'} />
        <Stat label="Peserta di semester aktif" value={meta.jumlahAktif ?? 0} tone="green" />
        <Stat label="Semester dengan snapshot" value={Object.keys(meta.snapshot || {}).length} tone="blue" />
      </div>

      <Card className="p-5 space-y-4">
        <h2 className="font-bold text-slate-800">1. Pratinjau kenaikan</h2>
        <div className="grid md:grid-cols-3 gap-4">
          <Field label="Dari semester" required>
            <select value={f.from_semester_id} onChange={set('from_semester_id')} className={inputCls}>
              <option value="">— Pilih —</option>
              {meta.semester.map((s) => <option key={s.value} value={s.value}>{s.label}{meta.snapshot?.[s.value] ? ` · ${meta.snapshot[s.value]} peserta` : ''}</option>)}
            </select>
          </Field>
          <Field label="Ke semester" required><select value={f.to_semester_id} onChange={set('to_semester_id')} className={inputCls}><option value="">— Pilih —</option>{opsSemester}</select></Field>
          <Field label="Sekolah"><select value={f.sekolah_id} onChange={set('sekolah_id')} className={inputCls}><option value="">Semua sekolah</option>{opsSekolah}</select></Field>
        </div>
        <button type="button" className={btnPrimary} disabled={busy || !f.from_semester_id || !f.to_semester_id} onClick={doPreview}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}Tampilkan pratinjau
        </button>
      </Card>

      {preview && (
        <Card className="overflow-hidden">
          <div className="p-5 space-y-4">
            <h2 className="font-bold text-slate-800">2. Pilih peserta & jalankan</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <Stat label="Peserta di semester asal" value={preview.total} />
              <Stat label="Kelas berubah (ada pemetaan)" value={preview.akanBerubah} tone="green" />
              <Stat label="Tanpa pemetaan" value={preview.tanpaPemetaan} tone="amber" />
              <Stat label="Sudah di semester tujuan" value={preview.jumlahTujuan} tone="blue" />
              <Stat label="Cakupan" value={`${preview.cakupan}%`} tone="slate" />
            </div>
            {preview.terpotong && <Note tone="amber">Pratinjau hanya menampilkan 200 peserta pertama. Hanya peserta yang dicentang yang diproses; jalankan ulang untuk sisanya, atau filter per sekolah.</Note>}
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700">
              <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#6C63FF]" checked={opsi.update_users_kelas} onChange={(e) => setOpsi((o) => ({ ...o, update_users_kelas: e.target.checked }))} />Perbarui kelas di profil peserta</label>
              <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#6C63FF]" checked={opsi.mark_graduates} onChange={(e) => setOpsi((o) => ({ ...o, mark_graduates: e.target.checked }))} />Tandai lulus untuk yang menjadi Alumni</label>
            </div>
          </div>
          {preview.baris.length === 0 ? <p className="px-5 pb-5 text-sm text-slate-400">Tidak ada peserta aktif di semester asal.</p> : (
            <Halaman rows={preview.baris} awal={preview}>{(tampil) => (
              <div className="overflow-x-auto max-h-[480px] border-t border-slate-100">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50 sticky top-0"><tr>
                    <th className={th}><input type="checkbox" aria-label="Pilih semua" className="accent-[#6C63FF]" checked={allPicked} onChange={(e) => setPicked(e.target.checked ? tampil.map((b) => b.user_id) : [])} /></th>
                    <th className={th}>Peserta</th><th className={th}>Sekolah</th><th className={th}>Kelas</th>
                  </tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.baris.map((b) => (
                      <tr key={b.user_id} className="hover:bg-slate-50/60">
                        <td className={td}><input type="checkbox" aria-label={`Pilih ${b.nama}`} className="accent-[#6C63FF]" checked={picked.includes(b.user_id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, b.user_id] : p.filter((x) => x !== b.user_id)))} /></td>
                        <td className={td}><p className="font-semibold text-slate-800">{b.nama}</p><p className="text-xs text-slate-400">{b.jenjang || '—'}</p></td>
                        <td className={td}>{b.sekolah || '—'}</td>
                        <td className={td}>
                          <span className="inline-flex items-center gap-1.5 text-sm">{b.kelasLama || '—'}<ArrowRight className="w-3.5 h-3.5 text-slate-400" /><Badge tone={b.berubah ? 'green' : 'slate'}>{b.kelasBaru || '—'}</Badge></span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}</Halaman>
          )}
          <div className="p-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <span className="text-sm text-slate-500">{picked.length} peserta dipilih</span>
            <button type="button" className={btnPrimary} disabled={!picked.length} onClick={() => setConfirm({
              title: 'Jalankan kenaikan?',
              message: `${picked.length} peserta akan dipindahkan dari ${semLabel[f.from_semester_id]} ke ${semLabel[f.to_semester_id]}${opsi.update_users_kelas ? ', dan kelas di profil mereka diperbarui' : ''}.`,
              run,
            })}><Play className="w-4 h-4" />Jalankan kenaikan</button>
          </div>
        </Card>
      )}

      <Card className="p-5 space-y-4">
        <h2 className="font-bold text-slate-800">3. Aktifkan semester</h2>
        <Note>Semester tujuan hanya bisa diaktifkan jika sudah ada snapshot peserta. Jika semester asal dipilih, snapshot semester tujuan minimal 95% dari semester asal.</Note>
        <div className="grid md:grid-cols-3 gap-4">
          <Field label="Semester yang diaktifkan" required><select value={akt.semester_id} onChange={(e) => setAkt((v) => ({ ...v, semester_id: e.target.value }))} className={inputCls}><option value="">— Pilih —</option>{opsSemester}</select></Field>
          <Field label="Bandingkan dengan semester asal"><select value={akt.from_semester_id} onChange={(e) => setAkt((v) => ({ ...v, from_semester_id: e.target.value }))} className={inputCls}><option value="">— Tidak —</option>{opsSemester}</select></Field>
          <Field label="Sekolah (untuk pengecekan)"><select value={akt.sekolah_id} onChange={(e) => setAkt((v) => ({ ...v, sekolah_id: e.target.value }))} className={inputCls}><option value="">Semua sekolah</option>{opsSekolah}</select></Field>
        </div>
        <button type="button" className={btnGhost} disabled={!akt.semester_id} onClick={() => setConfirm({
          title: 'Aktifkan semester?',
          message: `${semLabel[akt.semester_id]} akan menjadi satu-satunya semester aktif.`,
          run: aktivasi,
        })}><Power className="w-4 h-4" />Aktifkan semester</button>
      </Card>

      {confirm && <ConfirmDialog open title={confirm.title} message={confirm.message} onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
      <Toasts {...toast} />
    </div>
  );
}
