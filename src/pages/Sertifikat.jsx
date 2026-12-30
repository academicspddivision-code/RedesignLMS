import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  Eye, 
  Award, 
  CheckCircle2, 
  Calendar, 
  Hash,
  Lock,
  ChevronRight,
  X,
  Loader2,
  Check
} from 'lucide-react';

import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';
import { useToast } from '../components/Toast';
// fileType comes from the API (pdf | image | other); the file URL itself has no extension.
const isPdf = (cert) => cert?.fileType === 'pdf';

// Certificate preview: the stored file may be a PDF or an image; nothing uploaded yet shows a placeholder.
function CertPreview({ cert, className }) {
  if (!cert.image) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-indigo-50 to-white border border-slate-200 ${className}`} style={{ aspectRatio: '4 / 3' }}>
        <Award className="w-12 h-12 text-[#7B61FF]/60" />
      </div>
    );
  }
  if (isPdf(cert)) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 bg-white border border-slate-200 ${className}`} style={{ aspectRatio: '4 / 3' }}>
        <Award className="w-12 h-12 text-[#7B61FF]" />
        <span className="text-[10px] font-bold text-slate-400">PDF</span>
      </div>
    );
  }
  return <img src={cert.image} alt="Sertifikat" className={className} />;
}

function SertifikatView({ apiData, reload, onNavigate }) {
  const [searchQuery, setSearchQuery] = useState('');
  
  // State untuk Filter & Interaksi
  const [filterType, setFilterType] = useState('Semua Tipe');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [selectedCert, setSelectedCert] = useState(null); 
  const [downloadingId, setDownloadingId] = useState(null); 
  const [toast, notify] = useToast();

  // Data Sertifikat dengan Gambar Sertifikat Gradien Elegan
  const certificates = apiData;

  // Logika untuk menyaring sertifikat berdasarkan pencarian dan filter tipe
  const filteredCertificates = certificates.filter(cert => {
    const matchesSearch = String(cert.nama ?? '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterType === 'Semua Tipe' || cert.tipe === filterType;
    return matchesSearch && matchesFilter;
  });

  const tipeOptions = ['Semua Tipe', ...new Set(certificates.map((c) => c.tipe))];

  const handleDownload = (id) => {
    const cert = certificates.find((c) => c.id === id);
    if (!cert?.file) {
      notify('error', cert?.fileNote || 'File sertifikat belum tersedia.');
      return;
    }
    setDownloadingId(id);
    const a = document.createElement('a');
    a.href = cert.file;
    a.download = '';
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => setDownloadingId(null), 800);
  };

  const continueCourse = (cert) => {
    if (cert.courseId) sessionStorage.setItem('lms.materi.courseId', String(cert.courseId));
    onNavigate?.('materi-tugas');
  };

  return (
    <div className="w-full pb-16 animate-in fade-in duration-300 font-sans relative">
      
      {toast}

      {/* MODAL VIEW SERTIFIKAT */}
      {selectedCert && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-800">{selectedCert.nama}</h3>
                <p className="text-xs text-slate-500">Kode: {selectedCert.kode}{selectedCert.verifyUrl && <> · <a href={selectedCert.verifyUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-[#7B61FF] hover:underline">Cek keaslian</a></>}</p>
              </div>
              <button type="button" aria-label="Tutup" 
                onClick={() => setSelectedCert(null)}
                className="w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-full flex items-center justify-center text-slate-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 bg-slate-50 overflow-y-auto flex-1 flex items-center justify-center">
              {selectedCert.image && isPdf(selectedCert) ? (
                <iframe src={selectedCert.image} title={selectedCert.nama} className="w-full h-[60vh] rounded-xl border border-slate-200 bg-white" />
              ) : (
                <CertPreview cert={selectedCert} className="w-full max-w-3xl h-auto object-contain rounded-xl shadow-md border border-slate-200" />
              )}
            </div>
            <div className="p-6 bg-white border-t border-slate-100 flex justify-end gap-3">
              <button type="button" 
                onClick={() => setSelectedCert(null)}
                className="px-6 py-2.5 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-100 transition-colors"
              >
                Tutup
              </button>
              <button type="button" 
                onClick={() => handleDownload(selectedCert.id)}
                disabled={downloadingId === selectedCert.id}
                className="bg-[#7B61FF] hover:bg-[#684be3] text-white px-8 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-[#7B61FF]/30 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {downloadingId === selectedCert.id ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Mengunduh...</>
                ) : (
                  <><Download className="w-4 h-4" /> {isPdf(selectedCert) ? 'Unduh PDF' : 'Unduh'}</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="mb-8 px-4 sm:px-0 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 flex items-center gap-3">
            <Award className="w-8 h-8 text-[#7B61FF]" /> Sertifikat Saya
          </h1>
          <p className="text-slate-500 text-sm mt-2">Daftar penghargaan dan sertifikasi dari kelas yang telah kamu selesaikan.</p>
        </div>

        {/* SEARCH & FILTER BARU */}
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <input 
              type="text" 
              placeholder="Cari nama kursus..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#7B61FF] focus:ring-1 focus:ring-[#7B61FF] transition-all shadow-sm"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>
          
          <div className="relative">
            <button type="button" 
              onClick={() => setShowFilterMenu(!showFilterMenu)}
              className="bg-[#7B61FF] hover:bg-[#684be3] text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-[#7B61FF]/30 transition-all flex items-center justify-center gap-2 w-full sm:w-auto"
            >
              <Filter className="w-4 h-4" /> 
              <span>{filterType === 'Semua Tipe' ? 'Filter' : filterType}</span>
            </button>

            {/* Dropdown Menu Filter */}
            {showFilterMenu && (
              <>
                <div 
                  className="fixed inset-0 z-40"
                  onClick={() => setShowFilterMenu(false)}
                ></div>
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-100 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
                  <div className="px-4 py-2 bg-slate-50 border-b border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kategori Kelas</span>
                  </div>
                  {tipeOptions.map((type) => (
                    <button type="button"
                      key={type}
                      onClick={() => {
                        setFilterType(type);
                        setShowFilterMenu(false);
                      }}
                      className={`w-full text-left px-4 py-3 text-sm transition-colors flex items-center justify-between ${
                        filterType === type ? 'bg-[#7B61FF]/10 text-[#7B61FF] font-bold' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {type}
                      {filterType === type && <Check className="w-4 h-4" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* TAMPILAN DATA KOSONG (Jika filter tidak cocok) */}
      {filteredCertificates.length === 0 && (
        <div className="w-full bg-white rounded-3xl border border-slate-100 p-12 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
            <Search className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-2">Sertifikat tidak ditemukan</h3>
          <p className="text-sm text-slate-500">Tidak ada sertifikat yang cocok dengan pencarian atau filter yang dipilih.</p>
          <button type="button" 
            onClick={() => {setSearchQuery(''); setFilterType('Semua Tipe');}}
            className="mt-6 text-[#7B61FF] font-bold text-sm hover:underline"
          >
            Reset Pencarian
          </button>
        </div>
      )}

      {/* BENTO GRID SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 px-4 sm:px-0">
        
        {filteredCertificates.map((cert) => {
          
          if (cert.isFeatured) {
            return (
              <div key={cert.id} className="md:col-span-2 lg:col-span-2 bg-white rounded-[2rem] border border-slate-100 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col sm:flex-row group relative">
                
                <div className="w-full sm:w-2/5 aspect-[4/3] sm:aspect-auto bg-slate-100 p-6 flex items-center justify-center relative overflow-hidden border-b sm:border-b-0 sm:border-r border-slate-100">
                  <CertPreview
                    cert={cert}
                    className="w-[90%] h-auto object-cover rounded-md shadow-lg transform group-hover:scale-105 transition-transform duration-500 border border-slate-200 relative z-10"
                  />
                  <div className="absolute top-4 left-4 bg-emerald-500 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-md z-20">
                    <CheckCircle2 className="w-3 h-3" /> {cert.status}
                  </div>
                </div>

                <div className="w-full sm:w-3/5 p-6 sm:p-8 flex flex-col justify-center bg-white relative">
                  <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-[#7B61FF]/5 rounded-full blur-3xl pointer-events-none"></div>
                  
                  <span className="text-xs font-bold text-[#7B61FF] bg-indigo-50 px-3 py-1 rounded-full w-max mb-3">
                    Sertifikat Terbaru
                  </span>
                  
                  <h3 className="font-bold text-xl sm:text-2xl text-slate-800 mb-4 leading-tight">
                    {cert.nama}
                  </h3>
                  {cert.predikat && <p className="text-sm font-semibold text-slate-600 -mt-2 mb-4">{[cert.level, cert.predikat].filter(Boolean).join(' · ')}</p>}
                  
                  <div className="grid grid-cols-2 gap-4 mb-8">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Kode Sertifikat</p>
                      <p className="text-sm font-medium text-slate-700 flex items-center gap-2">
                        <Hash className="w-4 h-4 text-slate-400" /> {cert.kode}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Tanggal Terbit</p>
                      <p className="text-sm font-medium text-slate-700 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" /> {cert.tanggal}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-auto">
                    <button type="button" 
                      onClick={() => setSelectedCert(cert)}
                      className="flex-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 px-6 py-3 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2"
                    >
                      <Eye className="w-4 h-4" /> Lihat
                    </button>
                    <button type="button" 
                      onClick={() => handleDownload(cert.id)}
                      disabled={downloadingId === cert.id}
                      className="flex-1 bg-[#7B61FF] hover:bg-[#684be3] text-white px-6 py-3 rounded-xl text-sm font-bold shadow-md shadow-[#7B61FF]/30 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      {downloadingId === cert.id ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Mengunduh...</>
                      ) : (
                        <><Download className="w-4 h-4" /> {isPdf(cert) ? 'Unduh PDF' : 'Unduh'}</>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div key={cert.id} className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group relative">
              
              <div className="w-full aspect-[4/3] bg-slate-50 p-6 flex items-center justify-center relative overflow-hidden border-b border-slate-100">
                {cert.status === 'DITERBITKAN' ? (
                  <>
                    <CertPreview
                      cert={cert}
                      className="w-[75%] h-auto object-cover rounded shadow-md transform group-hover:scale-110 transition-transform duration-500 border border-slate-200 relative z-10"
                    />
                    <div className="absolute top-4 left-4 bg-emerald-100 text-emerald-700 text-[9px] font-bold px-2.5 py-1 rounded-md flex items-center gap-1 z-20">
                      <CheckCircle2 className="w-3 h-3" /> DITERBITKAN
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-24 h-16 bg-slate-200 rounded flex items-center justify-center border-2 border-dashed border-slate-300 relative z-10">
                      <Lock className="w-6 h-6 text-slate-400" />
                    </div>
                    <div className="absolute top-4 left-4 bg-slate-100 text-slate-500 text-[9px] font-bold px-2.5 py-1 rounded-md flex items-center gap-1 z-20">
                      {cert.status}
                    </div>
                  </>
                )}
              </div>

              <div className="p-6 flex-1 flex flex-col bg-white">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  {cert.tipe}
                </span>
                
                <h3 className={`font-bold text-base mb-4 leading-snug line-clamp-2 ${cert.status === 'DITERBITKAN' ? 'text-slate-800' : 'text-slate-500'}`}>
                  {cert.nama}
                </h3>
                
                {cert.status === 'DITERBITKAN' ? (
                  <div className="space-y-2 mb-6">
                    {cert.predikat && <p className="text-[11px] font-bold text-slate-700">{[cert.level, cert.predikat].filter(Boolean).join(' · ')}</p>}
                    <p className="text-[11px] font-medium text-slate-600 flex items-center gap-2">
                      <Hash className="w-3.5 h-3.5 text-slate-400" /> {cert.kode}
                    </p>
                    <p className="text-[11px] font-medium text-slate-600 flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" /> Diterbitkan: {cert.tanggal}
                    </p>
                    {cert.fileNote && <p className="text-[11px] text-amber-600">{cert.fileNote}</p>}
                  </div>
                ) : (
                  <div className="mb-6">
                    <p className="text-[11px] text-slate-400">
                      {cert.fileNote || 'Selesaikan seluruh modul dan tugas untuk mendapatkan sertifikat ini.'}
                    </p>
                  </div>
                )}

                <div className="mt-auto">
                  {cert.status === 'DITERBITKAN' ? (
                    <div className="flex gap-2">
                      <button type="button" 
                        onClick={() => setSelectedCert(cert)}
                        className="flex-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" /> Lihat
                      </button>
                      <button type="button" 
                        onClick={() => handleDownload(cert.id)}
                        disabled={downloadingId === cert.id}
                        className="flex-1 bg-[#FCA341] hover:bg-[#e89133] text-white py-2.5 rounded-xl text-xs font-bold shadow-sm transition-colors flex items-center justify-center gap-1.5 disabled:opacity-70 disabled:cursor-not-allowed"
                      >
                        {downloadingId === cert.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <><Download className="w-3.5 h-3.5" /> Unduh</>
                        )}
                      </button>
                    </div>
                  ) : (
                    cert.courseId ? (
                      <button type="button" onClick={() => continueCourse(cert)} className="w-full bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5">
                        Lanjutkan Kursus <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <p className="w-full text-center bg-slate-50 text-slate-400 py-2.5 rounded-xl text-xs font-bold">{cert.status === 'DICABUT' ? 'Hubungi admin untuk penggantian' : 'Menunggu penerbitan'}</p>
                    )
                  )}
                </div>
              </div>
            </div>
          );
        })}

      </div>
    </div>
  );
}

// Loads /peserta/sertifikat (Laravel API) and hands it to the page as `apiData`.
export default function Sertifikat(props) {
  const { data, loading, error, reload } = useApi('/peserta/sertifikat');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <SertifikatView {...props} apiData={data} reload={reload} />;
}
