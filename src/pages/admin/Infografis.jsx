import React, { useEffect, useMemo, useState } from 'react';
import { PieChart, FileDown, Save, CheckCircle2, Undo2, Loader2, Table2, BarChart3 } from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import {
  PageHeader, Card, Spinner, ErrorBox, Field, inputCls, btnPrimary, btnGhost, th, td, Stat, Note, Pager, EmptyRow,
  Badge, useToast, Toasts, downloadFile, apiUrl,
} from './ui';
import Halaman from '../../components/Halaman';

/*
 * Admin: Infografis (same numbers as the classic InfografisController).
 *   GET  /api/v1/admin/infografis?semester_id=&sekolah_id=&course_id=&page=
 *   GET  /api/v1/admin/infografis/export (PDF)
 *   POST /api/v1/admin/infografis/resume/{simpan|setujui|batal}
 * Charts: attendance composition (categorical slots 1-4, fixed order) and two separate
 * per-meeting charts (score, attendance) - never one chart with two y-scales.
 */

const ATT = [
  { key: 'hadir', label: 'Hadir', color: '#257de0' },
  { key: 'izin', label: 'Izin', color: '#f47230' },
  { key: 'sakit', label: 'Sakit', color: '#00b894' },
  { key: 'tidak_hadir', label: 'Tidak hadir', color: '#f2a600' },
];
const fmt = (v) => (v === null || v === undefined ? '—' : Number(v).toLocaleString('id-ID'));

function Legend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
      {ATT.map((a) => <span key={a.key} className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: a.color }} />{a.label}</span>)}
    </div>
  );
}

