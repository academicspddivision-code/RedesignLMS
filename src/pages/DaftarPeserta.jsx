import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  Users, 
  MoreVertical, 
  Mail, 
  Phone, 
  MapPin, 
  BookOpen, 
  Calendar,
  X,
  Download,
  Info
} from 'lucide-react';

import { useApi } from '../lib/useApi';
import { downloadCsv } from '../lib/csv';
import ApiState from '../components/ApiState';
function DaftarPesertaView({ apiData, reload, onNavigate }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKelas, setFilterKelas] = useState('Semua Kelas');
  
  // State untuk Interaksi Modal (Popup Detail)
  const [selectedPeserta, setSelectedPeserta] = useState(null);

  // Peserta (role 3) sekolah ini, dari GET /api/v1/sekolah/peserta
  const dataPeserta = apiData;

  // Logika Filter
  const filteredData = dataPeserta.filter(peserta => {
    const matchSearch = peserta.nama.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        peserta.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchKelas = filterKelas === 'Semua Kelas' || peserta.kelas === filterKelas;
    return matchSearch && matchKelas;
  });

  return (
    <div className="w-full pb-16 animate-in fade-in duration-300 font-sans relative">
      
      {/* MODAL / POPUP DETAIL PESERTA */}
      {selectedPeserta && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header Modal */}
            <div className="bg-gradient-to-r from-[#7B61FF] to-[#937BFF] p-6 relative">
              <div className="absolute top-0 right-0 p-4">
                <button 
                  onClick={() => setSelectedPeserta(null)}
                  className="bg-white/20 hover:bg-white/30 text-white rounded-full p-2 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex items-center gap-4">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold bg-white shadow-lg text-[#7B61FF]`}>
                  {selectedPeserta.initial}
                </div>
                <div className="text-white">
                  <h3 className="text-xl font-bold">{selectedPeserta.nama}</h3>
                  <span className="bg-white/20 text-xs px-2.5 py-1 rounded-md mt-1 inline-block font-medium">
                    {selectedPeserta.kelas}
                  </span>
                </div>
              </div>
            </div>

            {/* Body Modal */}
            <div className="p-6 bg-slate-50 flex-1 space-y-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400"><Mail className="w-4 h-4"/></div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Email</p>
                  <p className="text-sm font-medium text-slate-700">{selectedPeserta.email}</p>
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400"><Phone className="w-4 h-4"/></div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">No. Handphone</p>
                  <p className="text-sm font-medium text-slate-700">{selectedPeserta.noHp !== '-' ? selectedPeserta.noHp : 'Belum diatur'}</p>
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400"><MapPin className="w-4 h-4"/></div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Alamat</p>
                  <p className="text-sm font-medium text-slate-700">{selectedPeserta.alamat !== '-' ? selectedPeserta.alamat : 'Belum diatur'}</p>
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400"><Calendar className="w-4 h-4"/></div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Tanggal Terdaftar</p>
                  <p className="text-sm font-medium text-slate-700">{selectedPeserta.tanggalDaftar}</p>
                </div>
              </div>
            </div>

            {/* Footer Modal */}
            <div className="p-5 bg-white border-t border-slate-100 flex justify-end gap-3">
              <button 
                onClick={() => setSelectedPeserta(null)}
                className="px-6 py-2.5 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-100 transition-colors"
              >
                Tutup
              </button>
              <button 
                onClick={() => { setSelectedPeserta(null); onNavigate?.('e-raport-peserta'); }}
                className="bg-[#7B61FF] hover:bg-[#684be3] text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-[#7B61FF]/30 transition-all flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4" /> Lihat E-Raport Peserta
              </button>
            </div>
          </div>
        </div>
      )}


      {/* HEADER SECTION */}
      <div className="mb-8 px-4 sm:px-0 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 flex items-center gap-3">
            <Users className="w-8 h-8 text-[#7B61FF]" /> Daftar Peserta
          </h1>
          <p className="text-slate-500 text-sm mt-2 flex items-center gap-1.5">
            Kelola data dan informasi seluruh siswa yang terdaftar di sekolah Anda.
            <div className="relative group cursor-pointer inline-block ml-1">
              <Info className="w-4 h-4 text-[#FCA341]" />
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none text-center shadow-xl">
                Data ditarik secara otomatis berdasarkan pendaftaran akun siswa ke sistem sekolah Anda.
              </div>
            </div>
          </p>
        </div>

        <button 
          onClick={() => downloadCsv('daftar-peserta.csv', [['Nama', 'Email', 'No. HP', 'Kelas', 'Alamat', 'Tanggal Daftar'], ...filteredData.map((p) => [p.nama, p.email, p.noHp, p.kelas, p.alamat, p.tanggalDaftar])])}
          className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center justify-center gap-2 w-full md:w-auto"
        >
          <Download className="w-4 h-4 text-slate-400" /> Ekspor Data
        </button>
      </div>

      {/* SEARCH & FILTER BOX (Mengganti bentuk lama yang kaku) */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input 
            type="text" 
            placeholder="Cari nama atau email peserta..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7B61FF]/20 focus:border-[#7B61FF]/50 transition-all text-slate-700 font-medium placeholder-slate-400"
          />
        </div>

        <div className="flex gap-3">
          <div className="relative w-full md:w-48">
            <select 
              value={filterKelas}
              onChange={(e) => setFilterKelas(e.target.value)}
              className="appearance-none w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 text-sm font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]/20 focus:border-[#7B61FF]/50 cursor-pointer transition-all"
            >
              <option>Semua Kelas</option>
              {[...new Set(dataPeserta.map((p) => p.kelas))].filter((k) => k && k !== '-').sort().map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-400">
              <Filter className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* TABEL DATA PESERTA (Modern Style) */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        
        {/* Table Header */}
        <div className="hidden md:grid grid-cols-12 gap-4 px-8 py-5 bg-slate-50/50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          <div className="col-span-4">Peserta</div>
          <div className="col-span-3">Kontak</div>
          <div className="col-span-2">Kelas</div>
          <div className="col-span-2">Terdaftar</div>
          <div className="col-span-1 text-right">Aksi</div>
        </div>

        {/* Tabel Body List */}
        <div className="divide-y divide-slate-100">
          {filteredData.length > 0 ? (
            filteredData.map((peserta) => (
              <div key={peserta.id} className="grid grid-cols-1 md:grid-cols-12 gap-4 px-6 md:px-8 py-5 items-center hover:bg-slate-50/80 transition-colors group">
                
                {/* Kolom 1: Profil (Nama & Email) */}
                <div className="col-span-1 md:col-span-4 flex items-center gap-4">
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm ${peserta.color} shadow-sm shrink-0`}>
                    {peserta.initial}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-800 truncate">{peserta.nama}</p>
                    <p className="text-xs text-slate-400 truncate">{peserta.email}</p>
                  </div>
                </div>

                {/* Kolom 2: Kontak (Tampil di Mobile sebagai baris baru) */}
                <div className="col-span-1 md:col-span-3">
                  <span className="md:hidden text-[10px] font-bold text-slate-400 uppercase block mb-1">No. HP</span>
                  <p className="text-sm font-medium text-slate-600">{peserta.noHp}</p>
                </div>

                {/* Kolom 3: Kelas */}
                <div className="col-span-1 md:col-span-2 flex items-center">
                   <span className="md:hidden text-[10px] font-bold text-slate-400 uppercase mr-2">Kelas:</span>
                   <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold">
                     {peserta.kelas}
                   </span>
                </div>

                {/* Kolom 4: Tanggal Terdaftar */}
                <div className="col-span-1 md:col-span-2">
                  <span className="md:hidden text-[10px] font-bold text-slate-400 uppercase block mb-1">Terdaftar</span>
                  <p className="text-xs font-medium text-slate-500">{peserta.tanggalDaftar}</p>
                </div>

                {/* Kolom 5: Aksi */}
                <div className="col-span-1 md:col-span-1 flex justify-start md:justify-end mt-4 md:mt-0">
                  <button 
                    onClick={() => setSelectedPeserta(peserta)}
                    className="bg-[#00BCD4]/10 hover:bg-[#00BCD4] text-[#00BCD4] hover:text-white px-4 md:px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
                  >
                    Detail <span className="md:hidden">Peserta</span>
                  </button>
                </div>

              </div>
            ))
          ) : (
            /* Empty State jika filter tidak cocok */
            <div className="py-20 flex flex-col items-center justify-center text-center px-4">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <Search className="w-8 h-8 text-slate-300" />
              </div>
              <h3 className="text-lg font-bold text-slate-700 mb-1">Tidak ada peserta ditemukan</h3>
              <p className="text-sm text-slate-500">Coba gunakan kata kunci atau filter kelas yang berbeda.</p>
              <button 
                onClick={() => {setSearchQuery(''); setFilterKelas('Semua Kelas');}}
                className="mt-4 text-[#7B61FF] font-bold text-sm hover:underline"
              >
                Reset Pencarian
              </button>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

// Loads /sekolah/peserta (Laravel API) and hands it to the page as `apiData`.
export default function DaftarPeserta(props) {
  const { data, loading, error, reload } = useApi('/sekolah/peserta');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <DaftarPesertaView {...props} apiData={data} reload={reload} />;
}
