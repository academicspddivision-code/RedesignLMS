import React, { useMemo, useRef, useState } from 'react';
import { BookOpen, CalendarDays, ChevronRight, ClipboardCheck, Clock, ExternalLink, Eye, FileText, ImageIcon, MapPin, UserCheck, Users } from 'lucide-react';
import Halaman from '../../components/Halaman';
import { berkas } from '../../lib/muridApi';
import { useApi } from '../../lib/useApi';
import { useParamUrl } from '../../lib/useParamUrl';
import AdminResourcePage from './AdminResourcePage';
import RekapAbsensi from './RekapAbsensi';
import { RESOURCE_CONFIGS } from './resources';
import { Badge, Card, Dash, EmptyRow, ErrorBox, PageHeader, Pager, SearchInput, Spinner, Stat, StatusBadge, iconBtn, inputCls, td, th, useDebounced } from './ui';

/*
 * Admin: Data Absensi. ?lihat= keeps what is open, so refresh, Back and shared links work:
 *   (none) all records, GET /admin/r/absensi          siswa | mentor  recap per person, GET /admin/rekap-absensi/orang
 *   absen-{id} one record, GET /admin/absensi/{id}    orang-{id}      recap of one person, GET /admin/rekap-absensi/orang/{id}
 *   kursus    recap per course and meeting, GET /admin/rekap-absensi (RekapAbsensi.jsx)
 * A person's numbers come from the same rows as Riwayat Absensi (student) and Absensi Mentor (facilitator).
 */

const PERAN = { siswa: 'Murid', mentor: 'Fasilitator' };
const TAB = [['', 'Semua absensi'], ['siswa', 'Rekap Murid'], ['mentor', 'Rekap Fasilitator'], ['kursus', 'Rekap per Kursus']];
const STATUS = ['Hadir', 'Izin', 'Sakit', 'Tidak Hadir'];
const JUMLAH = [['hadir', 'Hadir'], ['izin', 'Izin'], ['sakit', 'Sakit'], ['alfa', 'Tidak Hadir']];
const tgl = (v, opsi = { day: 'numeric', month: 'short', year: 'numeric' }) => (v ? new Date(`${String(v).slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID', opsi) : null);
const tglJam = (v) => (v ? `${tgl(v)}, ${String(v).slice(11, 16)}` : null);
const persen = (v) => (v === null || v === undefined ? '—' : `${v.toLocaleString('id-ID')}%`);

/** Row that opens something; the button in the last cell does the same for the keyboard. */
function BarisKlik({ onClick, label, children }) {
  return (
    <tr className="hover:bg-slate-50/60 cursor-pointer" onClick={(e) => { if (!e.target.closest('button, a')) onClick(); }}>
      {children}
      <td className={`${td} text-right`}><button type="button" className={iconBtn} aria-label={label} title={label} onClick={onClick}><Eye className="w-4 h-4" /></button></td>
    </tr>
  );
}

function Tabel({ kolom, loading, children }) {
  return (
    <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
      <table className="min-w-full divide-y divide-slate-100">
        <thead className="bg-slate-50"><tr>{kolom.map((k) => <th key={k} className={`${th} ${k === 'Aksi' ? 'text-right' : ''}`}>{k}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

function Tabs({ aktif, onPilih }) {
  return (
    <div role="tablist" aria-label="Tampilan absensi" className="flex gap-1 p-1 rounded-xl bg-slate-100 w-full sm:w-fit overflow-x-auto">
      {TAB.map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={aktif === k} onClick={() => onPilih(k)} className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${aktif === k ? 'bg-white text-[#6C63FF] shadow-sm' : 'text-slate-600 hover:text-slate-800'}`}>{l}</button>
      ))}
    </div>
  );
}

