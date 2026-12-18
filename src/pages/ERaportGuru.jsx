import React, { useState, useEffect } from 'react';
import {
  Award, Users, ClipboardList, CheckCircle2, AlertCircle, Clock,
  TrendingUp, FileText, Search, Filter, ChevronDown, ArrowLeft,
  ArrowRight, Edit3, Save, X, Info, Download, Eye, Send, Lock,
  Unlock, Sparkles, BookOpen, GraduationCap, Target, Star,
  BarChart3, UserCheck, UserX, UserMinus, Calendar, Layers,
  Check, AlertTriangle, MessageSquare, Percent, FileCheck2,
  RefreshCw, Upload, MoreVertical, Plus, ChevronRight
} from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';

function ERaportGuruView({ apiData, reload }) {
  const [saving, setSaving] = useState(false);
  // ============================================================
  // STATE
  // ============================================================
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'detail' | 'form'
  const [selectedKelas, setSelectedKelas] = useState(null);
  const [selectedSiswa, setSelectedSiswa] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('semua');
  const [filterSemester, setFilterSemester] = useState('semua');
  const [infoTooltip, setInfoTooltip] = useState(null);
  const [chartAnimated, setChartAnimated] = useState(false);
  const [toast, setToast] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    platform: '',
    kategori: '',
    nilaiProyek: '',
    nilaiLogika: '',
    predikatLogika: '',
    nilaiKreativitas: '',
    predikatKreativitas: '',
    catatan: '',
    hadir: 0,
    sakit: 0,
    izin: 0,
    alpha: 0,
  });

  // ============================================================
  // DATA DUMMY
  // ============================================================
  // /mentor/eraport: e-raport batches of the mentor's courses and their entries
  const kelasList = apiData.kelasList;
  const semesterOptions = [...new Map(kelasList.filter((k) => k.semesterId).map((k) => [String(k.semesterId), k.semester])).entries()];

  const [siswaList, setSiswaList] = useState(apiData.siswaList);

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

  // ============================================================
  // HELPERS
  // ============================================================
  const getStatusBadge = (status) => {
    switch (status) {
      case 'DRAFT':
        return { label: 'DRAFT', bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-500' };
      case 'READY':
        return { label: 'READY', bg: 'bg-blue-100', text: 'text-blue-700', dot: 'bg-blue-500' };
      case 'PUBLISHED':
        return { label: 'PUBLISHED', bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' };
      default:
        return { label: 'DRAFT', bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-500' };
    }
  };

  const getPredikatFromNilai = (nilai) => {
    if (!nilai) return '-';
    const n = parseInt(nilai);
    if (n >= 85) return 'Sangat Baik';
    if (n >= 70) return 'Baik';
    if (n >= 60) return 'Cukup';
    return 'Kurang';
  };

  const getPredikatColor = (predikat) => {
    switch (predikat) {
      case 'Sangat Baik': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Baik': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Cukup': return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'Kurang': return 'bg-red-50 text-red-700 border-red-200';
      default: return 'bg-slate-50 text-slate-400 border-slate-200';
    }
  };

  const openFormNilai = (siswa, kelas) => {
    setSelectedKelas(kelas);
    setSelectedSiswa(siswa);
    setFormData({
      platform: kelas?.platform || '',
      kategori: kelas?.kategori || '',
      nilaiProyek: siswa.nilaiProyek || '',
      nilaiLogika: siswa.nilaiLogika || '',
      predikatLogika: siswa.predikatLogika || '',
      nilaiKreativitas: siswa.nilaiKreativitas || '',
      predikatKreativitas: siswa.predikatKreativitas || '',
      catatan: siswa.catatan || '',
      hadir: siswa.hadir || 0,
      sakit: siswa.sakit || 0,
      izin: siswa.izin || 0,
      alpha: siswa.alpha || 0,
    });
    setViewMode('form');
  };

  // PUT /mentor/eraport/entries/{entry} (Mentor\EraportEntryController@update rules; 423 when locked)
  const handleSimpanNilai = async () => {
    if (!formData.nilaiProyek || !formData.nilaiLogika || !formData.nilaiKreativitas) {
      setToast({ type: 'error', message: 'Nilai wajib diisi semua!' });
      return;
    }
    if (selectedSiswa.locked) {
      setToast({ type: 'error', message: 'Entry sudah dikunci karena batch sudah dipublish.' });
      return;
    }

    setSaving(true);
    try {
      await api.put(`/mentor/eraport/entries/${selectedSiswa.id}`, {
          platform: formData.platform || null,
          avg_project_score: Number(formData.nilaiProyek),
          logic_score: Number(formData.nilaiLogika),
          logic_predicate: formData.predikatLogika || getPredikatFromNilai(formData.nilaiLogika),
          creativity_score: Number(formData.nilaiKreativitas),
          creativity_predicate: formData.predikatKreativitas || getPredikatFromNilai(formData.nilaiKreativitas),
          mentor_note: formData.catatan || null,
          hadir_count: parseInt(formData.hadir) || 0,
          sakit_count: parseInt(formData.sakit) || 0,
          izin_count: parseInt(formData.izin) || 0,
          alpha_count: parseInt(formData.alpha) || 0,
        });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
      setSaving(false);
      return;
    }
    setSaving(false);
    reload();

    setSiswaList(prev => prev.map(s =>
      s.id === selectedSiswa.id
        ? {
            ...s,
            nilaiProyek: parseInt(formData.nilaiProyek),
            nilaiLogika: parseInt(formData.nilaiLogika),
            predikatLogika: formData.predikatLogika || getPredikatFromNilai(formData.nilaiLogika),
            nilaiKreativitas: parseInt(formData.nilaiKreativitas),
            predikatKreativitas: formData.predikatKreativitas || getPredikatFromNilai(formData.nilaiKreativitas),
            catatan: formData.catatan,
            hadir: parseInt(formData.hadir),
            sakit: parseInt(formData.sakit),
            izin: parseInt(formData.izin),
            alpha: parseInt(formData.alpha),
            status: 'completed',
          }
        : s
    ));

    setToast({ type: 'success', message: `Nilai ${selectedSiswa.nama} berhasil disimpan!` });
    setViewMode('detail');
  };

  // Validate / publish is done by admin (Admin\EraportBatchController), not by mentors
  const handlePublishBatch = () => {
    setToast({ type: 'info', message: 'Batch dipublish oleh admin setelah semua nilai lengkap.' });
  };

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
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-slate-800 text-white text-[11px] rounded-lg p-2.5 shadow-xl z-[200] animate-in fade-in zoom-in duration-150 leading-snug">
          {text}
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-slate-800 rotate-45"></div>
        </div>
      )}
    </div>
  );

  const Toast = () => {
    if (!toast) return null;
    return (
      <div className="fixed bottom-6 right-6 z-[300] animate-in slide-in-from-right fade-in duration-300">
        <div className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl ${
          toast.type === 'success' ? 'bg-emerald-500' :
          toast.type === 'info' ? 'bg-blue-500' : 'bg-red-500'
        } text-white`}>
          {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> :
           toast.type === 'info' ? <Info className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span className="text-sm font-semibold">{toast.message}</span>
        </div>
      </div>
    );
  };

  // ============================================================
  // VIEW: LIST (Daftar Batch / Kelas)
  // ============================================================
  const ListView = () => {
    const kelasFiltered = kelasList.filter(k => {
      const matchSearch =
        searchTerm === '' ||
        k.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        k.deskripsi.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = filterStatus === 'semua' || k.status === filterStatus.toUpperCase();
      const matchSemester = filterSemester === 'semua' || String(k.semesterId) === filterSemester;
      return matchSearch && matchStatus && matchSemester;
    });

    const stats = [
      { label: 'Total Kelas', value: kelasList.length, sub: 'Batch aktif', icon: GraduationCap, color: 'bg-indigo-50 text-[#6C63FF]', tooltip: 'Total kelas/batch yang Anda ampu.' },
      { label: 'Total Siswa', value: kelasList.reduce((a, b) => a + b.totalSiswa, 0), sub: 'Semua kelas', icon: Users, color: 'bg-blue-50 text-blue-600', tooltip: 'Total siswa dari semua kelas.' },
      { label: 'Sudah Dinilai', value: kelasList.reduce((a, b) => a + b.sudahDinilai, 0), sub: 'Entry selesai', icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600', tooltip: 'Jumlah siswa yang sudah diberi nilai.' },
      { label: 'Belum Dinilai', value: kelasList.reduce((a, b) => a + (b.totalSiswa - b.sudahDinilai), 0), sub: 'Perlu ditindak', icon: AlertCircle, color: 'bg-orange-50 text-orange-600', tooltip: 'Siswa yang belum diberi nilai.' },
    ];

    return (
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center shadow-lg shadow-[#6C63FF]/20">
              <Award className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-800">E-Raport — Batch (Mentor)</h1>
              <p className="text-sm text-slate-500 mt-0.5">
                Pilih batch untuk input nilai & catatan. Batch publish akan terkunci.
              </p>
            </div>
          </div>
        </div>

        {/* Stat Cards */}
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

        {/* Filter */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-[#6C63FF]" />
            <p className="text-sm font-bold text-slate-800">Filter & Pencarian</p>
            <InfoTooltip id="filter-list-info" text="Filter batch berdasarkan nama, status, atau semester." />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nama batch atau deskripsi..."
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
              />
            </div>
            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] outline-none cursor-pointer"
              >
                <option value="semua">Semua Status</option>
                <option value="draft">Draft</option>
                <option value="ready">Ready</option>
                <option value="published">Published</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
            <div className="relative">
              <select
                value={filterSemester}
                onChange={(e) => setFilterSemester(e.target.value)}
                className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] outline-none cursor-pointer"
              >
                <option value="semua">Semua Semester</option>
                {semesterOptions.map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Menampilkan <span className="font-bold text-slate-700">{kelasFiltered.length}</span> dari{' '}
              <span className="font-bold text-slate-700">{kelasList.length}</span> batch
            </p>
            {(searchTerm || filterStatus !== 'semua' || filterSemester !== 'semua') && (
              <button
                onClick={() => { setSearchTerm(''); setFilterStatus('semua'); setFilterSemester('semua'); }}
                className="text-xs font-semibold text-red-500 hover:text-red-600 flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
              >
                <X className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
        </div>

        {/* Grid Batch Cards */}
        {kelasFiltered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center">
            <div className="w-20 h-20 rounded-3xl bg-slate-50 flex items-center justify-center mx-auto mb-4">
              <Search className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-700 mb-2">Tidak Ada Batch Ditemukan</h3>
            <p className="text-sm text-slate-400">Coba ubah filter atau kata kunci pencarian.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {kelasFiltered.map((kelas) => {
              const statusInfo = getStatusBadge(kelas.status);
              const progress = Math.round((kelas.sudahDinilai / kelas.totalSiswa) * 100);
              return (
                <div key={kelas.id} className="bg-white rounded-2xl border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-xl hover:shadow-[#6C63FF]/5 transition-all duration-300 overflow-hidden group">
                  {/* Header */}
                  <div className="bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] p-5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                    <div className="relative z-10 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
                          <Layers className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-white/80 uppercase tracking-wide">Batch #{kelas.id}</span>
                          <h3 className="text-white font-bold text-base mt-0.5">{kelas.nama}</h3>
                        </div>
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 bg-white/95 ${statusInfo.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`}></span>
                        {statusInfo.label}
                      </span>
                    </div>
                    <p className="text-white/80 text-xs mt-3">{kelas.deskripsi}</p>
                  </div>

                  {/* Body */}
                  <div className="p-5">
                    {/* Semester info */}
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-4 pb-4 border-b border-slate-100">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Semester: <span className="font-bold text-slate-700">{kelas.semester}</span></span>
                      <span className="text-slate-300">•</span>
                      <span>semester_id: {kelas.semesterId}</span>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      <div className="bg-slate-50 rounded-lg p-2.5">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <Users className="w-3 h-3 text-slate-400" />
                          <p className="text-[9px] text-slate-400 uppercase font-bold">Siswa</p>
                        </div>
                        <p className="text-sm font-bold text-slate-700">{kelas.totalSiswa}</p>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-2.5">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                          <p className="text-[9px] text-slate-400 uppercase font-bold">Dinilai</p>
                        </div>
                        <p className="text-sm font-bold text-slate-700">{kelas.sudahDinilai}</p>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-2.5">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <TrendingUp className="w-3 h-3 text-[#6C63FF]" />
                          <p className="text-[9px] text-slate-400 uppercase font-bold">Rata²</p>
                        </div>
                        <p className="text-sm font-bold text-slate-700">{kelas.rataRata}</p>
                      </div>
                    </div>

                    {/* Progress */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Progress Penilaian</p>
                        <p className="text-[10px] font-bold text-[#6C63FF]">{progress}%</p>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-full transition-all duration-1000"
                          style={{ width: chartAnimated ? `${progress}%` : '0%' }}
                        ></div>
                      </div>
                    </div>

                    {/* Action */}
                    <button
                      onClick={() => { setSelectedKelas(kelas); setViewMode('detail'); }}
                      className="w-full py-2.5 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-[#6C63FF]/25 group-hover:shadow-xl"
                    >
                      <Eye className="w-3.5 h-3.5" /> Lihat Entry
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // ============================================================
  // VIEW: DETAIL KELAS (Daftar Siswa)
  // ============================================================
  const DetailKelasView = () => {
    if (!selectedKelas) return null;

    const siswaKelas = siswaList.filter(s => s.kelasId === selectedKelas.id);
    const siswaFiltered = siswaKelas.filter(s => {
      const matchSearch = searchTerm === '' || s.nama.toLowerCase().includes(searchTerm.toLowerCase()) || s.nis.includes(searchTerm);
      const matchStatus = filterStatus === 'semua' ||
        (filterStatus === 'selesai' && s.status === 'completed') ||
        (filterStatus === 'belum' && s.status === 'draft');
      return matchSearch && matchStatus;
    });

    const totalDinilai = siswaKelas.filter(s => s.status === 'completed').length;
    const totalSiswa = siswaKelas.length;
    const progress = totalSiswa > 0 ? Math.round((totalDinilai / totalSiswa) * 100) : 0;
    const statusInfo = getStatusBadge(selectedKelas.status);

    return (
      <div className="space-y-5">
        {/* Back */}
        <button
          onClick={() => setViewMode('list')}
          className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#6C63FF] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Batch
        </button>

        {/* Header Banner */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-3xl p-6 md:p-8 shadow-xl shadow-[#6C63FF]/20">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
          <div className="absolute bottom-0 right-20 w-32 h-32 bg-white/10 rounded-full -mb-10"></div>
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
                <Layers className="w-7 h-7 text-white" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-white/80 uppercase tracking-wide">Batch #{selectedKelas.id}</span>
                <h1 className="text-xl md:text-2xl font-bold text-white mt-0.5">Entry Siswa — {selectedKelas.nama}</h1>
                <p className="text-white/85 text-sm mt-1">
                  {selectedKelas.deskripsi} • Semester: {selectedKelas.semester}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-[11px] font-bold px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 bg-white/95 ${statusInfo.text}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`}></span>
                {statusInfo.label}
              </span>
            </div>
          </div>
        </div>

        {/* Info Bar */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
            <Unlock className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-emerald-800">Batch Terbuka</p>
            <p className="text-xs text-emerald-700 mt-0.5">Silakan input nilai/catatan per siswa. Setelah di-publish, batch akan terkunci.</p>
          </div>
        </div>

        {/* Ringkasan Kelas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center mb-3">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Total Siswa</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{totalSiswa}</h3>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center mb-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Sudah Dinilai</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">{totalDinilai}</h3>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5 text-orange-600" />
            </div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Belum Dinilai</p>
            <h3 className="text-2xl font-bold text-orange-600 mt-1">{totalSiswa - totalDinilai}</h3>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center mb-3">
              <Percent className="w-5 h-5 text-[#6C63FF]" />
            </div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Progress</p>
            <h3 className="text-2xl font-bold text-[#6C63FF] mt-1">{progress}%</h3>
          </div>
        </div>

        {/* Filter Siswa */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nama siswa atau NIS..."
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
              />
            </div>
            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] outline-none cursor-pointer"
              >
                <option value="semua">Semua Status</option>
                <option value="selesai">Sudah Dinilai</option>
                <option value="belum">Belum Dinilai</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Tabel Siswa */}
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#6C63FF]" />
              <p className="text-sm font-bold text-slate-800">Daftar Entry ({siswaFiltered.length})</p>
              <InfoTooltip id="tabel-info" text="Daftar siswa dalam kelas ini. Klik Input/Edit untuk memberi nilai." />
            </div>
            <button
              onClick={handlePublishBatch}
              disabled={progress < 100}
              title={progress < 100 ? 'Selesaikan semua penilaian sebelum publish' : 'Publish batch ini'}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                progress < 100
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-200'
              }`}
            >
              {progress < 100 ? <Lock className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
              {progress < 100 ? 'Publish Terkunci' : 'Publish Batch'}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">ID</th>
                  <th className="text-left px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">Siswa</th>
                  <th className="text-center px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">Avg Proyek</th>
                  <th className="text-center px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">Logika/CT</th>
                  <th className="text-center px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">Kreativitas</th>
                  <th className="text-left px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">Catatan</th>
                  <th className="text-right px-5 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {siswaFiltered.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-12">
                      <div className="w-16 h-16 rounded-3xl bg-slate-50 flex items-center justify-center mx-auto mb-3">
                        <Search className="w-8 h-8 text-slate-300" />
                      </div>
                      <p className="text-sm text-slate-400">Tidak ada siswa ditemukan</p>
                    </td>
                  </tr>
                ) : (
                  siswaFiltered.map((siswa) => (
                    <tr key={siswa.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-4 text-slate-500 font-medium">{siswa.id}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                            {siswa.nama.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 truncate">{siswa.nama}</p>
                            <p className="text-[10px] text-slate-400">user_id: {siswa.userId} • {siswa.nis}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-center">
                        {siswa.nilaiProyek ? (
                          <span className="font-bold text-slate-800">{siswa.nilaiProyek}</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-center">
                        {siswa.nilaiLogika ? (
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="font-bold text-slate-800">{siswa.nilaiLogika}</span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${getPredikatColor(siswa.predikatLogika)}`}>
                              {siswa.predikatLogika}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-center">
                        {siswa.nilaiKreativitas ? (
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="font-bold text-slate-800">{siswa.nilaiKreativitas}</span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${getPredikatColor(siswa.predikatKreativitas)}`}>
                              {siswa.predikatKreativitas}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-5 py-4 max-w-[200px]">
                        {siswa.catatan ? (
                          <p className="text-xs text-slate-600 line-clamp-2 leading-snug">{siswa.catatan}</p>
                        ) : (
                          <span className="text-slate-300 text-xs italic">Belum ada catatan</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => openFormNilai(siswa, selectedKelas)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                            siswa.status === 'completed'
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              : 'bg-[#6C63FF] hover:bg-[#5a52d5] text-white shadow-lg shadow-[#6C63FF]/25'
                          }`}
                        >
                          <Edit3 className="w-3 h-3" />
                          {siswa.status === 'completed' ? 'Edit' : 'Input'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // VIEW: FORM INPUT NILAI
  // ============================================================
  const FormNilaiView = () => {
    if (!selectedSiswa || !selectedKelas) return null;

    const filledCount = [
      formData.platform,
      formData.kategori,
      formData.nilaiProyek,
      formData.nilaiLogika,
      formData.nilaiKreativitas,
      formData.catatan,
    ].filter(v => v && v.toString().trim()).length;
    const total = 6;
    const progress = Math.round((filledCount / total) * 100);

    return (
      <div className="space-y-5">
        {/* Back */}
        <button
          onClick={() => setViewMode('detail')}
          className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#6C63FF] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Batch
        </button>

        {/* Header Banner */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#8B5CF6] to-[#A78BFA] rounded-3xl p-6 md:p-8 shadow-xl shadow-purple-200/50">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
          <div className="absolute bottom-0 right-20 w-32 h-32 bg-white/10 rounded-full -mb-10"></div>
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
                <Edit3 className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-white">Input / Edit E-Raport</h1>
                <p className="text-white/85 text-sm mt-1">
                  Entry #{selectedSiswa.id} — Siswa: <span className="font-bold">{selectedSiswa.nama}</span>
                </p>
              </div>
            </div>
            <div className="bg-white/20 backdrop-blur rounded-2xl px-4 py-3 border border-white/20">
              <p className="text-[10px] font-bold text-white/80 uppercase tracking-wide">Progress Pengisian</p>
              <div className="flex items-center gap-3 mt-1.5">
                <div className="w-24 h-1.5 bg-white/30 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
                </div>
                <span className="text-sm font-bold text-white">{progress}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 1: Info Umum */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <div className="flex items-center gap-3 mb-5 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
              <Info className="w-5 h-5 text-[#6C63FF]" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-slate-800">Info Umum</h3>
              <p className="text-xs text-slate-400 mt-0.5">Informasi dasar kursus</p>
            </div>
            <InfoTooltip id="info-umum" text="Informasi platform dan kategori kursus yang diampu." />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
                Platform
              </label>
              <input
                type="text"
                value={formData.platform}
                onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                placeholder="mis: Scratch / Roblox / Web / Unity"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
                Kategori Kursus
              </label>
              <input
                type="text"
                value={formData.kategori}
                onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                placeholder="mis: Scratch"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
              />
            </div>
          </div>
        </div>

        {/* SECTION 2: Penilaian */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <div className="flex items-center gap-3 mb-5 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <Target className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-slate-800">Penilaian</h3>
              <p className="text-xs text-slate-400 mt-0.5">Berikan nilai untuk setiap aspek (skala 0-100)</p>
            </div>
            <InfoTooltip id="penilaian-info" text="Nilai 0-100. Predikat otomatis terisi jika dikosongkan." />
          </div>

          {/* Row 1 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
                Nilai Rata-rata Proyek <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={formData.nilaiProyek}
                onChange={(e) => setFormData({ ...formData, nilaiProyek: e.target.value })}
                placeholder="0-100"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
              />
              {formData.nilaiProyek && (
                <p className="text-[10px] text-emerald-600 font-bold mt-1.5">
                  Predikat: {getPredikatFromNilai(formData.nilaiProyek)}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
                Logika / CT <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={formData.nilaiLogika}
                onChange={(e) => setFormData({ ...formData, nilaiLogika: e.target.value })}
                placeholder="0-100"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
              />
              {formData.nilaiLogika && (
                <p className="text-[10px] text-emerald-600 font-bold mt-1.5">
                  Predikat: {getPredikatFromNilai(formData.nilaiLogika)}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
                Predikat Logika (Opsional)
              </label>
              <input
                type="text"
                value={formData.predikatLogika}
                onChange={(e) => setFormData({ ...formData, predikatLogika: e.target.value })}
                placeholder="mis: Sangat Baik / Baik / Cukup"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
              />
              <p className="text-[10px] text-slate-400 mt-1.5">Boleh kosong jika pakai predikat otomatis</p>
            </div>
          </div>

          {/* Row 2 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
                Kreativitas <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={formData.nilaiKreativitas}
                onChange={(e) => setFormData({ ...formData, nilaiKreativitas: e.target.value })}
                placeholder="0-100"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
              />
              {formData.nilaiKreativitas && (
                <p className="text-[10px] text-emerald-600 font-bold mt-1.5">
                  Predikat: {getPredikatFromNilai(formData.nilaiKreativitas)}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
                Predikat Kreativitas (Opsional)
              </label>
              <input
                type="text"
                value={formData.predikatKreativitas}
                onChange={(e) => setFormData({ ...formData, predikatKreativitas: e.target.value })}
                placeholder="mis: Sangat Baik / Baik / Cukup"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
              />
            </div>
          </div>

          {/* Catatan */}
          <div className="mt-5">
            <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
              Catatan Mentor
            </label>
            <textarea
              value={formData.catatan}
              onChange={(e) => setFormData({ ...formData, catatan: e.target.value })}
              rows="4"
              placeholder="Tulis catatan perkembangan, saran perbaikan, dan apresiasi..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none resize-none transition-all"
            ></textarea>
            <p className="text-[10px] text-slate-400 mt-1.5">
              <span className="font-bold text-slate-500">Karakter:</span> {formData.catatan.length}
            </p>
          </div>
        </div>

        {/* SECTION 3: Rekap Kehadiran */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <div className="flex items-center gap-3 mb-5 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <UserCheck className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-slate-800">Rekap Kehadiran (Opsional)</h3>
              <p className="text-xs text-slate-400 mt-0.5">Rincian kehadiran siswa selama kursus</p>
            </div>
            <InfoTooltip id="kehadiran-info" text="Jika kosong, nanti bisa ditarik otomatis dari data absensi." />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-500"></div> Hadir
              </label>
              <input
                type="number"
                min="0"
                value={formData.hadir}
                onChange={(e) => setFormData({ ...formData, hadir: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-yellow-500"></div> Sakit
              </label>
              <input
                type="number"
                min="0"
                value={formData.sakit}
                onChange={(e) => setFormData({ ...formData, sakit: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-blue-500"></div> Izin
              </label>
              <input
                type="number"
                min="0"
                value={formData.izin}
                onChange={(e) => setFormData({ ...formData, izin: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-red-500"></div> Alpha
              </label>
              <input
                type="number"
                min="0"
                value={formData.alpha}
                onChange={(e) => setFormData({ ...formData, alpha: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition-all"
              />
            </div>
          </div>

          <div className="mt-4 p-3 bg-slate-50 rounded-xl flex items-start gap-2">
            <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Jika kamu ingin rekap otomatis dari tabel attendance/meetings, nanti kita buatkan tombol <span className="font-bold text-slate-700">"Tarik Otomatis"</span>.
            </p>
          </div>
        </div>

        {/* Action Footer */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 sticky bottom-4 shadow-lg flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-slate-500" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">Status Penilaian</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{filledCount} dari {total} bagian terisi</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode('detail')}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-2 transition-colors"
            >
              <X className="w-4 h-4" /> Batal
            </button>
            <button
              onClick={handleSimpanNilai}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors shadow-lg shadow-[#6C63FF]/25"
            >
              <Save className="w-4 h-4" /> Simpan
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
      {viewMode === 'list' && ListView()}
      {viewMode === 'detail' && DetailKelasView()}
      {viewMode === 'form' && FormNilaiView()}
      <Toast />
    </>
  );
}
// Loads /mentor/eraport (Laravel API) and hands it to the page as `apiData`.
export default function ERaportGuru(props) {
  const { data, loading, error, reload } = useApi('/mentor/eraport');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <ERaportGuruView {...props} apiData={data} reload={reload} />;
}
