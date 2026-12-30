import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen, Award, TrendingUp, PlayCircle, Info, Clock, FileText, Calendar as CalendarIcon, HelpCircle, PenTool,
  ChevronLeft, ChevronRight, Eye, EyeOff, ShieldCheck, X, ExternalLink, Youtube, Sparkles, Search, Filter, Video,
  CheckCircle2, Cloud, Radio, ChevronDown, Check,
} from 'lucide-react';

import scratchLogo from '../scratch-logo-scaled.webp';
import bannerImg from '../bener 1 dashboard siswa.png';

import { useApi } from '../lib/useApi';
import { useAuth } from '../context/AuthContext';
import BackButton from '../components/BackButton';
import { KartuRapor } from '../components/RaporSaya';
import KartuSertifikat from '../components/SertifikatSaya';

// Data comes from GET /api/v1/peserta/dashboard (only the logged-in student's own data).
const MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const pad2 = (n) => String(n).padStart(2, '0');
const toKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

const SOURCE_CONFIG = {
  youtube: { label: 'YouTube', Icon: Youtube, color: 'text-red-500', bgColor: 'bg-red-50' },
  drive: { label: 'Google Drive', Icon: Cloud, color: 'text-amber-500', bgColor: 'bg-amber-50' },
  zoom: { label: 'Zoom Live', Icon: Radio, color: 'text-blue-500', bgColor: 'bg-blue-50' },
};

