import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardCheck, Download, Eye, GraduationCap, ListChecks, Loader2, RotateCcw, Users } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import Halaman from '../../components/Halaman';
import { Kelayakan } from './rapor';
import {
  PageHeader, Card, Spinner, ErrorBox, EmptyRow, Pager, SearchInput, StatusBadge, Badge, Dash, useDebounced, useToast, Toasts,
  downloadFile, apiUrl, inputCls, btnPrimary, btnGhost, iconBtn, th, td,
} from './ui';

/*
 * Admin: tab "Rekap per Kursus" of Data Absensi, mentor + siswa together (GET /admin/rekap-absensi).
 * Filters live in the URL (?lihat=kursus&course_id=&meeting_id=...), so other pages can link here,
 * and the CSV button sends exactly the same filters.
 */

const KEYS = ['peran', 'course_id', 'meeting_id', 'dari', 'sampai', 'status', 'jenis', 'sekolah_id', 'q'];
const STATUS = ['Hadir', 'Izin', 'Sakit', 'Tidak Hadir'];
const readUrl = () => {
  const p = new URLSearchParams(window.location.search);
  return Object.fromEntries(KEYS.map((k) => [k, p.get(k) || '']));
};
const tglIndo = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const terbuka = () => new URLSearchParams(window.location.search).get('lihat') === 'kursus';
const persen = (v) => (v === null || v === undefined ? '—' : `${v.toLocaleString('id-ID')}%`);

