import React, { useState, useMemo } from 'react';
import {
  Search, BookOpen, FileText, Eye, Clock, CheckCircle2, MessageSquare, Info, CalendarDays, Paperclip, X,
  Image as ImageIcon,
} from 'lucide-react';

import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';
import BackButton from '../components/BackButton';
import Halaman from '../components/Halaman';
function LaporanHarianMentorView({ apiData, reload }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourse, setSelectedCourse] = useState(null);
  
  // State untuk interaksi Modal
  const [selectedAttachment, setSelectedAttachment] = useState(null);


  // Dummy Data Kursus dan Catatan Mentor
  const coursesData = apiData;

  // Logika Filter Otomatis
  const filteredCourses = useMemo(() => {
    return coursesData.filter(item => 
      String(item.courseName ?? '').toLowerCase().includes(searchQuery.toLowerCase()) || 
      String(item.mentor ?? '').toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [coursesData, searchQuery]);


  return (
    <div className="w-full pb-16 animate-in fade-in duration-500 font-sans space-y-6 relative">
      

      {/* ========================================================= */}
      {/* MODAL: PREVIEW LAMPIRAN FOTO / DOKUMEN                    */}
      {/* ========================================================= */}
      {selectedAttachment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#7B61FF]/10 rounded-full flex items-center justify-center">
                  <Paperclip className="w-5 h-5 text-[#7B61FF]" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Lampiran File</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Dari catatan: {selectedAttachment.topik}</p>
                </div>
              </div>
              <button type="button" aria-label="Tutup" onClick={() => setSelectedAttachment(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors bg-white shadow-sm">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {selectedAttachment.files?.map((file, idx) => (
                  <div key={idx} className="border border-slate-200 rounded-2xl p-4 flex gap-4 items-start hover:border-[#7B61FF]/50 hover:bg-slate-50 transition-all cursor-pointer group">
                    <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center shrink-0 group-hover:bg-white shadow-sm transition-colors">
                      {file.type === 'image' ? (
                        <ImageIcon className="w-6 h-6 text-emerald-500" />
                      ) : (
                        <FileText className="w-6 h-6 text-rose-500" />
                      )}
                    </div>
                    <div className="flex flex-col justify-center overflow-hidden">
                      <span className="text-sm font-bold text-slate-700 truncate block w-full" title={file.name}>
                        {file.name}
                      </span>
                      <span className="text-xs font-medium text-slate-400 mt-1">{file.size}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex justify-end">
                <button type="button" 
                  onClick={() => setSelectedAttachment(null)}
                  className="bg-slate-800 hover:bg-slate-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold transition-all"
                >
                  Tutup Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* KONDISI 1: TAMPILAN DETAIL CATATAN MENTOR                 */}
      {/* ========================================================= */}
      {selectedCourse ? (
        <div className="space-y-6 animate-in slide-in-from-right-8 duration-500 fade-in">
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <BackButton onClick={() => setSelectedCourse(null)} label="Kembali ke Daftar Kelas" />
              <h1 className="text-xl sm:text-2xl font-bold text-slate-800 leading-snug">Catatan Mentor</h1>
            </div>
            {/* Catatan ditulis mentor (tabel mentor_notes); sekolah hanya membaca */}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#7B61FF] to-[#00BCD4]"></div>
              <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold inline-block mb-3">
                {selectedCourse.kategori}
              </span>
              <h2 className="text-2xl font-bold text-slate-800 mb-1">{selectedCourse.courseName}</h2>
              <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-slate-500">
                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                  <FileText className="w-4 h-4 text-[#7B61FF]" />
                  <span className="font-bold text-slate-700">{selectedCourse.totalCatatan}</span> Total Catatan
                </div>
                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <span>Update: <strong className="text-slate-700">{selectedCourse.lastUpdate}</strong></span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col justify-center items-center text-center relative">
               <div className={`w-16 h-16 rounded-full ${selectedCourse.warnaMentor} text-white flex items-center justify-center text-2xl font-bold shadow-md mb-3`}>
                  {selectedCourse.inisialMentor}
               </div>
               <h3 className="font-bold text-slate-800 text-lg">{selectedCourse.mentor}</h3>
               <p className="text-xs text-slate-400 font-medium">Mentor Penanggung Jawab</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
              <MessageSquare className="w-5 h-5 text-[#7B61FF]" />
              <h3 className="font-bold text-slate-800 text-base">Riwayat Catatan Laporan</h3>
            </div>
            
            <div className="p-6 sm:p-8">
              {selectedCourse.catatanHarian.length > 0 ? (
                <div className="relative border-l-2 border-slate-100 ml-4 space-y-8 pb-4">
                  {selectedCourse.catatanHarian.map((note, index) => (
                    <div key={note.id} className="relative pl-8 group animate-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: `${index * 100}ms` }}>
                      <div className="absolute -left-[11px] top-1.5 w-5 h-5 bg-white border-4 border-[#7B61FF] rounded-full group-hover:scale-125 transition-transform"></div>
                      
                      <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 hover:border-[#7B61FF]/30 transition-colors shadow-sm">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                          <h4 className="font-bold text-slate-800 text-base">{note.topik}</h4>
                          <div className="flex items-center gap-2">
                            <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                              <CalendarDays className="w-3 h-3" /> {note.tanggal}
                            </span>
                            {note.status === 'Telah Direview' ? (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3" /> Direview
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                                <Clock className="w-3 h-3" /> Pending
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed mb-4 whitespace-pre-line">
                          {note.isi}
                        </p>
                        
                        {note.lampiran > 0 && (
                          <button type="button" 
                            onClick={() => setSelectedAttachment(note)}
                            className="flex items-center gap-1.5 text-xs font-bold text-[#7B61FF] bg-[#7B61FF]/10 px-4 py-2 rounded-xl cursor-pointer hover:bg-[#7B61FF]/20 transition-colors border border-[#7B61FF]/20"
                          >
                            <Paperclip className="w-3.5 h-3.5" /> {note.lampiran} Lampiran Foto/Dokumen
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FileText className="w-8 h-8 text-slate-300" />
                  </div>
                  <p className="font-bold text-slate-600">Belum ada catatan harian.</p>
                </div>
              )}
            </div>
          </div>
        </div>

      ) : (

        /* ========================================================= */
        /* KONDISI 2: TAMPILAN UTAMA (Daftar Kursus/Notes)           */
        /* ========================================================= */
        <div className="space-y-6 animate-in slide-in-from-left-8 duration-500 fade-in">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 flex items-center gap-3">
                <BookOpen className="w-8 h-8 text-[#7B61FF]" /> Laporan Harian Mentor
              </h1>
              <div className="text-slate-500 text-sm mt-1 flex items-center gap-1.5">
                Pantau catatan evaluasi, perkembangan materi, dan laporan dari mentor.
                {/* Info Tooltip dikembalikan */}
                <div className="relative group cursor-pointer inline-block ml-1">
                  <Info className="w-4 h-4 text-[#FCA341]" />
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 text-center shadow-xl z-20">
                    Klik tombol "Lihat Catatan" pada tabel untuk membaca detail laporan harian mentor.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-2 border border-slate-100 shadow-sm flex items-center w-full max-w-2xl relative">
            <div className="pl-4 pr-3 text-[#7B61FF]">
              <Search className="w-5 h-5" />
            </div>
            <input 
              type="text" 
              placeholder="Cari nama kursus atau mentor..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full py-3 bg-transparent text-sm font-medium text-slate-700 focus:outline-none placeholder-slate-400"
            />
          </div>

          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <Halaman rows={filteredCourses} awal={searchQuery}>{(tampil) => (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse whitespace-nowrap">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-5 px-6">Course Name</th>
                      <th className="py-5 px-6">Mentor</th>
                      <th className="py-5 px-6">Status Laporan</th>
                      <th className="py-5 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCourses.length > 0 ? (
                      tampil.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50/70 transition-colors group">
                        
                          <td className="py-4 px-6 align-middle">
                            <p className="font-bold text-sm text-slate-800">{row.courseName}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{row.kategori}</p>
                          </td>

                          <td className="py-4 px-6 align-middle">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full ${row.warnaMentor} text-white flex items-center justify-center text-xs font-bold shadow-sm shrink-0`}>
                                {row.inisialMentor}
                              </div>
                              <span className="text-sm font-bold text-slate-700">{row.mentor}</span>
                            </div>
                          </td>

                          <td className="py-4 px-6 align-middle">
                            <div className="flex flex-col gap-1 items-start">
                              <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${row.totalCatatan > 0 ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-100 text-slate-500'}`}>
                                {row.totalCatatan} Catatan Masuk
                              </span>
                              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {row.lastUpdate}
                              </span>
                            </div>
                          </td>

                          <td className="py-4 px-6 align-middle text-right">
                            <button type="button" 
                              onClick={() => setSelectedCourse(row)}
                              className="bg-white hover:bg-[#7B61FF]/10 text-[#7B61FF] border border-slate-200 hover:border-[#7B61FF]/30 px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 shadow-sm transform group-hover:-translate-y-0.5"
                            >
                              <Eye className="w-3.5 h-3.5" /> Lihat Catatan
                            </button>
                          </td>

                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="py-16 text-center text-slate-400 text-sm">
                          <div className="flex flex-col items-center justify-center">
                            <Search className="w-8 h-8 text-slate-300 mb-3" />
                            <p>Tidak ada kursus atau mentor yang ditemukan.</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}</Halaman>
          </div>
        </div>
      )}
    </div>
  );
}

// Loads /sekolah/laporan-mentor (Laravel API) and hands it to the page as `apiData`.
export default function LaporanHarianMentor(props) {
  const { data, loading, error, reload } = useApi('/sekolah/laporan-mentor');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <LaporanHarianMentorView {...props} apiData={data} reload={reload} />;
}
