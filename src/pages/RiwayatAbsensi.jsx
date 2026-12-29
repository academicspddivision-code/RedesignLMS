import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Users, Info } from 'lucide-react';

import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';
import Halaman from '../components/Halaman';
function RiwayatAbsensiView({ apiData, reload }) {
  // --- STATE UNTUK KALENDER ---
  // Menyimpan referensi bulan yang sedang ditampilkan
  // Mulai dari bulan absensi terakhir (atau bulan ini bila belum ada absensi)
  const [currentMonthDate, setCurrentMonthDate] = useState(() => {
    const d = apiData.latest ? new Date(apiData.latest) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // State untuk tanggal yang diklik/dipilih
  const [selectedDate, setSelectedDate] = useState(null);

  // --- DATA ABSENSI (tabel attendances), dari GET /api/v1/peserta/absensi ---
  // Format: { 'YYYY-MM-DD': { status, label, desc, dotColor } }
  const attendanceData = apiData.attendance;

  // --- FUNGSI NAVIGASI & KALENDER ---
  const handlePrevMonth = () => {
    setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() - 1, 1));
    setSelectedDate(null);
  };

  const handleNextMonth = () => {
    setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() + 1, 1));
    setSelectedDate(null);
  };

  const getDaysInMonth = (year, month) => {
    const date = new Date(year, month, 1);
    const days = [];
    
    // Dapatkan hari pertama dalam minggu (0 = Minggu, 1 = Senin, dst)
    const startDay = date.getDay();
    
    // Tambahkan slot kosong untuk hari sebelum tanggal 1
    for (let i = 0; i < startDay; i++) {
      days.push(null);
    }
    
    // Tambahkan semua tanggal dalam bulan tersebut
    while (date.getMonth() === month) {
      days.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return days;
  };

  const currentYear = currentMonthDate.getFullYear();
  const currentMonthIdx = currentMonthDate.getMonth();
  
  const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const dayHeaders = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']; // Sesuai dengan gambar referensi

  const daysGrid = getDaysInMonth(currentYear, currentMonthIdx);
  const headerMonthYear = `${monthNames[currentMonthIdx]} ${currentYear}`;

  // Fungsi utilitas untuk format tanggal YYYY-MM-DD
  const formatDateKey = (dateObj) => {
    if (!dateObj) return null;
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  return (
    <div className="w-full min-h-screen bg-white pb-20">
      <div className="w-full px-6 sm:px-10 lg:px-12 font-sans pt-8">
        
        {/* --- HEADER & PENCARIAN --- */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Riwayat Absensi</h1>
            <p className="text-slate-500 font-medium">Pantau kehadiran siswa secara berkala</p>
          </div>
          <div className="relative w-full md:w-64">
            <input
              type="text"
              placeholder="Search here..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-[#FCA341] transition-colors"
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>
        </div>

        <div className="space-y-8">
          
          {/* --- BANNER ORANYE --- */}
          <div className="bg-[#FCA341] rounded-[2rem] p-8 md:p-12 relative overflow-hidden flex items-center shadow-md">
            <h2 className="text-3xl md:text-5xl font-bold text-white z-10">Absensi Siswa</h2>
            <div className="absolute right-10 top-1/2 -translate-y-1/2 w-32 h-32 bg-white rounded-2xl shadow-lg rotate-12 hidden md:block z-0">
              <div className="w-full h-8 bg-red-500 rounded-t-2xl flex justify-around px-4 pt-2 border-b-4 border-red-600">
                <div className="w-2 h-6 bg-slate-300 rounded-full -mt-4 shadow-inner"></div>
                <div className="w-2 h-6 bg-slate-300 rounded-full -mt-4 shadow-inner"></div>
                <div className="w-2 h-6 bg-slate-300 rounded-full -mt-4 shadow-inner"></div>
                <div className="w-2 h-6 bg-slate-300 rounded-full -mt-4 shadow-inner"></div>
              </div>
              <div className="grid grid-cols-4 gap-2 p-3 mt-1">
                {[...Array(12)].map((_, i) => (
                  <div key={i} className="w-4 h-4 rounded-sm bg-slate-200"></div>
                ))}
                <div className="w-4 h-4 rounded-sm bg-red-400"></div>
              </div>
            </div>
          </div>

          {/* --- DIPINDAHKAN KE ATAS: INFORMASI KELAS --- */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-shadow hover:shadow-md">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-xl font-bold text-slate-800">Rekap Kehadiran Saya</h3>
                <span className="bg-blue-50 text-blue-600 font-bold text-xs px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
                  <Users className="w-3.5 h-3.5" /> {apiData.summary.total} sesi
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 font-medium">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                  <span>Hadir: {apiData.summary.hadir}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
                  <span>Izin: {apiData.summary.izin}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                  <span>Sakit: {apiData.summary.sakit}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-red-500"></div>
                  <span>Tanpa Keterangan: {apiData.summary.alfa}</span>
                </div>
              </div>
            </div>
            <button type="button" onClick={reload} className="text-sm font-bold text-[#7B61FF] bg-purple-50 px-5 py-2.5 rounded-full hover:bg-purple-100 transition-colors">
              Muat Ulang
            </button>
          </div>

          {/* --- KONTEN UTAMA: KALENDER BULANAN & KARTU REKAP --- */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* KIRI: KALENDER FULL GRID */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Header Kalender & Navigasi Per Bulan */}
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-slate-800">Riwayat Kehadiran</h3>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 bg-[#FCA341] text-white rounded-full px-4 py-1.5 shadow-sm">
                    <ChevronLeft
                      className="w-5 h-5 cursor-pointer hover:scale-125 transition-transform"
                      onClick={handlePrevMonth}
                      title="Bulan Sebelumnya"
                    />
                    <span className="text-sm font-bold min-w-[100px] text-center">{headerMonthYear}</span>
                    <ChevronRight
                      className="w-5 h-5 cursor-pointer hover:scale-125 transition-transform"
                      onClick={handleNextMonth}
                      title="Bulan Berikutnya"
                    />
                  </div>
                </div>
              </div>

              {/* Grid Kalender */}
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                {/* Header Hari (Su, Mo, Tu...) */}
                <div className="grid grid-cols-7 gap-2 mb-4">
                  {dayHeaders.map((day, idx) => (
                    <div key={idx} className="text-center text-sm font-bold text-slate-400">
                      {day}
                    </div>
                  ))}
                </div>
                
                {/* Tanggal Grid */}
                <div className="grid grid-cols-7 gap-y-4 gap-x-2">
                  {daysGrid.map((dateObj, index) => {
                    if (!dateObj) {
                      return <div key={`empty-${index}`} className="h-10"></div>; // Slot kosong
                    }
                    
                    const dateKey = formatDateKey(dateObj);
                    const record = attendanceData[dateKey];
                    const isSelected = selectedDate === dateKey;
                    
                    // Gaya dasar untuk angka tanggal
                    let containerClass = "relative w-10 h-10 mx-auto rounded-full flex flex-col items-center justify-center cursor-pointer transition-all duration-200";
                    let textClass = "text-sm font-medium text-slate-700";
                    
                    // Jika tanggal dipilih, beri warna ungu seperti di gambar referensi
                    if (isSelected) {
                      containerClass += " bg-[#7B61FF] shadow-md shadow-purple-500/30 scale-110";
                      textClass = "text-sm font-bold text-white";
                    } else {
                      containerClass += " hover:bg-slate-100";
                    }

                    return (
                      <div 
                        key={index} 
                        className="flex flex-col items-center"
                        onClick={() => setSelectedDate(dateKey)}
                      >
                        <div className={containerClass}>
                          <span className={textClass}>{dateObj.getDate()}</span>
                          {/* Titik indikator di bawah tanggal jika ada data */}
                          {record && !isSelected && (
                             <div className={`absolute bottom-1 w-1.5 h-1.5 rounded-full ${record.dotColor}`}></div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* INTERAKSI: Pop-up Detail Riwayat di Bawah Kalender */}
              {selectedDate && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 animate-in fade-in slide-in-from-top-4 duration-300">
                  <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-slate-400 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-bold text-slate-700 mb-1">
                        Detail Tanggal: {selectedDate}
                      </h4>
                      {attendanceData[selectedDate] ? (
                        <div>
                           <div className="flex items-center gap-2 mb-1">
                             <span className="text-slate-600 text-sm">Status:</span>
                             <span className={`text-xs font-bold px-2 py-0.5 rounded text-white ${attendanceData[selectedDate].dotColor}`}>
                               {attendanceData[selectedDate].label}
                             </span>
                           </div>
                           <p className="text-sm text-slate-500">
                             <span className="whitespace-pre-line">Catatan: {attendanceData[selectedDate].desc}</span>
                           </p>
                        </div>
                      ) : (
                        <p className="text-sm text-slate-500">Tidak ada catatan kehadiran pada tanggal ini.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* KANAN: KARTU REKAP KESELURUHAN (dari summary API) */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              <div className="bg-[#EE5D50] rounded-3xl p-6 flex flex-col items-center justify-center text-white shadow-lg shadow-red-500/20 aspect-square transition-transform hover:scale-105">
                <h4 className="text-5xl font-black mb-2">{apiData.summary.alfa}</h4>
                <p className="text-sm font-medium text-center leading-tight">Tanpa<br/>Keterangan</p>
              </div>
              <div className="bg-[#FFCA3A] rounded-3xl p-6 flex flex-col items-center justify-center text-white shadow-lg shadow-yellow-500/20 aspect-square transition-transform hover:scale-105">
                <h4 className="text-5xl font-black mb-2">{apiData.summary.izin}</h4>
                <p className="text-sm font-medium text-center">Izin</p>
                <p className="text-[11px] font-semibold text-white/90 mt-1">Sakit: {apiData.summary.sakit}</p>
              </div>
              <div className="col-span-2 bg-[#51C759] rounded-3xl p-8 flex flex-col items-center justify-center text-white shadow-lg shadow-green-500/20 h-40 transition-transform hover:scale-105">
                <h4 className="text-6xl font-black mb-1">{apiData.summary.hadir}</h4>
                <p className="text-base font-bold text-center">Hadir dari {apiData.summary.total} sesi</p>
              </div>
            </div>

          </div>

          {/* REKAP PER KURSUS / KEGIATAN */}
          <RekapPerKursus list={apiData.perKursus || []} />
        </div>
      </div>
    </div>
  );
}

function RekapPerKursus({ list }) {
  return (
    <div className="mt-8 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
      <h3 className="text-base font-bold text-slate-800 mb-1">Rekap per Kursus / Kegiatan</h3>
      <p className="text-xs text-slate-400 mb-5">Jumlah kehadiran Anda di setiap kelas dan kegiatan.</p>
      {list.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">Belum ada data absensi. Absensi akan tercatat setelah Anda mengisi "Absen Hari Ini" atau diabsen oleh mentor.</p>
      ) : (
        <Halaman rows={list}>{(tampil) => (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase">
                  <th className="pb-3 pl-2">Kursus / Kegiatan</th>
                  <th className="pb-3 text-center">Hadir</th>
                  <th className="pb-3 text-center">Izin</th>
                  <th className="pb-3 text-center">Sakit</th>
                  <th className="pb-3 text-center">Tanpa Ket.</th>
                  <th className="pb-3">Persentase</th>
                  <th className="pb-3 pr-2 text-right">Terakhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {tampil.map((k, i) => (
                  <tr key={i} className="hover:bg-slate-50/80">
                    <td className="py-3 pl-2">
                      <p className="font-semibold text-slate-800 line-clamp-1">{k.nama}</p>
                      <p className="text-[10px] text-slate-400">{k.tipe}</p>
                    </td>
                    <td className="py-3 text-center font-bold text-green-600">{k.hadir}</td>
                    <td className="py-3 text-center text-yellow-600">{k.izin}</td>
                    <td className="py-3 text-center text-blue-500">{k.sakit}</td>
                    <td className="py-3 text-center text-red-500">{k.alfa}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${k.persen >= 80 ? 'bg-green-500' : k.persen >= 60 ? 'bg-yellow-400' : 'bg-red-500'}`} style={{ width: `${k.persen}%` }} />
                        </div>
                        <span className="font-bold text-slate-600">{k.persen}%</span>
                      </div>
                    </td>
                    <td className="py-3 pr-2 text-right text-slate-500">{k.terakhir || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}</Halaman>
      )}
    </div>
  );
}

// Loads /peserta/absensi (Laravel API) and hands it to the page as `apiData`.
export default function RiwayatAbsensi(props) {
  const { data, loading, error, reload } = useApi('/peserta/absensi');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <RiwayatAbsensiView {...props} apiData={data} reload={reload} />;
}
