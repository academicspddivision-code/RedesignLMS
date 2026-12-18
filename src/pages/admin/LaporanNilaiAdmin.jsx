import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, ChevronRight, PencilLine, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { RekapDetail } from '../LaporanNilaiGuru';
import {
  PageHeader, Card, Pager, EmptyRow, Spinner, ErrorBox, SearchInput, useDebounced, inputCls, th, td,
  StatusBadge, Modal, Field, btnPrimary, btnGhost, useToast, Toasts,
} from './ui';

/*
 * Admin: Data Laporan Nilai. Course list (all courses) -> recap per course (same view as the
 * mentor recap, with Excel/PDF) + score correction (ReportController@update rules).
 *   GET /api/v1/admin/laporan-nilai, GET /admin/laporan-nilai/{id}, PUT /admin/laporan-nilai/{id}/nilai
 */

const readKursus = () => Number(new URLSearchParams(window.location.search).get('kursus')) || null;

function UbahNilai({ kursusId, onClose, onSaved, toast }) {
  const { data, loading, error } = useApi(`/admin/laporan-nilai/${kursusId}`);
  const [f, setF] = useState({ peserta_id: '', meeting_id: '', creativity_score: '', design_score: '', program_score: '' });
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});

  // Prefill with the existing score of the chosen student + meeting
  useEffect(() => {
    if (!data || !f.peserta_id || !f.meeting_id) return;
    const s = data.siswa.find((x) => String(x.id) === String(f.peserta_id));
    const n = s?.nilai?.[f.meeting_id];
    setF((v) => ({ ...v, creativity_score: n?.creativity ?? '', design_score: n?.design ?? '', program_score: n?.program ?? '' }));
  }, [data, f.peserta_id, f.meeting_id]);

  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === '' ? null : v]));
      const r = await api.put(`/admin/laporan-nilai/${kursusId}/nilai`, body);
      toast.ok(r.message);
      onSaved();
    } catch (err) {
      if (err.errors) setErrors(Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v[0]])));
      toast.err(err);
    } finally { setBusy(false); }
  };

  return (
    <Modal open title="Ubah / koreksi nilai" subtitle={data?.kursus?.judul} onClose={onClose} busy={busy} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="submit" form="nilai-form" className={btnPrimary} disabled={busy || !f.peserta_id || !f.meeting_id}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Simpan nilai</button>
      </>
    )}>
      {loading ? <Spinner /> : error ? <ErrorBox error={error} /> : (
        <form id="nilai-form" onSubmit={save} className="grid sm:grid-cols-2 gap-4">
          <Field label="Peserta" required error={errors.peserta_id}>
            <select value={f.peserta_id} onChange={set('peserta_id')} className={inputCls}>
              <option value="">— Pilih peserta —</option>
              {data.siswa.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
            </select>
          </Field>
          <Field label="Pertemuan" required error={errors.meeting_id}>
            <select value={f.meeting_id} onChange={set('meeting_id')} className={inputCls}>
              <option value="">— Pilih pertemuan —</option>
              {data.pertemuan.map((m) => <option key={m.id} value={m.id}>P{m.pertemuan}{m.judul ? ` · ${m.judul}` : ''}</option>)}
            </select>
          </Field>
          {[['creativity_score', 'Creativity'], ['design_score', 'Design'], ['program_score', 'Program']].map(([k, l]) => (
            <Field key={k} label={`${l} (0–100)`} error={errors[k]}>
              <input type="number" min="0" max="100" step="0.1" value={f[k]} onChange={set(k)} className={inputCls} disabled={!f.peserta_id || !f.meeting_id} />
            </Field>
          ))}
          <p className="sm:col-span-2 text-xs text-slate-400">Nilai total dihitung otomatis dari rata-rata nilai yang diisi. Perubahan tercatat atas nama akun admin Anda.</p>
        </form>
      )}
    </Modal>
  );
}