function RekapPerOrang({ peran, tabs, onBuka }) {
  const [cari, setCari] = useState('');
  const q = useDebounced(cari.trim());
  const [f, setF] = useState({ course_id: '', sekolah_id: '', dari: '', sampai: '' });
  const [page, setPage] = useState(1);
  const { data: opsi } = useApi('/admin/rekap-absensi/opsi');
  const { data, loading, error, reload } = useApi('/admin/rekap-absensi/orang', { peran, q, ...f, page });
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setPage(1); };
  const rows = data?.data || [];
  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={UserCheck} title={`Rekap Absensi ${PERAN[peran]}`} subtitle="Jumlah kehadiran per orang. Klik nama untuk melihat rekap dan riwayat lengkapnya." />
      {tabs}
      <Card className="overflow-hidden">
        <div className="p-4 flex flex-col lg:flex-row gap-3 border-b border-slate-100">
          <SearchInput value={cari} onChange={(v) => { setCari(v); setPage(1); }} placeholder="Cari nama…" className="flex-1 min-w-[200px]" />
          <div className="flex flex-wrap gap-2">
            {[['dari', 'Dari'], ['sampai', 's/d']].map(([k, l]) => <label key={k} className="flex items-center gap-1.5 text-xs text-slate-500">{l}<input type="date" value={f[k]} onChange={set(k)} className={`${inputCls} !w-auto !py-2`} /></label>)}
            <select aria-label="Kursus" value={f.course_id} onChange={set('course_id')} className={`${inputCls} !w-auto max-w-[220px]`}><option value="">Semua kursus</option>{(opsi?.kursus || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            {peran === 'siswa' && <select aria-label="Sekolah" value={f.sekolah_id} onChange={set('sekolah_id')} className={`${inputCls} !w-auto max-w-[220px]`}><option value="">Semua sekolah</option>{(opsi?.sekolah || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>}
          </div>
        </div>
        {error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : !data ? <Spinner /> : rows.length === 0 ? <EmptyRow /> : (
          <Tabel loading={loading} kolom={[PERAN[peran], 'Hadir', 'Izin', 'Sakit', 'Tidak Hadir', 'Kehadiran', 'Terakhir', 'Aksi']}>
            {rows.map((r) => (
              <BarisKlik key={r.id} onClick={() => onBuka(`orang-${r.id}`)} label={`Lihat rekap ${r.nama}`}>
                <td className={td}><p className="font-semibold text-slate-800">{r.nama}</p><p className="text-xs text-slate-500">{[r.sekolah, r.kelas].filter(Boolean).join(' · ')}</p></td>
                {JUMLAH.map(([k]) => <td key={k} className={`${td} tabular-nums`}>{r[k]}</td>)}
                <td className={`${td} font-semibold tabular-nums`}>{persen(r.persen)}</td>
                <td className={`${td} whitespace-nowrap`}>{tgl(r.terakhir)}</td>
              </BarisKlik>
            ))}
          </Tabel>
        )}
        <Pager meta={data?.meta} onPage={setPage} loading={loading} />
      </Card>
    </div>
  );
}

function AngkaRekap({ r }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <Stat label="Kehadiran" value={persen(r.persen)} tone="purple" />
      {JUMLAH.map(([k, l]) => <Stat key={k} label={l} value={r[k].toLocaleString('id-ID')} />)}
      {r.belum === null ? <Stat label="Total tercatat" value={r.total.toLocaleString('id-ID')} /> : <Stat label="Belum absen" value={r.belum.toLocaleString('id-ID')} />}
    </div>
  );
}

function RiwayatOrang({ orang, onBuka, kini }) {
  const [f, setF] = useState({ course_id: '', status: '' });
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi(`/admin/rekap-absensi/orang/${orang.id}/riwayat`, { ...f, page });
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setPage(1); };
  return (
    <Card className="overflow-hidden">
      <div className="p-4 flex flex-col sm:flex-row sm:items-center gap-3 border-b border-slate-100">
        <h2 className="font-bold text-slate-800 flex-1">Riwayat absensi</h2>
        <select aria-label="Kursus" value={f.course_id} onChange={set('course_id')} className={`${inputCls} sm:!w-56`}><option value="">Semua kursus & kegiatan</option>{orang.perKursus.filter((k) => k.courseId && k.total > 0).map((k) => <option key={k.kunci} value={k.courseId}>{k.nama}</option>)}</select>
        <select aria-label="Status" value={f.status} onChange={set('status')} className={`${inputCls} sm:!w-40`}><option value="">Semua status</option>{STATUS.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      {error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : !data ? <Spinner /> : data.data.length === 0 ? <EmptyRow text="Tidak ada absensi yang cocok." /> : (
        <Tabel loading={loading} kolom={['Tanggal', 'Kursus / Kegiatan', 'Status', 'Catatan', 'Aksi']}>
          {data.data.map((r) => (
            <BarisKlik key={r.id} onClick={() => onBuka(`absen-${r.id}`)} label={`Lihat detail absensi ${tgl(r.tanggal)}`}>
              <td className={`${td} whitespace-nowrap`}><p>{tgl(r.tanggal)}{r.id === kini && <Badge tone="purple" className="ml-2">Sedang dibuka</Badge>}</p>{r.checkIn && <p className="text-xs text-slate-500">{String(r.checkIn).slice(11, 16)}</p>}</td>
              <td className={td}><p className="text-slate-800">{r.untuk || <Dash />}</p><p className="text-xs text-slate-500">{[r.jenis, r.pertemuan && `Pertemuan ${r.pertemuan}`].filter(Boolean).join(' · ')}</p></td>
              <td className={td}><StatusBadge value={r.status} /></td>
              <td className={`${td} max-w-[240px] break-words`}>{r.catatan || <Dash />}</td>
            </BarisKlik>
          ))}
        </Tabel>
      )}
      <Pager meta={data?.meta} onPage={setPage} loading={loading} />
    </Card>
  );
}

function PerKursus({ orang }) {
  const mentor = orang.peran === 'mentor';
  return (
    <Card className="overflow-hidden">
      <h2 className="p-4 font-bold text-slate-800 border-b border-slate-100">Rekap per kursus / kegiatan</h2>
      {orang.perKursus.length === 0 ? <EmptyRow text="Belum ada data absensi." /> : (
        <Halaman rows={orang.perKursus} awal={orang.id}>{(tampil) => (
          <Tabel kolom={['Kursus / Kegiatan', 'Hadir', 'Izin', 'Sakit', 'Tidak Hadir', ...(mentor ? ['Belum absen'] : []), 'Kehadiran', 'Terakhir']}>
            {tampil.map((k) => (
              <tr key={k.kunci}>
                <td className={td}><p className="font-semibold text-slate-800">{k.nama}</p><p className="text-xs text-slate-500">{k.jenis}</p></td>
                {JUMLAH.map(([x]) => <td key={x} className={`${td} tabular-nums`}>{k[x]}</td>)}
                {mentor && <td className={`${td} tabular-nums`}>{k.belum ?? <Dash />}</td>}
                <td className={`${td} font-semibold tabular-nums`}>{persen(k.persen)}</td>
                <td className={`${td} whitespace-nowrap`}>{tgl(k.terakhir) || <Dash />}</td>
              </tr>
            ))}
          </Tabel>
        )}</Halaman>
      )}
    </Card>
  );
}

const Belum = ({ judul, onBack, error, reload }) => (
  <div className="space-y-5"><PageHeader icon={ClipboardCheck} title={judul} onBack={onBack} />{error ? <ErrorBox error={error} onRetry={reload} /> : <Spinner />}</div>
);

function RekapOrang({ id, onBack, onBuka }) {
  const { data: o, error, reload } = useApi(`/admin/rekap-absensi/orang/${id}`);
  if (!o) return <Belum judul="Rekap Absensi" onBack={onBack} error={error} reload={reload} />;
  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={UserCheck} title={o.nama} onBack={onBack} subtitle={[`Rekap absensi ${PERAN[o.peran].toLowerCase()}`, o.sekolah, o.kelas, o.email].filter(Boolean).join(' · ')} />
      <AngkaRekap r={o.ringkasan} />
      <PerKursus orang={o} />
      <RiwayatOrang orang={o} onBuka={onBuka} />
    </div>
  );
}

