import React, { useState, useMemo } from 'react';
import { Search, BookOpen, FileText, Calendar, GraduationCap, X, LayoutList, AlertCircle, Download, Lock } from 'lucide-react';

import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';
import Halaman from '../components/Halaman';
function DaftarSilabusKursusView({ apiData, reload }) {
  const [searchQuery, setSearchQuery] = useState('');
  
  // State untuk Modal Interaksi
  const [selectedRPP, setSelectedRPP] = useState(null);
  const [selectedSilabus, setSelectedSilabus] = useState(null);

  // Dummy Data Silabus & RPP
  const coursesData = apiData;

  // Logika Filter Otomatis
  const filteredCourses = useMemo(() => {
    return coursesData.filter(item => 
      String(item.namaKursus ?? '').toLowerCase().includes(searchQuery.toLowerCase()) || 
      String(item.kategori ?? '').toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [coursesData, searchQuery]);

  return (
    <div className="w-full pb-16 animate-in fade-in duration-500 font-sans space-y-6 relative text-slate-800">
      
      {/* ========================================================= */}
      {/* MODAL 1: PREVIEW RPP (RENCANA PELAKSANAAN PEMBELAJARAN)   */}
      {/* ========================================================= */}
      {selectedRPP && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#7B61FF]/10 rounded-xl flex items-center justify-center">
                  <LayoutList className="w-5 h-5 text-[#7B61FF]" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-lg">Detail RPP</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedRPP.namaKursus} • {selectedRPP.jenjang}</p>
                </div>
              </div>
              <button type="button" aria-label="Tutup" onClick={() => setSelectedRPP(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors bg-white shadow-sm border border-slate-100">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              {selectedRPP.rpp.pertemuan.length > 0 ? (
                <div className="space-y-4">
                  {selectedRPP.rpp.pertemuan.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-4 p-4 border border-slate-100 rounded-2xl hover:border-[#7B61FF]/30 hover:bg-slate-50 transition-colors group">
                      <div className="w-10 h-10 bg-slate-100 text-slate-500 font-bold rounded-xl flex items-center justify-center shrink-0 group-hover:bg-[#7B61FF] group-hover:text-white transition-colors">
                        P{item.no}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm mb-1">{item.topik}</h4>
                        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                          <Clock className="w-3.5 h-3.5" /> {item.durasi}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 flex flex-col items-center">
                  <AlertCircle className="w-12 h-12 text-slate-300 mb-3" />
                  <p className="font-bold text-slate-600">RPP belum disusun</p>
                  <p className="text-sm text-slate-400 mt-1">Mentor belum mengunggah rencana pembelajaran untuk kelas ini.</p>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-slate-100 bg-white shrink-0 flex justify-end gap-3">
               <button type="button" onClick={() => setSelectedRPP(null)} className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition-colors">
                 Tutup
               </button>
               {selectedRPP.rpp.url && (
                 <a href={selectedRPP.rpp.url} target="_blank" rel="noreferrer" className="px-5 py-2.5 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-xl text-sm font-bold transition-colors shadow-md shadow-[#7B61FF]/30 flex items-center gap-2">
                   <Download className="w-4 h-4" /> Buka RPP (Drive)
                 </a>
               )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: DETAIL SILABUS                                   */}
      {/* ========================================================= */}
      {selectedSilabus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-200">
                <FileText className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="font-bold text-slate-800 text-lg mb-1">Silabus Tersedia</h3>
              <p className="text-xs text-slate-500 mb-6">{selectedSilabus.namaKursus}</p>
              
              <div className="bg-slate-50 rounded-xl p-4 text-left space-y-3 mb-6 border border-slate-100">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 font-medium">Format File</span>
                  <span className="font-bold text-slate-700">PDF Document</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 font-medium">Periode</span>
                  <span className="font-bold text-slate-700">{selectedSilabus.periode}</span>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <a href={selectedSilabus.silabus.url} target="_blank" rel="noreferrer" className="w-full bg-[#7B61FF] hover:bg-[#684be3] text-white py-3 rounded-xl text-sm font-bold transition-transform transform hover:-translate-y-0.5 shadow-md shadow-[#7B61FF]/30 flex items-center justify-center gap-2">
                  <Download className="w-4 h-4" /> Unduh Dokumen
                </a>
                <button type="button" onClick={() => setSelectedSilabus(null)} className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 py-3 rounded-xl text-sm font-bold transition-colors">
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* ========================================================= */}
      {/* TAMPILAN UTAMA DAFTAR SILABUS                             */}
      {/* ========================================================= */}
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-40 h-40 bg-[#7B61FF]/5 rounded-full blur-2xl"></div>
        
        <div className="relative z-10">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 flex items-center gap-3">
            <BookOpen className="w-8 h-8 text-[#7B61FF]" /> Silabus & RPP Kursus
          </h1>
          <p className="text-slate-500 text-sm mt-2 max-w-lg">
            Kelola dan pantau ketersediaan kurikulum, silabus, dan Rencana Pelaksanaan Pembelajaran (RPP) untuk setiap kelas.
          </p>
        </div>

        <div className="relative z-10 w-full md:w-auto min-w-[280px]">
          <div className="bg-slate-50 border border-slate-200 hover:border-[#7B61FF]/50 transition-colors rounded-2xl p-1.5 flex items-center">
            <div className="pl-3 pr-2 text-slate-400">
              <Search className="w-5 h-5" />
            </div>
            <input 
              type="text" 
              placeholder="Cari kelas atau kategori..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full py-2 bg-transparent text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* List Layout (Pengganti Tabel Lama) */}
      <Halaman rows={filteredCourses} awal={searchQuery}>{(tampil) => (
        <div className="space-y-4">
          {filteredCourses.length > 0 ? (
            tampil.map((course) => (
              <div key={course.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow p-5 flex flex-col md:flex-row md:items-center justify-between gap-6 group">
              
                {/* Kolom Info Kelas */}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2.5 py-1 bg-[#7B61FF]/10 text-[#7B61FF] text-[10px] font-bold uppercase rounded-md tracking-wider">
                      {course.kategori}
                    </span>
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold uppercase rounded-md tracking-wider flex items-center gap-1">
                      <GraduationCap className="w-3 h-3" /> {course.jenjang}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-800 text-lg group-hover:text-[#7B61FF] transition-colors">
                    {course.namaKursus}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-2 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Periode: {course.periode}
                  </div>
                </div>

                {/* Kolom Aksi (Tombol Silabus & RPP) */}
                <div className="flex flex-row flex-wrap sm:flex-nowrap items-center gap-3 md:w-auto w-full border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
                
                  {/* Interaksi Tombol Silabus */}
                  {course.silabus.tersedia ? (
                    <button type="button" 
                      onClick={() => setSelectedSilabus(course)}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-white border-2 border-[#7B61FF] text-[#7B61FF] hover:bg-[#7B61FF] hover:text-white rounded-xl text-sm font-bold transition-all shadow-sm"
                    >
                      <FileText className="w-4 h-4" /> Lihat Silabus
                    </button>
                  ) : (
                    <div className="relative group/tooltip flex-1 sm:flex-none">
                      <button type="button" 
                        disabled
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-400 cursor-not-allowed rounded-xl text-sm font-bold"
                      >
                        <Lock className="w-4 h-4" /> Silabus Belum Tersedia
                      </button>
                      {/* Tooltip Info jika Silabus belum ada */}
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 pointer-events-none group-hover/tooltip:opacity-100 transition-opacity duration-200 text-center shadow-xl z-20">
                        {course.silabus.pesan}
                      </div>
                    </div>
                  )}

                  {/* Interaksi Tombol RPP */}
                  <button type="button" 
                    onClick={() => setSelectedRPP(course)}
                    className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm ${
                      course.rpp.tersedia 
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/30' 
                        : 'bg-slate-800 hover:bg-slate-700 text-white'
                    }`}
                  >
                    <LayoutList className="w-4 h-4" /> 
                    {course.rpp.tersedia ? 'Lihat RPP' : 'Cek RPP'}
                  </button>

                </div>
              </div>
            ))
          ) : (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm flex flex-col items-center justify-center">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <Search className="w-8 h-8 text-slate-300" />
              </div>
              <p className="font-bold text-slate-600 text-lg">Tidak ada kelas ditemukan.</p>
              <p className="text-slate-400 text-sm mt-1">Coba gunakan kata kunci lain untuk mencari kelas.</p>
            </div>
          )}
        </div>
      )}</Halaman>

    </div>
  );
}

// Komponen Ikon Clock (Digunakan di Modal RPP)
function Clock(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  );
}

// Loads /sekolah/silabus (Laravel API) and hands it to the page as `apiData`.
export default function DaftarSilabusKursus(props) {
  const { data, loading, error, reload } = useApi('/sekolah/silabus');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <DaftarSilabusKursusView {...props} apiData={data} reload={reload} />;
}
