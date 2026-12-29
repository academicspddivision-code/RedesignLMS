import React from 'react';
import { ArrowRight, BookOpen, Download, Edit3, ExternalLink, Info, MapPin, UserCheck, Video } from 'lucide-react';
import { Btn, ModalShell } from './ui';
import Halaman from '../Halaman';

const JUDUL = {
  aktivitas: 'Detail Aktivitas Mengajar',
  kehadiran: 'Detail Kehadiran Siswa',
  jadwal: 'Jadwal Mengajar Hari Ini',
  kursus: 'Kursus Saya',
  pendaftaran: 'Pendaftaran Terbaru',
  tugas: 'Tugas Dikumpulkan',
};

/** Full page behind each summary, and the data its "Ekspor" button starts with. */
const HALAMAN = {
  aktivitas: ['absensi-mentor', 'Absensi Mentor', ['aktivitas']],
  kehadiran: ['laporan-guru', 'Laporan Lengkap', ['kehadiran']],
  jadwal: ['absen-kursus', 'Absen Kursus', ['laporan']],
  kursus: ['kursus-saya', 'Kursus Saya', ['laporan']],
  pendaftaran: ['kursus-saya', 'Kursus Saya', ['pendaftaran']],
  tugas: ['project', 'Project', ['nilai']],
};

export function Kosong({ children }) {
  return <p className="text-center text-sm text-slate-500 py-8">{children}</p>;
}

/** "Join" only when the lesson really has a video-call link; "Absen" always. */
export function TombolJadwal({ jadwal, onAbsen, small = false, aktif = false }) {
  const base = `flex-shrink-0 px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 transition-colors ${small ? 'text-[11px]' : 'text-xs'}`;
  return (
    <div className="flex items-center gap-1.5 flex-shrink-0">
      {jadwal.joinUrl && (
        <a href={jadwal.joinUrl} target="_blank" rel="noopener noreferrer" title="Masuk ke kelas online" className={`${base} ${aktif ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-indigo-50 text-[#6C63FF] hover:bg-indigo-100'}`}>
          <Video className="w-3 h-3" /> Join
        </a>
      )}
      <button type="button" onClick={onAbsen} title="Buka form absensi" className={`${base} ${aktif ? 'bg-white text-[#6C63FF] hover:bg-white/90' : 'bg-[#6C63FF] text-white hover:bg-[#5a52d5]'}`}>
        <UserCheck className="w-3 h-3" /> Absen
      </button>
    </div>
  );
}

