import React, { useState, useEffect, useRef } from 'react';
import {
  ClipboardCheck, Calendar, Users, TrendingUp, CheckCircle2, AlertCircle, Search, ChevronDown, Edit3, Save, X,
  Info, Download, Eye, Percent, GraduationCap, BookOpen, Monitor, FileSpreadsheet, Printer, Check, MessageSquare,
  RefreshCw, ChevronRight, ChevronLeft, BarChart3, HeartPulse, Maximize2, Minimize2,
} from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { cetakTabel } from '../lib/cetak';
import ApiState from '../components/ApiState';
import InfoTooltip from '../components/InfoTooltip';
import BackButton from '../components/BackButton';
import Halaman from '../components/Halaman';

function AbsensiSiswaView({ apiData, reload }) {
  // ============================================================
  // STATE
  // ============================================================
  const [viewMode, setViewMode] = useState('list');
  const [selectedKelas, setSelectedKelas] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('semua');
  const [filterTipe, setFilterTipe] = useState('semua');
  const [chartAnimated, setChartAnimated] = useState(false);
  const [toast, setToast] = useState(null);
  const [tableViewMode, setTableViewMode] = useState('ringkas'); // 'ringkas' | 'lengkap'
  const [showAllPertemuan, setShowAllPertemuan] = useState(false);

  // Modal edit absensi
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editCell, setEditCell] = useState(null);
  const [editStatus, setEditStatus] = useState('hadir');
  const [editCatatan, setEditCatatan] = useState('');

  // Modal detail siswa
  const [detailSiswa, setDetailSiswa] = useState(null);

  const tableScrollRef = useRef(null);

  // ============================================================
  // DATA (Laravel API): /mentor/kelas, then /mentor/kelas/{id} when a class is opened
  // ============================================================
  const kelasList = apiData.map((k) => ({ ...k, icon: k.tipe === 'Intrakurikuler' ? Monitor : BookOpen }));
  const tipeOptions = [...new Set(kelasList.map((k) => k.tipe))];

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const pertemuanList = (detail?.pertemuan || []).map((p) => ({
    id: p.id,
    label: `P${p.nomor}`,
    tanggal: p.tanggalIso ? `${p.tanggalIso.slice(8, 10)}/${p.tanggalIso.slice(5, 7)}` : '-',
    mentor: null,
  }));

  const [siswaAbsensi, setSiswaAbsensi] = useState([]);

  const buildSiswa = (d) => (d.siswa || []).map((s) => ({
    ...s,
    absensi: (d.pertemuan || []).map((p) => ({ status: d.absensi?.[p.id]?.[s.id] || null, catatan: d.catatanAbsensi?.[p.id]?.[s.id] || '' })),
  }));

  const loadDetail = async (kelasId) => {
    setDetailLoading(true);
    setDetail(null);
    try {
      const d = await api.get(`/mentor/kelas/${kelasId}`);
      setDetail(d);
      setSiswaAbsensi(buildSiswa(d));
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setDetailLoading(false);
    }
  };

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
  const getStatusConfig = (status) => {
    switch (status) {
      case 'hadir': return { label: 'HADIR', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500', icon: Check, short: 'H' };
      case 'alpha': return { label: 'TIDAK HADIR', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-500', icon: X, short: 'A' };
      case 'izin': return { label: 'IZIN', bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', dot: 'bg-yellow-500', icon: MessageSquare, short: 'I' };
      case 'sakit': return { label: 'SAKIT', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500', icon: HeartPulse, short: 'S' };
      default: return { label: 'N/A', bg: 'bg-slate-50', text: 'text-slate-400', border: 'border-slate-200', dot: 'bg-slate-300', icon: null, short: '-' };
    }
  };

  const getSummarySiswa = (siswa) => {
    const hadir = siswa.absensi.filter(a => a.status === 'hadir').length;
    const alpha = siswa.absensi.filter(a => a.status === 'alpha').length;
    const izin = siswa.absensi.filter(a => a.status === 'izin').length;
    const sakit = siswa.absensi.filter(a => a.status === 'sakit').length;
    return { hadir, alpha, izin, sakit };
  };

  // POST /mentor/kelas/{course}/absensi for one student + one meeting.
  const handleSimpanAbsensi = async () => {
    if (!editCell || !selectedKelas) return;
    const { siswaId, pertemuanIndex } = editCell;
    const meeting = pertemuanList[pertemuanIndex];
    if (!meeting) return;
    setSaving(true);
    try {
      await api.post(`/mentor/kelas/${selectedKelas.id}/absensi`, { meeting_id: meeting.id, status: { [siswaId]: editStatus }, catatan: { [siswaId]: editCatatan.trim() || null } });
      setSiswaAbsensi(prev => prev.map(s =>
        s.id === siswaId
          ? { ...s, absensi: s.absensi.map((a, i) =>
              i === pertemuanIndex
                ? { status: editStatus, catatan: editCatatan, editedBy: 'Guru', editedAt: new Date().toLocaleString('id-ID') }
                : a
            )}
          : s
      ));
      setToast({ type: 'success', message: 'Absensi berhasil disimpan!' });
      setEditModalOpen(false);
      setEditCell(null);
      setEditStatus('hadir');
      setEditCatatan('');
      reload();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleExportExcel = () => {
    const headers = ['No', 'Nama Siswa', 'Email', ...pertemuanList.map(p => `${p.label} (${p.tanggal})`), 'Hadir', 'Tidak Hadir', 'Izin', 'Sakit'];
    const rows = siswaAbsensi.map((s, idx) => {
      const summary = getSummarySiswa(s);
      return [
        idx + 1, s.nama, s.email,
        ...s.absensi.map(a => a.status ? getStatusConfig(a.status).label : 'N/A'),
        summary.hadir, summary.alpha, summary.izin, summary.sakit,
      ];
    });

    const csvContent = [
      [`Rekap Absensi - ${selectedKelas?.judul}`],
      [`Periode: ${selectedKelas?.periode}`],
      [],
      headers,
      ...rows,
    ].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rekap_Absensi_${selectedKelas?.kode || 'kelas'}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setToast({ type: 'success', message: 'File rekap absensi berhasil diunduh!' });
  };

  const cetakSiswa = (siswa) => {
    const r = getSummarySiswa(siswa);
    cetakTabel({
      judul: `Riwayat Kehadiran - ${siswa.nama}`,
      keterangan: `${selectedKelas?.judul || ''} | Hadir ${r.hadir}, Izin ${r.izin}, Sakit ${r.sakit}, Alpha ${r.alpha}`,
      kolom: ['Pertemuan', 'Tanggal', 'Status'],
      baris: pertemuanList.map((p, i) => [p.label, p.tanggal, siswa.absensi[i]?.status ? getStatusConfig(siswa.absensi[i].status).label : '-']),
    });
  };

  const scrollTable = (direction) => {
    if (!tableScrollRef.current) return;
    const scrollAmount = 400;
    tableScrollRef.current.scrollBy({ left: direction * scrollAmount, behavior: 'smooth' });
  };

  // ============================================================
  // INFO TOOLTIP
  // ============================================================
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
  // VIEW: LIST KELAS (CARD GRID 3 KOLOM)
  // ============================================================
  const ListView = () => {
    const filtered = kelasList.filter(k => {
      const matchSearch = searchTerm === '' || String(k.judul ?? '').toLowerCase().includes(searchTerm.toLowerCase()) || String(k.kode ?? '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchTipe = filterTipe === 'semua' || k.tipe === filterTipe;
      return matchSearch && matchTipe;
    });

    const stats = [
      { label: 'Total Kelas', value: kelasList.length, sub: 'Kelas aktif', icon: GraduationCap, color: 'bg-indigo-50 text-[#6C63FF]', tooltip: 'Total kelas yang Anda ajar.' },
      { label: 'Total Siswa', value: kelasList.reduce((a, b) => a + b.totalSiswa, 0), sub: 'Semua kelas', icon: Users, color: 'bg-blue-50 text-blue-600', tooltip: 'Total siswa dari semua kelas.' },
      { label: 'Total Pertemuan', value: kelasList.reduce((a, b) => a + b.totalPertemuan, 0), sub: 'Semester ini', icon: Calendar, color: 'bg-emerald-50 text-emerald-600', tooltip: 'Total pertemuan di semua kelas.' },
      { label: 'Rata Kehadiran', value: `${Math.round(kelasList.reduce((a, b) => a + b.rataKehadiran, 0) / kelasList.length)}%`, sub: 'Semua kelas', icon: Percent, color: 'bg-orange-50 text-orange-600', tooltip: 'Rata-rata kehadiran siswa.' },
    ];

    return (
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <ClipboardCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Absensi Siswa</h1>
            <p className="text-sm text-slate-500 mt-0.5">Pilih kelas untuk melihat rekap kehadiran siswa</p>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="group bg-white rounded-2xl p-5 border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-xl hover:shadow-[#6C63FF]/5 transition-all duration-300 relative">
                <div className="absolute top-3 right-3">
                  <InfoTooltip text={stat.tooltip} />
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

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nama kelas atau kode..."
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

        {/* Card Grid 3 Kolom */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
            <div className="w-20 h-20 rounded-3xl bg-slate-50 flex items-center justify-center mx-auto mb-4">
              <Search className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-700 mb-2">Tidak Ada Kelas Ditemukan</h3>
            <p className="text-sm text-slate-400">Coba ubah filter atau kata kunci pencarian.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((kelas) => {
              const Icon = kelas.icon || Monitor;
              const isIntra = kelas.tipe === 'Intrakurikuler';
              const progress = Math.round((kelas.rataKehadiran / 100) * 100);
              return (
                <div
                  key={kelas.id}
                  onClick={() => { setSelectedKelas(kelas); setViewMode('detail'); loadDetail(kelas.id); }}
                  className="group bg-white rounded-3xl border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-2xl hover:shadow-[#6C63FF]/10 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col"
                >
                  {/* Header Card */}
                  <div className={`bg-gradient-to-br ${isIntra ? 'from-blue-500 to-blue-600' : 'from-purple-500 to-purple-600'} p-5 relative overflow-hidden`}>
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                    <div className="relative z-10 flex items-start justify-between gap-3">
                      <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-white/95 text-slate-700 inline-flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${isIntra ? 'bg-blue-500' : 'bg-purple-500'}`}></span>
                        {kelas.tipe}
                      </span>
                    </div>
                    <h3 className="text-white font-bold text-sm mt-4 leading-snug line-clamp-2 min-h-[42px]">
                      {kelas.judul}
                    </h3>
                  </div>

                  {/* Body */}
                  <div className="p-5 flex-1 flex flex-col">
                    {/* Kode & Level */}
                    <div className="flex items-center gap-3 pb-3 border-b border-slate-100 mb-4">
                      <div>
                        <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wide">Kode</p>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{kelas.kode}</p>
                      </div>
                      <span className="text-slate-200">|</span>
                      <div>
                        <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wide">Level</p>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{kelas.level}</p>
                      </div>
                    </div>

                    {/* Guru Chips */}
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {kelas.guru.map((g, i) => (
                        <span key={i} className={`text-[9px] font-bold px-2 py-1 rounded-md ${
                          i === 0 ? 'bg-indigo-500 text-white' : i === 1 ? 'bg-cyan-500 text-white' : 'bg-cyan-400 text-white'
                        }`}>
                          {g.toUpperCase()}
                        </span>
                      ))}
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      <div className="bg-slate-50 rounded-lg p-2.5 text-center">
                        <Users className="w-3.5 h-3.5 text-slate-400 mx-auto mb-1" />
                        <p className="text-[9px] text-slate-400 uppercase font-bold">Siswa</p>
                        <p className="text-sm font-bold text-slate-700 mt-0.5">{kelas.totalSiswa}</p>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-2.5 text-center">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 mx-auto mb-1" />
                        <p className="text-[9px] text-slate-400 uppercase font-bold">Pert.</p>
                        <p className="text-sm font-bold text-slate-700 mt-0.5">{kelas.totalPertemuan}</p>
                      </div>
                      <div className="bg-emerald-50 rounded-lg p-2.5 text-center">
                        <Percent className="w-3.5 h-3.5 text-emerald-500 mx-auto mb-1" />
                        <p className="text-[9px] text-emerald-600 uppercase font-bold">Hadir</p>
                        <p className="text-sm font-bold text-emerald-700 mt-0.5">{kelas.rataKehadiran}%</p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mb-4">
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full transition-all duration-1000"
                          style={{ width: chartAnimated ? `${progress}%` : '0%' }}
                        ></div>
                      </div>
                    </div>

                    {/* Action Button */}
                    <button type="button" className="w-full py-2.5 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-[#6C63FF]/20 group-hover:shadow-xl mt-auto">
                      <Eye className="w-3.5 h-3.5" />
                      Lihat Rekap Absensi
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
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
  // VIEW: DETAIL REKAP ABSENSI (dengan Table View Mode)
  // ============================================================
  const DetailView = () => {
    if (!selectedKelas) return null;

    const totalSiswa = siswaAbsensi.length;
    const totalPertemuan = selectedKelas.totalPertemuan;

    // Hitung rata-rata
    let totalHadir = 0;
    let totalCells = 0;
    siswaAbsensi.forEach(s => {
      s.absensi.forEach(a => {
        if (a.status) {
          totalCells++;
          if (a.status === 'hadir') totalHadir++;
        }
      });
    });
    const persenKehadiran = totalCells > 0 ? Math.round((totalHadir / totalCells) * 100) : 0;

    const filteredSiswa = siswaAbsensi.filter(s => {
      const matchSearch = searchTerm === '' || String(s.nama ?? '').toLowerCase().includes(searchTerm.toLowerCase());
      const summary = getSummarySiswa(s);
      const matchStatus = filterStatus === 'semua' ||
        (filterStatus === 'hadir' && summary.hadir > 0) ||
        (filterStatus === 'alpha' && summary.alpha > 0) ||
        (filterStatus === 'izin' && summary.izin > 0) ||
        (filterStatus === 'sakit' && summary.sakit > 0);
      return matchSearch && matchStatus;
    });

    // Tentukan jumlah kolom pertemuan yang ditampilkan
    const visiblePertemuanCount = tableViewMode === 'ringkas' && !showAllPertemuan ? Math.min(5, totalPertemuan) : totalPertemuan;
    const visiblePertemuan = pertemuanList.slice(0, visiblePertemuanCount);

    return (
      <div className="space-y-5">

        {/* Banner */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-3xl p-6 md:p-8 shadow-xl shadow-[#6C63FF]/20">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
          <div className="absolute bottom-0 right-20 w-32 h-32 bg-white/10 rounded-full -mb-10"></div>
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <BackButton onClick={() => setViewMode('list')} label="Kembali ke Daftar Kelas" className="mt-2" />
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
                <ClipboardCheck className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-white">Rekap Absensi Kelas</h1>
                <p className="text-white/85 text-sm mt-1">{selectedKelas.judul}</p>
              </div>
            </div>
            <button type="button"
              onClick={handleExportExcel}
              className="flex items-center gap-2 bg-white text-[#6C63FF] px-4 py-2.5 rounded-xl font-bold text-sm shadow-lg hover:bg-slate-50 transition-all group"
            >
              <FileSpreadsheet className="w-4 h-4" /> Export Excel
              <Download className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
            </button>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <div className="w-11 h-11 rounded-full bg-emerald-100 flex items-center justify-center mb-3">
              <Calendar className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-xs text-slate-500 font-medium">Total Pertemuan</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">{totalPertemuan}</h3>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <div className="w-11 h-11 rounded-full bg-cyan-100 flex items-center justify-center mb-3">
              <Users className="w-5 h-5 text-cyan-600" />
            </div>
            <p className="text-xs text-slate-500 font-medium">Total Siswa</p>
            <h3 className="text-2xl font-bold text-cyan-600 mt-1">{totalSiswa}</h3>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <div className="w-11 h-11 rounded-full bg-orange-100 flex items-center justify-center mb-3">
              <Percent className="w-5 h-5 text-orange-600" />
            </div>
            <p className="text-xs text-slate-500 font-medium">Rata-rata Kehadiran</p>
            <h3 className="text-2xl font-bold text-orange-600 mt-1">{persenKehadiran}%</h3>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <div className="w-11 h-11 rounded-full bg-indigo-100 flex items-center justify-center mb-3">
              <Calendar className="w-5 h-5 text-[#6C63FF]" />
            </div>
            <p className="text-xs text-slate-500 font-medium">Periode</p>
            <p className="text-[11px] font-bold text-[#6C63FF] mt-1.5 leading-snug">{selectedKelas.periode}</p>
          </div>
        </div>

        {/* Section: Detail Absensi */}
        <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden">
          {/* Header Section */}
          <div className="p-5 border-b border-slate-100">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#6C63FF]" />
                <h3 className="font-bold text-slate-800">Detail Absensi Per Siswa</h3>
                <InfoTooltip text="Klik badge status untuk mengedit absensi siswa secara manual." />
              </div>
              {/* View Mode Toggle */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Tampilan:</span>
                <div className="bg-slate-100 rounded-lg p-1 flex gap-1">
                  <button type="button"
                    onClick={() => { setTableViewMode('ringkas'); setShowAllPertemuan(false); }}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition-all flex items-center gap-1.5 ${
                      tableViewMode === 'ringkas' ? 'bg-white text-[#6C63FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Minimize2 className="w-3 h-3" /> Ringkas
                  </button>
                  <button type="button"
                    onClick={() => { setTableViewMode('lengkap'); setShowAllPertemuan(true); }}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition-all flex items-center gap-1.5 ${
                      tableViewMode === 'lengkap' ? 'bg-white text-[#6C63FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Maximize2 className="w-3 h-3" /> Lengkap
                  </button>
                </div>
              </div>
            </div>

            {/* Filter row */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="flex items-center gap-2 flex-1">
                <div className="relative flex-1 md:max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari siswa..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-slate-800 text-xs font-medium placeholder:text-slate-400 focus:border-[#6C63FF] outline-none transition-all"
                  />
                </div>
                <div className="relative">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="appearance-none pl-3 pr-8 py-2 rounded-xl border border-slate-200 text-slate-800 text-xs font-medium focus:border-[#6C63FF] outline-none cursor-pointer"
                  >
                    <option value="semua">Semua Status</option>
                    <option value="hadir">Pernah Hadir</option>
                    <option value="alpha">Pernah Alpha</option>
                    <option value="izin">Pernah Izin</option>
                    <option value="sakit">Pernah Sakit</option>
                  </select>
                  <ChevronDown className="w-3 h-3 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Scroll buttons - only for 'lengkap' mode */}
              {tableViewMode === 'lengkap' && (
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-500 font-bold hidden md:inline">Scroll:</span>
                  <button aria-label="Scroll kiri" type="button"
                    onClick={() => scrollTable(-1)}
                    className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
                    title="Scroll kiri"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button aria-label="Scroll kanan" type="button"
                    onClick={() => scrollTable(1)}
                    className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
                    title="Scroll kanan"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Legend */}
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center gap-4">
            {[
              { label: 'Hadir', color: 'bg-emerald-500' },
              { label: 'Tidak Hadir', color: 'bg-red-500' },
              { label: 'Izin', color: 'bg-yellow-500' },
              { label: 'Sakit', color: 'bg-blue-500' },
              { label: 'N/A', color: 'bg-slate-300' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <div className={`w-2.5 h-2.5 rounded-full ${item.color}`}></div>
                <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wide">{item.label}</span>
              </div>
            ))}
            {tableViewMode === 'ringkas' && !showAllPertemuan && totalPertemuan > 5 && (
              <button type="button"
                onClick={() => setShowAllPertemuan(true)}
                className="ml-auto text-[11px] font-bold text-[#6C63FF] hover:text-[#5a52d5] flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" /> Tampilkan Semua ({totalPertemuan} pertemuan)
              </button>
            )}
          </div>

          {/* Tabel */}
          <Halaman rows={filteredSiswa} awal={`${selectedKelas?.id}|${searchTerm}|${filterStatus}`}>{(tampil) => (
            <div
              ref={tableScrollRef}
              className="overflow-x-auto scroll-smooth"
              style={{ scrollbarWidth: 'thin' }}
            >
              <table className="w-full" style={{ minWidth: `${240 + visiblePertemuanCount * 100 + 200}px` }}>
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {/* Sticky Nama Column */}
                    <th className="text-left px-4 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider sticky left-0 bg-slate-50 z-20 min-w-[240px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.05)]">
                      <div className="flex items-center gap-1.5">
                        Nama Siswa
                        <InfoTooltip text="Klik nama untuk melihat detail riwayat absensi siswa." />
                      </div>
                    </th>
                    {/* Pertemuan Columns */}
                    {visiblePertemuan.map((p) => (
                      <th key={p.id} className="text-center px-2 py-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider min-w-[100px]">
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="text-[11px] font-bold text-[#6C63FF]">{p.label}</span>
                          <span className="text-[9px] text-slate-400">{p.tanggal}</span>
                          <span className="text-[8px] text-slate-400 truncate max-w-[90px]" title={p.mentor || 'Belum ada mentor'}>
                            {p.mentor || 'Belum ada'}
                          </span>
                        </div>
                      </th>
                    ))}
                    {/* Summary Columns */}
                    <th className="text-center px-3 py-3 font-semibold text-emerald-600 uppercase text-[10px] tracking-wider bg-emerald-50 min-w-[60px]">H</th>
                    <th className="text-center px-3 py-3 font-semibold text-red-600 uppercase text-[10px] tracking-wider bg-red-50 min-w-[60px]">A</th>
                    <th className="text-center px-3 py-3 font-semibold text-yellow-600 uppercase text-[10px] tracking-wider bg-yellow-50 min-w-[60px]">I</th>
                    <th className="text-center px-3 py-3 font-semibold text-blue-600 uppercase text-[10px] tracking-wider bg-blue-50 min-w-[60px]">S</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSiswa.length === 0 ? (
                    <tr>
                      <td colSpan={visiblePertemuanCount + 5} className="text-center py-12">
                        <div className="w-16 h-16 rounded-3xl bg-slate-50 flex items-center justify-center mx-auto mb-3">
                          <Search className="w-8 h-8 text-slate-300" />
                        </div>
                        <p className="text-sm text-slate-400">Tidak ada siswa ditemukan</p>
                      </td>
                    </tr>
                  ) : (
                    tampil.map((siswa) => {
                      const summary = getSummarySiswa(siswa);
                      return (
                        <tr key={siswa.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                          {/* Sticky Nama */}
                          <td className="px-4 py-3 sticky left-0 bg-white z-10 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.05)]">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                                {siswa.avatar}
                              </div>
                              <div className="min-w-0">
                                <button type="button"
                                  onClick={() => setDetailSiswa(siswa)}
                                  className="font-semibold text-slate-800 text-xs truncate hover:text-[#6C63FF] transition-colors text-left block max-w-[160px]"
                                  title={siswa.nama}
                                >
                                  {siswa.nama}
                                </button>
                                <p className="text-[10px] text-slate-400 truncate max-w-[160px]">{siswa.email}</p>
                              </div>
                            </div>
                          </td>

                          {/* Cells */}
                          {siswa.absensi.slice(0, visiblePertemuanCount).map((a, idx) => {
                            const cfg = getStatusConfig(a.status);
                            const Icon = cfg.icon;
                            return (
                              <td key={idx} className="px-2 py-3 text-center">
                                <button type="button"
                                  onClick={() => {
                                    setEditCell({ siswaId: siswa.id, pertemuanIndex: idx });
                                    setEditStatus(a.status || 'hadir');
                                    setEditCatatan(a.catatan || '');
                                    setEditModalOpen(true);
                                  }}
                                  className={`w-full mx-auto px-2 py-1.5 rounded-lg text-[9px] font-bold inline-flex items-center justify-center gap-1 border transition-all hover:scale-105 hover:shadow-md ${
                                    a.status
                                      ? `${cfg.bg} ${cfg.text} ${cfg.border}`
                                      : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'
                                  }`}
                                  title={a.status ? `${cfg.label}${a.editedBy ? ` — diinput oleh ${a.editedBy}` : ''}` : 'Klik untuk isi absensi'}
                                >
                                  {Icon && <Icon className="w-2.5 h-2.5" />}
                                  {cfg.label}
                                </button>
                              </td>
                            );
                          })}

                          {/* Summary */}
                          <td className="px-3 py-3 text-center bg-emerald-50/50">
                            <span className="text-sm font-bold text-emerald-600">{summary.hadir}</span>
                          </td>
                          <td className="px-3 py-3 text-center bg-red-50/50">
                            <span className="text-sm font-bold text-red-600">{summary.alpha}</span>
                          </td>
                          <td className="px-3 py-3 text-center bg-yellow-50/50">
                            <span className="text-sm font-bold text-yellow-600">{summary.izin}</span>
                          </td>
                          <td className="px-3 py-3 text-center bg-blue-50/50">
                            <span className="text-sm font-bold text-blue-600">{summary.sakit}</span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}</Halaman>

          {/* Footer */}
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Menampilkan <span className="font-bold text-slate-700">{filteredSiswa.length}</span> dari{' '}
              <span className="font-bold text-slate-700">{siswaAbsensi.length}</span> siswa •
              <span className="font-bold text-slate-700 ml-1">{visiblePertemuanCount}</span> dari{' '}
              <span className="font-bold text-slate-700">{totalPertemuan}</span> pertemuan
            </p>
            <div className="flex items-center gap-2">
              {tableViewMode === 'ringkas' && showAllPertemuan && (
                <button type="button"
                  onClick={() => setShowAllPertemuan(false)}
                  className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-1.5 transition-colors"
                >
                  <Minimize2 className="w-3 h-3" /> Ringkas
                </button>
              )}
              <button type="button"
                onClick={() => loadDetail(selectedKelas.id)}
                disabled={detailLoading}
                className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3 h-3" /> Refresh
              </button>
              <button type="button"
                onClick={handleExportExcel}
                className="px-3 py-2 rounded-lg text-xs font-semibold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-1.5 transition-colors shadow-lg shadow-[#6C63FF]/25"
              >
                <FileSpreadsheet className="w-3 h-3" /> Export Excel
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // MODAL: EDIT ABSENSI
  // ============================================================
  const EditAbsensiModal = () => {
    if (!editModalOpen || !editCell) return null;

    const siswa = siswaAbsensi.find(s => s.id === editCell.siswaId);
    const pertemuan = pertemuanList[editCell.pertemuanIndex];
    if (!siswa || !pertemuan) return null;

    const statusOptions = [
      { id: 'hadir', label: 'Hadir', icon: Check, bg: 'bg-emerald-500', light: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-500' },
      { id: 'alpha', label: 'Tidak Hadir', icon: X, bg: 'bg-red-500', light: 'bg-red-50', text: 'text-red-700', border: 'border-red-500' },
      { id: 'izin', label: 'Izin', icon: MessageSquare, bg: 'bg-yellow-500', light: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-500' },
      { id: 'sakit', label: 'Sakit', icon: HeartPulse, bg: 'bg-blue-500', light: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-500' },
    ];

    return (
      <div className="fixed inset-0 bg-black/50 z-[200] flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setEditModalOpen(false)}>
        <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                <Edit3 className="w-5 h-5 text-[#6C63FF]" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800">Isi Kehadiran</h3>
                <p className="text-xs text-slate-400">{pertemuan.label} • {pertemuan.tanggal}</p>
              </div>
            </div>
            <button type="button" aria-label="Tutup" onClick={() => setEditModalOpen(false)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-base flex-shrink-0">
                {siswa.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-800 text-sm truncate">{siswa.nama}</p>
                <p className="text-[11px] text-slate-400 truncate">{siswa.email}</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">Status Kehadiran</label>
              <div className="grid grid-cols-2 gap-2">
                {statusOptions.map((opt) => {
                  const Icon = opt.icon;
                  const isActive = editStatus === opt.id;
                  return (
                    <button type="button"
                      key={opt.id}
                      onClick={() => setEditStatus(opt.id)}
                      className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                        isActive ? `${opt.light} ${opt.text} ${opt.border} shadow-sm` : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isActive ? opt.bg : 'bg-slate-100'} transition-colors`}>
                        <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                      </div>
                      <span className="text-xs font-bold">{opt.label}</span>
                      {isActive && <Check className="w-4 h-4 ml-auto" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">Catatan (Opsional)</label>
              <textarea
                value={editCatatan}
                onChange={(e) => setEditCatatan(e.target.value)}
                rows="3"
                maxLength={1000}
                placeholder="Contoh: Izin karena sakit, sudah ada surat dokter..."
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none resize-none transition-all"
              ></textarea>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
            <button type="button" onClick={() => setEditModalOpen(false)} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">Batal</button>
            <button type="button" onClick={handleSimpanAbsensi} disabled={saving} className="disabled:opacity-50 px-5 py-2 rounded-xl text-sm font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors shadow-lg shadow-[#6C63FF]/25">
              <Save className="w-4 h-4" /> Simpan
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // MODAL: DETAIL SISWA
  // ============================================================
  const DetailSiswaModal = () => {
    if (!detailSiswa) return null;

    const summary = getSummarySiswa(detailSiswa);
    const totalSesi = detailSiswa.absensi.filter(a => a.status).length;
    const persenHadir = totalSesi > 0 ? Math.round((summary.hadir / totalSesi) * 100) : 0;

    return (
      <div className="fixed inset-0 bg-black/50 z-[200] flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setDetailSiswa(null)}>
        <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
          <div className="bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] px-6 py-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20"></div>
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-white font-bold text-xl">
                  {detailSiswa.avatar}
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">{detailSiswa.nama}</h3>
                  <p className="text-xs text-white/85 mt-0.5">{detailSiswa.email}</p>
                </div>
              </div>
              <button type="button" aria-label="Tutup" onClick={() => setDetailSiswa(null)} className="p-2 rounded-lg hover:bg-white/20 text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-5 gap-2 mb-6">
              <div className="bg-emerald-50 rounded-xl p-3 text-center">
                <p className="text-[10px] text-emerald-700 font-bold uppercase tracking-wide">Hadir</p>
                <p className="text-xl font-bold text-emerald-600 mt-1">{summary.hadir}</p>
              </div>
              <div className="bg-red-50 rounded-xl p-3 text-center">
                <p className="text-[10px] text-red-700 font-bold uppercase tracking-wide">Alpha</p>
                <p className="text-xl font-bold text-red-600 mt-1">{summary.alpha}</p>
              </div>
              <div className="bg-yellow-50 rounded-xl p-3 text-center">
                <p className="text-[10px] text-yellow-700 font-bold uppercase tracking-wide">Izin</p>
                <p className="text-xl font-bold text-yellow-600 mt-1">{summary.izin}</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-3 text-center">
                <p className="text-[10px] text-blue-700 font-bold uppercase tracking-wide">Sakit</p>
                <p className="text-xl font-bold text-blue-600 mt-1">{summary.sakit}</p>
              </div>
              <div className="bg-indigo-50 rounded-xl p-3 text-center">
                <p className="text-[10px] text-indigo-700 font-bold uppercase tracking-wide">%</p>
                <p className="text-xl font-bold text-[#6C63FF] mt-1">{persenHadir}%</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-600 uppercase tracking-wide mb-3">Riwayat Kehadiran</p>
              <div className="space-y-2">
                {pertemuanList.slice(0, selectedKelas?.totalPertemuan || 12).map((p, idx) => {
                  const a = detailSiswa.absensi[idx];
                  const cfg = getStatusConfig(a?.status);
                  const Icon = cfg.icon;
                  return (
                    <div key={p.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                      <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-[#6C63FF]">{p.label}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-800">{p.tanggal}</p>
                        <p className="text-[10px] text-slate-400 truncate">Mentor: {p.mentor || 'belum ada'}</p>
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md inline-flex items-center gap-1 ${cfg.bg} ${cfg.text}`}>
                        {Icon && <Icon className="w-3 h-3" />}
                        {cfg.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
            <button type="button" onClick={() => setDetailSiswa(null)} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">Tutup</button>
            <button type="button" onClick={() => cetakSiswa(detailSiswa)} className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors">
              <Printer className="w-4 h-4" /> Cetak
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
      {/* Called as functions so inputs/scroll positions are not remounted on every state change */}
      {viewMode === 'list' && ListView()}
      {viewMode === 'detail' && (detail
        ? DetailView()
        : detailLoading
          ? <ApiState loading />
          : <ApiState error={{ message: 'Data kelas belum termuat.' }} reload={() => loadDetail(selectedKelas.id)} />)}
      {EditAbsensiModal()}
      {DetailSiswaModal()}
      {Toast()}
    </>
  );
}
// Loads /mentor/kelas (Laravel API) and hands it to the page as `apiData`.
export default function AbsensiSiswa(props) {
  const { data, loading, error, reload } = useApi('/mentor/kelas');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <AbsensiSiswaView {...props} apiData={data} reload={reload} />;
}
