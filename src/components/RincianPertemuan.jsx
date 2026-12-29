import React from 'react';
import { CheckCircle2, Clock, Paperclip } from 'lucide-react';
import { useApi } from '../lib/useApi';
import ApiState from './ApiState';
import Halaman from './Halaman';

const STATUS_CLS = {
  Hadir: 'bg-emerald-50 text-emerald-700', Izin: 'bg-amber-50 text-amber-700',
  Sakit: 'bg-sky-50 text-sky-700', 'Tidak Hadir': 'bg-red-50 text-red-700',
};

const Bagian = ({ judul, isi }) => (isi ? (
  <div>
    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{judul}</p>
    <p className="text-sm text-slate-600 whitespace-pre-line mt-0.5">{isi}</p>
  </div>
) : null);

/**
 * Read-only list of the meetings of one course (set by the admin).
 * path: /mentor/kelas/{id}/pertemuan, /peserta/kursus/{id}/pertemuan or /sekolah/kursus/{id}/pertemuan
 * showOwn: also show the logged-in user's own attendance per meeting.
 */
export default function RincianPertemuan({ path, showOwn = false }) {
  const { data, loading, error, reload } = useApi(path);
  if (!data) return <ApiState loading={loading} error={error} reload={reload} />;
  const { data: rows, progress: p } = data;
  if (rows.length === 0) return <ApiState empty emptyText="Belum ada pertemuan untuk kursus ini." />;
  const persen = Math.round((p.berjalan / p.total) * 100);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-100 p-5">
        <div className="flex flex-wrap justify-between gap-2 text-xs font-bold text-slate-600 mb-2">
          <span>{p.berjalan} dari {p.total} pertemuan sudah berjalan</span>
          {showOwn && <span className="text-emerald-600">Kehadiran saya: {p.hadir} pertemuan</span>}
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-[#6C63FF] rounded-full" style={{ width: `${persen}%` }} /></div>
      </div>
      <Halaman rows={rows}>{(tampil) => (
      <ol className="space-y-3">
        {tampil.map((m) => (
          <li key={m.id} className="bg-white rounded-2xl border border-slate-100 p-5 flex gap-4">
            <div className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center font-bold ${m.selesai ? 'bg-emerald-50 text-emerald-600' : 'bg-[#6C63FF]/10 text-[#6C63FF]'}`}>{m.nomor}</div>
            <div className="flex-1 min-w-0 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-800">{m.judul}</p>
                  <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                    {m.selesai ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Clock className="w-3.5 h-3.5" />}
                    {[m.tanggalLabel, m.jamMulai && `${m.jamMulai}–${m.jamSelesai || '?'}`, m.durasi && `${m.durasi} menit`].filter(Boolean).join(' · ')}
                  </p>
                </div>
                {showOwn && m.statusAbsen && <span className={`text-[11px] font-bold px-2 py-1 rounded-md ${STATUS_CLS[m.statusAbsen] || 'bg-slate-100 text-slate-600'}`}>{m.statusAbsen}</span>}
              </div>
              {m.deskripsi && <p className="text-sm text-slate-500 whitespace-pre-line">{m.deskripsi}</p>}
              <Bagian judul="Tujuan" isi={m.tujuan} />
              <Bagian judul="Materi" isi={m.materi} />
              <Bagian judul="Kegiatan khusus" isi={m.kegiatan} />
              <Bagian judul="Catatan untuk mentor" isi={m.catatanMentor} />
              {m.lampiran.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {m.lampiran.map((l, i) => <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C63FF] bg-[#6C63FF]/10 rounded-lg px-2.5 py-1.5 hover:underline"><Paperclip className="w-3.5 h-3.5" />{l.label}</a>)}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
      )}</Halaman>
    </div>
  );
}