export default function DashboardHome({ onOpenCourse, onBukaRapor, onBukaSertifikat }) {
  const [currentView, setCurrentView] = useState('home');
  const [showAccount, setShowAccount] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [activeVideo, setActiveVideo] = useState(null);

  const [infoCards, setInfoCards] = useState({
    kursus: false, poin: false, progress: false,
    inProgress: false, continueWatching: false, rangkuman: false
  });

  const { user } = useAuth();
  const { data, loading, error, reload } = useApi('/peserta/dashboard');
  const courses = data?.courses ?? [];
  const videos = data?.videos ?? [];
  const stats = data?.stats ?? {};
  const scratch = data?.scratch ?? null;
  const competency = data?.competency ?? { creativity: 0, program: 0, design: 0 };

  const completedCount = courses.filter((c) => c.progress >= 100).length;
  const tracked = courses.filter((c) => c.progress !== null && c.progress !== undefined);
  const avgProgress = tracked.length
    ? Math.round(tracked.reduce((sum, c) => sum + c.progress, 0) / tracked.length)
    : 0;

  // Calendar (events of the enrolled courses)
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selectedDate, setSelectedDate] = useState(() => toKey(new Date()));
  const todayKey = toKey(new Date());
  const eventsByDate = (data?.events ?? []).reduce((acc, ev) => {
    (acc[ev.date] = acc[ev.date] || []).push(ev);
    return acc;
  }, {});
  const daysInMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 0).getDate();
  const leadingBlanks = calMonth.getDay();
  const shiftMonth = (delta) => setCalMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));
  const selectedEvents = eventsByDate[selectedDate] ?? [];
  const selectedLabel = (() => { const [y, m, d] = selectedDate.split('-').map(Number); return `${d} ${MONTHS_ID[m - 1]} ${y}`; })();

  useEffect(() => {
    document.body.style.overflow = activeVideo ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [activeVideo]);

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') setActiveVideo(null); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const toggleInfo = (cardKey) => setInfoCards(prev => ({ ...prev, [cardKey]: !prev[cardKey] }));
  const handleHelpDesk = () => {
    const phoneNumber = "6288222232698";
    const message = encodeURIComponent("ada masalah dengan halaman lms");
    window.open(`https://wa.me/${phoneNumber}?text=${message}`, '_blank');
  };
  const openVideo = (video) => {
    if (video.source === 'zoom') { window.open(video.url, '_blank', 'noopener,noreferrer'); return; }
    setActiveVideo(video);
  };
  const closeVideo = () => setActiveVideo(null);
  const goBack = () => setCurrentView('home');

  // 🔗 HANDLER: Buka Course → Navigate ke Materi & Tugas
  const handleOpenCourse = (course) => {
    // MateriTugas opens the course stored under this key.
    if (course?.id) sessionStorage.setItem('lms.materi.courseId', String(course.id));
    onOpenCourse(course);
  };

  const InfoButton = ({ cardKey }) => (
    <button type="button" aria-label="Lihat Informasi" 
      onClick={() => toggleInfo(cardKey)}
      className={`p-1.5 rounded-full transition-colors duration-200 z-10 ${infoCards[cardKey] ? 'bg-indigo-50 text-[#7B61FF]' : 'text-slate-300 hover:bg-slate-50 hover:text-[#7B61FF]'}`}
      title="Lihat Informasi"
    >
      <Info className="w-4 h-4" />
    </button>
  );

  const InfoBox = ({ cardKey, title, description, absolute = false }) => {
    if (!infoCards[cardKey]) return null;
    return (
      <div className={`bg-indigo-50/90 backdrop-blur-sm rounded-xl p-3 border border-indigo-100 animate-in fade-in zoom-in-95 z-20 ${absolute ? 'absolute top-14 left-4 right-4 shadow-lg' : 'mb-4 mt-2'}`}>
        <h4 className="text-[10px] font-bold text-indigo-800 mb-1.5 uppercase tracking-wider">{title}</h4>
        <p className="text-[10px] text-slate-600 leading-relaxed">{description}</p>
      </div>
    );
  };

  if (currentView === 'courses') {
    return <AllCoursesView courses={courses} onBack={goBack} onOpenCourse={handleOpenCourse} />;
  }

  if (currentView === 'videos') {
    return <AllVideosView videos={videos} onBack={goBack} onPlay={openVideo} activeVideo={activeVideo} closeVideo={closeVideo} />;
  }

  return (
    <div className="w-full pb-10">
      {error && (
        <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between gap-3">
          <span>Gagal memuat data dashboard: {error.message}</span>
          <button type="button" onClick={reload} className="shrink-0 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-bold hover:bg-red-100">Coba lagi</button>
        </div>
      )}
      <div className={`grid grid-cols-1 xl:grid-cols-3 gap-6 transition-opacity ${loading ? 'opacity-60 pointer-events-none' : ''}`}>
        
        <div className="xl:col-span-2 flex flex-col space-y-6">
          
          {/* BANNER */}
          <div className="bg-gradient-to-r from-[#7B61FF] to-[#9B88FF] rounded-3xl p-6 md:p-8 flex items-center justify-between shadow-sm relative overflow-hidden">
            <div className="relative z-10 w-full md:w-2/3">
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm text-white text-[11px] font-bold px-3 py-1.5 rounded-full mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Selamat Datang</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white leading-tight mb-3">Halo, {user?.name || 'Peserta'}!</h2>
              <p className="text-white/90 text-sm leading-relaxed mb-6">
                Anda telah menjadi, <strong>Peserta</strong>{user?.sekolah?.nama ? <> di <strong>{user.sekolah.nama}</strong></> : null}.<br />
                sekarang anda bisa mengakses modul yang ada dalam lms ini<br />
              </p>
              <button type="button" onClick={handleHelpDesk} className="bg-white text-[#7B61FF] font-bold text-sm px-6 py-2.5 rounded-xl hover:bg-slate-50 transition-colors shadow-sm inline-flex items-center gap-2">
                <HelpCircle className="w-4 h-4" />
                <span>Help Desk</span>
              </button>
            </div>
            <div className="hidden md:flex absolute -right-12 lg:-right-20 top-1/2 -translate-y-1/2 w-72 h-72 lg:w-[22rem] lg:h-[22rem] items-center justify-end pointer-events-none">
              <img src={bannerImg} alt="Banner" className="w-full h-full object-contain object-right filter drop-shadow-2xl scale-[1.3] lg:scale-[1.5] origin-right translate-x-4 lg:translate-x-8" />
            </div>
          </div>

          <KartuRapor rapor={data?.rapor} onSemua={onBukaRapor} />
          <KartuSertifikat sertifikat={data?.sertifikatTerbaru} onSemua={onBukaSertifikat} />

          {/* BENTO STATS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
            <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between min-h-[140px] relative">
              <div className="flex justify-between items-start mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center"><BookOpen className="w-5 h-5" /></div>
                <InfoButton cardKey="kursus" />
              </div>
              <InfoBox cardKey="kursus" title="Info Kursus Selesai" description="Menampilkan jumlah modul materi yang telah berhasil kamu selesaikan 100%." absolute={true} />
              <div>
                <p className="text-slate-400 text-xs font-medium mb-1">Kursus Selesai</p>
                <div className="flex items-end gap-1.5">
                  <h3 className="text-2xl font-bold text-slate-800">{pad2(completedCount)}</h3>
                  <span className="text-xs text-slate-400 mb-1">/{pad2(courses.length)} Complete</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between min-h-[140px] relative">
              <div className="flex justify-between items-start mb-3">
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-400 flex items-center justify-center"><Award className="w-5 h-5" /></div>
                <InfoButton cardKey="poin" />
              </div>
              <InfoBox cardKey="poin" title="Info Poin" description="Total poin XP dari tugas, latihan, dan kuis." absolute={true} />
              <div>
                <p className="text-slate-400 text-xs font-medium mb-1">Poin Diperoleh</p>
                <div className="flex items-end gap-1.5">
                  <h3 className="text-2xl font-bold text-slate-800">{stats.poin ?? 0}</h3>
                  <span className="text-xs text-slate-400 mb-1">Points · rata-rata {stats.rataNilai ?? 0}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center justify-between min-h-[140px] relative">
              <InfoBox cardKey="progress" title="Info Progress" description="Persentase rata-rata progres belajar." absolute={true} />
              <div className="flex flex-col justify-between h-full w-full">
                <div className="flex justify-between items-start mb-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center"><TrendingUp className="w-5 h-5" /></div>
                  <InfoButton cardKey="progress" />
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-slate-400 text-xs font-medium mb-1">Progress</p>
                    <div className="flex items-end gap-1.5">
                      <h3 className="text-2xl font-bold text-slate-800">{avgProgress}</h3>
                      <span className="text-xs text-slate-400 mb-1">/100</span>
                    </div>
                  </div>
                  <div className="relative w-12 h-12 flex-shrink-0 mb-1">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path className="text-slate-100" strokeWidth="4" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                      <path className="text-[#7B61FF]" strokeDasharray={`${avgProgress}, 100`} strokeWidth="4" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center"><span className="text-[9px] font-bold text-slate-700">{avgProgress}%</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* =========================================
              IN PROGRESS — SEKARANG BISA DIKLIK
              ========================================= */}
          <div>
            <div className="flex items-center justify-between mb-2 mt-2">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-800">In progress learning content</h3>
                <InfoButton cardKey="inProgress" />
              </div>
              <button type="button" onClick={() => setCurrentView('courses')} className="text-xs text-[#7B61FF] font-bold hover:underline flex items-center gap-1">
                View all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <InfoBox cardKey="inProgress" title="Daftar Kursus Berlangsung" description="Klik salah satu kursus untuk membuka halaman Materi & Tugas." />
            
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-sm">
              {!loading && courses.length === 0 && (
                <p className="p-6 text-center text-xs text-slate-400">Anda belum terdaftar di kursus mana pun. Hubungi admin atau PIC sekolah.</p>
              )}
              {courses.slice(0, 2).map((course, i) => (
                <div 
                  key={course.id} 
                  onClick={() => handleOpenCourse(course)}
                  className={`flex flex-col md:flex-row md:items-center justify-between p-4 hover:bg-indigo-50/40 transition-colors gap-4 cursor-pointer group ${i === 0 ? 'border-b border-slate-100' : ''}`}
                >
                  <div className="flex items-center gap-4 flex-1">
                    <img src={course.thumbnail} alt={course.title} className="w-16 h-12 rounded-lg object-cover border border-slate-200 group-hover:scale-105 transition-transform" />
                    <div className="min-w-0">
                      <div className={`inline-flex items-center gap-1.5 text-[10px] font-semibold mb-1 px-2 py-0.5 rounded-md ${course.categoryColor}`}>
                        <BookOpen className="w-3 h-3" />
                        <span>{course.category}</span>
                      </div>
                      <h4 className="font-bold text-slate-800 text-sm line-clamp-1 group-hover:text-[#7B61FF] transition-colors">{course.title}</h4>
                    </div>
                  </div>
                  <div className="flex items-center justify-between md:w-[60%] lg:w-[50%] text-xs gap-3">
                    <div className="hidden sm:flex flex-col">
                      <span className="text-slate-400 mb-1">Content</span>
                      <div className="flex items-center gap-1.5 font-medium text-slate-700">
                        <FileText className="w-3 h-3 text-slate-400" />
                        <span>{course.materials} Material</span>
                      </div>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-slate-400 mb-1">Deadline</span>
                      <div className={`flex items-center gap-1.5 font-bold ${course.deadlineColor}`}>
                        <Clock className="w-3 h-3" />
                        <span>{course.deadline}</span>
                      </div>
                    </div>
                    <button type="button" 
                      onClick={(e) => { e.stopPropagation(); handleOpenCourse(course); }}
                      className={`px-4 py-2 rounded-xl font-bold transition-all text-xs ${course.action === 'Continue' ? 'border-2 border-slate-800 text-slate-800 group-hover:bg-slate-800 group-hover:text-white' : 'border border-slate-200 text-slate-700 group-hover:bg-slate-100'}`}
                    >
                      {course.action}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CONTINUE WATCHING */}
          <div>
            <div className="flex items-center justify-between mb-2 mt-2">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-800">Continue Watching</h3>
                <InfoButton cardKey="continueWatching" />
              </div>
              <button type="button" onClick={() => setCurrentView('videos')} className="text-xs text-[#7B61FF] font-bold hover:underline flex items-center gap-1">
                View All <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <InfoBox cardKey="continueWatching" title="Lanjutkan Menonton" description="Klik salah satu video untuk membuka player." />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {!loading && videos.length === 0 && (
                <p className="sm:col-span-2 p-6 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-100">Belum ada video dari kursus Anda.</p>
              )}
              {videos.slice(0, 2).map((video) => (
                <VideoCard key={video.id} video={video} onPlay={openVideo} />
              ))}
            </div>
          </div>
        </div>

        {/* KOLOM KANAN */}
        <div className="xl:col-span-1 flex flex-col space-y-6">
          
          {/* AKUN SCRATCH */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm relative overflow-hidden">
            <div className="flex items-start justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                  <img src={scratchLogo} alt="Scratch" className="w-8 h-8 object-contain" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Akun Scratch Murid</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">Akses untuk aplikasi Scratch</p>
                </div>
              </div>
              <button type="button" aria-label="Informasi" onClick={() => setShowSteps(!showSteps)} className={`p-1.5 rounded-full transition-colors duration-200 ${showSteps ? 'bg-indigo-50 text-[#7B61FF]' : 'text-slate-400 hover:bg-slate-50 hover:text-[#7B61FF]'}`}>
                <Info className="w-5 h-5" />
              </button>
            </div>

            {showSteps && (
              <div className="bg-indigo-50/50 rounded-2xl p-4 border border-indigo-100 mb-4 animate-in fade-in slide-in-from-top-2">
                <h4 className="text-[10px] font-bold text-indigo-800 mb-3 uppercase tracking-wider">Petunjuk Login Step-by-Step</h4>
                <div className="space-y-3">
                  {[
                    { n: 1, t: <>Buka aplikasi <span className="font-bold text-[#7B61FF]">Scratch</span>.</> },
                    { n: 2, t: <>Klik tombol <span className="font-bold">Sign In / Masuk</span>.</> },
                    { n: 3, t: <>Masukkan Username dan Password di bawah ini.</> },
                    { n: 4, t: <>Klik <span className="font-bold text-[#7B61FF]">Login</span> dan mulai membuat project.</> },
                  ].map((s) => (
                    <div key={s.n} className="flex gap-2.5 text-[11px] text-slate-600 items-start">
                      <div className="w-4 h-4 rounded-full bg-[#7B61FF] text-white flex items-center justify-center flex-shrink-0 font-bold text-[9px] mt-0.5">{s.n}</div>
                      <p>{s.t}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!scratch ? (
              <div className="bg-slate-50 rounded-2xl p-5 text-center border border-slate-100 text-[11px] text-slate-500">
                Akun Scratch belum tersedia. Hubungi admin atau mentor Anda.
              </div>
            ) : !showAccount ? (
              <div className="bg-slate-50 rounded-2xl p-5 text-center border border-slate-100 animate-in fade-in">
                <ShieldCheck className="w-8 h-8 text-[#7B61FF] mx-auto mb-2" />
                <p className="text-[11px] text-slate-500 mb-4 px-2">Kredensial disembunyikan untuk menjaga keamanan akun Anda.</p>
                <button type="button" onClick={() => setShowAccount(true)} className="w-full py-2.5 bg-white border border-[#7B61FF] text-[#7B61FF] rounded-xl text-xs font-bold hover:bg-[#7B61FF] hover:text-white transition-colors shadow-sm">
                  Cek Akun Sekarang
                </button>
              </div>
            ) : (
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-4 animate-in fade-in slide-in-from-bottom-2">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Username</span>
                  <div className="bg-white px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-[#7B61FF] mt-1 shadow-sm break-all">{scratch.username || '-'}</div>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Password</span>
                  <div className="flex items-center justify-between bg-white px-4 py-2.5 rounded-xl border border-slate-200 mt-1 shadow-sm">
                    <span className={`text-sm font-bold text-[#7B61FF] ${!showPassword && 'tracking-[0.2em] mt-1'}`}>
                      {showPassword ? (scratch.password || '-') : '••••••••'}
                    </span>
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-slate-400 hover:text-[#7B61FF] transition-colors bg-slate-50 p-1.5 rounded-lg">
                      {showPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                    </button>
                  </div>
                </div>
                <button type="button" onClick={() => {setShowAccount(false); setShowPassword(false);}} className="w-full text-center text-[11px] font-bold text-slate-400 hover:text-slate-600 mt-2 transition-colors uppercase tracking-wider">
                  Tutup Detail
                </button>
              </div>
            )}
          </div>

          {/* RANGKUMAN */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm relative overflow-hidden">
            <div className="absolute -top-4 -right-4 w-24 h-24 bg-blue-50 rounded-full blur-2xl -z-10"></div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-800">Rangkuman Pengembangan</h3>
                <InfoButton cardKey="rangkuman" />
              </div>
              <div className="bg-emerald-50 text-emerald-600 text-[10px] font-bold px-2 py-1 rounded-md">Siswa</div>
            </div>
            <InfoBox cardKey="rangkuman" title="Grafik Perkembangan" description="Evaluasi otomatis dari gurumu." />
            <div className="space-y-4">
              {[
                { label: 'Logika Pemrograman', val: competency.program, color: 'bg-[#7B61FF]', textColor: 'text-[#7B61FF]', desc: 'Rata-rata nilai program dari mentor.' },
                { label: 'Kreativitas', val: competency.creativity, color: 'bg-emerald-500', textColor: 'text-emerald-500', desc: 'Rata-rata nilai kreativitas dari mentor.' },
                { label: 'Desain', val: competency.design, color: 'bg-orange-400', textColor: 'text-orange-400', desc: 'Rata-rata nilai desain dari mentor.' },
              ].map((item, i) => (
                <div key={i}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-bold text-slate-700">{item.label}</span>
                    <span className={`font-bold ${item.textColor}`}>{item.val}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${item.color} rounded-full transition-all duration-1000`} style={{ width: `${item.val}%` }}></div>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1.5 leading-tight">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* CALENDAR */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-800">Kalender LMS</h3>
              <button type="button" aria-label="Kembali ke bulan ini" title="Bulan ini" onClick={() => { const d = new Date(); setCalMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }} className="text-slate-400 hover:text-slate-600"><CalendarIcon className="w-4 h-4" /></button>
            </div>
            <div className="flex items-center justify-between mb-4 bg-slate-50 rounded-xl p-2">
              <button type="button" aria-label="Sebelumnya" onClick={() => shiftMonth(-1)} className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-md transition-colors"><ChevronLeft className="w-4 h-4" /></button>
              <span className="text-sm font-bold text-slate-700">{MONTHS_ID[calMonth.getMonth()]} {calMonth.getFullYear()}</span>
              <button type="button" aria-label="Berikutnya" onClick={() => shiftMonth(1)} className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-md transition-colors"><ChevronRight className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center mb-5">
              {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(day => (<div key={day} className="text-[10px] font-bold text-slate-400 py-1">{day}</div>))}
              {[...Array(leadingBlanks)].map((_, i) => <div key={`blank-${i}`} />)}
              {[...Array(daysInMonth)].map((_, i) => {
                const key = toKey(new Date(calMonth.getFullYear(), calMonth.getMonth(), i + 1));
                const isSelected = key === selectedDate;
                const isToday = key === todayKey;
                const hasEvent = Boolean(eventsByDate[key]);
                return (
                  <div key={key} onClick={() => setSelectedDate(key)} className={`w-7 h-7 mx-auto flex items-center justify-center rounded-full text-xs cursor-pointer relative ${isSelected ? 'bg-[#7B61FF] text-white font-bold shadow-md shadow-[#7B61FF]/30' : isToday ? 'text-[#7B61FF] font-bold ring-1 ring-[#7B61FF]/40' : 'text-slate-600 hover:bg-slate-100 font-medium'}`}>
                    {i + 1}
                    {hasEvent && !isSelected && <span className="absolute bottom-1 w-1 h-1 bg-orange-400 rounded-full"></span>}
                  </div>
                );
              })}
            </div>
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-800 mb-2">Event {selectedDate === todayKey ? 'Hari Ini' : ''} ({selectedLabel})</p>
              {selectedEvents.length === 0 && <p className="text-[11px] text-slate-400">Tidak ada jadwal.</p>}
              {selectedEvents.map((ev, i) => (
                <div key={i} className="flex gap-3 items-start">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${ev.type === 'deadline' ? 'bg-orange-50 text-orange-500' : 'bg-blue-50 text-blue-500'}`}>
                    {ev.type === 'deadline' ? <PenTool className="w-4 h-4" /> : <CalendarIcon className="w-4 h-4" />}
                  </div>
                  <div><h4 className="text-sm font-bold text-slate-800">{ev.title}</h4><p className="text-[11px] text-slate-400">{ev.desc}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {activeVideo && <VideoModal video={activeVideo} onClose={closeVideo} />}
    </div>
  );
}

// ==========================================
// FILTER DROPDOWN (Reusable)
// ==========================================
function FilterDropdown({ categories, value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const currentLabel = value === 'all' ? 'Semua Kategori' : value;

  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button"
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all ${
          value !== 'all' 
            ? 'bg-[#7B61FF] text-white border-[#7B61FF] shadow-md shadow-[#7B61FF]/20' 
            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
        }`}
      >
        <Filter className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{currentLabel}</span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 py-2 animate-in fade-in slide-in-from-top-2 duration-150">
          <p className="px-4 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Filter Kategori</p>
          {categories.map((cat) => {
            const isActive = cat === value;
            return (
              <button type="button"
                key={cat}
                onClick={() => { onChange(cat); setOpen(false); }}
                className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 text-xs font-medium transition-colors text-left ${
                  isActive ? 'bg-indigo-50 text-[#7B61FF] font-bold' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{cat === 'all' ? 'Semua Kategori' : cat}</span>
                {isActive && <Check className="w-3.5 h-3.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ==========================================
// VIDEO CARD
// ==========================================
function VideoCard({ video, onPlay, large = false }) {
  const cfg = SOURCE_CONFIG[video.source] || SOURCE_CONFIG.youtube;
  const SourceIcon = cfg.Icon;

  return (
    <div 
      onClick={() => onPlay(video)}
      className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm group cursor-pointer hover:shadow-lg transition-all flex flex-col"
    >
      <div className="relative w-full aspect-video bg-slate-900 overflow-hidden">
        <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300" onError={(e) => { e.target.style.display = 'none'; }} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>
        
        <div className="absolute top-2 left-2">
          <span className={`backdrop-blur-sm bg-white/95 text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1 ${cfg.color}`}>
            <SourceIcon className="w-3 h-3" />
            {cfg.label}
          </span>
        </div>

        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-white/20 backdrop-blur-md rounded-full p-1 group-hover:scale-110 transition-transform">
            <PlayCircle className={`${large ? 'w-16 h-16' : 'w-12 h-12'} text-white drop-shadow-2xl`} />
          </div>
        </div>

        <span className="absolute bottom-2 right-2 bg-black/70 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-1 rounded-md">{video.duration}</span>

        <div className="absolute inset-x-0 top-2 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="bg-black/70 backdrop-blur-sm text-white text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1.5">
            <PlayCircle className="w-3 h-3" /> 
            {video.source === 'zoom' ? 'Buka Zoom' : 'Klik untuk putar'}
          </span>
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <h4 className={`font-bold text-slate-800 ${large ? 'text-sm' : 'text-xs'} line-clamp-2 mb-1 group-hover:text-[#7B61FF] transition-colors`}>{video.title}</h4>
        <p className="text-[10px] text-slate-500 mb-3">{video.channel}</p>
        
        {video.watched > 0 ? (
          <div className="mt-auto">
            <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-[#7B61FF] rounded-full" style={{ width: `${video.watched}%` }}></div>
            </div>
            <p className="text-[9px] text-slate-400 mt-1 text-right font-medium">{video.watched}% Watched</p>
          </div>
        ) : (
          <div className="mt-auto flex items-center gap-1.5 text-[10px] font-bold">
            <CheckCircle2 className="w-3 h-3 text-slate-300" />
            <span className="text-slate-400">Belum ditonton</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// VIDEO MODAL
// ==========================================
function VideoModal({ video, onClose }) {
  const cfg = SOURCE_CONFIG[video.source] || SOURCE_CONFIG.youtube;
  const SourceIcon = cfg.Icon;

  let embedUrl = '';
  if (video.source === 'youtube') embedUrl = `https://www.youtube.com/embed/${video.youtubeId || video.id}?autoplay=1&rel=0&modestbranding=1`;
  else if (video.source === 'drive') embedUrl = `https://drive.google.com/file/d/${video.driveId}/preview`;

  return (
    <div className="fixed inset-0 z-[999] bg-slate-900/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200" onClick={onClose}>
      <div className="w-full max-w-5xl bg-slate-900 rounded-2xl md:rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-4 duration-300" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 px-4 md:px-5 py-3 bg-slate-800 border-b border-slate-700">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cfg.bgColor}`}>
              <SourceIcon className={`w-4 h-4 ${cfg.color}`} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-white truncate">{video.title}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                <span>{cfg.label}</span><span>•</span><span>{video.channel}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <a href={video.url} target="_blank" rel="noreferrer" className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-[11px] font-bold transition-colors" title={`Buka di ${cfg.label}`}>
              <ExternalLink className="w-3.5 h-3.5" /> Buka di {cfg.label}
            </a>
            <button type="button" aria-label="Tutup" onClick={onClose} className="p-2 bg-slate-700 hover:bg-red-500 text-slate-200 hover:text-white rounded-lg transition-colors" title="Tutup">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative w-full aspect-video bg-black">
          <iframe src={embedUrl} title={video.title} className="absolute inset-0 w-full h-full" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
        </div>

        <div className="px-4 md:px-5 py-3 bg-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <Info className="w-3.5 h-3.5 text-[#7B61FF]" />
            <span>
              {video.source === 'drive' && 'Jika video tidak muncul, klik "Buka di Google Drive".'}
              {video.source === 'youtube' && 'Video berjalan otomatis saat modal terbuka.'}
            </span>
          </div>
          <button type="button" onClick={onClose} className="w-full sm:w-auto px-5 py-2 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-[#7B61FF]/30 shrink-0">
            Selesai Menonton
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// VIEW: All Courses (dengan Dropdown Filter)
// ==========================================
function AllCoursesView({ courses, onBack, onOpenCourse }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const categories = ['all', ...new Set(courses.map(c => c.category))];

  const filtered = courses.filter(c => {
    const matchSearch = String(c.title ?? '').toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || c.category === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div className="w-full pb-10 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <BackButton onClick={onBack} label="Kembali ke Dashboard" />
          <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-[#7B61FF]" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Semua Kursus</h1>
        </div>
        <p className="text-sm text-slate-500">Menampilkan {filtered.length} dari {courses.length} kursus tersedia</p>
      </div>

      {/* Search + Dropdown Filter */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3 sm:p-4 mb-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input 
              type="text" 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              placeholder="Cari kursus..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#7B61FF] focus:bg-white focus:ring-2 focus:ring-[#7B61FF]/20 transition-all" 
            />
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>
          <FilterDropdown categories={categories} value={filter} onChange={setFilter} />
        </div>

        {/* Active filter indicator */}
        {filter !== 'all' && (
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Filter aktif:</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#7B61FF] text-white rounded-lg text-[10px] font-bold">
              {filter}
              <button type="button" aria-label="Tutup" onClick={() => setFilter('all')} className="hover:bg-white/20 rounded-full p-0.5 transition-colors">
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          </div>
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(course => (
            <div 
              key={course.id} 
              onClick={() => onOpenCourse(course)}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg hover:border-[#7B61FF]/30 transition-all overflow-hidden flex flex-col group cursor-pointer"
            >
              <div className="relative aspect-video bg-slate-50 flex items-center justify-center overflow-hidden">
                <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                <div className="absolute top-2.5 left-2.5">
                  <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md backdrop-blur-sm bg-white/90 ${course.categoryColor}`}>
                    <BookOpen className="w-3 h-3" /> {course.category}
                  </span>
                </div>
                {course.progress === 100 && (
                  <div className="absolute top-2.5 right-2.5">
                    <span className="bg-emerald-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-md flex items-center gap-1.5 shadow-md">
                      <CheckCircle2 className="w-3 h-3" /> Selesai
                    </span>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-2 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="bg-black/70 backdrop-blur-sm text-white text-[10px] font-bold px-3 py-1 rounded-full">
                    Buka Materi
                  </span>
                </div>
              </div>
              <div className="p-4 flex flex-col flex-1">
                <h3 className="font-bold text-slate-800 text-sm line-clamp-2 mb-2 group-hover:text-[#7B61FF] transition-colors">{course.title}</h3>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 mb-3">
                  <div className="flex items-center gap-1"><FileText className="w-3 h-3" /><span>{course.materials} Material</span></div>
                  <div className="flex items-center gap-1"><Clock className="w-3 h-3" /><span className={course.deadlineColor}>{course.deadline}</span></div>
                </div>
                <div className="mt-auto space-y-2">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span className="text-slate-500">Progress</span>
                    <span className={course.progress === 100 ? 'text-emerald-500' : 'text-[#7B61FF]'}>
                      {course.progress === null ? 'Belum dimulai' : `${course.progress}%`}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${course.progress === 100 ? 'bg-emerald-500' : 'bg-[#7B61FF]'}`} style={{ width: `${course.progress || 0}%` }}></div>
                  </div>
                  <button type="button" className={`w-full mt-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    course.action === 'Continue' ? 'bg-[#7B61FF] text-white group-hover:bg-[#684be3] shadow-md shadow-[#7B61FF]/20' 
                    : course.action === 'Review' ? 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100' 
                    : 'bg-slate-50 text-slate-700 group-hover:bg-slate-100 border border-slate-200'
                  }`}>
                    {course.action === 'Continue' ? 'Lanjutkan Belajar' : course.action === 'Review' ? 'Review Materi' : 'Mulai Belajar'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="font-bold text-slate-800 mb-1">Kursus tidak ditemukan</h3>
          <p className="text-xs text-slate-500">Coba ubah kata kunci atau filter kategori.</p>
        </div>
      )}
    </div>
  );
}

// ==========================================
// VIEW: All Videos (dengan Dropdown Filter)
// ==========================================
function AllVideosView({ videos, onBack, onPlay, activeVideo, closeVideo }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const categories = ['all', ...new Set(videos.map(v => v.category))];

  const filtered = videos.filter(v => {
    const matchSearch = String(v.title ?? '').toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || v.category === filter;
    return matchSearch && matchFilter;
  });

  const totalVideos = videos.length;

  return (
    <div className="w-full pb-10 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <BackButton onClick={onBack} label="Kembali ke Dashboard" />
          <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center">
            <Video className="w-5 h-5 text-[#7B61FF]" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Video Pembelajaran Scratch</h1>
        </div>
        <p className="text-sm text-slate-500">Menampilkan {filtered.length} dari {totalVideos} video pembelajaran</p>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
            <Video className="w-5 h-5 text-[#7B61FF]" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Video</p>
            <p className="text-lg font-bold text-slate-800">{totalVideos}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5 text-amber-500" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Drive</p>
            <p className="text-lg font-bold text-slate-800">{videos.filter(v => v.source === 'drive').length}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5 text-blue-500" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Zoom</p>
            <p className="text-lg font-bold text-slate-800">{videos.filter(v => v.source === 'zoom').length}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3 sm:p-4 mb-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input 
              type="text" 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              placeholder="Cari video..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#7B61FF] focus:bg-white focus:ring-2 focus:ring-[#7B61FF]/20 transition-all" 
            />
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>
          <FilterDropdown categories={categories} value={filter} onChange={setFilter} />
        </div>

        {filter !== 'all' && (
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Filter aktif:</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#7B61FF] text-white rounded-lg text-[10px] font-bold">
              {filter}
              <button type="button" aria-label="Tutup" onClick={() => setFilter('all')} className="hover:bg-white/20 rounded-full p-0.5 transition-colors">
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          </div>
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((video) => (
            <VideoCard key={video.id} video={video} onPlay={onPlay} large={true} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="font-bold text-slate-800 mb-1">Video tidak ditemukan</h3>
          <p className="text-xs text-slate-500">Coba ubah kata kunci atau filter kategori.</p>
        </div>
      )}

      {activeVideo && <VideoModal video={activeVideo} onClose={closeVideo} />}
    </div>
  );
}