function Baris({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3 py-3">
      <Icon className="w-4 h-4 mt-0.5 shrink-0 text-[#6C63FF]" />
      <div className="min-w-0"><dt className="text-xs text-slate-500">{label}</dt><dd className="text-sm font-medium text-slate-800 break-words">{children}</dd></div>
    </div>
  );
}

function DetailAbsen({ id, onBack, onBuka }) {
  const { data: a, error, reload } = useApi(`/admin/absensi/${id}`);
  const [fotoRusak, setFotoRusak] = useState(false);
  if (!a) return <Belum judul="Detail Absensi" onBack={onBack} error={error} reload={reload} />;
  const foto = berkas(a.fotoUrl);
  const lokasi = a.lat !== null && a.lng !== null;
  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={ClipboardCheck} title="Detail Absensi" onBack={onBack} subtitle={tgl(a.tanggal, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-800 break-words">{a.nama}</h2>
              <p className="text-sm text-slate-500 break-words">{[PERAN[a.peran], a.sekolah, a.orang.kelas].filter(Boolean).join(' · ')}</p>
            </div>
            <StatusBadge value={a.status} />
          </div>
          <dl className="grid sm:grid-cols-2 gap-x-6">
            <Baris icon={BookOpen} label={a.jenis}>{a.untuk || '—'}</Baris>
            <Baris icon={CalendarDays} label="Pertemuan">{a.pertemuan ? `Pertemuan ${a.pertemuan}${a.pertemuanJudul ? ` · ${a.pertemuanJudul}` : ''}` : 'Tanpa pertemuan'}</Baris>
            <Baris icon={Clock} label="Waktu check-in">{tglJam(a.checkIn) || 'Tidak tercatat'}</Baris>
            <Baris icon={CalendarDays} label="Jadwal pertemuan">{a.jadwal ? [tgl(a.jadwal.tanggal), [a.jadwal.mulai, a.jadwal.selesai].filter(Boolean).join('–')].filter(Boolean).join(', ') || '—' : '—'}</Baris>
            <Baris icon={UserCheck} label="Dicatat oleh">{a.dicatatOleh || 'Yang bersangkutan'}{a.dicatatPada && <span className="block text-xs font-normal text-slate-500">{tglJam(a.dicatatPada)}{a.diubahPada && `, diubah ${tglJam(a.diubahPada)}`}</span>}</Baris>
            <Baris icon={MapPin} label="Lokasi check-in">{lokasi ? <a href={`https://www.google.com/maps?q=${a.lat},${a.lng}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#6C63FF] hover:underline">Buka di peta<ExternalLink className="w-3.5 h-3.5" /></a> : 'Tidak tercatat'}</Baris>
            <div className="sm:col-span-2"><Baris icon={FileText} label="Catatan">{a.catatan || 'Tidak ada catatan'}</Baris></div>
          </dl>
        </Card>
        <Card className="p-5">
          <h2 className="font-bold text-slate-800 mb-3">Foto absensi</h2>
          {foto && !fotoRusak ? <a href={foto} target="_blank" rel="noopener noreferrer" title="Buka foto"><img src={foto} alt={`Foto absensi ${a.nama}`} onError={() => setFotoRusak(true)} className="w-full max-h-72 object-contain rounded-xl bg-slate-50" /></a>
            : <div className="py-10 flex flex-col items-center gap-2 text-sm text-slate-400 bg-slate-50 rounded-xl"><ImageIcon className="w-8 h-8" />{fotoRusak ? 'File foto tidak ditemukan' : 'Tidak ada foto'}</div>}
          {a.sesi && (
            <div className="mt-5 pt-4 border-t border-slate-100 text-sm text-slate-700 space-y-2">
              <h3 className="font-bold text-slate-800 flex items-center gap-2"><Users className="w-4 h-4 text-[#6C63FF]" />Di pertemuan ini</h3>
              <p>{a.sesi.siswa.total ? `${a.sesi.siswa.hadir} dari ${a.sesi.siswa.total} murid hadir (${persen(a.sesi.siswa.persen)})` : 'Belum ada murid yang diabsen'}</p>
              {a.sesi.mentor.length === 0 ? <p>Fasilitator belum absen</p> : a.sesi.mentor.map((m) => (
                <div key={m.absensiId} className="flex items-center justify-between gap-2">
                  {m.absensiId === a.id ? <span>{m.nama}</span> : <button type="button" onClick={() => onBuka(`absen-${m.absensiId}`)} className="text-left font-semibold text-[#6C63FF] hover:underline">{m.nama}</button>}
                  <StatusBadge value={m.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <h2 className="font-bold text-slate-800 text-lg">Rekap {PERAN[a.peran].toLowerCase()}: {a.nama}</h2>
        <button type="button" onClick={() => onBuka(`orang-${a.userId}`)} className="inline-flex items-center gap-1 text-sm font-semibold text-[#6C63FF] hover:underline">Rekap per kursus<ChevronRight className="w-4 h-4" /></button>
      </div>
      <AngkaRekap r={a.orang.ringkasan} />
      <RiwayatOrang orang={a.orang} onBuka={onBuka} kini={a.id} />
    </div>
  );
}

export default function AbsensiAdmin({ onNavigate }) {
  const [lihat, setLihat] = useParamUrl('lihat');
  const jejak = useRef([]); // what was open before, for the back button
  const detail = /^(absen|orang)-(\d+)$/.exec(lihat);
  const tabTerakhir = useRef('');
  if (!detail) { tabTerakhir.current = TAB.some(([k]) => k === lihat) ? lihat : ''; jejak.current = []; }
  const tab = tabTerakhir.current;

  const buka = (v) => { jejak.current.push(lihat); setLihat(v); };
  const kembali = () => setLihat(jejak.current.pop() ?? '');
  const pilihTab = (k) => { jejak.current = []; setLihat(k); };
  const tabs = <Tabs aktif={tab} onPilih={pilihTab} />;
  const bukaRef = useRef(buka);
  bukaRef.current = buka;
  const config = useMemo(() => {
    const dasar = RESOURCE_CONFIGS['admin-absensi'];
    const lihatDetail = (r) => bukaRef.current(`absen-${r.id}`);
    return {
      ...dasar,
      onRowClick: lihatDetail,
      rowActions: (r, ctx) => [...dasar.rowActions(r, ctx), { icon: UserCheck, label: 'Rekap orang ini', onClick: () => bukaRef.current(`orang-${r.user_id}`) }, { icon: Eye, label: 'Lihat detail', onClick: () => lihatDetail(r) }],
    };
  }, []);

  return (
    <>
      {/* The list stays mounted behind a detail, so its filter and page are kept */}
      <div className={detail ? 'hidden' : ''}>
        {tab === 'kursus' ? <RekapAbsensi tabs={tabs} aktif={!detail} onBuka={buka} onNavigate={onNavigate} />
          : tab ? <RekapPerOrang key={tab} peran={tab} tabs={tabs} onBuka={buka} /> : <AdminResourcePage config={{ ...config, notice: tabs }} />}
      </div>
      {detail?.[1] === 'absen' && <DetailAbsen key={lihat} id={detail[2]} onBack={kembali} onBuka={buka} />}
      {detail?.[1] === 'orang' && <RekapOrang key={lihat} id={detail[2]} onBack={kembali} onBuka={buka} />}
    </>
  );
}