export default function LaporanNilaiAdmin() {
  const [kursus, setKursus] = useState(readKursus);
  const [judul, setJudul] = useState('');
  const [qInput, setQInput] = useState('');
  const q = useDebounced(qInput.trim());
  const [sekolah, setSekolah] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [opts, setOpts] = useState(null);
  const [edit, setEdit] = useState(false);
  const [rev, setRev] = useState(0);
  const toast = useToast();

  useEffect(() => { setPage(1); }, [q, sekolah, status]);
  const query = useMemo(() => ({ q, sekolah_id: sekolah, status, page, ...(opts ? {} : { meta: 1 }) }), [q, sekolah, status, page, opts]);
  const { data, loading, error, reload } = useApi(kursus ? null : '/admin/laporan-nilai', query);
  useEffect(() => { if (data?.options && !opts) setOpts(data.options); }, [data, opts]);

  const open = (c) => {
    setKursus(c?.id || null);
    setJudul(c?.nama || '');
    const url = c ? `${window.location.pathname}?kursus=${c.id}` : window.location.pathname;
    window.history.pushState(window.history.state, '', url);
  };
  useEffect(() => {
    const onPop = () => setKursus(readKursus());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (kursus) {
    return (
      <div className="space-y-4 pb-10">
        <div className="flex justify-end">
          <button type="button" className={btnPrimary} onClick={() => setEdit(true)}><PencilLine className="w-4 h-4" />Ubah / koreksi nilai</button>
        </div>
        <RekapDetail key={rev} kursusId={kursus} fallbackJudul={judul} endpoint={`/admin/laporan-nilai/${kursus}`} onBack={() => open(null)} />
        {edit && <UbahNilai kursusId={kursus} toast={toast} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); setRev((r) => r + 1); }} />}
        <Toasts {...toast} />
      </div>
    );
  }

  const rows = data?.data || [];
  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={BarChart3} title="Data Laporan Nilai" subtitle="Rekap nilai semua kursus. Pilih kursus untuk melihat nilai per pertemuan, ekspor Excel/PDF, atau mengoreksi nilai." />
      <Card className="overflow-hidden">
        <div className="p-4 flex flex-col md:flex-row gap-3 border-b border-slate-100">
          <SearchInput value={qInput} onChange={setQInput} placeholder="Cari kursus atau sekolah…" className="flex-1" />
          <select aria-label="Sekolah" value={sekolah} onChange={(e) => setSekolah(e.target.value)} className={`${inputCls} md:!w-56`}>
            <option value="">Semua sekolah</option>
            {(opts?.sekolah || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} md:!w-40`}>
            <option value="">Semua status</option><option value="Aktif">Aktif</option><option value="Nonaktif">Nonaktif</option>
          </select>
        </div>
        {!data && loading ? <Spinner /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : rows.length === 0 ? <EmptyRow /> : (
          <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50"><tr>
                <th className={th}>Kursus</th><th className={th}>Sekolah</th><th className={th}>Mentor</th>
                <th className={`${th} text-right`}>Siswa</th><th className={`${th} text-right`}>Pertemuan</th><th className={`${th} text-right`}>Nilai masuk</th>
                <th className={th}>Status</th><th className={th} />
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60 cursor-pointer" onClick={() => open(c)}>
                    <td className={td}><p className="font-semibold text-slate-800">{c.nama}</p>{c.kategori && <p className="text-xs text-slate-400">{c.kategori}</p>}</td>
                    <td className={td}>{c.sekolah || <span className="text-slate-300">—</span>}</td>
                    <td className={td}>{c.mentor || <span className="text-slate-300">—</span>}</td>
                    <td className={`${td} text-right tabular-nums`}>{c.siswa}</td>
                    <td className={`${td} text-right tabular-nums`}>{c.pertemuan}</td>
                    <td className={`${td} text-right tabular-nums`}>{c.nilai}</td>
                    <td className={td}><StatusBadge value={c.status} /></td>
                    <td className={`${td} text-right`}><span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C63FF]">Lihat rekap<ChevronRight className="w-4 h-4" /></span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager meta={data?.meta} onPage={setPage} loading={loading} />
      </Card>
    </div>
  );
}
