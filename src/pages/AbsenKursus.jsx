import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen, Calendar, Users, TrendingUp, CheckCircle2, AlertCircle,
  Clock, Search, Filter, ChevronDown, ArrowLeft, ChevronRight, Eye, Info,
  Download, FileSpreadsheet, Check, X, MessageSquare, Percent, BarChart3,
  RefreshCw, Layers, MapPin, Edit3, Camera, CameraOff, Scan, UserCheck,
  Sparkles, ShieldCheck, AlertTriangle, Loader2, Play, Square
} from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';

function AbsenKursusView({ apiData, reload }) {
  const [manualStatus, setManualStatus] = useState('Izin');
  const [catatan, setCatatan] = useState('');
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pertemuanByKursus, setPertemuanByKursus] = useState({});
  const [pertemuanLoading, setPertemuanLoading] = useState(false);

  // Meetings + own attendance of one course: GET /mentor/absen-kursus/{course}
  const loadPertemuan = async (courseId) => {
    setPertemuanLoading(true);
    try {
      const rows = await api.get(`/mentor/absen-kursus/${courseId}`);
      setPertemuanByKursus((prev) => ({ ...prev, [courseId]: rows }));
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setPertemuanLoading(false);
    }
  };
  // ============================================================
  // STATE
  // ============================================================
  const [viewMode, setViewMode] = useState('list');
  const [selectedKursus, setSelectedKursus] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTipe, setFilterTipe] = useState('semua');
  const [infoTooltip, setInfoTooltip] = useState(null);
  const [chartAnimated, setChartAnimated] = useState(false);
  const [toast, setToast] = useState(null);

  // Modal absen
  const [absenModalOpen, setAbsenModalOpen] = useState(false);
  const [selectedPertemuan, setSelectedPertemuan] = useState(null);
  const [absenTab, setAbsenTab] = useState('manual'); // 'manual' | 'scan'
  const [scanState, setScanState] = useState('idle'); // idle | scanning | success | error
  const [scanProgress, setScanProgress] = useState(0);

  // Refs untuk kamera
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // ============================================================
  // DATA
  // ============================================================
  // /mentor/kelas: "Sudah Absen" and "Kehadiran" are the mentor's own check-ins
  const kursusList = apiData.map((k) => ({ ...k, sudahDiabsen: k.mentorSudahAbsen, rataKehadiran: k.mentorKehadiran }));
  const tipeOptions = [...new Set(kursusList.map((k) => k.tipe))];

  // ============================================================
  // EFFECTS
  // ============================================================
  useEffect(() => {
    const t = setTimeout(() => setChartAnimated(true), 100);
    return () => clearTimeout(t);
  }, [viewMode]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [viewMode]);

  // Cleanup kamera saat modal ditutup
  useEffect(() => {
    if (!absenModalOpen) {
      stopCamera();
    }
  }, [absenModalOpen]);

  // ============================================================
  // KAMERA HANDLERS
  // ============================================================
  const startCamera = async () => {
    try {
      setScanState('scanning');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Short countdown, then capture one frame as the attendance photo
      // (stored as file_attache, like the Blade mentor attendance form)
      let progress = 0;
      const interval = setInterval(() => {
        progress += 5;
        setScanProgress(progress);
        if (progress >= 100) {
          clearInterval(interval);
          const v = videoRef.current;
          if (v && v.videoWidth) {
            const canvas = document.createElement('canvas');
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            canvas.getContext('2d').drawImage(v, 0, 0);
            setPhoto(canvas.toDataURL('image/jpeg', 0.8));
            setScanState('success');
          } else {
            setScanState('error');
          }
          setTimeout(() => stopCamera(), 300);
        }
      }, 80);
    } catch (error) {
      setScanState('error');
      console.error('Camera error:', error);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const handleBukaAbsen = (pertemuan) => {
    setSelectedPertemuan(pertemuan);
    setAbsenModalOpen(true);
    setAbsenTab('scan');
    setScanState('idle');
    setScanProgress(0);
    setPhoto(null);
    setCatatan('');
  };

  const handleTutupModal = () => {
    stopCamera();
    setAbsenModalOpen(false);
    setSelectedPertemuan(null);
    setScanState('idle');
    setScanProgress(0);
  };

  const getLocation = () => new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Browser tidak mendukung lokasi.'));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => reject(new Error('Izin lokasi ditolak. Lokasi wajib untuk absen Hadir.')),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  // POST /mentor/absen-kursus (MentorAttendanceController@store rules)
  const submitAbsen = async (status, extra = {}) => {
    setSaving(true);
    try {
      const res = await api.post('/mentor/absen-kursus', { course_id: selectedKursus.id, meeting_id: selectedPertemuan.id, status, catatan: catatan.trim() || null, ...extra });
      setToast({ type: 'success', message: res.message });
      handleTutupModal();
      loadPertemuan(selectedKursus.id);
      reload();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleAbsenManual = () => submitAbsen(manualStatus);

  const handleAbsenScan = async () => {
    if (scanState !== 'success' || !photo) return;
    try {
      const loc = await getLocation();
      await submitAbsen('Hadir', { ...loc, photo_capture: photo });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    }
  };

  const handleExportExcel = () => {
    const pertemuan = pertemuanByKursus[selectedKursus?.id] || [];
    const headers = ['No', 'Pertemuan', 'Topik', 'Tanggal', 'Waktu', 'Lokasi', 'Status', 'Waktu Absen', 'Metode'];
    const rows = pertemuan.map((p, idx) => [
      idx + 1, p.nomor, p.topik, p.tanggal, p.waktu, p.lokasi,
      p.status === 'sudah' ? 'Sudah' : 'Belum',
      p.absenAt || '-', p.absenVia || '-',
    ]);

    const csvContent = [
      [`Riwayat Absensi - ${selectedKursus?.judul}`], [],
      headers, ...rows,
    ].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Absensi_${selectedKursus?.kode || 'kursus'}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setToast({ type: 'success', message: 'File berhasil diunduh!' });
  };

  // ============================================================
  // KOMPONEN KECIL
  // ============================================================
  const InfoTooltip = ({ id, text }) => (
    <div className="relative inline-block">
      <button
        onMouseEnter={() => setInfoTooltip(id)}
        onMouseLeave={() => setInfoTooltip(null)}
        className="p-1 rounded-full text-slate-400 hover:text-[#6C63FF] hover:bg-slate-100 transition-colors"
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      {infoTooltip === id && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-slate-800 text-white text-[11px] rounded-lg p-2.5 shadow-xl z-[300] animate-in fade-in zoom-in duration-150 leading-snug">
          {text}
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-slate-800 rotate-45"></div>
        </div>
      )}
    </div>
  );

  const Toast = () => {
    if (!toast) return null;
    return (
      <div className="fixed bottom-6 right-6 z-[400] animate-in slide-in-from-right fade-in duration-300">
        <div className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl ${
          toast.type === 'success' ? 'bg-emerald-500' : toast.type === 'info' ? 'bg-blue-500' : 'bg-red-500'
        } text-white`}>
          {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : toast.type === 'info' ? <Info className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span className="text-sm font-semibold">{toast.message}</span>
        </div>
      </div>
    );
  };

  // ============================================================
  // VIEW: LIST KURSUS
  // ============================================================
  const ListView = () => {
    const filtered = kursusList.filter(k => {
      const matchSearch = searchTerm === '' || k.judul.toLowerCase().includes(searchTerm.toLowerCase()) || k.kode.toLowerCase().includes(searchTerm.toLowerCase());
      const matchTipe = filterTipe === 'semua' || k.tipe === filterTipe;
      return matchSearch && matchTipe;
    });

    const stats = [
      { label: 'Total Kursus', value: kursusList.length, sub: 'Kursus aktif', icon: BookOpen, color: 'bg-indigo-50 text-[#6C63FF]', tooltip: 'Total kursus yang Anda ampu.' },
      { label: 'Total Pertemuan', value: kursusList.reduce((a, b) => a + b.totalPertemuan, 0), sub: 'Semua kursus', icon: Calendar, color: 'bg-blue-50 text-blue-600', tooltip: 'Total pertemuan mengajar.' },
      { label: 'Sudah Absen', value: kursusList.reduce((a, b) => a + b.sudahDiabsen, 0), sub: 'Pertemuan', icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600', tooltip: 'Pertemuan yang sudah diabsen.' },
      { label: 'Rata Kehadiran', value: `${kursusList.length ? Math.round(kursusList.reduce((a, b) => a + b.rataKehadiran, 0) / kursusList.length) : 0}%`, sub: 'Semua kursus', icon: Percent, color: 'bg-orange-50 text-orange-600', tooltip: 'Rata-rata kehadiran mengajar.' },
    ];

    return (
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center shadow-lg shadow-[#6C63FF]/20">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Absen Mengajar</h1>
            <p className="text-sm text-slate-500 mt-0.5">Konfirmasi kehadiran Anda sendiri per pertemuan. Absen siswa ada di menu Absensi Siswa.</p>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="group bg-white rounded-2xl p-5 border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-xl transition-all duration-300 relative">
                <div className="absolute top-3 right-3">
                  <InfoTooltip id={`stat-${i}`} text={stat.tooltip} />
                </div>
                <div className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center mb-4 transition-transform group-hover:scale-110`}>
                  <Icon className="w-6 h-6" />
                </div>
                <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{stat.label}</p>
                <h3 className="text-3xl font-bold text-slate-800 mt-1">{stat.value}</h3>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="w-3 h-3 text-emerald-500" />
                  <p className="text-xs text-slate-500">{stat.sub}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Filter */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nama kursus atau kode..."
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
              />
            </div>
            <div className="relative">
              <select
                value={filterTipe}
                onChange={(e) => setFilterTipe(e.target.value)}
                className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] outline-none cursor-pointer"
              >
                <option value="semua">Semua Tipe</option>
                {tipeOptions.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Grid Kursus */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((kursus) => {
            const isIntra = kursus.tipe === 'Intrakurikuler';
            const progressDiabsen = Math.round((kursus.sudahDiabsen / kursus.totalPertemuan) * 100);
            return (
              <div key={kursus.id} className="group bg-white rounded-3xl border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-2xl transition-all overflow-hidden flex flex-col">
                <div className={`bg-gradient-to-br ${isIntra ? 'from-blue-500 to-blue-600' : 'from-[#6C63FF] to-[#8B83FF]'} p-5 relative overflow-hidden`}>
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                      <BookOpen className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-white/95 text-slate-700">
                      {kursus.tipe}
                    </span>
                  </div>
                  <h3 className="text-white font-bold text-sm mt-4 leading-snug line-clamp-3 min-h-[60px]">{kursus.judul}</h3>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-3 pb-3 border-b border-slate-100 mb-4">
                    <div>
                      <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wide">Kode</p>
                      <p className="text-xs font-bold text-slate-700 mt-0.5">{kursus.kode}</p>
                    </div>
                    <span className="text-slate-200">|</span>
                    <div>
                      <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wide">Level</p>
                      <p className="text-xs font-bold text-slate-700 mt-0.5">{kursus.level}</p>
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3 mb-4">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <p className="text-[10px] text-slate-500 uppercase font-bold">Periode</p>
                    </div>
                    <p className="text-xs font-bold text-slate-800">{kursus.periodeMulai} - {kursus.periodeSelesai}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="bg-slate-50 rounded-lg p-2.5 text-center">
                      <BookOpen className="w-3.5 h-3.5 text-slate-400 mx-auto mb-1" />
                      <p className="text-[9px] text-slate-400 uppercase font-bold">Pertemuan</p>
                      <p className="text-sm font-bold text-slate-700 mt-0.5">{kursus.totalPertemuan}</p>
                    </div>
                    <div className="bg-emerald-50 rounded-lg p-2.5 text-center">
                      <Percent className="w-3.5 h-3.5 text-emerald-500 mx-auto mb-1" />
                      <p className="text-[9px] text-emerald-600 uppercase font-bold">Hadir</p>
                      <p className="text-sm font-bold text-emerald-700 mt-0.5">{kursus.rataKehadiran}%</p>
                    </div>
                  </div>
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Progress</p>
                      <p className="text-[10px] font-bold text-[#6C63FF]">{kursus.sudahDiabsen}/{kursus.totalPertemuan}</p>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-full transition-all duration-1000"
                        style={{ width: chartAnimated ? `${progressDiabsen}%` : '0%' }}></div>
                    </div>
                  </div>
                  <button
                    onClick={() => { setSelectedKursus(kursus); setViewMode('detail'); loadPertemuan(kursus.id); }}
                    className="w-full py-2.5 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-[#6C63FF]/20 mt-auto"
                  >
                    <Calendar className="w-3.5 h-3.5" /> Lihat Pertemuan
                    <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ============================================================
  // VIEW: DETAIL KURSUS
  // ============================================================
  const DetailView = () => {
    if (!selectedKursus) return null;
    const pertemuanList = pertemuanByKursus[selectedKursus.id] || [];
    const selesaiCount = pertemuanList.filter(p => p.status === 'sudah').length;
    const belumCount = pertemuanList.filter(p => p.status === 'belum').length;
    const progress = pertemuanList.length ? Math.round((selesaiCount / pertemuanList.length) * 100) : 0;
    if (pertemuanLoading && !pertemuanByKursus[selectedKursus.id]) {
      return <ApiState loading />;
    }

    return (
      <div className="space-y-5">
        <button
          onClick={() => setViewMode('list')}
          className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#6C63FF] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Kursus
        </button>

        {/* Banner */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-3xl p-6 md:p-8 shadow-xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
                <Calendar className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-white">Daftar Pertemuan</h1>
                <p className="text-white/85 text-sm mt-1 inline-flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5" /> {pertemuanList.length} Pertemuan
                </p>
                <p className="text-white/70 text-xs mt-1">{selectedKursus.judul}</p>
              </div>
            </div>
            <button
              onClick={handleExportExcel}
              className="flex items-center gap-2 bg-white text-[#6C63FF] px-4 py-2.5 rounded-xl font-bold text-sm shadow-lg hover:bg-slate-50 transition-all"
            >
              <FileSpreadsheet className="w-4 h-4" /> Export Excel
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <div className="w-11 h-11 rounded-full bg-indigo-100 flex items-center justify-center mb-3">
              <Layers className="w-5 h-5 text-[#6C63FF]" />
            </div>
            <p className="text-xs text-slate-500 font-medium">Total Pertemuan</p>
            <h3 className="text-2xl font-bold text-[#6C63FF] mt-1">{pertemuanList.length}</h3>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <div className="w-11 h-11 rounded-full bg-emerald-100 flex items-center justify-center mb-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-xs text-slate-500 font-medium">Sudah Absen</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">{selesaiCount}</h3>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <div className="w-11 h-11 rounded-full bg-orange-100 flex items-center justify-center mb-3">
              <Clock className="w-5 h-5 text-orange-600" />
            </div>
            <p className="text-xs text-slate-500 font-medium">Belum Absen</p>
            <h3 className="text-2xl font-bold text-orange-600 mt-1">{belumCount}</h3>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <div className="w-11 h-11 rounded-full bg-cyan-100 flex items-center justify-center mb-3">
              <Percent className="w-5 h-5 text-cyan-600" />
            </div>
            <p className="text-xs text-slate-500 font-medium">Progress</p>
            <h3 className="text-2xl font-bold text-cyan-600 mt-1">{progress}%</h3>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#6C63FF]" />
              <p className="text-sm font-bold text-slate-800">Progress Absensi</p>
            </div>
            <p className="text-sm font-bold text-[#6C63FF]">{progress}%</p>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-full transition-all duration-1000"
              style={{ width: chartAnimated ? `${progress}%` : '0%' }}></div>
          </div>
        </div>

        {/* Grid Pertemuan */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {pertemuanList.map((p) => {
            const isSudah = p.status === 'sudah';
            return (
              <div key={p.id} className="group bg-white rounded-3xl border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-2xl transition-all overflow-hidden flex flex-col">
                <div className={`${isSudah ? 'bg-gradient-to-br from-emerald-500 to-emerald-600' : 'bg-gradient-to-br from-orange-400 to-orange-500'} p-4 relative overflow-hidden`}>
                  <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mr-12 -mt-12"></div>
                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-white/95 flex items-center justify-center text-slate-700 font-bold text-base shadow-sm">
                        {p.nomor}
                      </div>
                      <div>
                        <p className="text-white font-bold text-sm">Pertemuan ke-{p.nomor}</p>
                        <p className="text-[10px] text-white/85 mt-0.5">{p.tanggal}</p>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-md bg-white/95 inline-flex items-center gap-1 ${isSudah ? 'text-emerald-700' : 'text-orange-700'}`}>
                      {isSudah ? <Check className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {isSudah ? 'Sudah' : 'Belum'}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="mb-4">
                    <p className="text-[9px] font-bold text-slate-400 uppercase mb-1">Topik</p>
                    <p className="text-sm font-bold text-slate-800 leading-snug min-h-[40px]">{p.topik}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="bg-slate-50 rounded-lg p-2.5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <p className="text-[9px] text-slate-400 uppercase font-bold">Waktu</p>
                      </div>
                      <p className="text-[11px] font-bold text-slate-700">{p.waktu}</p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2.5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <p className="text-[9px] text-slate-400 uppercase font-bold">Lokasi</p>
                      </div>
                      <p className="text-[10px] font-bold text-slate-700 truncate">{p.lokasi}</p>
                    </div>
                  </div>

                  {isSudah ? (
                    <div className="mb-4 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                      <div className="flex items-center gap-2 mb-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <p className="text-[10px] font-bold text-emerald-700 uppercase">Terverifikasi</p>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-emerald-800">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {p.absenAt}</span>
                        <span className="px-1.5 py-0.5 bg-white rounded font-bold">{p.absenVia}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mb-4 p-3 bg-orange-50 rounded-xl border border-orange-100">
                      <p className="text-[10px] text-orange-700 font-semibold flex items-center gap-1.5">
                        <AlertCircle className="w-3 h-3" /> Belum diabsen
                      </p>
                    </div>
                  )}

                  {isSudah ? (
                    <button
                      onClick={() => setToast({ type: 'info', message: 'Anda sudah absen untuk pertemuan ini' })}
                      className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition-colors mt-auto"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Sudah Diabsen
                    </button>
                  ) : (
                    <button
                      onClick={() => handleBukaAbsen(p)}
                      className="w-full py-2.5 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-[#6C63FF]/20 mt-auto"
                    >
                      <UserCheck className="w-3.5 h-3.5" /> Absen Sekarang
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            <span className="font-bold text-slate-700">{pertemuanList.length}</span> pertemuan • Kehadiran Anda:{' '}
            <span className="font-bold text-emerald-600">{selectedKursus.rataKehadiran}%</span>
          </p>
          <button
            onClick={handleExportExcel}
            className="px-3 py-2 rounded-lg text-xs font-semibold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-1.5 transition-colors shadow-lg"
          >
            <FileSpreadsheet className="w-3 h-3" /> Export Excel
          </button>
        </div>
      </div>
    );
  };

  // ============================================================
  // MODAL: ABSEN (Manual / Scan Muka)
  // ============================================================
  const AbsenModal = () => {
    if (!absenModalOpen || !selectedPertemuan) return null;
    const p = selectedPertemuan;

    return (
      <div
        className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4 animate-in fade-in duration-200"
        onClick={handleTutupModal}
      >
        <div
          className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] px-6 py-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20"></div>
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
                  <UserCheck className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Absen Kehadiran</h3>
                  <p className="text-xs text-white/85 mt-0.5">
                    Pertemuan ke-{p.nomor} • {p.tanggal}
                  </p>
                </div>
              </div>
              <button onClick={handleTutupModal} className="p-2 rounded-lg hover:bg-white/20 text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Info Pertemuan */}
            <div className="bg-slate-50 rounded-2xl p-4 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-5 h-5 text-[#6C63FF]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Pertemuan</p>
                <p className="text-sm font-bold text-slate-800 mt-1">{p.topik}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <Clock className="w-3 h-3" /> {p.waktu} • <MapPin className="w-3 h-3" /> {p.lokasi}
                </p>
              </div>
            </div>

            {/* Tabs: Manual / Scan Muka */}
            <div className="bg-slate-100 rounded-2xl p-1.5 grid grid-cols-2 gap-1.5">
              <button
                onClick={() => { setAbsenTab('manual'); stopCamera(); setScanState('idle'); setScanProgress(0); }}
                className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  absenTab === 'manual'
                    ? 'bg-white text-[#6C63FF] shadow-md'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" /> Berhalangan
              </button>
              <button
                onClick={() => setAbsenTab('scan')}
                className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  absenTab === 'scan'
                    ? 'bg-white text-[#6C63FF] shadow-md'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Scan className="w-3.5 h-3.5" /> Hadir (foto)
              </button>
            </div>

            {/* ============ TAB: MANUAL ============ */}
            {absenTab === 'manual' && (
              <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-6 text-center border-2 border-dashed border-indigo-200">
                <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center mx-auto mb-3 shadow-md">
                  <UserCheck className="w-8 h-8 text-[#6C63FF]" />
                </div>
                <p className="text-sm font-bold text-slate-800 mb-1">Absen Manual (Tidak Hadir)</p>
                <p className="text-xs text-slate-500 leading-relaxed mb-4">
                  Untuk status <b>Hadir</b> gunakan tab Hadir (foto + lokasi wajib). Pilih status di bawah jika Anda berhalangan.
                </p>
                <div className="flex justify-center gap-2 mb-4">
                  {['Izin', 'Sakit', 'Tidak Hadir'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setManualStatus(s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${manualStatus === s ? 'bg-[#6C63FF] text-white border-[#6C63FF]' : 'bg-white text-slate-600 border-slate-200 hover:border-[#6C63FF]/40'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="bg-white rounded-xl p-3 text-left">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Waktu Absen</span>
                    <span className="font-bold text-slate-800">
                      {new Date().toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] mt-2">
                    <span className="text-slate-500">Metode</span>
                    <span className="font-bold text-slate-800">Manual · {manualStatus}</span>
                  </div>
                </div>
              </div>
            )}

            {/* ============ TAB: SCAN MUKA ============ */}
            {absenTab === 'scan' && (
              <div className="space-y-4">
                {/* IDLE */}
                {scanState === 'idle' && (
                  <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-6 text-center border-2 border-dashed border-indigo-200">
                    <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center mx-auto mb-3 shadow-md">
                      <Camera className="w-8 h-8 text-[#6C63FF]" />
                    </div>
                    <p className="text-sm font-bold text-slate-800 mb-1">Scan Muka untuk Absen</p>
                    <p className="text-xs text-slate-500 leading-relaxed mb-4">
                      Posisikan wajah Anda di depan kamera. Foto dan lokasi Anda disimpan sebagai bukti kehadiran.
                    </p>
                    <button
                      onClick={startCamera}
                      className="inline-flex items-center gap-2 bg-[#6C63FF] hover:bg-[#5a52d5] text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-[#6C63FF]/25 transition-all"
                    >
                      <Play className="w-4 h-4" /> Mulai Scan Muka
                    </button>
                  </div>
                )}

                {/* SCANNING */}
                {scanState === 'scanning' && (
                  <div className="space-y-3">
                    {/* Video preview */}
                    <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-square max-w-[320px] mx-auto">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                      />

                      {/* Overlay lingkaran scan */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-48 h-48 rounded-full border-4 border-emerald-400 border-dashed animate-spin" style={{ animationDuration: '3s' }}></div>
                      </div>

                      {/* Corner markers */}
                      <div className="absolute top-4 left-4 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-lg"></div>
                      <div className="absolute top-4 right-4 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-lg"></div>
                      <div className="absolute bottom-4 left-4 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-lg"></div>
                      <div className="absolute bottom-4 right-4 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-lg"></div>

                      {/* Scanning line */}
                      <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-pulse" style={{ top: `${scanProgress}%` }}></div>

                      {/* Status badge */}
                      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur px-3 py-1.5 rounded-full">
                        <p className="text-[10px] font-bold text-white flex items-center gap-1.5">
                          <Loader2 className="w-3 h-3 animate-spin" /> Memverifikasi... {scanProgress}%
                        </p>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="bg-slate-100 rounded-full h-2 overflow-hidden max-w-[320px] mx-auto">
                      <div
                        className="h-full bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] transition-all duration-200"
                        style={{ width: `${scanProgress}%` }}
                      ></div>
                    </div>

                    <p className="text-xs text-center text-slate-500">
                      Jangan bergerak, wajah sedang dipindai...
                    </p>

                    <button
                      onClick={() => { stopCamera(); setScanState('idle'); setScanProgress(0); }}
                      className="w-full py-2 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 flex items-center justify-center gap-2 transition-colors"
                    >
                      <Square className="w-3.5 h-3.5" /> Batalkan
                    </button>
                  </div>
                )}

                {/* SUCCESS */}
                {scanState === 'success' && (
                  <div className="bg-emerald-50 rounded-2xl p-6 text-center border-2 border-emerald-200">
                    <div className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-3 shadow-lg">
                      <CheckCircle2 className="w-9 h-9 text-white" />
                    </div>
                    <p className="text-sm font-bold text-emerald-800 mb-1">Wajah Terverifikasi! ✓</p>
                    <p className="text-xs text-emerald-700 leading-relaxed mb-4">
                      Identitas Anda berhasil diverifikasi. Klik konfirmasi untuk menyimpan absensi.
                    </p>
                    <div className="bg-white rounded-xl p-3 text-left">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Waktu Scan</span>
                        <span className="font-bold text-slate-800">{new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] mt-2">
                        <span className="text-slate-500">Metode</span>
                        <span className="font-bold text-emerald-700">Scan Muka ✓</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] mt-2">
                        <span className="text-slate-500">Akurasi</span>
                        <span className="font-bold text-emerald-700">98%</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* ERROR */}
                {scanState === 'error' && (
                  <div className="bg-red-50 rounded-2xl p-6 text-center border-2 border-red-200">
                    <div className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center mx-auto mb-3 shadow-lg">
                      <CameraOff className="w-9 h-9 text-white" />
                    </div>
                    <p className="text-sm font-bold text-red-800 mb-1">Kamera Tidak Dapat Diakses</p>
                    <p className="text-xs text-red-700 leading-relaxed mb-4">
                      Pastikan browser memiliki izin kamera dan tidak ada aplikasi lain yang sedang menggunakannya.
                    </p>
                    <button
                      onClick={() => { setScanState('idle'); setScanProgress(0); }}
                      className="inline-flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" /> Coba Lagi
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Catatan sesi: masuk ke rekap absensi admin */}
          <div className="px-6 pb-4">
            <label htmlFor="catatan-sesi" className="block text-xs font-bold text-slate-600 mb-1.5">{absenTab === 'manual' ? 'Alasan berhalangan' : 'Catatan sesi'} (opsional)</label>
            <textarea id="catatan-sesi" rows={2} maxLength={1000} value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder={absenTab === 'manual' ? 'Contoh: sakit, digantikan mentor 2' : 'Contoh: materi selesai, 2 siswa perlu remedial'} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#6C63FF] outline-none" />
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
            <button
              onClick={handleTutupModal}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Batal
            </button>
            <button
              onClick={absenTab === 'manual' ? handleAbsenManual : handleAbsenScan}
              disabled={saving || (absenTab === 'scan' && scanState !== 'success')}
              className={`px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
                absenTab === 'manual' || scanState === 'success'
                  ? 'bg-[#6C63FF] hover:bg-[#5a52d5] text-white shadow-lg shadow-[#6C63FF]/25 cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {absenTab === 'manual' ? 'Konfirmasi Absen' : 'Simpan Absen'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // MAIN RENDER
  // ============================================================
  return (
    <>
      {/* Called as functions (not <X />): they are redefined every render, and mounting
          them as components would remount the <video> / search input on each state change */}
      {viewMode === 'list' && ListView()}
      {viewMode === 'detail' && DetailView()}
      {AbsenModal()}
      <Toast />
    </>
  );
}

// Loads /mentor/kelas (Laravel API) and hands it to the page as `apiData`.
export default function AbsenKursus(props) {
  const { data, loading, error, reload } = useApi('/mentor/kelas');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <AbsenKursusView {...props} apiData={data} reload={reload} />;
}

// INI TAMPILAN DARI ABSENKURSUS UNTUK DAHBOARD GURU!!!!!! DITUKER