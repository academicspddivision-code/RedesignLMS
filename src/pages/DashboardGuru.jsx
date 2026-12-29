import React, { useCallback, useEffect, useState } from 'react';
import {
  Users, BookOpen, CheckCircle2, TrendingUp, FileText, ClipboardList, ArrowRight, Award,
  ChevronDown, Video, BarChart3, Plus, Eye, Zap, MapPin, Edit3,
} from 'lucide-react';

import { useApi } from '../lib/useApi';
import { hariLalu } from '../lib/guruApi';
import ApiState from '../components/ApiState';
import InfoTooltip from '../components/InfoTooltip';
import { useToast } from '../components/Toast';
import RingkasanModal, { Kosong, TombolJadwal } from '../components/guru/RingkasanModal';
import TambahKelasModal from '../components/guru/TambahKelasModal';
import DetailKursusModal from '../components/guru/DetailKursusModal';
import AbsenModal from '../components/guru/AbsenModal';
import NilaiModal from '../components/guru/NilaiModal';
import EksporModal from '../components/guru/EksporModal';
import BukaPenuhModal from '../components/guru/BukaPenuhModal';
import Halaman from '../components/Halaman';

const MULAI_PERIODE = { semua: null, harian: 0, mingguan: 6, bulanan: 29 };

function AktivitasBars({ data, maxJam, animated }) {
  const [hover, setHover] = useState(null);
  const langkah = Math.ceil(data.length / 8); // at most eight labels fit under the bars
  return (
    <div className={`flex items-end justify-between h-40 px-2 ${data.length > 12 ? 'gap-0.5' : 'gap-2'}`}>
      {data.map((d, i) => {
        const targetHeight = (d.jam / maxJam) * 100;
        const isHighest = d.jam === maxJam;
        return (
          <div key={i} className="flex-1 min-w-0 flex flex-col items-center gap-2 relative group" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            {hover === i && (
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] font-bold px-2 py-1 rounded-md shadow-lg whitespace-nowrap z-10">{d.jam} Jam</div>
            )}
            <div className="w-full bg-slate-100 rounded-full h-32 relative overflow-hidden flex items-end">
              <div className={`w-full rounded-full transition-all ease-out ${isHighest ? 'bg-gradient-to-t from-[#7C3AED] to-[#A78BFA]' : 'bg-gradient-to-t from-[#C4B5FD] to-[#DDD6FE] group-hover:from-[#A78BFA] group-hover:to-[#C4B5FD]'}`}
                style={{ height: animated ? `${targetHeight}%` : '0%', transitionDuration: `${800 + i * 80}ms`, transitionDelay: `${i * 60}ms` }}></div>
            </div>
            <span className="text-[10px] text-slate-500 font-medium whitespace-nowrap h-4">{i % langkah === 0 ? d.label : ''}</span>
          </div>
        );
      })}
    </div>
  );
}

