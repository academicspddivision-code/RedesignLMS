import React, { useState, useMemo } from 'react';
import { Search, Download, Eye, Award, ChevronDown, X, Clock, FileText, BarChart3, Loader2 } from 'lucide-react';

import { useApi } from '../lib/useApi';
import { avatarFor } from '../lib/avatar';
import ApiState from '../components/ApiState';
import { useToast } from '../components/Toast';
import Halaman from '../components/Halaman';
function ERaportSekolahView({ apiData, reload }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  
  // State untuk Filter Dropdown
  const [filterSemester, setFilterSemester] = useState('Semua');
  const [filterProgram, setFilterProgram] = useState('Semua');
  const [showSemesterMenu, setShowSemesterMenu] = useState(false);
  const [showProgramMenu, setShowProgramMenu] = useState(false);

  // State untuk Simulasi Download
  const [downloadingId, setDownloadingId] = useState(null);
  const [toast, notify] = useToast();

  // E-raport PUBLISHED peserta sekolah ini (eraports + eraport_entries), dari GET /api/v1/sekolah/eraport
  const studentsData = useMemo(
    () => apiData.map((s) => ({ ...s, avatar: s.avatar || avatarFor(s.name) })),
    [apiData]
  );

  // Pilihan Unik untuk Filter Dropdown
  const listSemester = ['Semua', ...new Set(studentsData.map(s => s.semester))];
  const listProgram = ['Semua', ...new Set(studentsData.map(s => s.program))];

  // Logika Filter Dinamis
  const filteredStudents = useMemo(() => {
    return studentsData.filter(student => {
      const matchSearch = String(student.name ?? '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          String(student.id ?? '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchSemester = filterSemester === 'Semua' || student.semester === filterSemester;
      const matchProgram = filterProgram === 'Semua' || student.program === filterProgram;
      return matchSearch && matchSemester && matchProgram;
    });
  }, [studentsData, searchQuery, filterSemester, filterProgram]);

  const top3 = [...studentsData].sort((a, b) => b.rataRata - a.rataRata).slice(0, 3);

  // Unduh PDF rapor (eraports.pdf_path) bila sudah digenerate admin
  const handleDownload = (e, id) => {
    e.stopPropagation();
    const row = studentsData.find((s) => s.id === id);
    if (!row?.downloadUrl) {
      notify('error', 'PDF rapor belum tersedia untuk peserta ini.');
      return;
    }
    setDownloadingId(id);
    window.open(row.downloadUrl, '_blank');
    setDownloadingId(null);
    notify('success', 'PDF rapor dibuka di tab baru.');
  };

  return (
    <div className="w-full pb-16 animate-in fade-in duration-500 font-sans space-y-8 bg-slate-50/50 min-h-screen text-slate-800 relative">
      
      {/* ========================================================= */}
      {/* TOAST NOTIFIKASI SUKSES DOWNLOAD                          */}
      {/* ========================================================= */}
      {toast}

      {/* ========================================================= */}
      {/* MODAL: DETAIL RAPORT SISWA                                */}
      {/* ========================================================= */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
          <div className="bg-slate-50 rounded-3xl w-full max-w-6xl shadow-2xl overflow-hidden my-auto relative flex flex-col max-h-full">
            
            <div className="flex items-center justify-between p-6 bg-white border-b border-slate-100 shrink-0 sticky top-0 z-10">
              <div>
                <h2 className="text-xl font-bold text-slate-800">E-Raport Siswa</h2>
                <p className="text-sm text-slate-500 mt-1">Daftar rapor, rekapitulasi nilai, dan pencapaian belajar siswa.</p>
              </div>
              <button type="button" aria-label="Tutup" onClick={() => setSelectedStudent(null)} className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-600" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              {/* Tambahkan items-start agar anak grid tidak saling memanjangkan tinggi (stretch) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                
                {/* Kolom Kiri: Kartu Profil (Ditambahkan h-fit dan gap) */}
                <div className="lg:col-span-1 h-fit">
                  <div className="bg-gradient-to-br from-[#7B61FF] to-[#6042ef] rounded-3xl p-6 text-white shadow-lg relative overflow-hidden flex flex-col gap-8">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
                    
                    <div>
                      <div className="flex justify-between items-start mb-6 relative z-10">
                        <span className="bg-white/20 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">Siswa Aktif</span>
                        <Award className="w-6 h-6 text-white/80" />
                      </div>
                      <div className="flex items-center gap-4 relative z-10">
                        <img src={selectedStudent.avatar} alt="Avatar" className="w-16 h-16 rounded-2xl border-2 border-white/20 shadow-md object-cover" />
                        <div>
                          <h3 className="text-xl font-bold">{selectedStudent.name}</h3>
                          <p className="text-sm text-white/80 mt-0.5">{selectedStudent.kelas}</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 relative z-10">
                      <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 text-center border border-white/10">
                        <p className="text-[10px] text-white/80 mb-1">Teknis Nilai</p>
                        <p className="text-xl font-bold">{selectedStudent.detail?.teknis || 0}%</p>
                      </div>
                      <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 text-center border border-white/10">
                        <p className="text-[10px] text-white/80 mb-1">Soft Skills</p>
                        <p className="text-xl font-bold">{selectedStudent.detail?.softSkill || 0}%</p>
                      </div>
                      <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 text-center border border-white/10">
                        <p className="text-[10px] text-white/80 mb-1">Kehadiran</p>
                        <p className="text-xl font-bold">{selectedStudent.detail?.kehadiran || 0}%</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Kolom Kanan: Grafik & Achievement */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Grafik Kompetensi */}
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                    <div className="flex justify-between items-center mb-6">
                      <h4 className="font-bold text-slate-800">Grafik Kompetensi & Pemahaman Materi</h4>
                      <span className="text-xs text-slate-400">Update Terakhir: Hari Ini</span>
                    </div>
                    <div className="space-y-5">
                      {selectedStudent.detail?.kompetensi.map((komp, idx) => (
                        <div key={idx}>
                          <div className="flex justify-between text-sm mb-2">
                            <span className="font-bold text-slate-700">{komp.nama}</span>
                            <span className="font-bold text-[#7B61FF]">{komp.nilai === null ? komp.status : `${komp.nilai}% (${komp.status})`}</span>
                          </div>
                          {komp.nilai !== null && <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                            <div className={`h-2.5 rounded-full ${komp.color}`} style={{ width: `${komp.nilai}%` }}></div>
                          </div>}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pencapaian & Statistik (Disederhanakan untuk contoh) */}
                  <div className="grid grid-cols-2 gap-4">
                     <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
                        <div className="flex items-center gap-2 mb-2 text-slate-500">
                          <Clock className="w-4 h-4" /> <span className="text-xs">Total Jam Belajar</span>
                        </div>
                        <p className="text-xl font-bold text-slate-800">{selectedStudent.detail?.totalJam || 0} Jam</p>
                     </div>
                     <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
                        <div className="flex items-center gap-2 mb-2 text-emerald-500">
                          <FileText className="w-4 h-4" /> <span className="text-xs text-slate-500">Sertifikat Terbit</span>
                        </div>
                        <p className="text-xl font-bold text-slate-800">{selectedStudent.detail?.totalSertifikat || 0} Rapor</p>
                     </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAMPILAN UTAMA & LEADERBOARD                                */}
      {/* ========================================================= */}
      
      <div className="px-6 pt-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 flex items-center gap-3">
          <FileText className="w-8 h-8 text-[#7B61FF]" /> E-Raport Peserta Sekolah
        </h1>
        <p className="text-slate-500 text-sm mt-2">Pantau rekapitulasi nilai, peringkat, dan unduh e-raport seluruh peserta yang terdaftar.</p>
      </div>

      <div className="px-6">
        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-amber-500" /> Peringkat Teratas (Leaderboard)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {top3.map((student, index) => (
            <div key={student.id} onClick={() => setSelectedStudent(student)} className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4 relative overflow-hidden group hover:border-[#7B61FF]/30 transition-colors cursor-pointer">
              <div className={`absolute right-0 top-0 w-24 h-24 rounded-bl-full -mr-8 -mt-8 opacity-20 ${index === 0 ? 'bg-amber-400' : index === 1 ? 'bg-slate-400' : 'bg-orange-600'}`}></div>
              <div className="relative z-10">
                <img src={student.avatar} alt={student.name} className="w-14 h-14 rounded-full border-2 border-white shadow-md object-cover" />
                <div className={`absolute -bottom-2 -right-2 w-7 h-7 rounded-full border-2 border-white flex items-center justify-center text-white text-xs font-bold ${index === 0 ? 'bg-amber-400' : index === 1 ? 'bg-slate-400' : 'bg-orange-600'}`}>
                  #{student.peringkat}
                </div>
              </div>
              <div className="flex-1 z-10">
                <h3 className="font-bold text-slate-800 text-sm group-hover:text-[#7B61FF] transition-colors">{student.name}</h3>
                <p className="text-[10px] text-slate-500 line-clamp-1">{student.program}</p>
                <div className="mt-2 flex items-center gap-2">
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div className="bg-[#7B61FF] h-1.5 rounded-full" style={{ width: `${student.rataRata}%` }}></div>
                  </div>
                  <span className="text-xs font-bold text-slate-700">{student.rataRata}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ========================================================= */}
      {/* FILTER & PENCARIAN (AKTIF)                                  */}
      {/* ========================================================= */}
      <div className="px-6 flex flex-col md:flex-row gap-3">
        <div className="flex-1 bg-white border border-slate-200 hover:border-[#7B61FF]/50 transition-colors rounded-2xl p-1.5 flex items-center shadow-sm">
          <div className="pl-3 pr-2 text-slate-400"><Search className="w-5 h-5" /></div>
          <input 
            type="text" 
            placeholder="Cari nama siswa atau ID rapor..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full py-2.5 bg-transparent text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
          />
        </div>
        
        <div className="flex gap-3 relative">
          {/* Dropdown Semester */}
          <div className="relative">
            <button type="button" onClick={() => setShowSemesterMenu(!showSemesterMenu)} className={`bg-white border text-slate-600 px-4 py-3 rounded-2xl text-sm font-bold flex items-center gap-2 shadow-sm hover:bg-slate-50 transition-colors ${filterSemester !== 'Semua' ? 'border-[#7B61FF] text-[#7B61FF]' : 'border-slate-200'}`}>
              Semester: {filterSemester} <ChevronDown className="w-4 h-4" />
            </button>
            {showSemesterMenu && (
              <div className="absolute top-full right-0 mt-2 w-48 bg-white border border-slate-100 shadow-xl rounded-2xl p-2 z-20">
                {listSemester.map(sem => (
                  <button type="button" key={sem} onClick={() => { setFilterSemester(sem); setShowSemesterMenu(false); }} className={`w-full text-left px-3 py-2 text-sm rounded-xl mb-1 ${filterSemester === sem ? 'bg-[#7B61FF]/10 text-[#7B61FF] font-bold' : 'text-slate-600 hover:bg-slate-50'}`}>
                    {sem}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dropdown Program */}
          <div className="relative">
            <button type="button" onClick={() => setShowProgramMenu(!showProgramMenu)} className={`bg-white border text-slate-600 px-4 py-3 rounded-2xl text-sm font-bold flex items-center gap-2 shadow-sm hover:bg-slate-50 transition-colors ${filterProgram !== 'Semua' ? 'border-[#7B61FF] text-[#7B61FF]' : 'border-slate-200'}`}>
              Program: {filterProgram} <ChevronDown className="w-4 h-4" />
            </button>
            {showProgramMenu && (
              <div className="absolute top-full right-0 mt-2 w-56 bg-white border border-slate-100 shadow-xl rounded-2xl p-2 z-20">
                {listProgram.map(prog => (
                  <button type="button" key={prog} onClick={() => { setFilterProgram(prog); setShowProgramMenu(false); }} className={`w-full text-left px-3 py-2 text-sm rounded-xl mb-1 ${filterProgram === prog ? 'bg-[#7B61FF]/10 text-[#7B61FF] font-bold' : 'text-slate-600 hover:bg-slate-50'}`}>
                    {prog}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TABEL DATA                                                */}
      {/* ========================================================= */}
      <div className="px-6">
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <Halaman rows={filteredStudents} awal={filteredStudents}>{(tampil) => (
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse whitespace-nowrap">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-5 px-6">Rank</th>
                    <th className="py-5 px-6">Peserta</th>
                    <th className="py-5 px-6">Program / Kursus</th>
                    <th className="py-5 px-6 text-center">Rata-rata Nilai</th>
                    <th className="py-5 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredStudents.length > 0 ? (
                    tampil.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50 transition-colors group">
                        <td className="py-4 px-6 align-middle">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${row.peringkat === 1 ? 'bg-amber-100 text-amber-600' : row.peringkat === 2 ? 'bg-slate-200 text-slate-600' : row.peringkat === 3 ? 'bg-orange-100 text-orange-600' : 'bg-slate-50 text-slate-400'}`}>
                            {row.peringkat}
                          </div>
                        </td>
                        <td className="py-4 px-6 align-middle">
                          <div className="flex items-center gap-3">
                            <img src={row.avatar} alt="img" className="w-10 h-10 rounded-full bg-slate-100 object-cover" />
                            <div>
                              <p className="font-bold text-sm text-slate-800">{row.name}</p>
                              <p className="text-[10px] text-slate-400 mt-0.5">{row.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 align-middle">
                          <p className="font-bold text-sm text-slate-700">{row.program}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">{row.semester}</p>
                        </td>
                        <td className="py-4 px-6 align-middle">
                          <div className="flex items-center justify-center gap-3 w-40 mx-auto">
                             <div className="w-full bg-slate-100 rounded-full h-2">
                               <div className={`h-2 rounded-full ${row.rataRata >= 90 ? 'bg-emerald-500' : row.rataRata >= 80 ? 'bg-[#7B61FF]' : 'bg-amber-500'}`} style={{ width: `${row.rataRata}%` }}></div>
                             </div>
                             <span className="font-bold text-sm text-slate-700 w-6">{row.rataRata}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 align-middle text-right">
                          <div className="flex items-center justify-end gap-2 relative">
                            <button type="button" aria-label="Lihat detail" onClick={() => setSelectedStudent(row)} className="p-2.5 bg-white border border-slate-200 hover:border-[#7B61FF]/50 text-slate-600 hover:text-[#7B61FF] rounded-xl transition-all shadow-sm">
                              <Eye className="w-4 h-4" />
                            </button>
                          
                            {/* Tombol dengan Animasi Loading */}
                            <button type="button" 
                              onClick={(e) => handleDownload(e, row.id)}
                              disabled={downloadingId === row.id}
                              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all transform shadow-md ${
                                downloadingId === row.id 
                                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none' 
                                  : 'bg-[#7B61FF] hover:bg-[#684be3] hover:-translate-y-0.5 text-white shadow-[#7B61FF]/30'
                              }`}
                            >
                              {downloadingId === row.id ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> Mengunduh...</>
                              ) : (
                                <><Download className="w-4 h-4" /> Unduh</>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="py-16 text-center text-slate-400 text-sm">
                        <div className="flex flex-col items-center justify-center">
                          <FileText className="w-8 h-8 text-slate-300 mb-3" />
                          <p>Belum ada data yang cocok dengan filter yang dipilih.</p>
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
    </div>
  );
}

// Loads /sekolah/eraport (Laravel API) and hands it to the page as `apiData`.
export default function ERaportSekolah(props) {
  const { data, loading, error, reload } = useApi('/sekolah/eraport');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <ERaportSekolahView {...props} apiData={data} reload={reload} />;
}
