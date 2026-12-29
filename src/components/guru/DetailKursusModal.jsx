import React, { useState } from 'react';
import { BookOpen, Clock, Download, Edit3, FileText, MapPin, User } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { downloadCsv } from '../../lib/csv';
import { setFocusTarget } from '../../lib/ui';
import ApiState from '../ApiState';
import { Btn, ModalShell } from './ui';
import KelolaMateri from './KelolaMateri';
import KelolaTugas from './KelolaTugas';
import Halaman from '../Halaman';

const TABS = ['Silabus', 'Peserta', 'Materi', 'Tugas'];

export default function DetailKursusModal({ kursus, onClose, onNavigate, onChanged, notify }) {
  const [tab, setTab] = useState('Silabus');
  const { data, loading, error, reload } = useApi(`/mentor/kelas/${kursus.id}`);
  const segarkan = () => { reload(); onChanged(); };

  const eksporSilabus = () => {
    downloadCsv(`silabus-${kursus.judul}.csv`, [
      ['Pertemuan', 'Judul', 'Tanggal', 'Waktu', 'Status'],
      ...data.pertemuan.map((p) => [p.nomor, p.judul, p.tanggal, p.waktu, p.status === 'sudah' ? 'Selesai' : 'Belum']),
    ]);
    notify('success', 'Silabus diunduh.');
  };

  return (
    <ModalShell
      title="Detail Kursus" subtitle={kursus.kode} icon={BookOpen} onClose={onClose}
      footer={(
        <>
          <Btn variant="secondary" icon={Download} disabled={!data?.pertemuan.length} onClick={eksporSilabus}>Ekspor Silabus</Btn>
          <Btn icon={Edit3} onClick={() => { setFocusTarget({ type: 'course', id: kursus.id }); onClose(); onNavigate('kursus-saya'); }}>Kelola Kursus</Btn>
        </>
      )}
    >
      <div className="space-y-5">
        <div className={`bg-gradient-to-br ${kursus.warna} rounded-2xl p-6 text-white relative overflow-hidden`}>
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-16 -mt-16" />
          <div className="relative z-10">
            <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-white/20 uppercase tracking-wide">{kursus.kategori}</span>
            <h2 className="text-xl sm:text-2xl font-bold mt-3 break-words">{kursus.judul}</h2>
            <p className="text-sm text-white/80 mt-2 leading-relaxed break-words">{kursus.deskripsi}</p>
            <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-white/20">
              {[['Total Siswa', kursus.siswa], ['Progres', `${kursus.progres}%`], ['Pertemuan', `${kursus.pertemuanSelesai}/${kursus.totalPertemuan}`]].map(([k, v]) => (
                <div key={k}>
                  <p className="text-[10px] uppercase tracking-wide text-white/80">{k}</p>
                  <p className="text-xl font-bold mt-0.5">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[[Clock, 'Jadwal', kursus.jadwal], [MapPin, 'Kelas', kursus.lokasi === '-' ? kursus.tipeKelas : `${kursus.lokasi} (${kursus.tipeKelas})`]].map(([Icon, k, v]) => (
            <div key={k} className="bg-slate-50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1"><Icon className="w-4 h-4 text-[#6C63FF]" /><p className="text-[10px] uppercase tracking-wide text-slate-500 font-bold">{k}</p></div>
              <p className="text-sm font-semibold text-slate-800">{v}</p>
            </div>
          ))}
        </div>

        <div role="tablist" aria-label="Detail kursus" className="flex items-center gap-1 border-b border-slate-100 overflow-x-auto">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`px-4 py-2.5 text-sm font-semibold transition-colors relative ${tab === t ? 'text-[#6C63FF]' : 'text-slate-500 hover:text-slate-700'}`}>
              {t}
              {tab === t && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#6C63FF] rounded-full" />}
            </button>
          ))}
        </div>

        {tab === 'Materi' && <KelolaMateri courseId={kursus.id} notify={notify} onChanged={segarkan} />}
        {tab === 'Tugas' && <KelolaTugas courseId={kursus.id} notify={notify} onChanged={segarkan} />}
        {(tab === 'Silabus' || tab === 'Peserta') && !data && <ApiState loading={loading} error={error} reload={reload} />}

        {tab === 'Silabus' && data && (data.pertemuan.length ? (
          <Halaman rows={data.pertemuan}>{(tampil) => (
            <ul className="space-y-2">
              {tampil.map((p) => (
                <li key={p.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs flex-shrink-0 ${p.status === 'sudah' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{p.nomor}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{p.judul}</p>
                    <p className="text-[11px] text-slate-500">{p.tanggal}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-md whitespace-nowrap ${p.status === 'sudah' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{p.status === 'sudah' ? 'Selesai' : 'Belum'}</span>
                </li>
              ))}
            </ul>
          )}</Halaman>
        ) : (
          <div className="text-center py-8"><FileText className="w-10 h-10 text-slate-200 mx-auto mb-2" /><p className="text-sm text-slate-500">Belum ada pertemuan di kursus ini.</p></div>
        ))}

        {tab === 'Peserta' && data && (data.siswa.length ? (
          <Halaman rows={data.siswa}>{(tampil) => (
            <ul className="space-y-1">
              {tampil.map((s) => (
                <li key={s.id} className="flex items-center gap-3 p-2.5">
                  <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-xs flex-shrink-0">{s.avatar}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-700 truncate">{s.nama}</p>
                    <p className="text-[11px] text-slate-500 truncate">{s.email}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}</Halaman>
        ) : (
          <div className="text-center py-8"><User className="w-10 h-10 text-slate-200 mx-auto mb-2" /><p className="text-sm text-slate-500">Belum ada peserta terdaftar.</p></div>
        ))}
      </div>
    </ModalShell>
  );
}