function Komposisi({ k }) {
  const total = ATT.reduce((s, a) => s + (k[a.key] || 0), 0);
  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-slate-800">Komposisi kehadiran peserta</h3>
        <span className="text-xs text-slate-500">{fmt(total)} catatan</span>
      </div>
      {total === 0 ? <p className="text-sm text-slate-400">Belum ada data absensi.</p> : (
        <>
          <div className="flex h-4 gap-[2px] rounded-md overflow-hidden" role="img" aria-label="Komposisi kehadiran">
            {ATT.filter((a) => k[a.key] > 0).map((a) => (
              <div key={a.key} title={`${a.label}: ${fmt(k[a.key])} (${Math.round((k[a.key] / total) * 100)}%)`} style={{ width: `${(k[a.key] / total) * 100}%`, background: a.color }} />
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {ATT.map((a) => (
              <div key={a.key} className="flex items-start gap-2">
                <span className="w-2.5 h-2.5 rounded-sm mt-1.5 shrink-0" style={{ background: a.color }} />
                <div><p className="text-xs text-slate-500">{a.label}</p><p className="text-lg font-bold text-slate-800 tabular-nums">{fmt(k[a.key])}<span className="text-xs font-medium text-slate-400 ml-1">{Math.round(((k[a.key] || 0) / total) * 100)}%</span></p></div>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

/** Column chart of one measure; hover shows the exact value. */
function Kolom({ rows, value, max, color, unit = '', stacked = false }) {
  const [hover, setHover] = useState(null);
  const top = max || Math.max(1, ...rows.map((r) => (stacked ? ATT.reduce((s, a) => s + (r[a.key] || 0), 0) : r[value] || 0)));
  return (
    <div className="relative">
      <div className="flex items-end gap-1 h-40 border-b border-slate-200 pt-6">
        {rows.map((r, i) => {
          const tot = stacked ? ATT.reduce((s, a) => s + (r[a.key] || 0), 0) : r[value] || 0;
          return (
            <div key={i} className="flex-1 h-full flex flex-col justify-end items-center min-w-[8px] cursor-default" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <div className={`w-full max-w-[28px] flex flex-col-reverse gap-[2px] transition-opacity ${hover !== null && hover !== i ? 'opacity-50' : ''}`} style={{ height: `${(tot / top) * 100}%` }}>
                {stacked
                  ? ATT.filter((a) => r[a.key] > 0).map((a, j, arr) => <div key={a.key} style={{ flexGrow: r[a.key], background: a.color }} className={j === arr.length - 1 ? 'rounded-t' : ''} />)
                  : <div className="flex-1 rounded-t" style={{ background: color }} />}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex gap-1 mt-1">
        {rows.map((r, i) => <span key={i} className="flex-1 min-w-[8px] text-center text-[10px] text-slate-400 truncate">{rows.length > 16 && i % 2 ? '' : r.x}</span>)}
      </div>
      {hover !== null && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs rounded-lg px-3 py-2 shadow-lg pointer-events-none whitespace-nowrap">
          <p className="font-semibold">{rows[hover].x}</p>
          {stacked
            ? ATT.map((a) => <p key={a.key}><span className="inline-block w-2 h-2 rounded-sm mr-1.5" style={{ background: a.color }} />{a.label}: {fmt(rows[hover][a.key])}</p>)
            : <p>{fmt(rows[hover][value])}{unit}</p>}
        </div>
      )}
    </div>
  );
}

function Tren({ tren }) {
  const [tabel, setTabel] = useState(false);
  if (!tren.length) return null;
  return (
    <Card className="p-5 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-slate-800">Tren per pertemuan</h3>
        <button type="button" className={btnGhost} onClick={() => setTabel((v) => !v)}>{tabel ? <><BarChart3 className="w-4 h-4" />Grafik</> : <><Table2 className="w-4 h-4" />Tabel</>}</button>
      </div>
      {tabel ? (
        <Halaman rows={tren}>{(tampil) => (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50"><tr><th className={th}>Pertemuan / tanggal</th><th className={`${th} text-right`}>Rata-rata nilai</th>{ATT.map((a) => <th key={a.key} className={`${th} text-right`}>{a.label}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {tampil.map((r, i) => <tr key={i}><td className={td}>{r.x}</td><td className={`${td} text-right tabular-nums`}>{fmt(r.avg_score)}</td>{ATT.map((a) => <td key={a.key} className={`${td} text-right tabular-nums`}>{fmt(r[a.key])}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
        )}</Halaman>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          <div><p className="text-xs font-semibold text-slate-500 mb-1">Rata-rata nilai (0–100)</p><Kolom rows={tren} value="avg_score" max={100} color="#6C63FF" /></div>
          <div><div className="flex items-center justify-between gap-2 mb-1"><p className="text-xs font-semibold text-slate-500">Kehadiran (jumlah peserta)</p><Legend /></div><Kolom rows={tren} stacked /></div>
        </div>
      )}
    </Card>
  );
}

function Resume({ filter, resume, onChanged, toast }) {
  const [teks, setTeks] = useState(resume.teks || '');
  const [busy, setBusy] = useState(null);
  useEffect(() => { setTeks(resume.teks || ''); }, [resume.teks]);
  const act = async (aksi) => {
    setBusy(aksi);
    try {
      const r = await api.post(`/admin/infografis/resume/${aksi}`, { semester_id: filter.semester_id, course_id: filter.course_id, ...(aksi !== 'batal' ? { summary_text: teks } : {}) });
      toast.ok(r.message);
      onChanged();
    } catch (err) { toast.err(err); } finally { setBusy(null); }
  };
  return (
    <Card className="p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-slate-800">Resume kursus</h3>
        {resume.disetujui ? <Badge tone="green"><CheckCircle2 className="w-3 h-3" />Disetujui {resume.disetujuiPada}{resume.disetujuiOleh ? ` oleh ${resume.disetujuiOleh}` : ''}</Badge> : <Badge tone="amber">Draft</Badge>}
      </div>
      <textarea rows={5} value={teks} onChange={(e) => setTeks(e.target.value)} placeholder="Tulis ringkasan perkembangan kursus untuk sekolah…" className={inputCls} />
      <p className="text-xs text-slate-400">Menyimpan perubahan pada resume yang sudah disetujui akan mengembalikannya ke status draft.</p>
      <div className="flex flex-wrap gap-2 justify-end">
        {resume.disetujui && <button type="button" className={btnGhost} disabled={!!busy} onClick={() => act('batal')}>{busy === 'batal' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Undo2 className="w-4 h-4" />}Batalkan persetujuan</button>}
        <button type="button" className={btnGhost} disabled={!!busy} onClick={() => act('simpan')}>{busy === 'simpan' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}Simpan draft</button>
        <button type="button" className={btnPrimary} disabled={!!busy || !teks.trim()} onClick={() => act('setujui')}>{busy === 'setujui' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}Simpan & setujui</button>
      </div>
    </Card>
  );
}

export default function Infografis() {
  const [f, setF] = useState({ semester_id: '', sekolah_id: '', course_id: '' });
  const [page, setPage] = useState(1);
  const query = useMemo(() => ({ ...f, page }), [f, page]);
  const { data, loading, error, reload } = useApi('/admin/infografis', query);
  const [exporting, setExporting] = useState(false);
  const toast = useToast();

  // Start from the active semester once options arrive
  useEffect(() => {
    if (!f.semester_id && data?.options?.semester?.length) {
      const aktif = data.options.semester.find((s) => s.aktif && s.punyaTanggal) || data.options.semester.find((s) => s.punyaTanggal);
      if (aktif) setF((v) => ({ ...v, semester_id: String(aktif.value) }));
    }
  }, [data, f.semester_id]);

  const set = (k) => (e) => {
    const v = e.target.value;
    setF((s) => ({ ...s, [k]: v, ...(k !== 'course_id' ? { course_id: '' } : {}) }));
    setPage(1);
  };

  const exportPdf = async () => {
    setExporting(true);
    try { await downloadFile(apiUrl('/admin/infografis/export', f), 'infografis.pdf'); } catch (err) { toast.err(err); } finally { setExporting(false); }
  };

  if (!data && loading) return <Spinner />;
  if (!data && error) return <ErrorBox error={error} onRetry={reload} />;

  const o = data.options;
  const semSel = o.semester.find((s) => String(s.value) === String(f.semester_id));
  const ready = semSel?.punyaTanggal && !data.wajibPilihSekolah;
  const peserta = data.peserta;

  return (
    <div className={`space-y-5 pb-10 ${loading ? 'opacity-70' : ''}`}>
      <PageHeader icon={PieChart} title="Infografis" subtitle="Ringkasan pertemuan, kehadiran, dan nilai per semester, sekolah, atau kursus.">
        <button type="button" className={btnPrimary} disabled={!ready || exporting || (!f.course_id && !f.sekolah_id)} onClick={exportPdf}>
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}Ekspor PDF
        </button>
      </PageHeader>

      <Card className="p-4 grid md:grid-cols-3 gap-3">
        <Field label="Semester">
          <select value={f.semester_id} onChange={set('semester_id')} className={inputCls}>
            <option value="">— Pilih semester —</option>
            {o.semester.map((s) => <option key={s.value} value={s.value}>{s.label}{s.punyaTanggal ? '' : ' (tanggal belum diisi)'}</option>)}
          </select>
        </Field>
        <Field label="Sekolah">
          <select value={f.sekolah_id} onChange={set('sekolah_id')} className={inputCls}>
            <option value="">Semua sekolah</option>
            {o.sekolah.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </Field>
        <Field label="Kursus">
          <select value={f.course_id} onChange={set('course_id')} className={inputCls} disabled={!o.kursus.length}>
            <option value="">{o.kursus.length ? 'Semua kursus (agregat)' : 'Tidak ada kursus di periode ini'}</option>
            {o.kursus.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </Field>
      </Card>

      {error && <ErrorBox error={error} onRetry={reload} />}
      {!f.semester_id && <Note>Pilih semester untuk menampilkan infografis.</Note>}
      {semSel && !semSel.punyaTanggal && <Note tone="amber">Semester ini belum punya tanggal mulai/selesai. Isi dulu di menu Data Semester.</Note>}
      {data.wajibPilihSekolah && <Note tone="amber">Untuk melihat semua kursus (agregat), pilih sekolah terlebih dulu.</Note>}

      {ready && (
        <>
          <p className="text-sm text-slate-500">
            <b className="text-slate-700">{data.semester?.label}</b> ({data.semester?.mulai} – {data.semester?.selesai}) · {data.namaSekolah} · {data.namaKursus}
            {data.kursusMeta && <> · Mentor: {data.kursusMeta.mentor || '—'}</>}
          </p>
          <div className="grid sm:grid-cols-4 gap-3">
            {data.kartu.map((c) => <Stat key={c.label} label={c.label} value={fmt(c.value)} />)}
            <Stat label="Tingkat kehadiran" value={`${data.kehadiran.rate_hadir ?? 0}%`} tone="green" />
          </div>
          <Komposisi k={data.kehadiran} />
          <Tren tren={data.tren} />

          {data.ringkasanKursus.length > 0 && (
            <Card className="overflow-hidden">
              <h3 className="font-bold text-slate-800 p-5 pb-3">Ringkasan per kursus</h3>
              <Halaman rows={data.ringkasanKursus} awal={data.ringkasanKursus}>{(tampil) => (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-100">
                    <thead className="bg-slate-50"><tr><th className={th}>Kursus</th><th className={`${th} text-right`}>Pertemuan</th><th className={th}>Periode</th><th className={`${th} text-right`}>Rata-rata nilai</th><th className={`${th} text-right`}>Kehadiran</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {tampil.map((r, i) => (
                        <tr key={i}><td className={`${td} font-semibold text-slate-800`}>{r.nama_kelas}</td><td className={`${td} text-right tabular-nums`}>{r.jumlah_pertemuan}</td><td className={`${td} text-xs text-slate-500 whitespace-nowrap`}>{r.tgl_mulai} – {r.tgl_akhir}</td><td className={`${td} text-right tabular-nums`}>{fmt(r.avg_score)}</td><td className={`${td} text-right tabular-nums`}>{fmt(r.pct_hadir)}%</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}</Halaman>
            </Card>
          )}

          <Card className="overflow-hidden">
            <h3 className="font-bold text-slate-800 p-5 pb-3">Peserta</h3>
            {peserta.data.length === 0 ? <EmptyRow text="Belum ada peserta dengan absensi di periode ini." /> : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50"><tr><th className={th}>Peserta</th><th className={th}>Kursus</th>{ATT.map((a) => <th key={a.key} className={`${th} text-right`}>{a.label}</th>)}<th className={`${th} text-right`}>Rata-rata nilai</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {peserta.data.map((p) => (
                      <tr key={`${p.user_id}-${p.course_name}`}><td className={td}><p className="font-semibold text-slate-800">{p.name}</p><p className="text-xs text-slate-400">{p.kelas_name || '—'}</p></td><td className={td}>{p.course_name || '—'}</td>{ATT.map((a) => <td key={a.key} className={`${td} text-right tabular-nums`}>{fmt(p[a.key])}</td>)}<td className={`${td} text-right tabular-nums font-semibold`}>{fmt(p.avg_score)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pager meta={peserta.meta} onPage={setPage} loading={loading} />
          </Card>

          {f.course_id && <Resume filter={f} resume={data.resume} onChanged={reload} toast={toast} />}
        </>
      )}
      <Toasts {...toast} />
    </div>
  );
}
