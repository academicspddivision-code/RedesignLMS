import React, { useState, useRef, useEffect } from 'react';
import { 
  ChevronLeft, ChevronRight, ChevronDown, ChevronUp,
  FileText, PlayCircle, CheckCircle2, Circle, Clock, Signal, Info,
  Layers, Search, ArrowLeft, MonitorPlay, UploadCloud, Check,
  Code, Menu, X, Briefcase, Download, ExternalLink, Award,
  UserCheck, Cpu, Save, Copy, RotateCcw, Send,
  Eye, Trash2, FolderOpen, Plus, Monitor, Smartphone,
  HelpCircle, Sparkles, ArrowRight, Folder,
  Maximize2, Minimize2, PanelLeftClose, PanelLeftOpen,
  Presentation, Cloud, Radio, BookOpen
} from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import RincianPertemuan from '../components/RincianPertemuan';
import { takeFocusTarget } from '../lib/ui';
import ApiState from '../components/ApiState';
// ===== DATA LESSONS (Grouped per Pertemuan, Mix Video + Slide) =====
// Lesson tanpa video (source 'slide') -> slide dari isi lessons.konten
const htmlToBullets = (html = '') => {
  const text = html.replace(/<\/(p|li|h\d|div)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
  return text.split('\n').map((s) => s.trim()).filter(Boolean);
};

function MateriTugasView({ apiData, reload, onSelectCourse, startView = 'grid' }) {
  // ===== DATA dari GET /api/v1/peserta/materi?course_id= =====
  // courses: kursus yang diikuti, course: kursus terpilih, lessons: materi per pertemuan, assignments: tugas
  const COURSES = apiData.courses;
  const COURSE = apiData.course;
  const ASSIGNMENTS = apiData.assignments;
  const LESSON_LIST = apiData.lessons;
  const LESSON_SLIDES = Object.fromEntries(LESSON_LIST.map((l, i) => {
    if (l.source !== 'slide') return [i, []];
    const bullets = htmlToBullets(l.konten);
    const chunks = [];
    for (let k = 0; k < Math.max(bullets.length, 1); k += 4) chunks.push(bullets.slice(k, k + 4));
    return [i, chunks.map((b, n) => ({
      title: l.title + (chunks.length > 1 ? ` (${n + 1}/${chunks.length})` : ''),
      subtitle: l.pertemuanTitle,
      bullets: b.length ? b : ['Materi belum memiliki isi teks. Lihat lampiran di bawah bila ada.'],
      files: n === 0 ? [...(l.files || []), ...(l.attachments || [])] : [],
    }))];
  }));

  const [currentView, setCurrentView] = useState(startView);
  const [activeTab, setActiveTab] = useState('overview'); 
  const [overviewSubTab, setOverviewSubTab] = useState('deskripsi'); 
  const [expandedModules, setExpandedModules] = useState([1]); 
  
  // Upload
  const [uploadSubmitted, setUploadSubmitted] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadLink, setUploadLink] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);

  // RPP
  const [downloadingRPP, setDownloadingRPP] = useState(false);
  const [rppDownloaded, setRppDownloaded] = useState(false);

  // Editor
  const [projectSubmitted, setProjectSubmitted] = useState(false);
  const [htmlCode, setHtmlCode] = useState(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Project Siswa</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; background: #f8fafc; color: #334155; }
    h1 { color: #7B61FF; margin-top: 0; font-size: 24px; }
    p { color: #64748b; line-height: 1.6; }
    .card { background: white; padding: 24px; border-radius: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
    .btn { background: #7B61FF; color: white; border: none; padding: 10px 20px; border-radius: 10px; font-weight: bold; cursor: pointer; }
    .btn:hover { background: #684be3; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Start Creating Your Page</h1>
    <p>Ini adalah halaman kosong HTML. Kamu bisa langsung mengedit kode di sebelah kiri!</p>
    <button class="btn" onclick="alert('Tombol berfungsi!')">Uji Tombol Interaktif</button>
  </div>
</body>
</html>`);
  const [codeSaved, setCodeSaved] = useState(false);
  const [previewFlash, setPreviewFlash] = useState(false);
  const [previewMode, setPreviewMode] = useState('desktop');
  const [mobilePanel, setMobilePanel] = useState('editor');
  const [showSidebar, setShowSidebar] = useState(false);
  const [pageSearch, setPageSearch] = useState('');
  const lineNumRef = useRef(null);

  // Tour
  const [showTour, setShowTour] = useState(true);
  const [tourStep, setTourStep] = useState(0);

  // Learning
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSidebarMobile, setShowSidebarMobile] = useState(false);

  // Watched Tracking
  const [watchedLessons, setWatchedLessons] = useState(new Set());

  const activeLesson = LESSON_LIST[currentLessonIndex];
  const isSlideLesson = activeLesson?.source === 'slide';
  const currentSlides = isSlideLesson ? (LESSON_SLIDES[currentLessonIndex] || []) : [];
  const currentSlide = currentSlides[Math.min(slideIndex, Math.max(currentSlides.length - 1, 0))];
  const totalWatched = watchedLessons.size;
  const progressPercent = LESSON_LIST.length ? Math.round((totalWatched / LESSON_LIST.length) * 100) : 0;

  // Group lessons by pertemuan untuk sidebar
  const pertemuanGroups = LESSON_LIST.reduce((acc, lesson) => {
    if (!acc[lesson.pertemuan]) acc[lesson.pertemuan] = { title: lesson.pertemuanTitle, lessons: [] };
    acc[lesson.pertemuan].lessons.push(lesson);
    return acc;
  }, {});

  // Handlers
  const toggleModule = (id) => {
    setExpandedModules(prev => prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]);
  };

  // Kirim project editor -> POST /api/v1/peserta/projects (tabel projects)
  const handleProjectSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!COURSE) return;
    try {
      await api.post('/peserta/projects', { course_id: COURSE.id, title: `Project ${COURSE.title}`.slice(0, 255), html_code: htmlCode || '<!-- kosong -->' });
      setProjectSubmitted(true);
      setShowTour(false);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSaveCode = () => { setCodeSaved(true); setTimeout(() => setCodeSaved(false), 2000); };
  const handlePreview = () => { setPreviewFlash(true); setTimeout(() => setPreviewFlash(false), 900); if (window.innerWidth < 1024) setMobilePanel('preview'); };
  const handleCopyCode = async () => {
    try { await navigator.clipboard.writeText(htmlCode); window.alert('✅ Kode disalin ke clipboard!'); }
    catch { window.alert('Kode tidak dapat disalin otomatis.'); }
  };
  const handleClearCode = () => {
    if (window.confirm('Hapus semua kode di editor?')) { setHtmlCode(''); setCodeSaved(false); }
  };

  const handleFileSelect = (file) => {
    setUploadedFile(file); setUploadProgress(0);
    let p = 0;
    const interval = setInterval(() => { p += 20; setUploadProgress(p); if (p >= 100) clearInterval(interval); }, 120);
  };
  // Upload tugas -> POST /api/v1/peserta/tugas/{assignment} (tabel assignment_submissions)
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(
    () => (ASSIGNMENTS.find((a) => !a.submission) || ASSIGNMENTS[0])?.id ?? null
  );
  const selectedAssignment = ASSIGNMENTS.find((a) => a.id === selectedAssignmentId) || null;
  const [uploadError, setUploadError] = useState('');
  const handleUploadSubmit = async () => {
    if ((!uploadedFile && !uploadLink) || !selectedAssignment) return;
    setUploadError('');
    const form = new FormData();
    if (uploadedFile) form.append('file_submission', uploadedFile);
    if (uploadLink) form.append('link_scratch', uploadLink);
    try {
      await api.post(`/peserta/tugas/${selectedAssignment.id}`, form);
      setUploadSubmitted(true);
    } catch (err) {
      setUploadError(err.message);
    }
  };
  const handleResetUpload = () => { setUploadSubmitted(false); setUploadedFile(null); setUploadLink(''); setUploadProgress(0); reload(); };

  // RPP = link Google Drive dari admin (courses.rpp_drive_link), silabus = courses.silabus_pdf
  const handleDownloadRPP = () => {
    const url = COURSE?.rppUrl || COURSE?.silabusUrl;
    if (!url) { alert('RPP / silabus untuk kursus ini belum diunggah admin.'); return; }
    window.open(url, '_blank', 'noopener');
    setRppDownloaded(true);
  };

  const goToLesson = (index) => {
    if (index < 0 || index >= LESSON_LIST.length) return;
    setCurrentLessonIndex(index);
    setSlideIndex(0);
    setShowSidebarMobile(false);
  };
  const handlePrevLesson = () => goToLesson(currentLessonIndex - 1);
  const handleNextLesson = () => goToLesson(currentLessonIndex + 1);

  const handlePrevSlide = () => {
    if (slideIndex > 0) setSlideIndex(slideIndex - 1);
    else handlePrevLesson();
  };
  const handleNextSlide = () => {
    if (slideIndex < currentSlides.length - 1) setSlideIndex(slideIndex + 1);
    else handleNextLesson();
  };

  const markAsWatched = (lessonId) => {
    setWatchedLessons(prev => { const next = new Set(prev); next.add(lessonId); return next; });
  };
  const toggleWatched = (lessonId) => {
    setWatchedLessons(prev => {
      const next = new Set(prev);
      if (next.has(lessonId)) next.delete(lessonId);
      else next.add(lessonId);
      return next;
    });
  };
  const isLessonWatched = (id) => watchedLessons.has(id);

  const toggleFullscreen = () => {
    const el = document.documentElement;
    if (!isFullscreen) {
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const tourSteps = [
    { title: "Selamat Datang di Project Editor! 🎉", desc: "Tulis kode HTML langsung dan lihat hasilnya real-time.", icon: Sparkles, color: "#7B61FF" },
    { title: "Sidebar Projects & Pages", desc: "Klik ikon panel kiri atas untuk membuka sidebar.", icon: FolderOpen, color: "#38BDF8" },
    { title: "Editor HTML dengan Line Numbers", desc: "Tulis kode HTML. Setiap baris punya nomor.", icon: Code, color: "#10B981" },
    { title: "Live Preview Real-time", desc: "Hasil kode tampil di panel kanan. Desktop ↔ Mobile.", icon: Monitor, color: "#F59E0B" },
    { title: "Siap Dikirim! 🚀", desc: "Klik 'Kirim Project' setelah selesai.", icon: Send, color: "#7B61FF" },
  ];
  const handleNextTour = () => { if (tourStep < tourSteps.length - 1) setTourStep(tourStep + 1); else { setShowTour(false); setTourStep(0); } };
  const handlePrevTour = () => { if (tourStep > 0) setTourStep(tourStep - 1); };
  const skipTour = () => { setShowTour(false); setTourStep(0); };

  // Source config helper
  const getSourceConfig = (source) => {
    if (source === 'zoom') return { Icon: Radio, label: 'Zoom', color: 'text-blue-600 bg-blue-50' };
    if (source === 'drive') return { Icon: Cloud, label: 'Drive', color: 'text-amber-600 bg-amber-50' };
    return { Icon: Presentation, label: 'Materi', color: 'text-indigo-600 bg-indigo-50' };
  };

  // ==========================================
  // GRID VIEW
  // ==========================================
  if (currentView === 'grid') {
    return (
      <div className="w-full pb-10 animate-in fade-in duration-300 font-sans">
        <div className="mb-8 px-4 sm:px-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">Materi & Project</h1>
          <p className="text-slate-500 text-sm mt-1">Lanjutkan proses belajarmu, pantau kurikulum RPP, dan selesaikan Capstone Project.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 px-4 sm:px-0">
          {COURSES.length === 0 && (
            <div className="col-span-full bg-white rounded-3xl border border-slate-100 p-10 text-center text-slate-400 text-sm">
              Kamu belum terdaftar di kursus mana pun.
            </div>
          )}
          {COURSES.map((c, idx) => {
            const theme = [
              { grad: 'from-[#7B61FF] to-[#5C45D6]', text: 'text-[#7B61FF]', bar: 'bg-[#7B61FF]', Icon: MonitorPlay },
              { grad: 'from-[#38BDF8] to-[#0284C7]', text: 'text-[#0284C7]', bar: 'bg-[#38BDF8]', Icon: Code },
              { grad: 'from-[#10B981] to-[#059669]', text: 'text-[#059669]', bar: 'bg-[#10B981]', Icon: Layers },
            ][idx % 3];
            const isCurrent = COURSE && c.id === COURSE.id;
            const pct = isCurrent ? progressPercent : 0;
            return (
              <div key={c.id} onClick={() => (isCurrent ? setCurrentView('detail') : onSelectCourse?.(c.id))} className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col cursor-pointer group">
                <div className={`h-40 bg-gradient-to-br ${theme.grad} p-6 flex flex-col justify-between relative overflow-hidden`}>
                  <div className="absolute -right-6 -top-6 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="flex justify-between items-start relative z-10">
                    <span className="bg-white/20 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5"><FileText className="w-3 h-3" /> {c.lessons} Materi</span>
                    {c.category && <span className="bg-[#FFCA3A] text-slate-800 text-[10px] font-bold px-3 py-1.5 rounded-lg shadow-sm">{c.category}</span>}
                  </div>
                  <div className="relative z-10">
                    <div className={`w-12 h-12 bg-white rounded-xl shadow-lg flex items-center justify-center ${theme.text} transform group-hover:-translate-y-2 transition-transform duration-300`}>
                      <theme.Icon className="w-6 h-6" />
                    </div>
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col bg-white">
                  <h3 className="font-bold text-lg text-slate-800 mb-2 leading-tight">{c.title}</h3>
                  <p className="text-sm text-slate-500 mb-6 line-clamp-2">{c.meetings} pertemuan{c.mentor ? ` • Mentor: ${c.mentor}` : ''}</p>
                  <div className="mt-auto">
                    <div className="flex justify-between items-center text-xs font-bold mb-2">
                      <span className="text-slate-500 flex items-center gap-1"><Signal className="w-3.5 h-3.5 text-emerald-500"/> {isCurrent ? (COURSE.level || '-') : 'Buka kursus'}</span>
                      <span className={theme.text}>{isCurrent ? `${pct}% Selesai` : ''}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full ${theme.bar} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ==========================================
  // DETAIL VIEW
  // ==========================================
  if (currentView === 'detail') {
    return (
      <div className="w-full pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-in fade-in slide-in-from-right-4 duration-300 font-sans">

        <button onClick={() => setCurrentView('grid')} className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-[#7B61FF] mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Modul
        </button>

        {/* HERO */}
        <div className="bg-white rounded-[2rem] p-5 sm:p-6 md:p-10 border border-slate-100 shadow-sm mb-6 md:mb-8 flex flex-col md:flex-row gap-6 md:gap-8 items-center relative overflow-hidden">
          <div className="hidden md:block absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-[#7B61FF]/10 to-transparent rounded-bl-full pointer-events-none"></div>

          <div className="w-full md:w-1/2 flex flex-col items-start justify-center z-10">
            <div className="bg-indigo-50 text-[#7B61FF] text-[10px] font-bold px-3 py-1.5 rounded-lg mb-4 uppercase">{COURSE?.category || 'Kursus'}</div>
            <h1 className="text-xl sm:text-2xl md:text-4xl font-bold text-slate-800 leading-tight mb-4">{COURSE?.title}</h1>
            <p className="text-slate-500 text-xs sm:text-sm mb-6 md:mb-8 leading-relaxed line-clamp-3">{COURSE?.description || 'Materi dan tugas dari mentor kamu.'}</p>
            <div className="w-full max-w-md space-y-2 mb-2">
              <div className="flex justify-between text-xs font-bold text-slate-600">
                <span>Progress Belajar</span>
                <span className="text-[#7B61FF]">{progressPercent}% • {totalWatched}/{LESSON_LIST.length} Selesai</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-[#7B61FF] rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
              </div>
            </div>
          </div>

          <div className="w-full md:w-1/2 aspect-video bg-slate-900 rounded-2xl flex items-center justify-center overflow-hidden relative shadow-lg group cursor-pointer" onClick={() => setCurrentView('learning')}>
            <div className="absolute inset-0 bg-gradient-to-tr from-[#7B61FF]/40 to-transparent mix-blend-overlay"></div>
            <PlayCircle className="w-12 h-12 md:w-16 md:h-16 text-white/90 drop-shadow-lg group-hover:scale-110 transition-transform z-10" />
            <div className="absolute bottom-2 left-2 right-2 md:bottom-4 md:left-4 md:right-4 flex justify-between items-center z-10">
              <span className="bg-black/60 backdrop-blur-md text-white text-[10px] md:text-xs font-bold px-2 py-1 md:px-3 md:py-1.5 rounded-lg">Lanjutkan Belajar</span>
              <span className="text-white text-[10px] md:text-xs font-medium drop-shadow-md">{LESSON_LIST.length} Materi</span>
            </div>
          </div>
        </div>

        {/* TABS */}
        <div className="flex gap-3 md:gap-6 border-b border-slate-200 mb-6 md:mb-8 overflow-x-auto hide-scrollbar pb-1">
          <button onClick={() => setActiveTab('overview')} className={`pb-4 px-1 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${activeTab === 'overview' ? 'border-[#7B61FF] text-[#7B61FF]' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>Overview & RPP</button>
          <button onClick={() => setActiveTab('pertemuan')} className={`pb-4 px-1 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${activeTab === 'pertemuan' ? 'border-[#7B61FF] text-[#7B61FF]' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>Pertemuan</button>
          <button onClick={() => setActiveTab('kurikulum')} className={`pb-4 px-1 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${activeTab === 'kurikulum' ? 'border-[#7B61FF] text-[#7B61FF]' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>Kurikulum & Modul</button>
          <button onClick={() => setActiveTab('upload')} className={`pb-4 px-1 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'upload' ? 'border-[#7B61FF] text-[#7B61FF]' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>
            <UploadCloud className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Upload Tugas
            {uploadSubmitted ? <span className="bg-emerald-100 text-emerald-600 text-[9px] px-1.5 py-0.5 rounded-md font-bold">Terkirim</span> : <span className="bg-amber-100 text-amber-600 text-[9px] px-1.5 py-0.5 rounded-md font-bold">Pending</span>}
          </button>
          <button onClick={() => setActiveTab('project')} className={`pb-4 px-1 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'project' ? 'border-[#7B61FF] text-[#7B61FF]' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>
            <Briefcase className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Project
            {projectSubmitted ? <span className="bg-emerald-100 text-emerald-600 text-[9px] px-1.5 py-0.5 rounded-md font-bold">Submitted</span> : <span className="bg-amber-100 text-amber-600 text-[9px] px-1.5 py-0.5 rounded-md font-bold">Wajib</span>}
          </button>
        </div>

        {/* TAB PERTEMUAN: tujuan, kegiatan, dan lampiran tiap sesi */}
        {activeTab === 'pertemuan' && COURSE && <RincianPertemuan path={`/peserta/kursus/${COURSE.id}/pertemuan`} showOwn />}

        {/* TAB OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="animate-in fade-in slide-in-from-bottom-2 space-y-6 md:space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
              {[
                { icon: UserCheck, bg: 'bg-indigo-50', color: 'text-[#7B61FF]', label: 'Instruktur Utama', val: COURSE?.mentor || '-' },
                { icon: Clock, bg: 'bg-emerald-50', color: 'text-emerald-600', label: 'Jumlah Pertemuan', val: `${COURSE?.meetings ?? 0} Pertemuan` },
                { icon: Cpu, bg: 'bg-amber-50', color: 'text-amber-600', label: 'Kategori / Program', val: [COURSE?.category, COURSE?.program].filter(Boolean).join(' • ') || '-' },
                { icon: Award, bg: 'bg-purple-50', color: 'text-purple-600', label: 'Sertifikat Kelulusan', val: COURSE?.hasCertificate ? 'Sudah Terbit' : 'Belum Terbit' },
              ].map((m, i) => (
                <div key={i} className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm flex items-center gap-3 sm:gap-4">
                  <div className={`w-10 h-10 sm:w-12 sm:h-12 ${m.bg} ${m.color} rounded-xl flex items-center justify-center shrink-0`}><m.icon className="w-5 h-5 sm:w-6 sm:h-6" /></div>
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-xs text-slate-400 font-medium">{m.label}</p>
                    <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">{m.val}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl md:rounded-3xl overflow-hidden shadow-sm">
              <div className="flex border-b border-slate-200 bg-slate-50/50">
                <button onClick={() => setOverviewSubTab('deskripsi')} className={`flex-1 py-3 md:py-4 px-3 md:px-6 text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-colors ${overviewSubTab === 'deskripsi' ? 'text-[#7B61FF] border-b-2 border-[#7B61FF] bg-white' : 'text-slate-500 hover:text-slate-700'}`}>
                  <Info className="w-4 h-4"/> <span className="hidden sm:inline">Deskripsi Umum</span><span className="sm:hidden">Deskripsi</span>
                </button>
                <button onClick={() => setOverviewSubTab('rpp')} className={`flex-1 py-3 md:py-4 px-3 md:px-6 text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-colors ${overviewSubTab === 'rpp' ? 'text-[#7B61FF] border-b-2 border-[#7B61FF] bg-white' : 'text-slate-500 hover:text-slate-700'}`}>
                  <FileText className="w-4 h-4"/> <span className="hidden sm:inline">Rencana Pelaksanaan Pembelajaran (RPP)</span><span className="sm:hidden">RPP</span>
                </button>
              </div>

              <div className="p-4 md:p-8">
                {overviewSubTab === 'deskripsi' && (
                  <div className="space-y-6 animate-in fade-in">
                    <div>
                      <h4 className="text-xs font-bold text-[#7B61FF] mb-2 uppercase tracking-wider">Tentang Modul Ini</h4>
                      <p className="text-xs md:text-sm text-slate-600 leading-relaxed whitespace-pre-line">{COURSE?.description || 'Belum ada deskripsi kursus.'}</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <h5 className="font-bold text-sm text-slate-800 mb-2">Ringkasan Materi</h5>
                        <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4">
                          <li>{LESSON_LIST.filter((l) => l.source !== 'slide').length} video / sesi live</li>
                          <li>{LESSON_LIST.filter((l) => l.source === 'slide').length} materi bacaan</li>
                          <li>{ASSIGNMENTS.length} tugas ({ASSIGNMENTS.filter((a) => a.submission).length} sudah dikumpulkan)</li>
                        </ul>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <h5 className="font-bold text-sm text-slate-800 mb-2">Level & Program</h5>
                        <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4">
                          <li>Level: {COURSE?.level || '-'}</li>
                          <li>Program: {COURSE?.program || '-'}</li>
                          <li>Mentor: {COURSE?.mentor || '-'}</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {overviewSubTab === 'rpp' && (
                  <div className="space-y-6 animate-in fade-in">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-xs sm:text-sm text-slate-800">Dokumen Silabus & RPP Format PDF</h4>
                        <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">Unduh RPP resmi untuk keperluan administrasi.</p>
                      </div>
                      <button onClick={handleDownloadRPP} disabled={downloadingRPP} className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition-all shrink-0 ${rppDownloaded ? 'bg-emerald-500 hover:bg-emerald-600 text-white' : 'bg-[#7B61FF] hover:bg-[#684be3] text-white'} disabled:opacity-70`}>
                        {downloadingRPP ? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>Mengunduh...</>) : rppDownloaded ? (<><Check className="w-4 h-4" /> Dibuka</>) : (<><Download className="w-4 h-4" /> Buka RPP / Silabus</>)}
                      </button>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Rincian Pertemuan ({COURSE?.pertemuan?.length ?? 0} Pertemuan)</h4>
                      {(COURSE?.pertemuan ?? []).map((m) => ({
                        p: `Pertemuan ${m.no}`, t: m.tanggal || '', h: m.judul, d: m.deskripsi || '',
                      })).map((item, i, arr) => (
                        <div key={i} className="p-3 md:p-4 border border-slate-200 rounded-2xl">
                          <div className="flex justify-between items-center mb-2 gap-2 flex-wrap">
                            <span className={`text-[10px] md:text-xs font-bold px-2 md:px-2.5 py-1 rounded-md ${i === arr.length - 1 ? 'text-emerald-600 bg-emerald-50' : 'text-[#7B61FF] bg-indigo-50'}`}>{item.p}</span>
                            <span className="text-[10px] md:text-xs text-slate-400">{item.t}</span>
                          </div>
                          <h5 className="font-bold text-xs md:text-sm text-slate-800 mb-1">{item.h}</h5>
                          <p className="text-[11px] md:text-xs text-slate-500">{item.d}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== TAB KURIKULUM (Grouped per Pertemuan) ===== */}
        {activeTab === 'kurikulum' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
            <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-2xl">
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Total Progress Modul</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">{totalWatched} dari {LESSON_LIST.length} materi selesai</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-[#7B61FF]">{progressPercent}%</span>
              </div>
            </div>

            {Object.entries(pertemuanGroups).map(([num, group]) => {
              const groupWatched = group.lessons.filter(l => isLessonWatched(l.id)).length;
              const groupTotal = group.lessons.length;
              const isComplete = groupWatched === groupTotal;
              return (
                <div key={num} className={`bg-white border ${isComplete ? 'border-emerald-300 shadow-md' : 'border-slate-200 shadow-sm'} rounded-2xl overflow-hidden transition-all`}>
                  <div className="flex items-center justify-between p-4 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${isComplete ? 'bg-emerald-500 text-white' : 'bg-[#7B61FF] text-white'}`}>
                        {isComplete ? <Check className="w-5 h-5" strokeWidth={3} /> : num}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-800 text-sm md:text-base truncate">{group.title}</h3>
                        <p className="text-[10px] text-slate-400 mt-0.5">{groupWatched}/{groupTotal} selesai</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-2 md:p-3 space-y-2">
                    {group.lessons.map((item) => {
                      const watched = isLessonWatched(item.id);
                      const isActive = item.id === currentLessonIndex;
                      const cfg = getSourceConfig(item.source);
                      const SourceIcon = cfg.Icon;
                      return (
                        <div 
                          key={item.id} 
                          onClick={() => { goToLesson(item.id); setCurrentView('learning'); }}
                          className={`flex items-center justify-between gap-2 px-3 py-3 md:px-4 md:py-4 rounded-xl cursor-pointer transition-all ${
                            isActive ? 'bg-white border-2 border-[#7B61FF] shadow-sm' 
                            : watched ? 'bg-emerald-50/40 border border-emerald-100' 
                            : 'bg-slate-50/50 border border-transparent hover:border-slate-200 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
                            {watched ? (
                              <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shrink-0 shadow-sm">
                                <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                              </div>
                            ) : isActive ? (
                              <div className="w-6 h-6 rounded-full border-[3px] border-[#7B61FF] animate-pulse shrink-0"></div>
                            ) : (
                              <Circle className="w-6 h-6 text-slate-300 shrink-0" />
                            )}
                            <div className="min-w-0 flex-1">
                              <span className={`text-[11px] md:text-sm block truncate ${
                                isActive ? 'font-bold text-[#7B61FF]' 
                                : watched ? 'text-emerald-700 font-medium' 
                                : 'text-slate-700 font-medium'
                              }`}>
                                {item.title}
                              </span>
                              {item.description && (
                                <span className="text-[10px] text-slate-400 block truncate mt-0.5">{item.description}</span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded ${cfg.color}`}>
                              <SourceIcon className="w-3 h-3" /> {cfg.label}
                            </span>
                            {watched && <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100 px-2 py-1 rounded hidden md:inline-block">Selesai</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB UPLOAD */}
        {activeTab === 'upload' && (
          <div className="animate-in fade-in slide-in-from-bottom-2">
            <div className="bg-white rounded-2xl md:rounded-3xl border border-slate-100 shadow-sm p-5 sm:p-6 md:p-10">
              <div className="flex items-start gap-3 md:gap-4 mb-6 md:mb-8">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-indigo-50 rounded-2xl flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 md:w-6 md:h-6 text-[#7B61FF]" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-base md:text-xl font-bold text-slate-800">Upload Tugas</h2>
                  <p className="text-[11px] md:text-sm text-slate-500 mt-1">Unggah file project Scratch (<span className="font-bold text-slate-700">.sb3</span>) atau laporan PDF.</p>
                </div>
              </div>

              {ASSIGNMENTS.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400 bg-slate-50 rounded-2xl border border-slate-100">
                  Belum ada tugas dari mentor untuk kursus ini.
                </div>
              ) : !uploadSubmitted ? (
                <>
                  {/* Pilih tugas (tabel assignments) */}
                  <div className="mb-5">
                    <label className="block text-xs font-bold text-slate-700 mb-2">Pilih Tugas</label>
                    <select value={selectedAssignmentId ?? ''} onChange={(e) => setSelectedAssignmentId(Number(e.target.value))}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 font-medium focus:outline-none focus:border-[#7B61FF]">
                      {ASSIGNMENTS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.pertemuan ? `P${a.pertemuan} • ` : ''}{a.judul}{a.submission ? ' (sudah dikumpulkan)' : ''}
                        </option>
                      ))}
                    </select>
                    {selectedAssignment && (
                      <div className="mt-3 text-[11px] text-slate-500 space-y-1">
                        {selectedAssignment.deadline && <p>Deadline: <span className="font-bold text-slate-700">{new Date(selectedAssignment.deadline).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</span></p>}
                        {selectedAssignment.deskripsi && <p className="whitespace-pre-line">{selectedAssignment.deskripsi.replace(/<[^>]+>/g, '')}</p>}
                        {selectedAssignment.file && <a href={selectedAssignment.file} target="_blank" rel="noreferrer" className="text-[#7B61FF] font-bold underline">Lampiran tugas</a>}
                        {selectedAssignment.submission && (
                          <p className="text-emerald-600 font-bold">
                            Sudah dikumpulkan{selectedAssignment.submission.nilai != null ? ` • Nilai: ${selectedAssignment.submission.nilai}` : ''}{selectedAssignment.submission.feedback ? ` • ${selectedAssignment.submission.feedback}` : ''}
                            {' '}(mengirim lagi akan mengganti berkas sebelumnya)
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                  {uploadError && (
                    <div className="mb-5 rounded-xl bg-red-50 border border-red-100 text-red-600 text-xs font-medium px-4 py-3">{uploadError}</div>
                  )}
                  <label className={`relative block border-2 border-dashed rounded-2xl md:rounded-3xl p-6 sm:p-10 md:p-16 flex flex-col items-center justify-center text-center transition-all cursor-pointer group ${uploadedFile ? 'border-[#7B61FF] bg-indigo-50/40' : 'border-slate-200 hover:border-[#7B61FF] hover:bg-slate-50'}`}>
                    <div className={`w-14 h-14 md:w-20 md:h-20 rounded-full flex items-center justify-center mb-4 md:mb-5 transition-all ${uploadedFile ? 'bg-[#7B61FF]' : 'bg-slate-100 group-hover:bg-indigo-50'}`}>
                      {uploadedFile ? <CheckCircle2 className="w-7 h-7 md:w-10 md:h-10 text-white" /> : <UploadCloud className="w-7 h-7 md:w-10 md:h-10 text-slate-400 group-hover:text-[#7B61FF] transition-colors" />}
                    </div>
                    {uploadedFile ? (
                      <>
                        <p className="text-sm md:text-base font-bold text-slate-800 mb-1 break-all">{uploadedFile.name}</p>
                        <p className="text-[11px] md:text-xs text-slate-500">{(uploadedFile.size / 1024 / 1024).toFixed(2)} MB • File siap dikirim</p>
                        {uploadProgress > 0 && uploadProgress < 100 && (
                          <div className="w-full max-w-xs mt-4 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-[#7B61FF] transition-all duration-200" style={{ width: `${uploadProgress}%` }}></div>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <p className="text-sm md:text-base font-bold text-slate-800 mb-1">Klik atau seret file ke sini</p>
                        <p className="text-[11px] md:text-xs text-slate-400">Maksimal: 50MB (.zip, .sb3, .pdf)</p>
                      </>
                    )}
                    <input type="file" className="hidden" accept=".sb3,.zip,.pdf" onChange={(e) => { const f = e.target.files && e.target.files[0]; if (f) handleFileSelect(f); }} />
                  </label>

                  <div className="flex items-center gap-4 my-5 md:my-6">
                    <div className="flex-1 h-px bg-slate-200"></div>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Atau</span>
                    <div className="flex-1 h-px bg-slate-200"></div>
                  </div>

                  <div className="mb-5 md:mb-6">
                    <label className="block text-xs font-bold text-slate-700 mb-2">Lampirkan Link Publik (Scratch / Drive)</label>
                    <div className="relative">
                      <input type="url" value={uploadLink} onChange={(e) => setUploadLink(e.target.value)} placeholder="https://scratch.mit.edu/projects/..."
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 font-medium focus:outline-none focus:border-[#7B61FF] focus:bg-white focus:ring-2 focus:ring-[#7B61FF]/20 transition-all" />
                      <ExternalLink className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 md:p-4 bg-amber-50 border border-amber-100 rounded-2xl mb-5 md:mb-6">
                    <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-amber-800">Perhatian Sebelum Submit</p>
                      <p className="text-[11px] text-amber-700 mt-1 break-words">Pastikan file project Scratch (.sb3) sudah di-share atau disatukan dengan dokumentasi dalam .zip</p>
                    </div>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 sm:justify-end">
                    <button onClick={() => { setUploadedFile(null); setUploadLink(''); setUploadProgress(0); }} disabled={!uploadedFile && !uploadLink}
                      className="px-6 py-3 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 rounded-xl text-xs font-bold transition-all">Bersihkan</button>
                    <button onClick={handleUploadSubmit} disabled={!uploadedFile && !uploadLink}
                      className="px-6 sm:px-8 py-3 bg-[#7B61FF] hover:bg-[#684be3] disabled:bg-slate-200 disabled:cursor-not-allowed text-white disabled:text-slate-400 rounded-xl text-xs font-bold shadow-md shadow-[#7B61FF]/30 disabled:shadow-none transition-all flex items-center justify-center gap-2">
                      <Send className="w-4 h-4" /> Kirim Tugas
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-4 md:space-y-6">
                  <div className="flex items-start sm:items-center gap-3 md:gap-4 p-4 md:p-5 bg-emerald-50 rounded-2xl border border-emerald-100">
                    <div className="w-12 h-12 md:w-14 md:h-14 bg-emerald-500 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/20">
                      <Check className="w-6 h-6 md:w-7 md:h-7" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm md:text-base text-emerald-800">Tugas Berhasil Dikirimkan!</h4>
                      <p className="text-[11px] md:text-xs text-emerald-600 mt-1 break-all">{uploadedFile ? uploadedFile.name : uploadLink} • Dikirim pada {new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button onClick={handleResetUpload} className="text-xs font-bold text-slate-500 hover:text-[#7B61FF] underline transition-colors">Unggah Ulang Berkas</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB PROJECT (SAMA seperti sebelumnya) */}
        {activeTab === 'project' && (
          <div className="animate-in fade-in slide-in-from-bottom-2 space-y-5 md:space-y-6">
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl md:rounded-3xl p-5 md:p-8 text-white shadow-xl">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 md:gap-4 mb-4 md:mb-6">
                <div>
                  <span className="bg-[#7B61FF] text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">Tugas Akhir Kursus</span>
                  <h3 className="text-base md:text-2xl font-bold mt-2">Project Web: {COURSE?.title}</h3>
                </div>
                <div className="text-left md:text-right">
                  <p className="text-[10px] md:text-xs text-slate-400">Penilaian</p>
                  <p className="text-xs md:text-sm font-bold text-amber-400">oleh {COURSE?.mentor || 'mentor'}</p>
                </div>
              </div>
              <p className="text-[11px] md:text-sm text-slate-300 leading-relaxed mb-4 md:mb-6">Tulis kode HTML di editor, lihat hasilnya langsung, lalu klik "Kirim Project". Project tersimpan dan bisa dilihat oleh mentor kursus ini.</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 md:gap-4 pt-4 border-t border-slate-700/60">
                {['Creativity', 'Program', 'Design'].map((k, i) => (
                  <div key={i} className="bg-slate-800/80 p-3 md:p-4 rounded-xl border border-slate-700">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Kriteria {i+1}</p>
                    <p className="text-xs font-semibold text-slate-200 mt-1">{k}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl md:rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-3 md:px-4 py-2.5 bg-white border-b border-slate-200 overflow-x-auto hide-scrollbar">
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => setShowSidebar(!showSidebar)} className="p-1.5 md:p-2 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-[#7B61FF] rounded-lg transition-all">
                    {showSidebar ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
                  </button>
                  <div className="w-px h-5 bg-slate-200 mx-0.5"></div>
                  <button onClick={handleSaveCode} className="px-2.5 md:px-3 py-1.5 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all shadow-sm">
                    <Save className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{codeSaved ? "Saved!" : "Save"}</span>
                  </button>
                  <button onClick={handlePreview} className="px-2.5 md:px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all">
                    <Eye className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Preview</span>
                  </button>
                  <button onClick={handleCopyCode} className="px-2.5 md:px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all">
                    <Copy className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Copy</span>
                  </button>
                  <button onClick={handleClearCode} className="px-2.5 md:px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all">
                    <Trash2 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Clear</span>
                  </button>
                  <button onClick={() => { setShowTour(true); setTourStep(0); }} className="p-1.5 md:p-2 bg-indigo-50 hover:bg-indigo-100 text-[#7B61FF] rounded-lg transition-all">
                    <HelpCircle className="w-4 h-4" />
                  </button>
                </div>

                <div className="hidden lg:flex items-center gap-2 shrink-0">
                  <div className="px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-lg text-[11px] text-[#7B61FF] font-mono flex items-center gap-1.5">
                    <FileText className="w-3 h-3" /> index.html
                  </div>
                  <div className="flex bg-slate-100 rounded-lg p-0.5">
                    <button onClick={() => setPreviewMode('desktop')} className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 transition-all ${previewMode === 'desktop' ? 'bg-white text-[#7B61FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                      <Monitor className="w-3 h-3" /> Desktop
                    </button>
                    <button onClick={() => setPreviewMode('mobile')} className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 transition-all ${previewMode === 'mobile' ? 'bg-white text-[#7B61FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                      <Smartphone className="w-3 h-3" /> Mobile
                    </button>
                  </div>
                </div>

                <button onClick={handleProjectSubmit} className="px-3 md:px-4 py-1.5 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shrink-0 transition-all shadow-md shadow-[#7B61FF]/20">
                  <Send className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Kirim Project</span><span className="sm:hidden">Kirim</span>
                </button>
              </div>

              <div className="lg:hidden flex border-b border-slate-200 bg-slate-50">
                <button onClick={() => setMobilePanel('editor')} className={`flex-1 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${mobilePanel === 'editor' ? 'text-[#7B61FF] border-b-2 border-[#7B61FF] bg-white' : 'text-slate-500'}`}>
                  <Code className="w-3.5 h-3.5" /> Editor
                </button>
                <button onClick={() => setMobilePanel('preview')} className={`flex-1 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${mobilePanel === 'preview' ? 'text-[#7B61FF] border-b-2 border-[#7B61FF] bg-white' : 'text-slate-500'}`}>
                  <Eye className="w-3.5 h-3.5" /> Preview
                </button>
              </div>

              <div className="flex h-[560px] md:h-[640px] lg:h-[720px] overflow-hidden">
                {showSidebar && (
                  <aside className="hidden lg:flex w-60 xl:w-64 bg-white border-r border-slate-200 flex-col overflow-hidden shrink-0 animate-in slide-in-from-left-2 duration-200">
                    <div className="p-3 border-b border-slate-100">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-slate-700">
                          <FolderOpen className="w-3.5 h-3.5 text-[#7B61FF]" />
                          <span className="text-[11px] font-bold uppercase tracking-wider">Projects</span>
                        </div>
                        <button className="w-5 h-5 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-md flex items-center justify-center">
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2 p-2 bg-indigo-50 border border-indigo-100 rounded-lg cursor-pointer">
                        <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="text-[11px] font-bold text-[#7B61FF] truncate flex-1">Default Project</span>
                      </div>
                    </div>

                    <div className="p-3 flex-1 overflow-hidden flex flex-col">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-slate-700">
                          <FileText className="w-3.5 h-3.5 text-[#7B61FF]" />
                          <span className="text-[11px] font-bold uppercase tracking-wider">Pages</span>
                        </div>
                        <button className="w-5 h-5 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-md flex items-center justify-center">
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="relative mb-2">
                        <input type="text" value={pageSearch} onChange={(e) => setPageSearch(e.target.value)} placeholder="Filter halaman..."
                          className="w-full pl-7 pr-2 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-[11px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#7B61FF] focus:bg-white transition-colors" />
                        <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                      </div>
                      <div className="flex-1 overflow-y-auto space-y-1">
                        {[{ name: 'index.html', file: 'Halaman Utama' }, { name: 'about.html', file: 'Tentang' }]
                          .filter(p => p.name.toLowerCase().includes(pageSearch.toLowerCase()))
                          .map((page, i) => (
                            <div key={i} className={`flex items-start gap-2 p-2 rounded-lg cursor-pointer transition-all ${i === 0 ? 'bg-white border border-[#7B61FF] shadow-sm' : 'border border-transparent hover:bg-slate-50'}`}>
                              <FileText className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${i === 0 ? 'text-[#7B61FF]' : 'text-slate-400'}`} />
                              <div className="min-w-0 flex-1">
                                <p className={`text-[11px] font-bold truncate ${i === 0 ? 'text-slate-800' : 'text-slate-600'}`}>{page.name}</p>
                                <p className="text-[9px] text-slate-400 mt-0.5">{page.file}</p>
                              </div>
                              <button className="text-slate-300 hover:text-red-500 transition-colors shrink-0"><Trash2 className="w-3 h-3" /></button>
                            </div>
                        ))}
                      </div>
                    </div>
                  </aside>
                )}

                <section className={`bg-[#1E1E1E] flex-col overflow-hidden flex-1 ${mobilePanel === 'editor' ? 'flex' : 'hidden lg:flex'}`}>
                  <div className="flex items-center justify-between px-3 py-2 bg-[#252526] border-b border-black/40 shrink-0">
                    <div className="flex items-center gap-2">
                      <Code className="w-3.5 h-3.5 text-orange-400" />
                      <span className="text-[11px] text-slate-200 font-bold">HTML Editor</span>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span> Ready
                    </span>
                  </div>
                  <div className="flex flex-1 overflow-hidden">
                    <div ref={lineNumRef} className="py-3 px-2 text-right font-mono text-[11px] leading-5 text-slate-600 bg-[#1E1E1E] select-none overflow-hidden shrink-0 border-r border-black/20" style={{ minWidth: '44px' }}>
                      {Array.from({ length: Math.max(htmlCode.split('\n').length, 1) }, (_, i) => (<div key={i}>{i + 1}</div>))}
                    </div>
                    <textarea value={htmlCode} onChange={(e) => { setHtmlCode(e.target.value); setCodeSaved(false); }}
                      onScroll={(e) => { if (lineNumRef.current) lineNumRef.current.scrollTop = e.target.scrollTop; }}
                      wrap="off" spellCheck={false} placeholder="<!-- Tulis kode HTML kamu di sini... -->"
                      className="flex-1 py-3 px-3 bg-[#1E1E1E] text-slate-100 font-mono text-[11px] leading-5 focus:outline-none resize-none placeholder:text-slate-600 overflow-auto"
                      style={{ whiteSpace: 'pre' }} />
                  </div>
                </section>

                <section className={`bg-[#F8FAFC] flex-col overflow-hidden lg:w-[38%] xl:w-[40%] lg:border-l lg:border-slate-200 ${mobilePanel === 'preview' ? 'flex flex-1' : 'hidden lg:flex'}`}>
                  <div className="flex items-center justify-between px-3 py-2 bg-white border-b border-slate-200 shrink-0">
                    <div className="flex items-center gap-2">
                      <Eye className="w-3.5 h-3.5 text-[#7B61FF]" />
                      <span className="text-[11px] text-slate-700 font-bold">Real-time Preview</span>
                    </div>
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[9px] rounded font-bold uppercase">{previewMode === 'desktop' ? 'DESKTOP' : 'MOBILE'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 border-b border-slate-200 shrink-0">
                    <div className="flex gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-400"></span>
                      <span className="w-2.5 h-2.5 rounded-full bg-yellow-400"></span>
                      <span className="w-2.5 h-2.5 rounded-full bg-green-400"></span>
                    </div>
                    <div className="flex-1 mx-2 px-2.5 py-1 bg-white rounded-md border border-slate-200 text-[10px] text-slate-400 font-mono truncate">preview-canvas://local</div>
                  </div>
                  <div className={`flex-1 p-3 overflow-auto flex bg-slate-100 ${previewFlash ? 'ring-4 ring-emerald-400/50 ring-inset' : ''}`}>
                    <div className={`bg-white rounded-xl shadow-sm mx-auto overflow-hidden transition-all duration-300 w-full ${previewMode === 'mobile' ? 'max-w-[375px]' : 'max-w-full'}`}>
                      <iframe srcDoc={htmlCode || '<html><body style="font-family:system-ui;color:#94a3b8;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f8fafc;padding:20px;text-align:center;"><p>Preview kosong</p></body></html>'}
                        className="w-full h-full min-h-[420px] bg-white border-0" title="HTML Preview" sandbox="allow-scripts" />
                    </div>
                  </div>
                </section>
              </div>

              <div className="px-3 md:px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
                <p className="text-[10px] md:text-[11px] text-slate-500 hidden sm:block">💡 Kode akan disimpan sebagai bagian dari Capstone Project</p>
                <button onClick={handleProjectSubmit} className="px-4 py-2 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-lg text-[11px] font-bold flex items-center gap-2 transition-all shadow-md shadow-[#7B61FF]/30 ml-auto">
                  <Send className="w-3.5 h-3.5" /> Submit Project
                </button>
              </div>
            </div>

            {projectSubmitted && (
              <div className="bg-white rounded-2xl md:rounded-3xl p-5 md:p-6 border border-emerald-100 shadow-sm space-y-4 animate-in fade-in slide-in-from-bottom-2">
                <div className="flex items-start sm:items-center gap-3 p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                  <div className="w-10 h-10 bg-emerald-500 text-white rounded-xl flex items-center justify-center shrink-0">
                    <Check className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm text-emerald-800">Project Berhasil Dikirimkan!</h4>
                    <p className="text-[11px] text-emerald-600 mt-0.5">Menunggu Penilaian Mentor</p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button onClick={() => setProjectSubmitted(false)} className="text-[11px] font-bold text-slate-500 hover:text-slate-700 underline">Edit Project</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TOUR MODAL */}
        {showTour && activeTab === 'project' && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
              <div className="h-1.5 bg-slate-100">
                <div className="h-full bg-gradient-to-r from-[#7B61FF] to-[#5C45D6] transition-all duration-500" style={{ width: `${((tourStep + 1) / tourSteps.length) * 100}%` }}></div>
              </div>
              <div className="p-6 md:p-8">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5 mx-auto" style={{ backgroundColor: `${tourSteps[tourStep].color}15` }}>
                  {React.createElement(tourSteps[tourStep].icon, { className: 'w-8 h-8', style: { color: tourSteps[tourStep].color } })}
                </div>
                <div className="text-center mb-6">
                  <h3 className="text-lg md:text-xl font-bold text-slate-800 mb-2">{tourSteps[tourStep].title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{tourSteps[tourStep].desc}</p>
                </div>
                <div className="flex justify-center gap-1.5 mb-6">
                  {tourSteps.map((_, i) => (
                    <button key={i} onClick={() => setTourStep(i)} className={`h-1.5 rounded-full transition-all ${i === tourStep ? 'w-6 bg-[#7B61FF]' : 'w-1.5 bg-slate-200 hover:bg-slate-300'}`} />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={skipTour} className="px-4 py-2.5 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors">Lewati</button>
                  <div className="flex-1"></div>
                  {tourStep > 0 && (
                    <button onClick={handlePrevTour} className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5">
                      <ChevronLeft className="w-3.5 h-3.5" /> Kembali
                    </button>
                  )}
                  <button onClick={handleNextTour} className="px-5 py-2.5 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-[#7B61FF]/30 flex items-center gap-1.5">
                    {tourStep === tourSteps.length - 1 ? (<>Mulai Coding <Check className="w-3.5 h-3.5" /></>) : (<>Lanjut <ArrowRight className="w-3.5 h-3.5" /></>)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // LEARNING VIEW
  // ==========================================
  if (currentView === 'learning' && LESSON_LIST.length === 0) {
    return (
      <div className="w-full py-24 text-center font-sans">
        <p className="font-bold text-slate-700">Belum ada materi untuk kursus ini.</p>
        <button onClick={() => setCurrentView('detail')} className="mt-4 text-sm font-bold text-[#7B61FF] underline">Kembali</button>
      </div>
    );
  }
  if (currentView === 'learning') {
    return (
      <div className={`${isFullscreen ? 'fixed inset-0 z-[999]' : 'fixed inset-0 z-[100]'} bg-white flex flex-col animate-in slide-in-from-bottom-8 duration-300 font-sans`}>

        {/* Top Navbar */}
        <div className="h-14 sm:h-16 bg-[#1E293B] flex items-center justify-between px-3 sm:px-6 text-white shadow-md z-50 flex-shrink-0 relative">
          <div className="flex items-center gap-2 sm:gap-4">
            <button onClick={() => setShowSidebarMobile(!showSidebarMobile)} className="lg:hidden p-1.5 sm:p-2 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors">
              {showSidebarMobile ? <X className="w-5 h-5 text-white" /> : <Menu className="w-5 h-5 text-white" />}
            </button>
            <button onClick={() => setCurrentView('detail')} className="sm:hidden p-1.5 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors">
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
            <button onClick={() => setCurrentView('detail')} className="hidden sm:flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-white transition-colors">
              <ChevronLeft className="w-5 h-5" /> Kembali ke Detail
            </button>
          </div>
          <div className="font-bold text-sm sm:text-base tracking-widest text-[#FCA341] absolute left-1/2 -translate-x-1/2 sm:static sm:translate-x-0">
            ruanganagata.id
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-[11px] text-slate-400 font-mono">
              {currentLessonIndex + 1} / {LESSON_LIST.length}
            </span>
            <button onClick={toggleFullscreen} className="p-1.5 sm:p-2 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors">
              {isFullscreen ? <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5 text-white" /> : <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5 text-white" />}
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden relative bg-[#2C3036]">
          {showSidebarMobile && <div className="absolute inset-0 bg-black/60 z-30 lg:hidden" onClick={() => setShowSidebarMobile(false)}></div>}

          {/* Sidebar — Grouped per Pertemuan */}
          <div className={`absolute lg:relative z-40 inset-y-0 left-0 w-[85%] sm:w-80 bg-[#F8FAFC] border-r border-slate-200 flex flex-col flex-shrink-0 overflow-y-auto hide-scrollbar transform transition-transform duration-300 ease-in-out ${showSidebarMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
            <div className="p-4 sm:p-6 border-b border-slate-200 bg-white">
              <h2 className="text-sm sm:text-base font-bold text-slate-800 leading-tight mb-4">{COURSE?.title}</h2>
              <div className="w-full h-1.5 bg-slate-100 rounded-full mb-2 overflow-hidden">
                <div className="h-full bg-[#7B61FF] rounded-full transition-all" style={{ width: `${progressPercent}%` }}></div>
              </div>
              <p className="text-[10px] sm:text-xs font-bold text-slate-500">{progressPercent}% Terselesaikan • {totalWatched}/{LESSON_LIST.length}</p>
            </div>

            <div className="p-4">
              {Object.entries(pertemuanGroups).map(([num, group]) => {
                const groupWatched = group.lessons.filter(l => isLessonWatched(l.id)).length;
                const isComplete = groupWatched === group.lessons.length;
                return (
                  <div key={num} className="mb-6 last:mb-0">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {isComplete ? (
                          <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
                            <Check className="w-3 h-3 text-white" strokeWidth={3} />
                          </div>
                        ) : (
                          <Circle className="w-4 h-4 text-[#7B61FF]" />
                        )}
                        <h3 className="text-xs sm:text-sm font-bold text-[#7B61FF]">{group.title}</h3>
                      </div>
                      <span className="text-[10px] sm:text-xs font-bold text-[#7B61FF]">{groupWatched}/{group.lessons.length}</span>
                    </div>

                    <div className="pl-2 ml-1.5 border-l-2 border-slate-200 space-y-1">
                      {group.lessons.map((item) => {
                        const isActive = item.id === currentLessonIndex;
                        const isDone = isLessonWatched(item.id);
                        const cfg = getSourceConfig(item.source);
                        const SourceIcon = cfg.Icon;
                        return (
                          <button 
                            key={item.id}
                            onClick={() => goToLesson(item.id)}
                            className={`w-full p-2.5 rounded-lg text-xs flex items-center gap-2.5 cursor-pointer transition-all text-left ${isActive ? 'bg-indigo-50 text-[#7B61FF] font-bold' : isDone ? 'text-emerald-700 hover:bg-emerald-50' : 'text-slate-600 hover:bg-slate-100 font-medium'}`}
                          >
                            {isDone ? (
                              <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
                                <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                              </div>
                            ) : isActive ? (
                              <div className="w-4 h-4 rounded-full border-2 border-[#7B61FF] bg-white flex items-center justify-center shrink-0">
                                <div className="w-1.5 h-1.5 bg-[#7B61FF] rounded-full"></div>
                              </div>
                            ) : (
                              <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                            )}
                            <span className="truncate flex-1">{item.title}</span>
                            <SourceIcon className={`w-3 h-3 shrink-0 ${
                              item.source === 'zoom' ? 'text-blue-500' : item.source === 'drive' ? 'text-amber-500' : 'text-indigo-500'
                            }`} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 flex flex-col bg-[#0F172A] overflow-y-auto">
            <div className="flex-1 flex flex-col items-center p-3 sm:p-6 lg:p-8">
              
              <div className={`w-full ${isFullscreen ? 'max-w-7xl' : 'max-w-5xl'} my-auto`}>
                
                {/* ===== VIDEO LESSON (Zoom / Drive) ===== */}
                {!isSlideLesson ? (
                  <>
                    <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl relative border border-slate-700">
                      {activeLesson.source === 'drive' ? (
                        <iframe
                          src={`https://drive.google.com/file/d/${activeLesson.driveId}/preview`}
                          title={activeLesson.title}
                          className="absolute inset-0 w-full h-full"
                          frameBorder="0"
                          allow="autoplay; encrypted-media"
                          allowFullScreen
                        />
                      ) : activeLesson.source === 'zoom' ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-blue-900/40 to-slate-900 p-6 text-center">
                          <div className="absolute inset-0 opacity-30 pointer-events-none">
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-500 rounded-full blur-3xl"></div>
                          </div>
                          <div className="relative z-10">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-blue-500/20 backdrop-blur-md flex items-center justify-center border border-blue-400/30">
                              <Radio className="w-10 h-10 text-blue-400 animate-pulse" />
                            </div>
                            <h3 className="text-xl sm:text-2xl font-bold text-white mb-2">Zoom Live Session</h3>
                            <p className="text-sm text-slate-300 mb-6 max-w-md mx-auto">Sesi ini berlangsung secara live melalui Zoom. Klik tombol di bawah untuk bergabung.</p>
                            <a href={activeLesson.url} target="_blank" rel="noopener,noreferrer"
                              className="inline-flex items-center gap-2 px-6 py-3 bg-[#2D8CFF] hover:bg-[#1a7de0] text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-blue-500/30">
                              <ExternalLink className="w-4 h-4" /> Join Zoom Meeting
                            </a>
                          </div>
                        </div>
                      ) : null}

                      {isLessonWatched(activeLesson.id) && (
                        <div className="absolute top-3 right-3 z-20 bg-emerald-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-lg">
                          <Check className="w-3.5 h-3.5" strokeWidth={3} /> Sudah Selesai
                        </div>
                      )}
                    </div>

                    <div className="w-full mt-5 sm:mt-6 flex flex-col gap-4 text-white">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md bg-indigo-500/20 text-indigo-300">
                              <BookOpen className="w-3 h-3" /> {activeLesson.pertemuanTitle}
                            </span>
                            <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md ${
                              activeLesson.source === 'zoom' ? 'bg-blue-500/20 text-blue-300' : 'bg-amber-500/20 text-amber-300'
                            }`}>
                              {activeLesson.source === 'zoom' ? <Radio className="w-3 h-3" /> : <Cloud className="w-3 h-3" />}
                              {activeLesson.source === 'zoom' ? 'Zoom Live' : 'Google Drive'}
                            </span>
                          </div>
                          <h1 className="text-base sm:text-xl font-bold mb-1">{activeLesson.title}</h1>
                          <p className="text-xs text-slate-400">{activeLesson.description}</p>
                        </div>
                        <button onClick={toggleFullscreen} className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors">
                          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                        </button>
                      </div>

                      {/* Mark Watched */}
                      <div className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-4 rounded-2xl border transition-all ${
                        isLessonWatched(activeLesson.id) ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-slate-800/60 border-slate-700'
                      }`}>
                        <div className="flex items-center gap-3 flex-1">
                          {isLessonWatched(activeLesson.id) ? (
                            <>
                              <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
                                <Check className="w-5 h-5 text-white" strokeWidth={3} />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-emerald-400">Materi Selesai!</p>
                                <p className="text-[11px] text-slate-400">Progres kamu sudah tersimpan.</p>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center shrink-0">
                                <Info className="w-5 h-5 text-slate-400" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-200">Sudah selesai menonton?</p>
                                <p className="text-[11px] text-slate-400">Klik tombol untuk tandai materi ini selesai.</p>
                              </div>
                            </>
                          )}
                        </div>
                        {!isLessonWatched(activeLesson.id) ? (
                          <button onClick={() => markAsWatched(activeLesson.id)}
                            className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2 shrink-0">
                            <Check className="w-4 h-4" strokeWidth={3} /> Tandai Selesai
                          </button>
                        ) : (
                          <button onClick={() => toggleWatched(activeLesson.id)}
                            className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 shrink-0">
                            <RotateCcw className="w-3.5 h-3.5" /> Batalkan
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2 sm:gap-3">
                        <button onClick={handlePrevLesson} disabled={currentLessonIndex === 0}
                          className="flex-1 sm:flex-none px-4 sm:px-5 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 border border-slate-700">
                          <ChevronLeft className="w-4 h-4" /> <span className="hidden sm:inline">Sebelumnya</span><span className="sm:hidden">Prev</span>
                        </button>
                        <div className="hidden sm:flex items-center gap-1.5 px-4 py-2.5 bg-slate-800/50 rounded-xl border border-slate-700">
                          <span className="text-[10px] font-mono text-slate-400">{currentLessonIndex + 1} / {LESSON_LIST.length}</span>
                        </div>
                        <button onClick={handleNextLesson} disabled={currentLessonIndex === LESSON_LIST.length - 1}
                          className="flex-1 sm:flex-none px-4 sm:px-5 py-2.5 bg-[#7B61FF] hover:bg-[#684be3] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#7B61FF]/30">
                          <span className="hidden sm:inline">Selanjutnya</span><span className="sm:hidden">Next</span> <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  /* ===== SLIDE LESSON (PPT Dummy) ===== */
                  <>
                    <div className="w-full aspect-video bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl overflow-hidden shadow-2xl relative border border-slate-700">
                      <div className="absolute inset-0 opacity-20 pointer-events-none">
                        <div className="absolute top-0 right-0 w-96 h-96 bg-[#7B61FF] rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                        <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#38BDF8] rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>
                      </div>

                      {currentSlide && (
                        <div className="absolute inset-0 flex flex-col p-6 sm:p-10 lg:p-14 z-10">
                          <div className="flex items-center justify-between mb-6 sm:mb-8">
                            <div className="flex items-center gap-2">
                              <Presentation className="w-4 h-4 text-[#7B61FF]" />
                              <span className="text-[10px] sm:text-xs font-bold text-[#7B61FF] uppercase tracking-widest">
                                {activeLesson.pertemuanTitle} • {activeLesson.type}
                              </span>
                            </div>
                            <span className="text-[10px] sm:text-xs font-mono text-slate-400 bg-slate-800/60 backdrop-blur-md px-2.5 py-1 rounded-md">
                              Slide {slideIndex + 1} / {currentSlides.length}
                            </span>
                          </div>

                          <div className="flex-1 flex flex-col justify-center">
                            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold text-white mb-3 sm:mb-4 leading-tight">{currentSlide.title}</h1>
                            <p className="text-sm sm:text-lg text-slate-300 mb-6 sm:mb-8">{currentSlide.subtitle}</p>
                            <div className="space-y-2 sm:space-y-3 max-w-3xl">
                              {currentSlide.bullets.map((b, i) => (
                                <div key={i} className="flex items-start gap-3 text-slate-200">
                                  <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#7B61FF]/20 flex items-center justify-center shrink-0 mt-0.5">
                                    <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#7B61FF]" />
                                  </div>
                                  <span className="text-xs sm:text-base leading-relaxed">{b}</span>
                                </div>
                              ))}
                              {/* File materi / lampiran dari lessons.file_materi* & attachment_url* */}
                              {(currentSlide.files || []).length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-3">
                                  {currentSlide.files.map((f, i) => (
                                    <a key={i} href={f} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#7B61FF]/30 hover:bg-[#7B61FF]/50 px-3 py-1.5 rounded-lg">
                                      <Download className="w-3.5 h-3.5" /> Lampiran {i + 1}
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between mt-6 sm:mt-8 pt-4 border-t border-slate-700/50">
                            <div className="flex items-center gap-1.5">
                              {currentSlides.map((_, i) => (
                                <button key={i} onClick={() => setSlideIndex(i)} className={`h-1.5 rounded-full transition-all ${i === slideIndex ? 'w-8 bg-[#7B61FF]' : 'w-1.5 bg-slate-600 hover:bg-slate-500'}`} />
                              ))}
                            </div>
                            <span className="text-[10px] sm:text-xs text-slate-400 font-mono">Materi</span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="w-full mt-5 sm:mt-6 flex flex-col gap-4 text-white">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md bg-indigo-500/20 text-indigo-300">
                              <BookOpen className="w-3 h-3" /> {activeLesson.pertemuanTitle}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md bg-[#7B61FF]/20 text-[#B4A5FF]">
                              <Presentation className="w-3 h-3" /> Slide Materi
                            </span>
                          </div>
                          <h1 className="text-base sm:text-xl font-bold mb-1 truncate">{activeLesson.title}</h1>
                          <p className="text-xs text-slate-400">{activeLesson.description}</p>
                        </div>
                        <button onClick={toggleFullscreen} className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors">
                          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                        </button>
                      </div>

                      {/* Mark Watched */}
                      {!isLessonWatched(activeLesson.id) ? (
                        <button onClick={() => markAsWatched(activeLesson.id)}
                          className="px-5 py-3 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2">
                          <Check className="w-4 h-4" strokeWidth={3} /> Tandai Selesai
                        </button>
                      ) : (
                        <div className="flex items-center justify-between gap-3 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
                          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
                            <CheckCircle2 className="w-4 h-4" /> Materi ini sudah selesai
                          </div>
                          <button onClick={() => toggleWatched(activeLesson.id)} className="text-[11px] text-slate-400 hover:text-slate-200 underline">Batalkan</button>
                        </div>
                      )}

                      <div className="flex items-center gap-2 sm:gap-3">
                        <button onClick={handlePrevSlide} disabled={currentLessonIndex === 0 && slideIndex === 0}
                          className="flex-1 sm:flex-none px-4 sm:px-5 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 border border-slate-700">
                          <ChevronLeft className="w-4 h-4" /> <span className="hidden sm:inline">Sebelumnya</span><span className="sm:hidden">Prev</span>
                        </button>

                        <div className="hidden sm:flex items-center gap-1.5 px-4 py-2.5 bg-slate-800/50 rounded-xl border border-slate-700">
                          <span className="text-[10px] font-mono text-slate-400">Slide {slideIndex + 1}/{currentSlides.length}</span>
                        </div>

                        <button onClick={handleNextSlide} disabled={currentLessonIndex === LESSON_LIST.length - 1 && slideIndex === currentSlides.length - 1}
                          className="flex-1 sm:flex-none px-4 sm:px-5 py-2.5 bg-[#7B61FF] hover:bg-[#684be3] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#7B61FF]/30">
                          <span className="hidden sm:inline">Selanjutnya</span><span className="sm:hidden">Next</span> <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

// Loads /peserta/materi?course_id= (Laravel API) and hands it to the page as `apiData`.
// The chosen course is kept in sessionStorage so "open course" from the dashboard lands on it.
const COURSE_KEY = 'lms.materi.courseId';
export default function MateriTugas(props) {
  // A material/assignment picked in the topbar search opens its course.
  const [courseId, setCourseId] = useState(() => {
    const focus = takeFocusTarget(['lesson', 'assignment']);
    if (focus?.courseId) sessionStorage.setItem(COURSE_KEY, String(focus.courseId));
    return sessionStorage.getItem(COURSE_KEY);
  });
  const [startView, setStartView] = useState(() => (sessionStorage.getItem(COURSE_KEY) ? 'detail' : 'grid'));
  const { data, loading, error, reload } = useApi(`/peserta/materi${courseId ? `?course_id=${courseId}` : ''}`);
  const selectCourse = (id) => {
    sessionStorage.setItem(COURSE_KEY, id);
    setStartView('detail');
    setCourseId(String(id));
  };
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <MateriTugasView key={courseId || 'default'} {...props} apiData={data} reload={reload} onSelectCourse={selectCourse} startView={startView} />;
}
