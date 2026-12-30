import React, { useEffect, useState } from 'react';
import { Eye, FileBadge, Loader2, Pencil, RotateCcw, Save, Send, Undo2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import PdfModal from '../../components/PdfModal';
import RaporLembar from '../../components/RaporLembar';
import {
  Badge, Card, ConfirmDialog, EmptyRow, ErrorBox, Note, PageHeader, Pager, SearchInput, Spinner, Stat,
  btnGhost, btnPrimary, inputCls, td, th, useDebounced,
} from './ui';

const STATUS = { belum: ['Belum diisi', 'slate'], draf: ['Draf', 'amber'], terbit: ['Terbit', 'green'] };
const StatusRapor = ({ s }) => <Badge tone={STATUS[s][1]}>{STATUS[s][0]}</Badge>;
const PREDIKAT = ['EXCELLENT', 'GOOD', 'NOT BAD'];
const ABSEN = ['hadir_count', 'sakit_count', 'izin_count', 'alpha_count'];
const NAMA = {
  kelas_label: 'Kelas', sekolah_label: 'Sekolah', program_label: 'Program', platform: 'Platform', category: 'Kategori', avg_project_score: 'Nilai rata-rata proyek digital',
  logic_predicate: 'Pemahaman logika', creativity_predicate: 'Kreativitas', hadir_count: 'Hadir', sakit_count: 'Sakit', izin_count: 'Izin', alpha_count: 'Alpha', mentor_note: 'Catatan mentor',
};
const MAKS = { kelas_label: 30, sekolah_label: 100, program_label: 100, platform: 60, category: 80, mentor_note: 400 };

/** List of students (one row per course they follow) with the state of their rapor in the chosen semester. */
export function DaftarRaporSiswa({ filter: f, setFilter, onOpen }) {
  const [qInput, setQInput] = useState(f.q);
  const q = useDebounced(qInput.trim());
  useEffect(() => { if (q !== f.q) setFilter((s) => ({ ...s, q, page: 1 })); }, [q, f.q, setFilter]);
  const { data: meta } = useApi('/admin/eraport/siswa/meta');
  const { data, loading, error, reload } = useApi('/admin/eraport/siswa', f);
  const pilih = (k) => (e) => setFilter((s) => ({ ...s, [k]: e.target.value, page: 1 }));
  const semester = f.semester_id || data?.semester.id || '';
  const r = data?.ringkasan;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Rapor siswa" value={r?.total} /><Stat label="Belum diisi" value={r?.belum} tone="slate" /><Stat label="Draf" value={r?.draf} tone="amber" /><Stat label="Terbit" value={r?.terbit} tone="green" />
      </div>
      <Card className="overflow-hidden">
        <div className="p-4 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 border-b border-slate-100">
          <SearchInput value={qInput} onChange={setQInput} placeholder="Cari nama/NIS…" className="col-span-2 lg:col-span-1" />
          <select aria-label="Semester" value={semester} onChange={pilih('semester_id')} className={inputCls}>
            {(meta?.semester || (data ? [{ value: data.semester.id, label: data.semester.label }] : [])).map((o) => <option key={o.value} value={o.value}>{o.label}{o.aktif ? ' (aktif)' : ''}</option>)}
          </select>
          {[['sekolah_id', 'Semua sekolah', 'sekolah'], ['kelas', 'Semua kelas', 'kelas'], ['course_id', 'Semua kursus', 'kursus']].map(([k, l, o]) => (
            <select key={k} aria-label={l} value={f[k]} onChange={pilih(k)} className={inputCls}><option value="">{l}</option>{(meta?.[o] || []).map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select>
          ))}
          <select aria-label="Semua status" value={f.status} onChange={pilih('status')} className={inputCls}><option value="">Semua status</option>{Object.entries(STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select>
        </div>
        {!data && loading ? <Spinner /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : data.data.length === 0 ? <EmptyRow text="Tidak ada siswa yang cocok dengan filter ini." /> : (
          <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50"><tr><th className={th}>Siswa</th><th className={th}>Sekolah</th><th className={th}>Kursus</th><th className={th}>Status rapor</th><th className={`${th} text-right`}>Aksi</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((s) => (
                  <tr key={`${s.userId}-${s.courseId}`}>
                    <td className={td}><p className="font-semibold text-slate-800">{s.nama}</p>{s.nis && <p className="text-xs text-slate-500">NIS {s.nis}</p>}</td>
                    <td className={td}>{s.sekolah || '—'}<p className="text-xs text-slate-500">{s.kelas}</p></td>
                    <td className={td}>{s.kursus}</td>
                    <td className={td}><StatusRapor s={s.status} />{s.nomor && <p className="text-xs text-slate-500 mt-1 whitespace-nowrap">{s.nomor}</p>}</td>
                    <td className={`${td} text-right`}><button type="button" aria-label={`${s.status === 'belum' ? 'Isi' : 'Ubah'} rapor ${s.nama}`} onClick={() => onOpen({ user: s.userId, course: s.courseId, semester })} className={`${s.status === 'belum' ? btnPrimary : btnGhost} !px-3 !py-1.5 !text-xs whitespace-nowrap`}><Pencil className="w-3.5 h-3.5" />{s.status === 'belum' ? 'Isi rapor' : 'Ubah'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager meta={data?.meta} onPage={(page) => setFilter((s) => ({ ...s, page }))} loading={loading} />
      </Card>
    </div>
  );
}

const teks = (isi) => Object.fromEntries(Object.keys(NAMA).map((k) => [k, isi[k] === null || isi[k] === undefined ? '' : String(isi[k])]));

function Form({ url, awal, saran, onBack, toast }) {
  const [d, setD] = useState(awal);
  const [f, setF] = useState(() => teks(awal.isi));
  const [simpanan, setSimpanan] = useState(f);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null);
  const [dialog, setDialog] = useState(null); // 'pdf' | 'tarik' | 'keluar'
  const berubah = Object.keys(f).some((k) => f[k] !== simpanan[k]);
  const terbit = d.status === 'terbit';

  useEffect(() => {
    if (!berubah) return undefined;
    const tahan = (e) => e.preventDefault();
    window.addEventListener('beforeunload', tahan);
    return () => window.removeEventListener('beforeunload', tahan);
  }, [berubah]);

  const ubah = (k, v) => { setF((s) => ({ ...s, [k]: v })); setErrors((x) => ({ ...x, [k]: null })); };
  const terima = (r) => { const t = teks(r.rapor.isi); setD(r.rapor); setF(t); setSimpanan(t); toast.ok(r.message); };
  const simpan = async (t) => {
    setBusy(t ? 'terbit' : 'draf');
    setErrors({});
    try {
      const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() === '' ? (ABSEN.includes(k) ? 0 : null) : k === 'avg_project_score' ? v.trim().replace(',', '.') : v.trim()]));
      terima(await api.put(url, { ...body, semester_id: d.semester.id, terbit: t }));
    } catch (err) {
      const e = Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]]));
      setErrors(e);
      const pertama = Object.keys(NAMA).find((k) => e[k]);
      if (pertama) { toast.err('Rapor belum disimpan. Periksa kolom yang ditandai merah.'); document.getElementById(`rapor-${pertama}`)?.focus(); } else toast.err(err);
    } finally { setBusy(null); }
  };
  const tarik = async () => {
    try { terima(await api.post(`${url}/tarik`, { semester_id: d.semester.id })); } catch (err) { toast.err(err); } finally { setDialog(null); }
  };
  const isiOtomatis = () => { const o = d.otomatis; setF((s) => ({ ...s, ...Object.fromEntries(Object.keys(o).map((k) => [k, o[k] === null ? '' : String(o[k])])) })); setErrors({}); toast.ok('Nilai dan absensi diisi dari rekap. Belum disimpan.'); };

  const isian = (k) => {
    if (!NAMA[k]) return undefined; // name and semester follow the student and the filter
    const p = {
      id: `rapor-${k}`, 'aria-label': NAMA[k], 'aria-invalid': Boolean(errors[k]), value: f[k], disabled: busy !== null, onChange: (e) => ubah(k, e.target.value),
      className: `${inputCls} !px-2.5 !py-2 ${errors[k] ? '!border-red-400' : ''} ${ABSEN.includes(k) ? 'text-center !px-1' : ''}`,
    };
    let el;
    if (k === 'mentor_note') el = <textarea rows={3} maxLength={MAKS[k]} placeholder="Contoh: Tetap semangat belajar coding!" {...p} />;
    else if (k.endsWith('_predicate')) el = <select {...p}><option value="">Pilih</option>{[...new Set([...PREDIKAT, f[k]])].filter(Boolean).map((x) => <option key={x}>{x}</option>)}</select>;
    else if (ABSEN.includes(k)) el = <input inputMode="numeric" maxLength={4} {...p} />;
    else if (k === 'avg_project_score') el = <input inputMode="decimal" maxLength={6} placeholder="0–100" {...p} />;
    else el = <><input list={saran[k] ? `saran-${k}` : undefined} maxLength={MAKS[k]} {...p} />{saran[k] && <datalist id={`saran-${k}`}>{saran[k].map((x) => <option key={x} value={x} />)}</datalist>}</>;
    return <div className="w-full min-w-0 font-normal">{el}{errors[k] && <p className="text-[11px] text-red-600 mt-1 text-left">{errors[k]}</p>}</div>;
  };

  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={FileBadge} title={`Rapor ${d.siswa.nama}`} subtitle={`${d.kursus.nama} · ${d.semester.label}`} onBack={() => (berubah ? setDialog('keluar') : onBack())} backLabel="Kembali ke daftar siswa">
        <button type="button" className={btnGhost} disabled={busy !== null} onClick={isiOtomatis}><RotateCcw className="w-4 h-4" />Isi dari rekap</button>
        {d.entryId && d.status !== 'belum' && <button type="button" className={btnGhost} disabled={busy !== null || berubah} title={berubah ? 'Simpan dulu untuk melihat PDF terbaru' : undefined} onClick={() => setDialog('pdf')}><Eye className="w-4 h-4" />Lihat PDF</button>}
        {terbit && !d.batchTerbit && <button type="button" className={btnGhost} disabled={busy !== null} onClick={() => setDialog('tarik')}><Undo2 className="w-4 h-4" />Tarik</button>}
      </PageHeader>
      <Note tone={terbit ? 'purple' : 'amber'}>
        <StatusRapor s={d.status} />{' '}
        {terbit ? `${d.nomor}, terbit ${d.terbitPada}. Siswa sudah bisa melihatnya. Perubahan baru tampil setelah diterbitkan lagi.` : 'Siswa belum melihat rapor ini. Rapor muncul di dashboard siswa begitu diterbitkan.'}
      </Note>
      <Card className="p-3 sm:p-6">
        <form noValidate onSubmit={(e) => { e.preventDefault(); simpan(true); }}>
          <RaporLembar nilai={{ nama: d.siswa.nama, semester: d.semester.label }} isian={isian} ketQr={terbit ? 'QR ada di PDF' : undefined} />
          <div className="max-w-3xl mx-auto mt-5 flex flex-wrap justify-end gap-2">
            {!terbit && !d.batchTerbit && <button type="button" className={btnGhost} disabled={busy !== null || (!berubah && d.status === 'draf')} onClick={() => simpan(false)}>{busy === 'draf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}Simpan draf</button>}
            <button type="submit" className={btnPrimary} disabled={busy !== null || (terbit && !berubah)}>{busy === 'terbit' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}{terbit ? 'Simpan & perbarui' : 'Simpan & terbitkan'}</button>
          </div>
        </form>
      </Card>
      {dialog === 'pdf' && <PdfModal url={`/admin/eraport/batch/${d.batchId}/entry/${d.entryId}/preview`} title={`Rapor ${d.siswa.nama}`} fileName={`rapor-${d.siswa.nama}.pdf`} onClose={() => setDialog(null)} />}
      <ConfirmDialog open={dialog === 'tarik'} title="Tarik rapor ini?" message="Rapor hilang dari akun siswa dan kembali menjadi draf. Isinya tetap tersimpan." confirmLabel="Tarik rapor" danger onConfirm={tarik} onClose={() => setDialog(null)} />
      <ConfirmDialog open={dialog === 'keluar'} title="Keluar tanpa menyimpan?" message="Perubahan pada rapor ini belum disimpan dan akan hilang." confirmLabel="Keluar" danger onConfirm={async () => onBack()} onClose={() => setDialog(null)} />
    </div>
  );
}

/** Fill the rapor of one student on the sheet itself. siswa: { user, course, semester } */
export function IsiRaporSiswa({ siswa, onBack, toast }) {
  const url = `/admin/eraport/siswa/${siswa.user}/${siswa.course}`;
  const { data, error, reload } = useApi(url, { semester_id: siswa.semester });
  const { data: meta } = useApi('/admin/eraport/siswa/meta');
  if (error) return <div className="space-y-4"><PageHeader icon={FileBadge} title="Rapor siswa" onBack={onBack} backLabel="Kembali ke daftar siswa" /><ErrorBox error={error} onRetry={reload} /></div>;
  if (!data) return <Spinner />;
  return <Form url={url} awal={data} saran={{ ...meta?.saran, kelas_label: meta?.kelas.map((k) => k.label) }} onBack={onBack} toast={toast} />;
}
