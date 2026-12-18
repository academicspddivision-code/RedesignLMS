// ARSIP: tidak dipakai dan tidak di-import di App.jsx.
// Mockup lama "Absensi Siswa" (data statis). Penggantinya: pages/RiwayatAbsensi.jsx
// dan pages/AbsenHariIni.jsx (siswa), pages/AbsensiSiswa.jsx (mentor).
import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight,
  Search,
  CheckCircle,
  Clock,
  FileText
} from 'lucide-react';

export default function Absensi() {
  // State untuk berpindah antara "Riwayat Absensi" dan "Absen Hari Ini"
  const [activeTab, setActiveTab] = useState('riwayat');
  const [kehadiran, setKehadiran] = useState('Hadir');

  // =========================================
  // VIEW 1: RIWAYAT ABSENSI (Sesuai Gambar 1)
  // =========================================
  const renderRiwayat = () => (
    <div className="space-y-8">
      
      {/* BANNER ORANYE */}
      <div className="bg-[#FCA341] rounded-[2rem] p-8 md:p-12 relative overflow-hidden flex items-center shadow-md">
        <h2 className="text-3xl md:text-5xl font-bold text-white z-10">Absensi Siswa</h2>
        
        {/* Ilustrasi Kalender Buatan CSS */}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* KIRI: RIWAYAT ABSENSI SISWA (Timeline Kalender) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h3 className="text-2xl font-bold text-slate-800">Riwayat Absensi Siswa</h3>
            <button className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full text-sm font-bold transition-colors">
              <CalendarIcon className="w-4 h-4" />
              Bulan
            </button>
          </div>

          <div className="flex items-center gap-4 text-slate-600 font-bold mb-4">
            <span>Sep 16-23</span>
            <div className="flex items-center gap-1 bg-red-500 text-white rounded-full px-2 py-1">
              <ChevronLeft className="w-4 h-4 cursor-pointer" />
              <ChevronRight className="w-4 h-4 cursor-pointer" />
            </div>
          </div>

          {/* Deretan Tanggal */}
          <div className="flex justify-between items-end gap-2 overflow-x-auto pb-4">
            {/* Template Hari (Hadir) */}
            <div className="flex flex-col items-center gap-2 min-w-[50px]">
              <span className="text-sm font-bold text-slate-700">Rabu</span>
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 shadow-sm">16</div>
            </div>
            <div className="flex flex-col items-center gap-2 min-w-[50px]">
              <span className="text-sm font-bold text-slate-700">Kamis</span>
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 shadow-sm">17</div>
            </div>
            
            {/* Template Hari (Tidak Hadir/Merah) */}
            <div className="flex flex-col items-center gap-2 min-w-[50px]">
              <span className="text-sm font-bold text-slate-800">Jumat</span>
              <div className="w-12 h-16 rounded-2xl bg-[#EE5D50] flex items-center justify-center font-bold text-white shadow-md shadow-red-500/30 transform -translate-y-1">18</div>
            </div>

            <div className="flex flex-col items-center gap-2 min-w-[50px]">
              <span className="text-sm font-bold text-slate-700">Senin</span>
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 shadow-sm">21</div>
            </div>
            <div className="flex flex-col items-center gap-2 min-w-[50px]">
              <span className="text-sm font-bold text-slate-700">Selasa</span>
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 shadow-sm">22</div>
            </div>
            
            {/* Hari Ini */}
            <div className="flex flex-col items-center gap-2 min-w-[50px]">
              <span className="text-sm font-bold text-[#6C63FF]">Rabu</span>
              <div className="w-10 h-10 rounded-full bg-[#6C63FF] flex items-center justify-center font-bold text-white shadow-sm shadow-[#6C63FF]/40 ring-4 ring-[#6C63FF]/20">23</div>
            </div>
            <div className="flex flex-col items-center gap-2 min-w-[50px]">
              <span className="text-sm font-bold text-slate-400">Kamis</span>
              <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center font-bold text-slate-400">24</div>
            </div>
          </div>
        </div>

        {/* KANAN: KARTU REKAP KESELURUHAN */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <div className="bg-[#EE5D50] rounded-3xl p-6 flex flex-col items-center justify-center text-white shadow-lg shadow-red-500/20 aspect-square transition-transform hover:scale-105">
            <h4 className="text-5xl font-black mb-2">5</h4>
            <p className="text-sm font-medium text-center leading-tight">Tanpa<br/>Keterangan</p>
          </div>
          <div className="bg-[#FFCA3A] rounded-3xl p-6 flex flex-col items-center justify-center text-white shadow-lg shadow-yellow-500/20 aspect-square transition-transform hover:scale-105">
            <h4 className="text-5xl font-black mb-2">25</h4>
            <p className="text-sm font-medium text-center">Izin</p>
          </div>
          <div className="col-span-2 bg-[#51C759] rounded-3xl p-8 flex flex-col items-center justify-center text-white shadow-lg shadow-green-500/20 h-40 transition-transform hover:scale-105">
            <h4 className="text-6xl font-black mb-1">125</h4>
            <p className="text-base font-bold text-center">Hadir</p>
          </div>
        </div>

      </div>
    </div>
  );

  // =========================================
  // VIEW 2: FORM ABSEN HARI INI
  // =========================================
  const renderAbsenHariIni = () => (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-3xl p-8 md:p-10 border border-slate-200 shadow-sm">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Presensi Kehadiran</h2>
          <p className="text-slate-500">Rabu, 23 September 2026</p>
          
          <div className="flex justify-center items-center gap-2 mt-6">
            <div className="bg-blue-50 text-blue-600 px-6 py-3 rounded-2xl flex items-center gap-3 font-mono text-3xl font-bold tracking-wider">
              <Clock className="w-6 h-6" />
              07:45 WIB
            </div>
          </div>
        </div>

        <form className="space-y-8" onSubmit={(e) => e.preventDefault()}>
          
          {/* Opsi Kehadiran */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-4">Pilih Status Kehadiran:</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div 
                onClick={() => setKehadiran('Hadir')}
                className={`cursor-pointer rounded-2xl border-2 p-4 flex flex-col items-center gap-2 transition-all ${kehadiran === 'Hadir' ? 'border-[#51C759] bg-[#51C759]/10' : 'border-slate-200 hover:border-slate-300'}`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${kehadiran === 'Hadir' ? 'bg-[#51C759] text-white' : 'bg-slate-200'}`}>
                  {kehadiran === 'Hadir' && <CheckCircle className="w-4 h-4" />}
                </div>
                <span className={`font-bold ${kehadiran === 'Hadir' ? 'text-[#51C759]' : 'text-slate-600'}`}>Hadir</span>
              </div>

              <div 
                onClick={() => setKehadiran('Izin')}
                className={`cursor-pointer rounded-2xl border-2 p-4 flex flex-col items-center gap-2 transition-all ${kehadiran === 'Izin' ? 'border-[#FFCA3A] bg-[#FFCA3A]/10' : 'border-slate-200 hover:border-slate-300'}`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${kehadiran === 'Izin' ? 'bg-[#FFCA3A] text-white' : 'bg-slate-200'}`}>
                  {kehadiran === 'Izin' && <CheckCircle className="w-4 h-4" />}
                </div>
                <span className={`font-bold ${kehadiran === 'Izin' ? 'text-[#FFCA3A]' : 'text-slate-600'}`}>Izin / Sakit</span>
              </div>
              
              <div 
                onClick={() => setKehadiran('Terlambat')}
                className={`cursor-pointer rounded-2xl border-2 p-4 flex flex-col items-center gap-2 transition-all ${kehadiran === 'Terlambat' ? 'border-[#EE5D50] bg-[#EE5D50]/10' : 'border-slate-200 hover:border-slate-300'}`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${kehadiran === 'Terlambat' ? 'bg-[#EE5D50] text-white' : 'bg-slate-200'}`}>
                  {kehadiran === 'Terlambat' && <CheckCircle className="w-4 h-4" />}
                </div>
                <span className={`font-bold ${kehadiran === 'Terlambat' ? 'text-[#EE5D50]' : 'text-slate-600'}`}>Terlambat</span>
              </div>
            </div>
          </div>

          {/* Catatan / Keterangan */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Keterangan / Catatan Tambahan (Opsional):</label>
            <textarea 
              rows="3" 
              placeholder="Tuliskan keterangan jika Anda izin, sakit, atau terlambat..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7B61FF] focus:ring-2 focus:ring-[#7B61FF]/20 resize-none transition-all"
            ></textarea>
          </div>

          {/* Tombol Submit */}
          <button className="w-full bg-[#7B61FF] hover:bg-[#6C63FF] text-white font-bold py-4 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 text-lg">
            <CheckCircle className="w-5 h-5" />
            Simpan Kehadiran Hari Ini
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="w-full min-h-screen bg-white pb-20">
      <div className="w-full px-6 sm:px-10 lg:px-12 font-sans pt-8">
        
        {/* --- HEADER & PENCARIAN (Tanpa Notifikasi) --- */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Dashboard</h1>
            <p className="text-slate-500 font-medium">Rabu, 23 September 2026</p>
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

        {/* --- MENU TAB (Referensi Gambar 2) --- */}
        <div className="flex flex-wrap gap-2 mb-8 bg-slate-50 p-1.5 rounded-2xl w-fit border border-slate-100">
          <button 
            onClick={() => setActiveTab('riwayat')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === 'riwayat' 
                ? 'bg-[#7B61FF] text-white shadow-md' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-4 h-4" />
            Riwayat Absensi
          </button>
          
          <button 
            onClick={() => setActiveTab('hari-ini')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === 'hari-ini' 
                ? 'bg-[#7B61FF] text-white shadow-md' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
            }`}
          >
            <CheckCircle className="w-4 h-4" />
            Absen Hari Ini
          </button>
        </div>

        {/* --- KONTEN AKTIF BERDASARKAN TAB --- */}
        <div className="transition-all duration-300 ease-in-out">
          {activeTab === 'riwayat' ? renderRiwayat() : renderAbsenHariIni()}
        </div>

      </div>
    </div>
  );
}