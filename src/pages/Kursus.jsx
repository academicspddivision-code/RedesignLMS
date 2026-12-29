import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Loader2, CalendarDays, Clock } from 'lucide-react';
import { useApi } from '../lib/useApi';
import { takeFocusTarget } from '../lib/ui';
import { Search, MonitorPlay, Calendar, MapPin, Share2, Heart, MessageCircle } from 'lucide-react';
import BackButton from '../components/BackButton';
import { useToast } from '../components/Toast';
import { salin } from '../components/Rahasia';
import { useParamUrl } from '../lib/useParamUrl';

const FAVORIT_KEY = 'lms.kursus.favorit';
const bacaFavorit = () => { try { const v = JSON.parse(localStorage.getItem(FAVORIT_KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };

export default function Kursus({ onNavigate }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [kursusId, setKursusId] = useParamUrl('kursus');
  const [favorit, setFavorit] = useState(bacaFavorit);
  const [toast, notify] = useToast();
  const [tab, setTab] = useState('kursus');
  const [highlightActivity, setHighlightActivity] = useState(null);

  // =========================================
  // FUNGSI DAFTAR VIA WHATSAPP
  // =========================================
  const handleDaftarWA = (courseTitle) => {
    const phoneNumber = "6288222232698"; // Nomor WA Anda
    const message = encodeURIComponent(`Halo, saya tertarik dan ingin mendaftar materi pembelajaran: *${courseTitle}*. Mohon informasi lebih lanjut.`);
    window.open(`https://wa.me/${phoneNumber}?text=${message}`, '_blank');
  };

  // =========================================
  // DATA: GET /api/v1/peserta/kursus (+ /peserta/kegiatan)
  // =========================================
  const { data: coursesRaw, loading, error, reload } = useApi('/peserta/kursus');
  const kegiatan = useApi(tab === 'kegiatan' ? '/peserta/kegiatan' : null);
  const coursesData = coursesRaw || [];
  const selectedCourse = coursesData.find((c) => String(c.id) === kursusId) || null;
  const setSelectedCourse = (c) => setKursusId(c ? c.id : '');

  const bagikan = async (course) => {
    const url = `${window.location.origin}${window.location.pathname}?kursus=${course.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: course.title, url }); return; } catch (err) { if (err.name === 'AbortError') return; }
    }
    if (await salin(url)) notify('success', 'Link kursus disalin.');
    else notify('error', 'Link tidak bisa disalin otomatis.');
  };
  const ubahFavorit = (course) => {
    const ada = favorit.includes(course.id);
    const baru = ada ? favorit.filter((id) => id !== course.id) : [...favorit, course.id];
    try { localStorage.setItem(FAVORIT_KEY, JSON.stringify(baru)); } catch { notify('error', 'Browser menolak menyimpan favorit.'); return; }
    setFavorit(baru);
    notify('success', ada ? 'Dihapus dari favorit.' : 'Ditambahkan ke favorit. Kursus ini tampil lebih dulu di browser ini.');
  };
  const categories = useMemo(() => [...new Set(coursesData.map((c) => c.category))], [coursesData]);

  // Opened from the topbar search: show that course / the Kegiatan tab.
  useEffect(() => {
    if (!coursesRaw) return;
    const focus = takeFocusTarget(['course', 'activity']);
    if (!focus) return;
    if (focus.type === 'activity') {
      setTab('kegiatan');
      setHighlightActivity(focus.id);
    } else {
      const found = coursesRaw.find((c) => c.id === focus.id);
      if (found) setSelectedCourse(found);
    }
  }, [coursesRaw]);

  // =========================================
  // FILTERING LOGIC
  // =========================================
  const filteredCourses = coursesData
    .filter(course => {
      const matchCategory = activeCategory === 'Semua' || course.category === activeCategory;
      const matchStatus = statusFilter === 'Semua' || (statusFilter === 'Diikuti' ? course.enrolled : !course.enrolled);
      const term = searchQuery.toLowerCase();
      const matchSearch = String(course.title ?? '').toLowerCase().includes(term) || (course.provider || '').toLowerCase().includes(term);
      return matchCategory && matchStatus && matchSearch;
    })
    // favourites first, then enrolled courses
    .sort((x, y) => Number(favorit.includes(y.id)) - Number(favorit.includes(x.id)) || Number(y.enrolled) - Number(x.enrolled));

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Segera Hadir': return 'text-blue-500';
      case 'Tersedia': return 'text-emerald-500';
      case 'Selesai': return 'text-slate-500';
      default: return 'text-slate-500';
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'Technology': return 'text-purple-600 border-purple-200 bg-purple-50';
      case 'Design': return 'text-orange-500 border-orange-200 bg-orange-50';
      case 'Business & Marketing': return 'text-emerald-600 border-emerald-200 bg-emerald-50';
      default: return 'text-slate-600 border-slate-200 bg-slate-50';
    }
  };

  // =========================================
  // TAMPILAN 1: HALAMAN DETAIL KURSUS
  // =========================================
  if (selectedCourse) {
    const data = selectedCourse.detail;
    
    return (
      <div className="w-full min-h-screen bg-white">
        {toast}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-sans">
          

          {/* --- HEADER KURSUS (GRID ATAS) --- */}
          <div className="flex flex-col lg:flex-row gap-10 mb-10">
            
            {/* Kiri: Gambar Cover (Lebih Lebar) */}
            <div className="lg:w-7/12 rounded-2xl overflow-hidden bg-slate-100 shadow-sm border border-slate-100">
              <img src={selectedCourse.image} alt={selectedCourse.title} className="w-full h-[300px] lg:h-[400px] object-cover" />
            </div>

            {/* Kanan: Info & Action */}
            <div className="lg:w-5/12 flex flex-col justify-center">
              <p className="text-sm font-medium text-slate-500 mb-1">{data.startTime}</p>
              <p className="text-xs font-bold text-orange-500 mb-4">{data.countdown}</p>
              
              <div className="flex items-start gap-3 mb-4">
                <BackButton onClick={() => setKursusId('')} label="Kembali ke daftar kursus" className="mt-0.5" />
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-800 leading-tight min-w-0 break-words">{selectedCourse.title}</h1>
              </div>
              
              <div className="flex items-start gap-2 text-slate-600 text-sm mb-4">
                <MapPin className="w-5 h-5 flex-shrink-0 mt-0.5 text-slate-400" />
                <p>{data.location}</p>
              </div>
              
              <div className="inline-block mb-8">
                <span className="bg-slate-100 text-slate-600 text-xs font-bold px-3 py-1 rounded-md border border-slate-200 uppercase tracking-wider">
                  {selectedCourse.category}
                </span>
              </div>

              {/* Aksi */}
              <div className="flex items-center gap-4 mb-4">
                <button type="button" onClick={() => bagikan(selectedCourse)} className="flex items-center gap-2 text-slate-600 hover:text-blue-600 text-sm font-medium transition-colors">
                  <Share2 className="w-4 h-4" /> Bagikan
                </button>
                <button type="button" aria-pressed={favorit.includes(selectedCourse.id)} onClick={() => ubahFavorit(selectedCourse)} className={`flex items-center gap-2 hover:text-red-500 text-sm font-medium transition-colors ${favorit.includes(selectedCourse.id) ? 'text-red-500' : 'text-slate-600'}`}>
                  <Heart className={`w-4 h-4 ${favorit.includes(selectedCourse.id) ? 'fill-current' : ''}`} /> Favorit
                </button>
              </div>
              
              {selectedCourse.enrolled ? (
                <>
                  <button type="button"
                    onClick={() => { sessionStorage.setItem('lms.materi.courseId', String(selectedCourse.id)); onNavigate?.('materi-tugas'); }}
                    className="w-full bg-[#7B61FF] hover:bg-[#684be3] text-white font-bold py-3.5 rounded-lg shadow-md hover:shadow-lg transition-all text-base flex justify-center items-center gap-2 mb-3"
                  >
                    <BookOpen className="w-5 h-5" />
                    Buka Materi & Tugas
                  </button>
                  <p className="text-[11px] text-emerald-600 font-semibold text-center px-4 flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Anda sudah terdaftar di kursus ini.
                  </p>
                </>
              ) : (
                <>
                  {/* TOMBOL DAFTAR VIA WA */}
                  <button type="button"
                    onClick={() => handleDaftarWA(selectedCourse.title)}
                    className="w-full bg-[#1A73E8] hover:bg-[#1557B0] text-white font-bold py-3.5 rounded-lg shadow-md hover:shadow-lg transition-all text-base flex justify-center items-center gap-2 mb-3"
                  >
                    <MessageCircle className="w-5 h-5" />
                    Daftar Sekarang via WhatsApp
                  </button>
                  <p className="text-[11px] text-slate-500 text-center px-4 leading-relaxed">
                    Pendaftaran dilakukan secara langsung melalui admin via WhatsApp. Anda akan dipandu untuk proses selanjutnya.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* --- GRID INFO SINGKAT --- */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 pb-10 border-b border-slate-200">
            <div>
              <p className="text-sm font-bold text-slate-800 mb-1">Tingkat Kursus (Level):</p>
              <p className="text-sm text-slate-600">{data.courseLevel}</p>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800 mb-1">Bahasa Pengantar:</p>
              <p className="text-sm text-slate-600">{selectedCourse.language}</p>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800 mb-1">Format Pembelajaran:</p>
              <p className="text-sm text-slate-600">{data.format}</p>
            </div>
          </div>

          {/* --- KONTEN MATERI / DESKRIPSI --- */}
          <div className="space-y-10 text-sm text-slate-700 leading-relaxed mb-12 max-w-4xl">
            
            {/* Deskripsi */}
            <div>
              <h3 className="font-bold text-xl text-slate-800 mb-3">Tentang Kelas Ini</h3>
              <p className="whitespace-pre-line text-base text-slate-600">{data.about || 'Belum ada deskripsi.'}</p>
            </div>

            {/* Rincian Materi */}
            <div className="bg-slate-50 p-6 sm:p-8 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-[#7B61FF] text-white p-2 rounded-lg">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800">Rincian Materi & Modul</h3>
                  <p className="text-slate-500 font-medium">{data.meetings}</p>
                </div>
              </div>
              
              {data.modules.length === 0 && (
                <p className="mt-6 text-slate-400">Materi untuk kursus ini belum diunggah.</p>
              )}
              <ul className="space-y-3 mt-6">
                {data.modules.map((modul, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-slate-700 bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                    <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0 font-bold text-xs mt-0.5">
                      {idx + 1}
                    </div>
                    <span className="font-medium text-base">{modul}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Persyaratan */}
            {data.prerequisites.length > 0 && (
              <div>
                <h3 className="font-bold text-lg text-slate-800 mb-3">Persyaratan Peserta</h3>
                <ul className="list-disc pl-5 space-y-2 text-slate-600 text-base">
                  {data.prerequisites.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }


  // =========================================
  // TAMPILAN 2: HALAMAN DAFTAR KURSUS UTAMA
  // =========================================
  return (
    <div className="w-full min-h-screen bg-white pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 font-sans">
        
        {/* Search Bar & Title */}
        <div className="pt-12 pb-10 flex flex-col items-center justify-center">
          <div className="relative w-full max-w-2xl mb-8">
            <input 
              type="text" 
              placeholder="Apa yang ingin Anda pelajari hari ini?" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-6 pr-12 py-4 rounded-full border border-slate-200 text-sm text-slate-700 shadow-sm focus:outline-none focus:border-[#7B61FF] focus:ring-2 focus:ring-[#7B61FF]/20 transition-all"
            />
            <Search className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          </div>

          {/* Tabs: Kursus / Kegiatan */}
          <div className="inline-flex bg-slate-100 rounded-full p-1 mb-6">
            {[['kursus', 'Kursus'], ['kegiatan', 'Kegiatan Saya']].map(([key, label]) => (
              <button type="button"
                key={key}
                onClick={() => setTab(key)}
                className={`px-5 py-2 rounded-full text-sm font-bold transition-all ${tab === key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'kursus' && (
            <div className="flex flex-col items-center gap-3">
              {/* Status */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {['Semua', 'Diikuti', 'Tersedia'].map((s) => (
                  <button type="button"
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all ${statusFilter === s ? 'bg-[#7B61FF] text-white border-[#7B61FF]' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}
                  >
                    {s === 'Semua' ? 'Semua Status' : s === 'Diikuti' ? 'Kursus Saya' : 'Belum Diikuti'}
                  </button>
                ))}
              </div>
              {/* Filter Kategori Chips (from the data) */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                {['Semua', ...categories].map((cat) => (
                  <button type="button"
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition-all border ${activeCategory === cat ? 'bg-slate-800 text-white border-slate-800 shadow-md' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                  >
                    {cat !== 'Semua' && <MonitorPlay className="w-4 h-4" />}
                    {cat === 'Semua' ? 'Semua Kategori' : cat}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {tab === 'kegiatan' ? (
          <KegiatanList state={kegiatan} highlight={highlightActivity} />
        ) : loading && !coursesRaw ? (
          <div className="py-20 flex items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin" /> Memuat kursus...
          </div>
        ) : error && !coursesRaw ? (
          <div className="max-w-xl mx-auto p-5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between gap-3">
            <span>Gagal memuat kursus: {error.message}</span>
            <button type="button" onClick={reload} className="shrink-0 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-bold">Coba lagi</button>
          </div>
        ) : filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredCourses.map((course) => (
              <div key={course.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col h-full group">
                
                <div className="h-48 relative overflow-hidden bg-slate-100">
                  <img 
                    src={course.image} 
                    alt={course.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                  {course.enrolled && (
                    <span className="absolute top-3 left-3 bg-emerald-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-md flex items-center gap-1 shadow">
                      <CheckCircle2 className="w-3 h-3" /> Kursus Saya
                    </span>
                  )}
                </div>

                <div className="p-6 flex flex-col flex-1">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600">
                      {course.category}
                    </span>
                    <span className={`text-[11px] font-bold ${getStatusStyle(course.status)}`}>
                      {course.status}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-800 text-lg leading-snug mb-3 line-clamp-2">
                    {course.title}
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed line-clamp-3 mb-4">
                    {course.description || 'Belum ada deskripsi.'}
                  </p>
                  <p className="text-xs text-slate-400 font-medium mb-6">
                    {course.provider}
                  </p>

                  <div className="mt-auto pt-5 border-t border-slate-100">
                    <div className="flex justify-between items-center text-xs text-slate-500 font-medium mb-5">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span>{course.date}</span>
                      </div>
                      <span>{course.language}</span>
                    </div>
                    
                    <button type="button" 
                      onClick={() => setSelectedCourse(course)}
                      className="w-full py-3 text-sm font-bold rounded-xl transition-colors border border-[#7B61FF] text-[#7B61FF] hover:bg-[#7B61FF] hover:text-white"
                    >
                      Detail Kursus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="w-10 h-10 text-slate-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">
              {coursesData.length === 0 ? 'Belum ada kursus untuk Anda' : 'Materi tidak ditemukan'}
            </h3>
            <p className="text-base text-slate-500">
              {coursesData.length === 0
                ? 'Belum ada kursus yang Anda ikuti atau yang dibuka untuk jenjang Anda.'
                : 'Coba gunakan kata kunci lain atau ubah filter Anda.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// =========================================
// TAB KEGIATAN: GET /api/v1/peserta/kegiatan
// =========================================
function KegiatanList({ state, highlight }) {
  const { data, loading, error, reload } = state;
  const list = data || [];

  if (loading && !data) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500 text-sm">
        <Loader2 className="w-5 h-5 animate-spin" /> Memuat kegiatan...
      </div>
    );
  }
  if (error && !data) {
    return (
      <div className="max-w-xl mx-auto p-5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between gap-3">
        <span>Gagal memuat kegiatan: {error.message}</span>
        <button type="button" onClick={reload} className="shrink-0 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-bold">Coba lagi</button>
      </div>
    );
  }
  if (list.length === 0) {
    return (
      <div className="text-center py-20">
        <CalendarDays className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-slate-800 mb-2">Belum ada kegiatan</h3>
        <p className="text-base text-slate-500">Kegiatan yang Anda ikuti atau yang dibuka untuk jenjang Anda akan muncul di sini.</p>
      </div>
    );
  }

  const stateStyle = {
    'Berlangsung': 'bg-emerald-50 text-emerald-600',
    'Akan Datang': 'bg-blue-50 text-blue-600',
    'Selesai': 'bg-slate-100 text-slate-500',
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {list.map((a) => (
        <div
          key={a.id}
          className={`bg-white rounded-2xl border p-6 shadow-sm flex flex-col gap-3 ${highlight === a.id ? 'border-[#7B61FF] ring-2 ring-[#7B61FF]/20' : 'border-slate-200'}`}
        >
          <div className="flex items-center justify-between gap-3">
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md ${stateStyle[a.state] || stateStyle['Selesai']}`}>{a.state}</span>
            {a.joined ? (
              <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Terdaftar</span>
            ) : (
              <span className="text-[11px] font-bold text-slate-400">Belum terdaftar</span>
            )}
          </div>
          <h3 className="font-bold text-slate-800 text-lg leading-snug">{a.title}</h3>
          {a.description && <p className="text-sm text-slate-500 line-clamp-3">{a.description}</p>}
          <div className="mt-auto pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
            <p className="flex items-center gap-2"><Clock className="w-3.5 h-3.5 text-slate-400" /> {a.start} – {a.end}</p>
            <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {a.location}</p>
            {a.registeredAt && <p className="text-[11px] text-slate-400">Terdaftar sejak {a.registeredAt}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