function DashboardGuruView({ apiData, reload, onNavigate }) {
  const [periodeAktivitas, setPeriodeAktivitas] = useState('bulanan');
  const [filterKelas, setFilterKelas] = useState('semua');
  const [periodePendaftaran, setPeriodePendaftaran] = useState('semua');
  const [chartAnimated, setChartAnimated] = useState(false);
  const [ringkas, setRingkas] = useState(null);   // type of the open "Lihat Semua" modal
  const [sub, setSub] = useState(null);           // { type, data } of the open action modal
  const [toast, notify] = useToast();

  useEffect(() => {
    setChartAnimated(false);
    const t = setTimeout(() => setChartAnimated(true), 50);
    return () => clearTimeout(t);
  }, [periodeAktivitas, filterKelas]);

  const openModal = setRingkas;
  const openSubModal = (type, data = null) => setSub({ type, data });
  const tutupSub = useCallback(() => setSub(null), []);
  // From a summary: attendance and grading open on top of it, everything else replaces it.
  const bukaSub = (type, data) => {
    if (type !== 'absen' && type !== 'nilai') setRingkas(null);
    openSubModal(type, data);
  };

  const {
    stats, jadwalHariIni, kursusSaya, pendaftaranTerbaru, tugasDikumpulkan, dataAktivitasMap, dataKehadiranMap,
  } = apiData;

  const dataAktivitas = dataAktivitasMap[periodeAktivitas];
  const maxJam = Math.max(1, ...dataAktivitas.map((d) => d.jam));
  const totalJam = dataAktivitas.reduce((a, b) => a + b.jam, 0);
  const totalMenit = Math.round(totalJam * 60);
  const jamFormatted = `${Math.floor(totalMenit / 60)}j ${totalMenit % 60}m`;

  const dataKehadiran = dataKehadiranMap[filterKelas] || { hadir: 0, izin: 0, alpha: 0 };
  const jumlahAbsensi = dataKehadiran.hadir + dataKehadiran.izin + dataKehadiran.alpha;
  // max(1, …) keeps the doughnut and percentage at 0 instead of NaN when nothing is recorded yet
  const totalKehadiran = Math.max(1, jumlahAbsensi);
  const persenHadir = Math.round((dataKehadiran.hadir / totalKehadiran) * 100);
  const circumference = 2 * Math.PI * 40;
  const hadirArc = (dataKehadiran.hadir / totalKehadiran) * circumference;
  const izinArc = (dataKehadiran.izin / totalKehadiran) * circumference;
  const alphaArc = (dataKehadiran.alpha / totalKehadiran) * circumference;

  const mulai = MULAI_PERIODE[periodePendaftaran];
  const pendaftaranTampil = mulai === null ? pendaftaranTerbaru : pendaftaranTerbaru.filter((p) => p.tanggalIso >= hariLalu(mulai));

  const mulaiAbsensi = () => {
    if (jadwalHariIni.length === 0) notify('info', 'Tidak ada jadwal mengajar hari ini. Absensi pertemuan lain ada di menu Kursus Saya.');
    else if (jadwalHariIni.length === 1) openSubModal('absen', jadwalHariIni[0]);
    else openModal('jadwal');
  };

  const ringkasan = {
    dataAktivitas, jamFormatted, totalJam, dataKehadiran, dataKehadiranMap,
    maxJam: Math.max(0, ...dataAktivitas.map((d) => d.jam)),
    namaKelas: Object.fromEntries(apiData.kelasFilter.map((k) => [k.id, k.label])),
    jadwalHariIni, kursusSaya, pendaftaranTerbaru, tugasDikumpulkan,
  };

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-5">

      {/* BANNER */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-3xl p-6 md:p-8 shadow-xl shadow-[#6C63FF]/20">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 right-20 w-32 h-32 bg-white/10 rounded-full -mb-10"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <p className="text-white/80 text-sm font-medium mb-1">{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <h1 className="text-2xl md:text-3xl font-bold text-white">Selamat Datang, Fasilitator! 👋</h1>
            <p className="text-white/90 text-sm mt-2 max-w-xl">
              Hari ini ada <span className="font-bold">{stats.pertemuanHariIni} jadwal mengajar</span>, dan <span className="font-bold">{stats.tugasBelumDinilai} tugas</span> menunggu Anda nilai.
            </p>
          </div>
          <button type="button"
            onClick={() => openSubModal('buka-penuh', { page: 'laporan-guru', judul: 'Halaman Laporan Lengkap' })}
            className="flex items-center gap-2 bg-white text-[#6C63FF] px-5 py-3 rounded-xl font-bold text-sm shadow-lg hover:bg-slate-50 hover:shadow-xl transition-all transform hover:-translate-y-0.5 group"
          >
            <FileText className="w-4 h-4" /> Lihat Laporan
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {[
          { label: 'Total Siswa', value: String(stats.totalSiswa), sub: `Di ${stats.totalKursus} kursus`, icon: Users, color: 'bg-blue-50 text-blue-600', tooltip: 'Jumlah total siswa yang Anda ampu di semua kursus.' },
          { label: 'Kursus Diampu', value: String(stats.totalKursus), sub: `${stats.kursusAktif} aktif, ${stats.pertemuanHariIni} pertemuan hari ini`, icon: BookOpen, color: 'bg-indigo-50 text-[#6C63FF]', tooltip: 'Kursus yang sedang Anda kelola saat ini.' },
          { label: 'Kehadiran Hari Ini', value: `${stats.kehadiranHariIni}%`, sub: `Dari ${stats.absenHariIni} absensi`, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600', tooltip: 'Persentase kehadiran siswa hari ini.' },
          { label: 'Tugas Perlu Dinilai', value: String(stats.tugasBelumDinilai), sub: 'Menunggu review', icon: ClipboardList, color: 'bg-orange-50 text-orange-600', tooltip: 'Tugas siswa yang belum Anda nilai.' },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="group bg-white rounded-2xl p-5 border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-xl hover:shadow-[#6C63FF]/5 transition-all duration-300 relative">
              <div className="absolute top-3 right-3"><InfoTooltip text={stat.tooltip} /></div>
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center transition-transform group-hover:scale-110`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
              <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{stat.label}</p>
              <h3 className="text-3xl font-bold text-slate-800 mt-1">{stat.value}</h3>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-3 h-3 text-emerald-500" />
                <p className="text-xs text-slate-500">{stat.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* BARIS 1: Jadwal + Kursus */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* JADWAL */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Jadwal Mengajar Hari Ini</h3>
                <p className="text-xs text-slate-400 mt-0.5">{jadwalHariIni.length} sesi kursus terjadwal</p>
              </div>
              <InfoTooltip text="Sesi mengajar Anda hari ini. Tekan Absen untuk mengisi kehadiran siswa." />
            </div>
            <button type="button" onClick={() => openModal('jadwal')} className="text-xs font-semibold text-[#6C63FF] hover:text-[#5a52d5] flex items-center gap-1 group">
              Lihat Semua <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
          <div className="space-y-2.5">
            {jadwalHariIni.length === 0 && <Kosong>Tidak ada jadwal mengajar hari ini.</Kosong>}
            {jadwalHariIni.map((jadwal) => (
              <div key={jadwal.id} className={`flex flex-wrap sm:flex-nowrap items-center gap-4 p-3.5 rounded-xl transition-all ${jadwal.active ? 'bg-gradient-to-r from-[#8B5CF6] to-[#A78BFA] text-white shadow-md shadow-purple-200' : 'bg-slate-50 hover:bg-slate-100'}`}>
                <div className={`flex-shrink-0 text-center w-14 ${jadwal.active ? 'text-white' : 'text-slate-700'}`}>
                  <p className="text-sm font-bold leading-none">{jadwal.waktu}</p>
                  <p className={`text-[10px] mt-0.5 ${jadwal.active ? 'text-white/70' : 'text-slate-400'}`}>WIB</p>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className={`font-semibold text-sm truncate ${jadwal.active ? 'text-white' : 'text-slate-800'}`}>{jadwal.judul}</h4>
                  <div className={`flex items-center gap-2 mt-0.5 ${jadwal.active ? 'text-white/80' : 'text-slate-400'}`}>
                    {jadwal.tipe === 'Offline' ? <MapPin className="w-3 h-3" /> : <Video className="w-3 h-3" />}
                    <p className="text-[11px] truncate">{jadwal.tipe} • {jadwal.lokasi}</p>
                  </div>
                </div>
                <div className="flex-shrink-0 text-right">
                  <p className={`text-[11px] font-semibold ${jadwal.active ? 'text-white' : 'text-slate-600'}`}>{jadwal.kelas}</p>
                  <p className={`text-[10px] ${jadwal.active ? 'text-white/70' : 'text-slate-400'}`}>{jadwal.siswa} Siswa</p>
                </div>
                <TombolJadwal small aktif={jadwal.active} jadwal={jadwal} onAbsen={() => openSubModal('absen', jadwal)} />
              </div>
            ))}
          </div>
          <button type="button"
            onClick={() => openSubModal('tambah-kelas')}
            className="w-full mt-5 py-2.5 rounded-xl border border-dashed border-slate-200 text-slate-500 text-xs font-semibold hover:border-[#6C63FF]/40 hover:text-[#6C63FF] hover:bg-[#6C63FF]/5 transition-all flex items-center justify-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Kelas Baru
          </button>
        </div>

        {/* KURSUS SAYA */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Kursus Saya</h3>
                <p className="text-xs text-slate-400 mt-0.5">{kursusSaya.length < stats.totalKursus ? `${kursusSaya.length} dari ${stats.totalKursus} kursus` : `${kursusSaya.length} kursus`}</p>
              </div>
              <InfoTooltip text="Klik salah satu kursus untuk melihat detail silabus dan peserta." />
            </div>
            <button type="button" onClick={() => openModal('kursus')} className="text-xs font-semibold text-[#6C63FF] hover:text-[#5a52d5] flex items-center gap-1 group">
              Semua <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {kursusSaya.length === 0 && <Kosong>Belum ada kursus. Tambahkan kelas pertama Anda.</Kosong>}
            {kursusSaya.map((kursus) => (
              <button
                type="button"
                key={kursus.id}
                onClick={() => openSubModal('detail-kursus', kursus)}
                className="w-full text-left flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-all group"
              >
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${kursus.warna} flex items-center justify-center flex-shrink-0 shadow-sm`}>
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-semibold text-slate-800 leading-snug line-clamp-2 group-hover:text-[#6C63FF] transition-colors">{kursus.judul}</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">{kursus.kategori} • {kursus.siswa} siswa</p>
                </div>
                <div className="flex-shrink-0 flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${kursus.status === 'Aktif' ? 'text-emerald-600 bg-emerald-50' : 'text-red-600 bg-red-50'}`}>{kursus.status}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#6C63FF] transition-colors" />
                </div>
              </button>
            ))}
          </div>
          <button type="button"
            onClick={() => openSubModal('tambah-kelas')}
            className="w-full mt-4 py-2.5 rounded-xl border border-dashed border-slate-200 text-slate-500 text-xs font-semibold hover:border-emerald-300 hover:text-emerald-600 hover:bg-emerald-50/50 transition-all flex items-center justify-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Kursus Manual
          </button>
        </div>
      </div>

      {/* BARIS 2: Aktivitas + Kehadiran */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* AKTIVITAS */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Aktivitas Mengajar</h3>
                <p className="text-xs text-slate-400 mt-0.5">Waktu mengajar Anda</p>
              </div>
              <InfoTooltip text="Total waktu Anda mengajar dalam periode yang dipilih." />
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <select
                  aria-label="Periode aktivitas"
                  value={periodeAktivitas}
                  onChange={(e) => setPeriodeAktivitas(e.target.value)}
                  className="appearance-none text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 pr-7 rounded-lg outline-none cursor-pointer border border-transparent focus:border-[#6C63FF]/30"
                >
                  <option value="harian">Harian</option>
                  <option value="mingguan">Mingguan</option>
                  <option value="bulanan">Bulanan</option>
                </select>
                <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
              <button type="button" aria-label="Detail aktivitas mengajar" onClick={() => openModal('aktivitas')} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-[#6C63FF] transition-colors">
                <BarChart3 className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="text-center mb-6">
            <h2 className="text-3xl font-bold text-slate-800">{jamFormatted}</h2>
            <p className="text-xs text-slate-400 mt-1">Total waktu mengajar ({periodeAktivitas})</p>
          </div>
          <AktivitasBars data={dataAktivitas} maxJam={maxJam} animated={chartAnimated} />
          <button type="button"
            onClick={() => openModal('aktivitas')}
            className="w-full mt-5 py-2.5 rounded-xl border border-dashed border-slate-200 text-slate-500 text-xs font-semibold hover:border-[#6C63FF]/40 hover:text-[#6C63FF] hover:bg-[#6C63FF]/5 transition-all flex items-center justify-center gap-2"
          >
            <Eye className="w-3.5 h-3.5" /> Lihat Detail Lengkap
          </button>
        </div>

        {/* KEHADIRAN */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Kehadiran</h3>
                <p className="text-xs text-slate-400 mt-0.5">Kehadiran siswa</p>
              </div>
              <InfoTooltip text="Rekap kehadiran siswa per kelas yang dipilih." />
            </div>
            <div className="relative">
              <select aria-label="Pilih kelas" value={filterKelas} onChange={(e) => setFilterKelas(e.target.value)} className="appearance-none text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 pr-7 rounded-lg outline-none cursor-pointer border border-transparent focus:border-[#6C63FF]/30">
                <option value="semua">Semua Kelas</option>
                {apiData.kelasFilter.map((k) => (
                  <option key={k.id} value={k.id}>{k.label}</option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
          <div className="flex items-center justify-center py-4">
            <div className="relative w-44 h-44">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#F1F5F9" strokeWidth="14" />
                <circle cx="50" cy="50" r="40" fill="none" stroke="#3B82F6" strokeWidth="14" strokeDasharray={`${chartAnimated ? hadirArc : 0} ${circumference}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(0.4, 0, 0.2, 1)' }} />
                <circle cx="50" cy="50" r="40" fill="none" stroke="#FBBF24" strokeWidth="14" strokeDasharray={`${chartAnimated ? izinArc : 0} ${circumference}`} strokeDashoffset={`-${hadirArc}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(0.4, 0, 0.2, 1) 0.3s' }} />
                <circle cx="50" cy="50" r="40" fill="none" stroke="#EF4444" strokeWidth="14" strokeDasharray={`${chartAnimated ? alphaArc : 0} ${circumference}`} strokeDashoffset={`-${hadirArc + izinArc}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(0.4, 0, 0.2, 1) 0.6s' }} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-[10px] text-slate-400 font-medium">Total Hadir</p>
                <p className="text-2xl font-bold text-slate-800">{persenHadir}%</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{dataKehadiran.hadir}/{jumlahAbsensi}</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-2">
            <button type="button" onClick={() => openModal('kehadiran')} className="bg-blue-500 hover:bg-blue-600 text-white rounded-lg py-2 px-2 text-center transition-colors"><p className="text-[10px] font-medium opacity-90">Hadir</p><p className="text-sm font-bold">{dataKehadiran.hadir}</p></button>
            <button type="button" onClick={() => openModal('kehadiran')} className="bg-yellow-400 hover:bg-yellow-500 text-white rounded-lg py-2 px-2 text-center transition-colors"><p className="text-[10px] font-medium opacity-90">Izin</p><p className="text-sm font-bold">{dataKehadiran.izin}</p></button>
            <button type="button" onClick={() => openModal('kehadiran')} className="bg-red-500 hover:bg-red-600 text-white rounded-lg py-2 px-2 text-center transition-colors"><p className="text-[10px] font-medium opacity-90">Alpha</p><p className="text-sm font-bold">{dataKehadiran.alpha}</p></button>
          </div>
        </div>
      </div>

      {/* BARIS 3: Pendaftaran + Tugas */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* PENDAFTARAN */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Pendaftaran Terbaru</h3>
                <p className="text-xs text-slate-400 mt-0.5">Siswa baru mendaftar kursus Anda</p>
              </div>
              <InfoTooltip text="Siswa yang baru mendaftar di kursus Anda." />
            </div>
            <div className="relative">
              <select aria-label="Periode pendaftaran" value={periodePendaftaran} onChange={(e) => setPeriodePendaftaran(e.target.value)} className="appearance-none text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 pr-7 rounded-lg outline-none cursor-pointer border border-transparent focus:border-[#6C63FF]/30">
                <option value="semua">Semua</option>
                <option value="harian">Hari ini</option>
                <option value="mingguan">7 hari terakhir</option>
                <option value="bulanan">30 hari terakhir</option>
              </select>
              <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
          <Halaman rows={pendaftaranTampil} awal={mulai}>{(tampil) => (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="text-left py-2.5 font-semibold text-slate-400 uppercase text-[10px] tracking-wider">Kursus</th>
                    <th className="text-left py-2.5 font-semibold text-slate-400 uppercase text-[10px] tracking-wider">Siswa</th>
                    <th className="text-right py-2.5 font-semibold text-slate-400 uppercase text-[10px] tracking-wider">Tanggal</th>
                  </tr>
                </thead>
                <tbody>
                  {pendaftaranTampil.length === 0 && (
                    <tr><td colSpan={3}><Kosong>Tidak ada pendaftaran pada periode ini.</Kosong></td></tr>
                  )}
                  {tampil.map((item) => (
                    <tr key={item.id} onClick={() => openModal('pendaftaran')} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors cursor-pointer">
                      <td className="py-3 pr-4"><p className="text-xs font-medium text-slate-700 line-clamp-2 leading-snug">{item.kursus}</p></td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">{item.avatar}</div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-700 truncate">{item.nama}</p>
                            <p className="text-[10px] text-slate-400 truncate">{item.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 text-right text-xs text-slate-500 whitespace-nowrap">{item.tanggal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}</Halaman>
        </div>

        {/* TUGAS */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Tugas Dikumpulkan</h3>
                <p className="text-xs text-slate-400 mt-0.5">Perlu Anda nilai</p>
              </div>
              <InfoTooltip text="Klik tombol Nilai untuk memberikan penilaian tugas siswa." />
            </div>
            <button type="button" onClick={() => openModal('tugas')} className="text-xs font-semibold text-[#6C63FF] hover:text-[#5a52d5] flex items-center gap-1 group">
              Semua <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
          <div className="space-y-2.5">
            {tugasDikumpulkan.length === 0 && <Kosong>Belum ada tugas yang diterbitkan.</Kosong>}
            {tugasDikumpulkan.map((tugas) => (
              <div key={tugas.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-all">
                <div className={`w-10 h-10 rounded-lg ${tugas.warna} flex items-center justify-center font-bold text-sm flex-shrink-0`}>{tugas.inisial}</div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-semibold text-slate-800 truncate">{tugas.judul}</h4>
                  <div className="flex items-center justify-between gap-2 mt-1.5">
                    <div className="flex items-center gap-1">
                      <ClipboardList className="w-3 h-3 text-slate-400" />
                      <p className="text-[10px] text-slate-400">{tugas.jumlah}/{tugas.total} Dikumpulkan</p>
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">{tugas.progress}%</span>
                  </div>
                  <div className="w-full h-1 bg-slate-200 rounded-full mt-1.5 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-full transition-all duration-1000" style={{ width: chartAnimated ? `${tugas.progress}%` : '0%' }}></div>
                  </div>
                </div>
                <button type="button"
                  onClick={() => openSubModal('nilai', tugas)}
                  className="flex-shrink-0 px-2.5 py-1.5 rounded-lg bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-[10px] font-bold flex items-center gap-1 transition-colors"
                >
                  <Edit3 className="w-3 h-3" /> Nilai
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-5 h-5 text-yellow-500" />
          <h3 className="font-bold text-slate-800">Aksi Cepat</h3>
          <span className="text-xs text-slate-400 ml-1">— pintasan favorit Anda</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Mulai Absensi', desc: 'Buka form absensi kelas hari ini', icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100', action: mulaiAbsensi },
            { label: 'Nilai Tugas', desc: 'Review tugas siswa yang masuk', icon: ClipboardList, color: 'bg-blue-50 text-blue-600 hover:bg-blue-100', action: () => openModal('tugas') },
            { label: 'Tambah Kelas', desc: 'Buat kelas baru secara manual', icon: Plus, color: 'bg-orange-50 text-orange-600 hover:bg-orange-100', action: () => openSubModal('tambah-kelas') },
            { label: 'Lihat E-Raport', desc: 'Generate raport per siswa', icon: Award, color: 'bg-indigo-50 text-[#6C63FF] hover:bg-indigo-100', action: () => openSubModal('buka-penuh', { page: 'e-raport-guru', judul: 'E-Raport' }) },
          ].map((action, idx) => {
            const Icon = action.icon;
            return (
              <button type="button"
                key={idx}
                onClick={action.action}
                title={action.desc}
                className={`group flex flex-col items-start gap-2 p-4 rounded-xl transition-all border border-transparent text-left ${action.color}`}
              >
                <Icon className="w-6 h-6 transition-transform group-hover:scale-110" />
                <div>
                  <span className="text-xs font-bold block">{action.label}</span>
                  <span className="text-[10px] opacity-70 block mt-0.5 leading-snug">{action.desc}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* MODALS: each one keeps its own form state, so typing never re-renders this page */}
      {ringkas && <RingkasanModal type={ringkas} ringkasan={ringkasan} onOpen={bukaSub} onClose={() => setRingkas(null)} />}
      {sub?.type === 'tambah-kelas' && <TambahKelasModal onClose={tutupSub} onSaved={reload} notify={notify} />}
      {sub?.type === 'detail-kursus' && <DetailKursusModal kursus={sub.data} onClose={tutupSub} onNavigate={onNavigate} onChanged={reload} notify={notify} />}
      {sub?.type === 'absen' && <AbsenModal jadwal={sub.data} onClose={tutupSub} onSaved={reload} notify={notify} />}
      {sub?.type === 'nilai' && <NilaiModal tugas={sub.data} onClose={tutupSub} onChanged={reload} notify={notify} />}
      {sub?.type === 'ekspor' && <EksporModal bagian={sub.data} onClose={tutupSub} notify={notify} />}
      {sub?.type === 'buka-penuh' && <BukaPenuhModal {...sub.data} onNavigate={onNavigate} onClose={tutupSub} />}
      {toast}
    </div>
  );
}

// Loads /mentor/dashboard (Laravel API) and hands it to the page as `apiData`.
export default function DashboardGuru(props) {
  const { data, loading, error, reload } = useApi('/mentor/dashboard');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <DashboardGuruView {...props} apiData={data} reload={reload} />;
}
