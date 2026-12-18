import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Activity, 
  Award, 
  CalendarCheck, 
  Clock, 
  TrendingUp, 
  UserCheck,
  Info,
  ChevronRight
} from 'lucide-react';

// IMPORT GAMBAR ASET ANDA DI SINI
// Pastikan path foldernya sesuai. Jika gambar ada di folder src/assets/, gunakan path '../assets/...'
import bannerImg from '../bener 2 dashboard adminsekolah.png';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';

export default function DashboardSekolah({ onNavigate }) {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) => date.toLocaleTimeString('id-ID', { hour12: false });
  const formatDate = (date) => date.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  // Data dari GET /api/v1/sekolah/dashboard (peserta, absensi & nilai sekolah ini)
  const { data, loading, error, reload } = useApi('/sekolah/dashboard');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;

  const dummyKPI = data.kpi;
  const dummyTopPeserta = data.topPeserta;

  return (
    <div className="w-full pb-10 animate-in fade-in duration-300 font-sans">
      
      {/* KELOMPOK HEADER: Banner & Widget Waktu */}
      <div className="flex flex-col lg:flex-row gap-6 mb-8">
        
        {/* Banner Utama */}
        <div className="flex-1 bg-gradient-to-r from-[#7B61FF] to-[#937BFF] rounded-3xl p-8 text-white relative overflow-hidden shadow-md flex items-center">
          <div className="absolute -right-10 -top-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
          
          <div className="relative z-10 w-full md:w-3/5">
            <h1 className="text-3xl md:text-4xl font-bold mb-2 flex items-center gap-2">
              Halo, Selamat Datang! 🤩
            </h1>
            <p className="text-white/90 text-sm leading-relaxed mb-6">
              Anda masuk sebagai, <strong className="text-white">Admin Sekolah{data.sekolah ? ` ${data.sekolah}` : ''}.</strong><br/>
              Anda bisa memantau peserta, nilai, absensi, dan catatan mentor untuk sekolah Anda.
            </p>
            <button 
              onClick={() => window.open(`https://wa.me/6288222232698?text=${encodeURIComponent('Halo, saya PIC sekolah dan butuh bantuan terkait LMS.')}`, '_blank', 'noopener')}
              className="bg-white text-[#7B61FF] px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 transition-colors"
            >
              Pusat Bantuan
            </button>
          </div>

          {/* Menampilkan Gambar Aset Anda */}
          <div className="hidden md:block absolute right-0 bottom-0 w-2/5 h-full">
            <img 
              src={bannerImg} 
              alt="Ilustrasi Dashboard Admin Sekolah" 
              className="w-full h-full object-cover object-left-bottom opacity-90"
              onError={(e) => {
                // Fallback jika gambar gagal dimuat
                e.target.style.display = 'none';
              }}
            />
          </div>
        </div>

        {/* Widget Waktu Saat Ini */}
        <div className="w-full lg:w-[30%] bg-gradient-to-br from-[#38BDF8] to-[#0284C7] rounded-3xl p-8 text-white relative overflow-hidden shadow-md flex flex-col justify-center items-center text-center">
           <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20 mix-blend-overlay"></div>
           <Clock className="w-8 h-8 text-white/80 mb-3 relative z-10" />
           <p className="text-white/80 text-sm font-medium mb-1 relative z-10">Waktu Saat Ini</p>
           <h2 className="text-4xl md:text-5xl font-bold tracking-wider relative z-10 font-mono drop-shadow-md">
             {formatTime(currentTime)}
           </h2>
           <p className="text-white/90 text-xs mt-2 relative z-10">
             {formatDate(currentTime)}
           </p>
        </div>
      </div>

      {/* SECTION: Ringkasan Sekolah (KPI) */}
      <h3 className="text-lg font-bold text-slate-800 mb-4">Ringkasan Sekolah</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        
        {/* Card KPI 1 */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col relative">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-[#7B61FF]">
              <Users className="w-5 h-5" />
            </div>
            {/* Tooltip Informasi */}
            <div className="relative group cursor-pointer">
              <Info className="w-4 h-4 text-slate-400 hover:text-[#7B61FF]" />
              <div className="absolute bottom-full right-0 mb-2 w-48 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none shadow-xl">
                Jumlah keseluruhan siswa yang terdaftar di sistem untuk sekolah Anda.
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-3xl font-bold text-slate-800 mb-1">{dummyKPI.totalPeserta}</h4>
            <p className="text-sm font-bold text-slate-600">Total Peserta</p>
            <p className="text-[10px] text-slate-400 mt-1">Semua peserta terdaftar</p>
          </div>
        </div>

        {/* Card KPI 2 */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col relative">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="relative group cursor-pointer">
              <Info className="w-4 h-4 text-slate-400 hover:text-emerald-500" />
              <div className="absolute bottom-full right-0 mb-2 w-48 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none shadow-xl">
                Jumlah siswa yang melakukan login, absensi, atau pengerjaan tugas dalam 30 hari terakhir.
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-3xl font-bold text-slate-800 mb-1">{dummyKPI.pesertaAktif}</h4>
            <p className="text-sm font-bold text-slate-600">Peserta Aktif <span className="font-normal text-slate-400">(30 Hari)</span></p>
            <p className="text-[10px] text-slate-400 mt-1">Aktif via absensi / interaksi</p>
          </div>
        </div>

        {/* Card KPI 3 */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col relative">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-[#FCA341]">
              <Award className="w-5 h-5" />
            </div>
            <div className="relative group cursor-pointer">
              <Info className="w-4 h-4 text-slate-400 hover:text-[#FCA341]" />
              <div className="absolute bottom-full right-0 mb-2 w-48 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none shadow-xl">
                Akumulasi rata-rata nilai dari seluruh tugas dan kuis yang dikerjakan peserta.
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-3xl font-bold text-slate-800 mb-1">{dummyKPI.rataNilai}</h4>
            <p className="text-sm font-bold text-slate-600">Rata-rata Nilai <span className="font-normal text-slate-400">(30 Hari)</span></p>
            <p className="text-[10px] text-slate-400 mt-1">Avg. total score</p>
          </div>
        </div>

        {/* Card KPI 4 */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col relative">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 flex items-center justify-center text-cyan-500">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <div className="relative group cursor-pointer">
              <Info className="w-4 h-4 text-slate-400 hover:text-cyan-500" />
              <div className="absolute bottom-full right-0 mb-2 w-48 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none shadow-xl">
                Persentase rata-rata kehadiran siswa pada sesi kelas yang diselenggarakan dalam 14 hari terakhir.
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-3xl font-bold text-slate-800 mb-1">{dummyKPI.kehadiran}%</h4>
            <p className="text-sm font-bold text-slate-600">Kehadiran <span className="font-normal text-slate-400">(14 Hari)</span></p>
            <p className="text-[10px] text-slate-400 mt-1">Persentase hadir peserta</p>
          </div>
        </div>
      </div>

      {/* SECTION: Infografis (Charts) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        
        {/* Chart Nilai (nilaiTrend) */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="font-bold text-slate-800">Infografis Nilai</h4>
              <p className="text-xs text-slate-400">Rata-rata nilai peserta per bulan (6 bulan terakhir).</p>
            </div>
            <span className="bg-emerald-50 text-emerald-500 text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider">Nilai</span>
          </div>
          
          <div className="flex-1 bg-slate-50 border border-slate-100 rounded-xl p-4 flex items-end justify-around h-[220px] gap-2 pt-6">
             <TrendBars rows={(data.nilaiTrend || []).map((r) => ({ label: r.bulan, value: r.nilai }))} color="emerald" empty="Belum ada nilai dari mentor dalam 6 bulan terakhir." />
          </div>
        </div>

        {/* Chart Absensi (trend) */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="font-bold text-slate-800">Infografis Absensi</h4>
              <p className="text-xs text-slate-400">Tingkat kehadiran peserta per bulan (6 bulan terakhir).</p>
            </div>
            <span className="bg-cyan-50 text-cyan-500 text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider">Absensi</span>
          </div>
          
          <div className="flex-1 bg-slate-50 border border-slate-100 rounded-xl p-4 flex items-end justify-around h-[220px] gap-2 pt-6">
             <TrendBars rows={(data.trend || []).map((r) => ({ label: r.bulan, value: r.kehadiran }))} color="cyan" suffix="%" empty="Belum ada data absensi dalam 6 bulan terakhir." />
          </div>
        </div>
      </div>

      {/* SECTION Bawah: Catatan Mentor & Top Peserta */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Catatan Mentor Terbaru */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="font-bold text-slate-800 flex items-center gap-2">
                Catatan Mentor Terbaru
                <div className="relative group cursor-pointer inline-block">
                  <Info className="w-3.5 h-3.5 text-slate-400" />
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none text-center">
                    Rangkuman laporan dari mentor setelah kelas selesai dilaksanakan.
                  </div>
                </div>
              </h4>
              <p className="text-xs text-slate-400">Klik kartu untuk melihat detail catatan.</p>
            </div>
            <span className="bg-orange-50 text-[#FCA341] text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider">Catatan</span>
          </div>

          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
            {(data.catatanMentor || []).length === 0 && (
              <p className="py-8 text-center text-xs text-slate-400">Belum ada catatan mentor untuk kursus sekolah ini.</p>
            )}
            {(data.catatanMentor || []).map((n) => (
              <div 
                key={n.id} 
                onClick={() => onNavigate?.('laporan-mentor')}
                className="p-4 rounded-xl border border-slate-100 hover:border-[#7B61FF]/30 hover:shadow-md cursor-pointer transition-all bg-slate-50/50"
              >
                <div className="flex justify-between items-start gap-3 mb-1">
                  <h5 className="font-bold text-sm text-slate-800">{n.judul}</h5>
                  <span className="text-[10px] text-slate-400 shrink-0">{n.tanggal}</span>
                </div>
                <p className="text-[11px] text-slate-400 mb-2">{n.kursus}</p>
                {n.ringkasan && <p className="text-xs text-slate-500 mb-3 leading-relaxed">{n.ringkasan}</p>}
                {n.materi && (
                  <span className="inline-block bg-indigo-50 text-[#7B61FF] text-[9px] font-bold px-2 py-1 rounded uppercase">
                    Materi: {n.materi}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Peserta Paling Aktif */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="font-bold text-slate-800">Peserta Paling Aktif</h4>
              <p className="text-xs text-slate-400">Berdasarkan absensi (30 hari).</p>
            </div>
            <span className="bg-indigo-50 text-[#7B61FF] text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider">Top</span>
          </div>

          <div className="flex-1 flex flex-col gap-3">
            {dummyTopPeserta.map((peserta, idx) => (
              <div key={peserta.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#7B61FF] to-[#8B83FF] flex items-center justify-center text-white text-xs font-bold shadow-sm">
                  {idx + 1}
                </div>
                <div className="flex-1">
                  <h5 className="text-xs font-bold text-slate-800">{peserta.nama}</h5>
                  <p className="text-[10px] text-slate-500">{peserta.absensi}% Kehadiran</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-emerald-500 bg-emerald-50 px-2 py-1 rounded">
                    Nilai: {peserta.nilai}
                  </span>
                </div>
              </div>
            ))}
          </div>
          
          <button 
            onClick={() => {
              if(onNavigate) {
                onNavigate('daftar-peserta');
              } else {
                alert('Fungsi navigasi belum tersedia');
              }
            }}
            className="w-full mt-4 bg-[#7B61FF]/10 text-[#7B61FF] hover:bg-[#7B61FF] hover:text-white py-2.5 rounded-xl text-sm font-bold transition-colors"
          >
            Lihat Semua Peserta
          </button>
        </div>

      </div>

    </div>
  );
}

// Simple monthly bar chart (values 0-100) with an empty state.
function TrendBars({ rows, color, suffix = '', empty }) {
  if (!rows.length) {
    return <p className="w-full self-center text-center text-xs text-slate-400">{empty}</p>;
  }
  const bar = color === 'cyan' ? 'bg-cyan-200 hover:bg-cyan-400' : 'bg-emerald-200 hover:bg-emerald-400';
  const text = color === 'cyan' ? 'text-cyan-700' : 'text-emerald-700';
  return rows.map((r) => (
    <div key={r.label} className="w-full h-full flex flex-col justify-end items-center gap-1">
      <div className={`w-full ${bar} rounded-t-md relative group transition-colors`} style={{ height: `${Math.max(2, Math.min(100, r.value))}%` }}>
        <div className={`absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold ${text}`}>{r.value}{suffix}</div>
      </div>
      <span className="text-[10px] text-slate-400">{r.label}</span>
    </div>
  ));
}
