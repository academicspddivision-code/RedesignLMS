import React, { useState, useEffect } from 'react';
import {
  ClipboardCheck, Calendar, Users, TrendingUp, CheckCircle2, AlertCircle,
  Clock, Search, Filter, ChevronDown, ArrowLeft, ArrowRight, Eye, Info,
  Download, FileSpreadsheet, Check, X, MessageSquare, HeartPulse, Award,
  BookOpen, Monitor, Percent, BarChart3, FileText, Printer, RefreshCw,
  UserCheck, Zap, Target, ChevronRight, Layers, List, MapPin, LayoutGrid
} from 'lucide-react';

import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';
function AbsensiMentorView({ apiData, reload, onNavigate }) {
  // ============================================================
  // STATE
  // ============================================================
  const [filterKelas, setFilterKelas] = useState('semua');
  const [filterStatus, setFilterStatus] = useState('semua');
  const [filterBulan, setFilterBulan] = useState('semua');
  const [searchTerm, setSearchTerm] = useState('');
  const [infoTooltip, setInfoTooltip] = useState(null);
  const [chartAnimated, setChartAnimated] = useState(false);
  const [toast, setToast] = useState(null);
  const [appliedFilters, setAppliedFilters] = useState({ kelas: 'semua', status: 'semua', bulan: 'semua' });
  const [viewLayout, setViewLayout] = useState('grid'); // 'grid' | 'list'

  // Modal
  const [detailModal, setDetailModal] = useState(null);

  // ============================================================
  // DATA DUMMY
  // ============================================================
  const kelasOptions = apiData.kelasOptions;

  const statusOptions = [
    { id: 'semua', label: 'Semua Status' },
    { id: 'hadir', label: 'Hadir' },
    { id: 'izin', label: 'Izin' },
    { id: 'sakit', label: 'Sakit' },
    { id: 'alpha', label: 'Alpha' },
    { id: 'belum', label: 'Belum Absen' },
  ];

  const bulanOptions = apiData.bulanOptions;

  const absensiData = apiData.absensiData;

  // ============================================================
  // EFFECTS
  // ============================================================
  useEffect(() => {
    const t = setTimeout(() => setChartAnimated(true), 100);
    return () => clearTimeout(t);
  }, [appliedFilters, viewLayout]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  // ============================================================
  // HELPERS
  // ============================================================
  const getStatusConfig = (status) => {
    switch (status) {
      case 'hadir': return { label: 'HADIR', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500', gradient: 'from-emerald-500 to-emerald-600', icon: Check };
      case 'alpha': return { label: 'ALPHA', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-500', gradient: 'from-red-500 to-red-600', icon: X };
      case 'izin': return { label: 'IZIN', bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', dot: 'bg-yellow-500', gradient: 'from-yellow-500 to-yellow-600', icon: MessageSquare };
      case 'sakit': return { label: 'SAKIT', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500', gradient: 'from-blue-500 to-blue-600', icon: HeartPulse };
      case 'belum': return { label: 'BELUM ABSEN', bg: 'bg-slate-50', text: 'text-slate-500', border: 'border-slate-200', dot: 'bg-slate-400', gradient: 'from-slate-400 to-slate-500', icon: Clock };
      default: return { label: 'N/A', bg: 'bg-slate-50', text: 'text-slate-400', border: 'border-slate-200', dot: 'bg-slate-300', gradient: 'from-slate-400 to-slate-500', icon: null };
    }
  };

  const getBulanFromTanggal = (tanggal) => {
    if (tanggal.includes('Aug')) return 'agustus';
    if (tanggal.includes('Sep')) return 'september';
    if (tanggal.includes('Oct')) return 'oktober';
    if (tanggal.includes('Nov')) return 'november';
    return 'semua';
  };

  const handleApplyFilter = () => {
    setAppliedFilters({ kelas: filterKelas, status: filterStatus, bulan: filterBulan });
    setToast({ type: 'info', message: 'Filter berhasil diterapkan!' });
  };

  const handleResetFilter = () => {
    setFilterKelas('semua');
    setFilterStatus('semua');
    setFilterBulan('semua');
    setSearchTerm('');
    setAppliedFilters({ kelas: 'semua', status: 'semua', bulan: 'semua' });
    setToast({ type: 'info', message: 'Filter direset' });
  };

  const handleExportExcel = () => {
    const headers = ['No', 'Kelas', 'Pertemuan Ke-', 'Tanggal', 'Hari', 'Waktu', 'Status', 'Topik', 'Jumlah Siswa', 'Catatan'];
    const rows = filteredData.map((a, idx) => [
      idx + 1,
      a.kelasNama,
      a.pertemuan,
      a.tanggal,
      a.hari,
      a.waktu,
      getStatusConfig(a.status).label,
      a.topik,
      a.jumlahSiswa,
      a.catatan || '-',
    ]);

    const csvContent = [
      ['Laporan Absensi Mengajar'],
      [`Periode: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`],
      [],
      headers,
      ...rows,
    ].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Absensi_Mengajar_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setToast({ type: 'success', message: 'File laporan berhasil diunduh!' });
  };

  // ============================================================
  // FILTER DATA
  // ============================================================
  const filteredData = absensiData.filter((a) => {
    const matchKelas = appliedFilters.kelas === 'semua' || a.kelasId === appliedFilters.kelas;
    const matchStatus = appliedFilters.status === 'semua' || a.status === appliedFilters.status;
    const matchBulan = appliedFilters.bulan === 'semua' || a.bulan === appliedFilters.bulan;
    const matchSearch = searchTerm === '' ||
      a.kelasNama.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.topik.toLowerCase().includes(searchTerm.toLowerCase());
    return matchKelas && matchStatus && matchBulan && matchSearch;
  });

  // ============================================================
  // STATISTIK
  // ============================================================
  const totalPertemuan = absensiData.length;
  const totalHadir = absensiData.filter(a => a.status === 'hadir').length;
  const totalIzin = absensiData.filter(a => a.status === 'izin').length;
  const totalSakit = absensiData.filter(a => a.status === 'sakit').length;
  const totalAlpha = absensiData.filter(a => a.status === 'alpha').length;
  const persenHadir = totalPertemuan ? Math.round((totalHadir / totalPertemuan) * 100) : 0;

  const stats = [
    { label: 'Total Pertemuan', value: totalPertemuan, sub: 'Semua kelas', icon: Calendar, color: 'bg-indigo-50 text-[#6C63FF]', tooltip: 'Total pertemuan mengajar yang tercatat.' },
    { label: 'Hadir', value: totalHadir, sub: `${persenHadir}% kehadiran`, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600', tooltip: 'Total kehadiran Anda mengajar.' },
    { label: 'Izin / Sakit', value: totalIzin + totalSakit, sub: `${totalIzin} izin • ${totalSakit} sakit`, icon: MessageSquare, color: 'bg-yellow-50 text-yellow-600', tooltip: 'Total izin dan sakit Anda.' },
    { label: 'Alpha', value: totalAlpha, sub: 'Tidak hadir', icon: AlertCircle, color: 'bg-red-50 text-red-600', tooltip: 'Total alpha (tanpa keterangan) Anda.' },
  ];

  // ============================================================
  // INFO TOOLTIP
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
  // CARD: ABSENSI CARD
  // ============================================================
  const AbsensiCard = ({ a }) => {
    const cfg = getStatusConfig(a.status);
    const Icon = cfg.icon;
    const isIntra = a.tipe === 'Intrakurikuler';
    return (
      <div
        onClick={() => setDetailModal(a)}
        className="group bg-white rounded-3xl border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-2xl hover:shadow-[#6C63FF]/10 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col"
      >
        {/* Header Card */}
        <div className={`bg-gradient-to-br ${isIntra ? 'from-blue-500 to-blue-600' : 'from-purple-500 to-purple-600'} p-5 relative overflow-hidden`}>
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-white/95 text-slate-700 inline-flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${isIntra ? 'bg-blue-500' : 'bg-purple-500'}`}></span>
                {a.tipe}
              </span>
              <span className={`text-[10px] font-bold px-2 py-1 rounded-md inline-flex items-center gap-1 bg-white ${cfg.text}`}>
                {Icon && <Icon className="w-3 h-3" />}
                {cfg.label}
              </span>
            </div>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-bold text-white/75 uppercase tracking-wide">
              Pertemuan ke-{a.pertemuan}
            </p>
            <h3 className="text-white font-bold text-sm mt-1 leading-snug line-clamp-2 min-h-[40px]">
              {a.kelasNama}
            </h3>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 flex-1 flex flex-col">
          {/* Tanggal & Waktu */}
          <div className="grid grid-cols-2 gap-2 mb-4">
            <div className="bg-slate-50 rounded-lg p-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                <Calendar className="w-3 h-3 text-slate-400" />
                <p className="text-[9px] text-slate-400 uppercase font-bold">Tanggal</p>
              </div>
              <p className="text-xs font-bold text-slate-700">{a.tanggal}</p>
              <p className="text-[9px] text-slate-400 mt-0.5">{a.hari}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                <Clock className="w-3 h-3 text-slate-400" />
                <p className="text-[9px] text-slate-400 uppercase font-bold">Waktu</p>
              </div>
              <p className="text-xs font-bold text-slate-700">{a.waktu}</p>
              <p className="text-[9px] text-slate-400 mt-0.5">{a.durasi}</p>
            </div>
          </div>

          {/* Topik */}
          <div className="bg-indigo-50 rounded-xl p-3 mb-4 border border-indigo-100">
            <div className="flex items-start gap-2">
              <Target className="w-3.5 h-3.5 text-[#6C63FF] flex-shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[9px] font-bold text-[#6C63FF] uppercase tracking-wide">Topik</p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5 line-clamp-2">{a.topik}</p>
              </div>
            </div>
          </div>

          {/* Info Row: Siswa + Lokasi */}
          <div className="flex items-center justify-between gap-2 mb-4 text-[10px] text-slate-500">
            <div className="flex items-center gap-1">
              <Users className="w-3 h-3 text-slate-400" />
              <span className="font-bold text-slate-700">{a.jumlahSiswa}</span> siswa
            </div>
            <div className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-slate-400" />
              <span className="truncate">{a.lokasi}</span>
            </div>
          </div>

          {/* Action Button */}
          <button className="w-full py-2.5 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-[#6C63FF]/20 group-hover:shadow-xl mt-auto">
            <Eye className="w-3.5 h-3.5" />
            Lihat Detail
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    );
  };

  // ============================================================
  // MODAL: DETAIL ABSENSI
  // ============================================================
  const DetailAbsensiModal = () => {
    if (!detailModal) return null;
    const a = detailModal;
    const cfg = getStatusConfig(a.status);
    const Icon = cfg.icon;

    return (
      <div className="fixed inset-0 bg-black/50 z-[200] flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setDetailModal(null)}>
        <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
          {/* Header */}
          <div className="bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] px-6 py-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20"></div>
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Detail Absensi Mengajar</h3>
                  <p className="text-xs text-white/85 mt-0.5">Pertemuan ke-{a.pertemuan} • {a.tanggal}</p>
                </div>
              </div>
              <button onClick={() => setDetailModal(null)} className="p-2 rounded-lg hover:bg-white/20 text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
            {/* Status Badge */}
            <div className={`rounded-2xl p-4 border-2 ${cfg.border} ${cfg.bg} flex items-center gap-3`}>
              <div className={`w-12 h-12 rounded-xl ${cfg.dot} flex items-center justify-center flex-shrink-0`}>
                {Icon && <Icon className="w-6 h-6 text-white" />}
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Status Absensi</p>
                <p className={`text-lg font-bold ${cfg.text}`}>{cfg.label}</p>
              </div>
            </div>

            {/* Kelas */}
            <div className="bg-slate-50 rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-5 h-5 text-[#6C63FF]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Kelas</p>
                  <p className="text-sm font-bold text-slate-800 mt-1">{a.kelasLengkap}</p>
                </div>
              </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Calendar className="w-3.5 h-3.5 text-[#6C63FF]" />
                  <p className="text-[10px] text-slate-500 uppercase font-bold">Tanggal</p>
                </div>
                <p className="text-sm font-bold text-slate-800">{a.tanggal}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{a.hari}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Clock className="w-3.5 h-3.5 text-[#6C63FF]" />
                  <p className="text-[10px] text-slate-500 uppercase font-bold">Waktu</p>
                </div>
                <p className="text-sm font-bold text-slate-800">{a.waktu}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{a.durasi}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-[#6C63FF]" />
                  <p className="text-[10px] text-slate-500 uppercase font-bold">Lokasi</p>
                </div>
                <p className="text-sm font-bold text-slate-800">{a.lokasi}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Users className="w-3.5 h-3.5 text-[#6C63FF]" />
                  <p className="text-[10px] text-slate-500 uppercase font-bold">Jumlah Siswa</p>
                </div>
                <p className="text-sm font-bold text-slate-800">{a.jumlahSiswa} siswa</p>
              </div>
            </div>

            {/* Topik */}
            <div className="bg-indigo-50 rounded-2xl p-4 border border-indigo-100">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center flex-shrink-0">
                  <Target className="w-5 h-5 text-[#6C63FF]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold text-[#6C63FF] uppercase tracking-wider">Topik Pertemuan</p>
                  <p className="text-sm font-bold text-slate-800 mt-1">{a.topik}</p>
                </div>
              </div>
            </div>

            {/* Catatan */}
            {a.catatan && (
              <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center flex-shrink-0">
                    <MessageSquare className="w-5 h-5 text-amber-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Catatan</p>
                    <p className="text-sm text-amber-900 mt-1 leading-relaxed">{a.catatan}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
            <button
              onClick={() => setDetailModal(null)}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Tutup
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-2 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" /> Cetak
              </button>
              {/* Check-in is done per meeting in "Absen Mengajar" (photo + location) */}
              {a.status === 'belum' && onNavigate && (
                <button
                  onClick={() => { setDetailModal(null); onNavigate('absen-kursus'); }}
                  className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors shadow-lg shadow-[#6C63FF]/25"
                >
                  <Check className="w-3.5 h-3.5" /> Absen Sekarang
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-5">

      {/* ============ HEADER BANNER ============ */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-3xl p-6 md:p-8 shadow-xl shadow-[#6C63FF]/20">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 right-20 w-32 h-32 bg-white/10 rounded-full -mb-10"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
              <ClipboardCheck className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-white">Laporan Absensi Mengajar Saya</h1>
              <p className="text-white/85 text-sm mt-1">
                Ringkasan kehadiran Anda di setiap pertemuan kelas yang Anda ajar.
              </p>
            </div>
          </div>
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 bg-white text-[#6C63FF] px-4 py-2.5 rounded-xl font-bold text-sm shadow-lg hover:bg-slate-50 transition-all group"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Excel
            <Download className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
          </button>
        </div>
      </div>

      {/* ============ STAT CARDS ============ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="group bg-white rounded-2xl p-5 border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-xl hover:shadow-[#6C63FF]/5 transition-all duration-300 relative">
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

      {/* ============ FILTER BAR ============ */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-[#6C63FF]" />
          <p className="text-sm font-bold text-slate-800">Filter Berdasarkan</p>
          <InfoTooltip id="filter-info" text="Filter laporan absensi berdasarkan kelas, status, atau bulan." />
          {appliedFilters.kelas !== 'semua' && (
            <span className="ml-2 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
              FILTER AKTIF
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-wide">Kelas</label>
            <div className="relative">
              <select
                value={filterKelas}
                onChange={(e) => setFilterKelas(e.target.value)}
                className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none cursor-pointer"
              >
                {kelasOptions.map((k) => (
                  <option key={k.id} value={k.id}>{k.label}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-wide">Status</label>
            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none cursor-pointer"
              >
                {statusOptions.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-wide">Bulan</label>
            <div className="relative">
              <select
                value={filterBulan}
                onChange={(e) => setFilterBulan(e.target.value)}
                className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none cursor-pointer"
              >
                {bulanOptions.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
          <button
            onClick={handleApplyFilter}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-[#6C63FF] hover:bg-[#5a52d5] text-white px-6 py-3 rounded-xl font-bold text-sm shadow-lg shadow-[#6C63FF]/25 transition-all transform hover:-translate-y-0.5"
          >
            <Filter className="w-4 h-4" /> Terapkan Filter
          </button>
          <button
            onClick={handleResetFilter}
            className="flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 px-5 py-3 rounded-xl font-semibold text-sm transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> Reset
          </button>
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari kelas atau topik pertemuan..."
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
            />
          </div>
        </div>
      </div>

      {/* ============ DETAIL ABSENSI MENGAJAR ============ */}
      <div className="bg-white rounded-3xl border border-slate-100 p-5">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-2">
            <List className="w-5 h-5 text-[#6C63FF]" />
            <h3 className="font-bold text-slate-800">Detail Absensi Mengajar</h3>
            <InfoTooltip id="tabel-info" text="Klik card untuk melihat detail lengkap pertemuan." />
            <span className="text-xs text-slate-500 ml-1">
              • <span className="font-bold text-slate-700">{filteredData.length}</span> dari{' '}
              <span className="font-bold text-slate-700">{absensiData.length}</span> pertemuan
            </span>
          </div>

          {/* View Layout Toggle */}
          <div className="flex items-center gap-2">
            <div className="bg-slate-100 rounded-lg p-1 flex gap-1">
              <button
                onClick={() => setViewLayout('grid')}
                className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition-all flex items-center gap-1.5 ${
                  viewLayout === 'grid' ? 'bg-white text-[#6C63FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <LayoutGrid className="w-3 h-3" /> Grid
              </button>
              <button
                onClick={() => setViewLayout('list')}
                className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition-all flex items-center gap-1.5 ${
                  viewLayout === 'list' ? 'bg-white text-[#6C63FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <List className="w-3 h-3" /> List
              </button>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 mb-5">
          {[
            { label: 'Hadir', color: 'bg-emerald-500', count: totalHadir },
            { label: 'Izin', color: 'bg-yellow-500', count: totalIzin },
            { label: 'Sakit', color: 'bg-blue-500', count: totalSakit },
            { label: 'Alpha', color: 'bg-red-500', count: totalAlpha },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${item.color}`}></div>
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                {item.label} <span className="text-slate-400">({item.count})</span>
              </span>
            </div>
          ))}
        </div>

        {/* Content: Grid or List */}
        {filteredData.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 rounded-3xl bg-slate-50 flex items-center justify-center mx-auto mb-4">
              <Search className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-base font-bold text-slate-700 mb-1">Belum Ada Data Absensi Mengajar</h3>
            <p className="text-sm text-slate-400">untuk filter ini. Coba ubah filter atau reset.</p>
            <button
              onClick={handleResetFilter}
              className="mt-4 px-5 py-2.5 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-lg shadow-[#6C63FF]/25"
            >
              <RefreshCw className="w-4 h-4" /> Reset Filter
            </button>
          </div>
        ) : viewLayout === 'grid' ? (
          /* GRID VIEW */
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredData.map((a) => (
              <AbsensiCard key={a.id} a={a} />
            ))}
          </div>
        ) : (
          /* LIST VIEW */
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">Kelas</th>
                  <th className="text-center px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">Pertemuan</th>
                  <th className="text-left px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">Tanggal</th>
                  <th className="text-left px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">Topik</th>
                  <th className="text-center px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">Status</th>
                  <th className="text-right px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((a) => {
                  const cfg = getStatusConfig(a.status);
                  const Icon = cfg.icon;
                  return (
                    <tr
                      key={a.id}
                      onClick={() => setDetailModal(a)}
                      className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors cursor-pointer group"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white flex-shrink-0">
                            <BookOpen className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 text-xs truncate max-w-[220px] group-hover:text-[#6C63FF] transition-colors">
                              {a.kelasNama}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5">{a.hari} • {a.waktu}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-50 text-[#6C63FF] font-bold text-xs">
                          P{a.pertemuan}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span className="text-xs font-semibold text-slate-700">{a.tanggal}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-xs font-medium text-slate-700 line-clamp-1">{a.topik}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{a.jumlahSiswa} siswa • {a.durasi}</p>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
                          {Icon && <Icon className="w-3 h-3" />}
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={(e) => { e.stopPropagation(); setDetailModal(a); }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-[#6C63FF] hover:text-white text-slate-600 text-xs font-bold transition-colors group-hover:bg-[#6C63FF] group-hover:text-white"
                        >
                          <Eye className="w-3 h-3" /> Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        {filteredData.length > 0 && (
          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              <span className="font-bold text-slate-700">{filteredData.length}</span> pertemuan ditampilkan
              {appliedFilters.kelas !== 'semua' || appliedFilters.status !== 'semua' || appliedFilters.bulan !== 'semua' ? (
                <span className="ml-1 text-[#6C63FF] font-bold">(terfilter)</span>
              ) : null}
            </p>
            <button
              onClick={handleExportExcel}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-1.5 transition-colors shadow-lg shadow-[#6C63FF]/25"
            >
              <FileSpreadsheet className="w-3 h-3" /> Export Laporan
            </button>
          </div>
        )}
      </div>

      {/* ============ MODAL & TOAST ============ */}
      <DetailAbsensiModal />
      <Toast />
    </div>
  );
}

// Loads /mentor/absensi-mentor (Laravel API) and hands it to the page as `apiData`.
export default function AbsensiMentor(props) {
  const { data, loading, error, reload } = useApi('/mentor/absensi-mentor');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <AbsensiMentorView {...props} apiData={data} reload={reload} />;
}