/** "Lihat Semua" modal of each dashboard card. */
export default function RingkasanModal({ type, ringkasan, onOpen, onClose }) {
  const {
    dataAktivitas, jamFormatted, maxJam, totalJam, dataKehadiran, dataKehadiranMap, namaKelas,
    jadwalHariIni, kursusSaya, pendaftaranTerbaru, tugasDikumpulkan,
  } = ringkasan;
  const [page, judul, bagian] = HALAMAN[type];

  return (
    <ModalShell
      title={JUDUL[type]} subtitle={type === 'pendaftaran' ? 'Delapan pendaftaran terakhir' : 'Informasi lengkap'} icon={Info} onClose={onClose}
      footer={(
        <>
          <Btn variant="secondary" icon={Download} onClick={() => onOpen('ekspor', bagian)}>Ekspor</Btn>
          <Btn icon={ExternalLink} onClick={() => onOpen('buka-penuh', { page, judul })}>Buka Halaman Penuh</Btn>
        </>
      )}
    >
      {/* Aktivitas */}
      {type === 'aktivitas' && (
        <div>
          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="bg-indigo-50 rounded-xl p-3">
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Total Jam</p>
              <p className="text-xl font-bold text-[#6C63FF] mt-1">{jamFormatted}</p>
            </div>
            <div className="bg-emerald-50 rounded-xl p-3">
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Tertinggi</p>
              <p className="text-xl font-bold text-emerald-600 mt-1">{maxJam}j</p>
            </div>
            <div className="bg-orange-50 rounded-xl p-3">
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Rata-rata</p>
              <p className="text-xl font-bold text-orange-600 mt-1">{(totalJam / dataAktivitas.length).toFixed(1)}j</p>
            </div>
          </div>
          <Halaman rows={dataAktivitas}>{(tampil) => (
            <table className="w-full text-sm">
              <thead className="border-b border-slate-100">
                <tr>
                  <th className="text-left py-2 text-[10px] text-slate-400 uppercase">Periode</th>
                  <th className="text-right py-2 text-[10px] text-slate-400 uppercase">Jam Mengajar</th>
                </tr>
              </thead>
              <tbody>
                {tampil.map((d, i) => (
                  <tr key={i} className="border-b border-slate-50">
                    <td className="py-2.5 font-medium text-slate-700">{d.label}</td>
                    <td className="py-2.5 text-right font-bold text-[#6C63FF]">{d.jam} jam</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}</Halaman>
        </div>
      )}

      {/* Kehadiran */}
      {type === 'kehadiran' && (
        <div>
          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="bg-blue-50 rounded-xl p-3"><p className="text-[10px] text-slate-500 uppercase font-semibold">Hadir</p><p className="text-xl font-bold text-blue-600 mt-1">{dataKehadiran.hadir}</p></div>
            <div className="bg-yellow-50 rounded-xl p-3"><p className="text-[10px] text-slate-500 uppercase font-semibold">Izin</p><p className="text-xl font-bold text-yellow-600 mt-1">{dataKehadiran.izin}</p></div>
            <div className="bg-red-50 rounded-xl p-3"><p className="text-[10px] text-slate-500 uppercase font-semibold">Alpha</p><p className="text-xl font-bold text-red-600 mt-1">{dataKehadiran.alpha}</p></div>
          </div>
          <div className="bg-slate-50 rounded-xl p-4">
            <p className="text-xs text-slate-600 mb-2">Rincian per kelas:</p>
            {Object.entries(dataKehadiranMap).map(([kelas, data]) => (
              <div key={kelas} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                <span className="font-medium text-slate-700 min-w-0">{kelas === 'semua' ? 'Semua Kelas' : namaKelas[kelas] || 'Kelas lain'}</span>
                <span className="text-xs text-slate-500 whitespace-nowrap">
                  <span className="text-blue-600 font-bold">{data.hadir}H</span> • <span className="text-yellow-600 font-bold">{data.izin}I</span> • <span className="text-red-600 font-bold">{data.alpha}A</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Jadwal - Sekarang dengan tombol Absen untuk offline */}
      {type === 'jadwal' && (
        <div className="space-y-3">
          {jadwalHariIni.length === 0 && <Kosong>Tidak ada jadwal mengajar hari ini.</Kosong>}
          {jadwalHariIni.map((j) => (
            <div key={j.id} className="flex flex-wrap sm:flex-nowrap items-center gap-4 p-4 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
              <div className="text-center w-16 flex-shrink-0">
                <p className="text-lg font-bold text-slate-800">{j.waktu}</p>
                <p className="text-[10px] text-slate-400">WIB</p>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-800 truncate">{j.judul}</p>
                <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                  {j.tipe === 'Offline' ? <MapPin className="w-3 h-3" /> : <Video className="w-3 h-3" />}
                  <span>{j.tipe} • {j.lokasi} • {j.kelas} • {j.siswa} Siswa</span>
                </div>
              </div>
              <TombolJadwal jadwal={j} onAbsen={() => onOpen('absen', j)} />
            </div>
          ))}
        </div>
      )}

      {/* Kursus - Sekarang bisa diklik untuk detail */}
      {type === 'kursus' && (
        <div className="space-y-3">
          {kursusSaya.length === 0 && <Kosong>Belum ada kursus.</Kosong>}
          {kursusSaya.map((k) => (
            <button
              type="button"
              key={k.id}
              onClick={() => onOpen('detail-kursus', k)}
              className="w-full text-left flex items-start gap-4 p-4 rounded-xl border border-slate-100 hover:bg-slate-50 hover:border-[#6C63FF]/30 transition-all group"
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${k.warna} flex items-center justify-center flex-shrink-0`}>
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-slate-800 group-hover:text-[#6C63FF] transition-colors">{k.judul}</p>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md flex-shrink-0 ${k.status === 'Aktif' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>{k.status}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{k.deskripsi}</p>
                <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">📚 {k.kategori}</span>
                  <span className="flex items-center gap-1">👥 {k.siswa} Siswa</span>
                  <span className="flex items-center gap-1">📊 Progres: {k.progres}%</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#6C63FF] flex-shrink-0 mt-1" />
            </button>
          ))}
        </div>
      )}

      {/* Pendaftaran */}
      {type === 'pendaftaran' && (
        <Halaman rows={pendaftaranTerbaru}>{(tampil) => (
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100">
              <tr>
                <th className="text-left py-2 text-[10px] text-slate-400 uppercase">Nama</th>
                <th className="text-left py-2 text-[10px] text-slate-400 uppercase">Kursus</th>
                <th className="text-center py-2 text-[10px] text-slate-400 uppercase">Status</th>
                <th className="text-right py-2 text-[10px] text-slate-400 uppercase">Tanggal</th>
              </tr>
            </thead>
            <tbody>
              {tampil.map((p) => (
                <tr key={p.id} className="border-b border-slate-50">
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">{p.avatar}</div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-700 text-xs truncate">{p.nama}</p>
                        <p className="text-[10px] text-slate-400 truncate">{p.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-xs text-slate-600">{p.kursus}</td>
                  <td className="py-3 text-center">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${p.status === 'Aktif' ? 'bg-emerald-50 text-emerald-600' : 'bg-yellow-50 text-yellow-600'}`}>{p.status}</span>
                  </td>
                  <td className="py-3 text-right text-xs text-slate-500">{p.tanggal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}</Halaman>
      )}

      {/* Tugas - Sekarang dengan tombol Nilai */}
      {type === 'tugas' && (
        <div className="space-y-3">
          {tugasDikumpulkan.length === 0 && <Kosong>Belum ada tugas yang diterbitkan.</Kosong>}
          {tugasDikumpulkan.map((t) => (
            <div key={t.id} className="flex items-center gap-4 p-4 rounded-xl border border-slate-100">
              <div className={`w-12 h-12 rounded-xl ${t.warna} flex items-center justify-center font-bold text-lg flex-shrink-0`}>{t.inisial}</div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-800">{t.judul}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                  <span>{t.jumlah} dari {t.total} siswa mengumpulkan</span>
                  <span className="font-bold text-[#6C63FF]">{t.progress}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#6C63FF] to-[#8B83FF]" style={{ width: `${t.progress}%` }}></div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpen('nilai', t)}
                className="px-3 py-1.5 rounded-lg bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center gap-1.5 flex-shrink-0 transition-colors"
              >
                <Edit3 className="w-3 h-3" /> Nilai
              </button>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}