function KartuPeran({ label, icon: Icon, r }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] flex items-center justify-center"><Icon className="w-5 h-5" /></div>
          <div><p className="font-bold text-slate-800">{label}</p><p className="text-xs text-slate-500">{r.total.toLocaleString('id-ID')} absensi tercatat</p></div>
        </div>
        <div className="text-right"><p className="text-2xl font-bold text-slate-800 tabular-nums">{persen(r.persen)}</p><p className="text-xs text-slate-500">hadir</p></div>
      </div>
      <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${r.persen || 0}%` }} /></div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone="green">Hadir {r.hadir.toLocaleString('id-ID')}</Badge><Badge tone="amber">Izin {r.izin}</Badge><Badge tone="blue">Sakit {r.sakit}</Badge><Badge tone="red">Alfa {r.alfa}</Badge>
      </div>
    </Card>
  );
}

function PerPertemuan({ rows, aktif, onPilih }) {
  return (
    <Card className="overflow-hidden">
      <h2 className="font-bold text-slate-800 px-5 pt-5 pb-3">Per pertemuan</h2>
      {rows.length === 0 ? <EmptyRow text="Tidak ada pertemuan pada rentang ini." /> : (
        <div className="overflow-x-auto">
          <Halaman rows={rows} awal={rows[0]?.id}>{(tampil) => (
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50 sticky top-0"><tr>
              <th className={th}>Pertemuan</th><th className={th}>Tanggal</th><th className={th}>Mentor</th>
              <th className={`${th} text-right`}>H / I / S / A</th><th className={`${th} text-right`}>Belum absen</th><th className={`${th} text-right`}>Siswa hadir</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {tampil.map((m) => (
                <tr key={m.id} className={String(aktif) === String(m.id) ? 'bg-[#6C63FF]/5' : ''}>
                  <td className={td}><button type="button" onClick={() => onPilih(String(aktif) === String(m.id) ? '' : m.id)} className="text-left font-semibold text-[#6C63FF] hover:underline">P{m.nomor} · {m.judul}</button></td>
                  <td className={`${td} whitespace-nowrap`}>{tglIndo(m.tanggal)}</td>
                  <td className={td}>{m.mentor.length ? <div className="flex flex-wrap gap-1.5">{m.mentor.map((x, i) => <span key={i} className="inline-flex items-center gap-1.5">{x.nama}<StatusBadge value={x.status} /></span>)}</div> : <Badge>Belum absen</Badge>}</td>
                  <td className={`${td} text-right tabular-nums whitespace-nowrap`}>{m.siswa.hadir} / {m.siswa.izin} / {m.siswa.sakit} / {m.siswa.alfa}</td>
                  <td className={`${td} text-right tabular-nums`}>{m.belumAbsen}</td>
                  <td className={`${td} text-right tabular-nums font-semibold`}>{persen(m.siswa.persen)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          )}</Halaman>
        </div>
      )}
    </Card>
  );
}

/** How the attendance of this course feeds the rapor and certificate. Information only. */
function KelayakanSiswa({ courseId, onNavigate }) {
  const { data, error, reload } = useApi('/admin/rekap-absensi/kelayakan', { course_id: courseId });
  const [semua, setSemua] = useState(false);
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return null;
  const cek = data.siswa.filter((s) => !s.kelayakan.layak);
  const rows = semua ? data.siswa : cek;
  return (
    <Card className="overflow-hidden">
      <div className="px-5 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-slate-800">Kelayakan rapor & sertifikat</h2>
          <p className="text-sm text-slate-500">{data.siswa.length - cek.length} dari {data.siswa.length} siswa memenuhi kehadiran {data.batas.kehadiran}% dan nilai {data.batas.nilai}. Hanya sebagai pengingat, tidak menghalangi penerbitan.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnGhost} onClick={() => setSemua((v) => !v)}>{semua ? 'Hanya yang perlu dicek' : 'Tampilkan semua'}</button>
          <button type="button" className={btnGhost} onClick={() => onNavigate('admin-eraport', null, { query: `?course_id=${courseId}` })}>Kelola rapor</button>
          <button type="button" className={btnGhost} onClick={() => onNavigate('admin-sertifikat', null, { query: `?tab=terbitkan&course_id=${courseId}` })}>Terbitkan sertifikat</button>
        </div>
      </div>
      {rows.length === 0 ? <EmptyRow text={data.siswa.length ? 'Semua siswa memenuhi batas minimal.' : 'Belum ada siswa aktif di kursus ini.'} /> : (
        <div className="overflow-x-auto">
          <Halaman rows={rows} awal={semua}>{(tampil) => (
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50 sticky top-0"><tr><th className={th}>Siswa</th><th className={`${th} text-right`}>Kehadiran</th><th className={`${th} text-right`}>Nilai</th><th className={th}>Kelayakan</th><th className={th}>Rapor</th><th className={th}>Sertifikat</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {tampil.map((s) => (
                <tr key={s.id}>
                  <td className={`${td} font-semibold text-slate-800`}>{s.nama}</td>
                  <td className={`${td} text-right tabular-nums`}>{persen(s.kelayakan.kehadiran)}</td>
                  <td className={`${td} text-right tabular-nums`}>{s.kelayakan.nilai?.toLocaleString('id-ID') ?? '—'}</td>
                  <td className={td}><Kelayakan k={s.kelayakan} />{s.kelayakan.catatan.length > 0 && <p className="text-xs text-slate-400 mt-1">{s.kelayakan.catatan.join(' · ')}</p>}</td>
                  <td className={td}>{s.rapor ? <button type="button" className="text-[#6C63FF] font-semibold hover:underline" onClick={() => onNavigate('admin-eraport', null, { query: `?batch=${s.rapor.batchId}` })}>{s.rapor.terbit ? 'Terbit' : 'Draft'}</button> : <Dash />}</td>
                  <td className={`${td} font-mono text-xs`}>{s.sertifikat || <Dash />}</td>
                </tr>
              ))}
            </tbody>
          </table>
          )}</Halaman>
        </div>
      )}
    </Card>
  );
}

/** aktif: false while a detail covers this list; the address then belongs to the detail. */
export default function RekapAbsensi({ tabs, aktif: tampilkan, onBuka, onNavigate }) {
  const [f, setF] = useState(readUrl);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const q = useDebounced(f.q.trim());
  const toast = useToast();

  useEffect(() => {
    const onPop = () => { if (!terbuka()) return; setF(readUrl()); setPage(1); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const filters = useMemo(() => ({ ...f, q }), [f, q]);
  // Keep the URL in step, so a reload or a copied link shows the same rekap
  useEffect(() => {
    if (!tampilkan || !terbuka()) return;
    const qs = new URLSearchParams([['lihat', 'kursus'], ...Object.entries(filters).filter(([, v]) => v)]).toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?${qs}`);
  }, [filters, tampilkan]);

  const { data, loading, error, reload } = useApi('/admin/rekap-absensi', { ...filters, page });
  const { data: opts } = useApi('/admin/rekap-absensi/opsi');

  const ubah = (patch) => { setF((s) => ({ ...s, ...patch })); setPage(1); };
  const pilih = (k) => (e) => ubah({ [k]: e.target.value, ...(k === 'course_id' ? { meeting_id: '' } : {}) });
  const aktif = Object.values(f).some(Boolean);
  const unduh = async () => {
    setBusy(true);
    try { await downloadFile(apiUrl('/admin/rekap-absensi/export', { ...f, q: f.q.trim() }), 'rekap-absensi.csv'); toast.ok('CSV diunduh sesuai filter aktif.'); } catch (err) { toast.err(err); } finally { setBusy(false); }
  };
  const select = (k, label, options, disabled) => (
    <select aria-label={label} value={f[k]} onChange={pilih(k)} disabled={disabled} className={`${inputCls} sm:!w-auto sm:max-w-[240px]`}>
      <option value="">{label}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
  const rows = data?.data || [];

  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={ClipboardCheck} title="Rekap Absensi per Kursus" subtitle="Kehadiran mentor dan siswa per kursus, pertemuan, dan tanggal.">
        {f.course_id && <button type="button" className={btnGhost} onClick={() => onNavigate('admin-kursus', null, { query: `?kursus=${f.course_id}&tab=pertemuan` })}><ListChecks className="w-4 h-4" />Detail pertemuan</button>}
        <button type="button" className={btnPrimary} onClick={unduh} disabled={busy || !data?.meta?.total}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}Export CSV</button>
      </PageHeader>
      {tabs}

      <Card className="p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 self-start" role="group" aria-label="Role">
            {[['', 'Semua'], ['mentor', 'Mentor'], ['siswa', 'Siswa']].map(([k, l]) => (
              <button key={k} type="button" aria-pressed={f.peran === k} onClick={() => ubah({ peran: k })} className={`px-4 py-1.5 rounded-lg text-sm font-semibold ${f.peran === k ? 'bg-white text-[#6C63FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>{l}</button>
            ))}
          </div>
          <SearchInput value={f.q} onChange={(v) => ubah({ q: v })} placeholder="Cari nama…" className="flex-1" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {select('course_id', 'Semua kursus', opts?.kursus || [])}
          {select('meeting_id', f.course_id ? 'Semua pertemuan' : 'Pilih kursus dulu', data?.pertemuan || [], !f.course_id)}
          {select('status', 'Semua status', STATUS.map((s) => ({ value: s, label: s })))}
          {select('jenis', 'Kursus & kegiatan', [{ value: 'kursus', label: 'Kursus' }, { value: 'kegiatan', label: 'Kegiatan' }])}
          {select('sekolah_id', 'Semua sekolah', opts?.sekolah || [])}
          {[['dari', 'Dari'], ['sampai', 's/d']].map(([k, l]) => (
            <label key={k} className="flex items-center gap-1.5 text-xs text-slate-500">{l}<input type="date" value={f[k]} onChange={pilih(k)} className={`${inputCls} !w-auto !py-2`} /></label>
          ))}
          {aktif && <button type="button" className={btnGhost} onClick={() => ubah(Object.fromEntries(KEYS.map((k) => [k, ''])))}><RotateCcw className="w-4 h-4" />Reset</button>}
        </div>
      </Card>

      {error && <ErrorBox error={error} onRetry={reload} />}
      {!data ? loading && <Spinner /> : (
        <div className={`space-y-5 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="grid md:grid-cols-2 gap-4">
            {f.peran !== 'siswa' && <KartuPeran label="Mentor" icon={GraduationCap} r={data.ringkasan.mentor} />}
            {f.peran !== 'mentor' && <KartuPeran label="Siswa" icon={Users} r={data.ringkasan.siswa} />}
          </div>
          {data.perPertemuan && <PerPertemuan rows={data.perPertemuan} aktif={f.meeting_id} onPilih={(id) => ubah({ meeting_id: String(id) })} />}
          {f.course_id && f.peran !== 'mentor' && <KelayakanSiswa courseId={f.course_id} onNavigate={onNavigate} />}
          <Card className="overflow-hidden">
            {rows.length === 0 ? <EmptyRow text={aktif ? 'Tidak ada absensi yang cocok dengan filter.' : 'Belum ada absensi.'} /> : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50"><tr>
                    <th className={th}>Tanggal</th><th className={th}>Nama</th><th className={th}>Role</th><th className={th}>Kursus / kegiatan</th>
                    <th className={th}>Pertemuan</th><th className={th}>Status</th><th className={th}>Catatan</th><th className={`${th} text-right`}>Aksi</th>
                  </tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/60 cursor-pointer" onClick={(e) => { if (!e.target.closest('button, a')) onBuka(`absen-${r.id}`); }}>
                        <td className={`${td} whitespace-nowrap`}>{tglIndo(r.tanggal)}{r.checkIn && <p className="text-xs text-slate-400">{r.checkIn.slice(11, 16)}</p>}</td>
                        <td className={td}><p className="font-semibold text-slate-800">{r.nama || `#${r.userId}`}</p>{r.sekolah && <p className="text-xs text-slate-400">{r.sekolah}</p>}</td>
                        <td className={td}><Badge tone={r.peran === 'mentor' ? 'purple' : 'slate'}>{r.peran === 'mentor' ? 'Mentor' : 'Siswa'}</Badge></td>
                        <td className={td}>{r.untuk || <Dash />}{r.jenis === 'Kegiatan' && <p className="text-xs text-slate-400">Kegiatan</p>}</td>
                        <td className={td}>{r.pertemuan ? `P${r.pertemuan}` : <Dash />}</td>
                        <td className={td}><StatusBadge value={r.status} /></td>
                        <td className={`${td} max-w-[240px]`}>{r.catatan || (r.dicatatOleh ? <span className="text-xs text-slate-400">Dicatat {r.dicatatOleh}</span> : <Dash />)}</td>
                        <td className={`${td} text-right`}><button type="button" className={iconBtn} aria-label={`Lihat detail absensi ${r.nama}`} title="Lihat detail" onClick={() => onBuka(`absen-${r.id}`)}><Eye className="w-4 h-4" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pager meta={data.meta} onPage={setPage} loading={loading} />
          </Card>
        </div>
      )}
      <Toasts {...toast} />
    </div>
  );
}
