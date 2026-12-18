import React, { useState, useEffect } from 'react';
import {
  Users, BookOpen, CheckCircle2, TrendingUp, Calendar, FileText,
  ClipboardList, ArrowRight, Bell, Award, MoreVertical, ChevronDown,
  Video, BarChart3, Download, Plus, Info, X, Search, Filter, Eye,
  Zap, Star, Clock, Target, MessageSquare, TrendingDown, ExternalLink,
  Check, AlertCircle, FileSpreadsheet, FileDown, MapPin, UserCheck,
  Edit3, Save, Trash2, Upload, Link as LinkIcon, User, GraduationCap
} from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';
function DashboardGuruView({ apiData, reload }) {
  const [saving, setSaving] = useState(false);
  // ============================================================
  // STATE GLOBAL
  // ============================================================
  const [periodeAktivitas, setPeriodeAktivitas] = useState('bulanan');
  const [filterKelas, setFilterKelas] = useState('semua');
  const [periodePendaftaran, setPeriodePendaftaran] = useState('bulanan');
  const [chartAnimated, setChartAnimated] = useState(false);
  const [tooltipAktivitas, setTooltipAktivitas] = useState(null);
  const [infoTooltip, setInfoTooltip] = useState(null);

  // State Modal Utama
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState(null);
  const [modalData, setModalData] = useState(null);

  // State Sub-Modal (untuk Absen, Ekspor, Nilai, Detail Kursus, Tambah Kelas)
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [subModalType, setSubModalType] = useState(null);
  const [subModalData, setSubModalData] = useState(null);

  // State khusus Absen
  const [absenSiswa, setAbsenSiswa] = useState([]);
  // State khusus Nilai
  const [nilaiForm, setNilaiForm] = useState({ tugas: '', nilai: '', catatan: '' });
  // State khusus Tambah Kelas
  const [kelasForm, setKelasForm] = useState({
    nama: '', kategori: 'Pemrograman', tipe: 'Offline', jadwal: '', kapasitas: 30, deskripsi: ''
  });

  // Animasi chart
  useEffect(() => {
    const t = setTimeout(() => setChartAnimated(true), 100);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    setChartAnimated(false);
    const t = setTimeout(() => setChartAnimated(true), 50);
    return () => clearTimeout(t);
  }, [periodeAktivitas, filterKelas]);

  // ============================================================
  // MODAL HANDLERS
  // ============================================================
  const openModal = (type, data = null) => {
    setModalType(type);
    setModalData(data);
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setModalType(null);
    setModalData(null);
  };

  const openSubModal = (type, data = null) => {
    setSubModalType(type);
    setSubModalData(data);
    setSubModalOpen(true);

    // Inisialisasi data khusus
    if (type === 'absen') {
      setAbsenSiswa(
        (data?.siswaList || []).map(s => ({ ...s, status: 'hadir' }))
      );
    }
    if (type === 'nilai') {
      setNilaiForm({ tugas: data?.judul || '', nilai: '', catatan: '' });
    }
  };
  // POST /mentor/kelas/{course}/absensi for today's meeting (subModalData = jadwalHariIni item)
  const simpanAbsen = async () => {
    if (!subModalData?.courseId) return;
    setSaving(true);
    try {
      const status = Object.fromEntries(absenSiswa.map((s) => [s.id, s.status]));
      const res = await api.post(`/mentor/kelas/${subModalData.courseId}/absensi`, { meeting_id: subModalData.id, status });
      alert(res.message || 'Absensi tersimpan.');
      closeSubModal();
      reload();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const closeSubModal = () => {
    setSubModalOpen(false);
    setSubModalType(null);
    setSubModalData(null);
    setNilaiForm({ tugas: '', nilai: '', catatan: '' });
  };

  // ============================================================
  // DATA
  // ============================================================
  const dataAktivitasMap = apiData.dataAktivitasMap;
  const dataAktivitas = dataAktivitasMap[periodeAktivitas];
  const maxJam = Math.max(1, ...dataAktivitas.map(d => d.jam));
  const totalJam = dataAktivitas.reduce((a, b) => a + b.jam, 0);
  const jamFormatted = `${Math.floor(totalJam)}j ${Math.round((totalJam % 1) * 60)}m`;

  const dataKehadiranMap = apiData.dataKehadiranMap;
  const dataKehadiran = dataKehadiranMap[filterKelas] || { hadir: 0, izin: 0, alpha: 0 };
  // max(1, …) keeps the doughnut and percentage at 0 instead of NaN when nothing is recorded yet
  const totalKehadiran = Math.max(1, dataKehadiran.hadir + dataKehadiran.izin + dataKehadiran.alpha);
  const stats = apiData.stats;
  const persenHadir = Math.round((dataKehadiran.hadir / totalKehadiran) * 100);

  const jadwalHariIni = apiData.jadwalHariIni;

  const kursusSaya = apiData.kursusSaya;

  const pendaftaranTerbaru = apiData.pendaftaranTerbaru;

  const tugasDikumpulkan = apiData.tugasDikumpulkan;

  const circumference = 2 * Math.PI * 40;
  const hadirArc = (dataKehadiran.hadir / totalKehadiran) * circumference;
  const izinArc = (dataKehadiran.izin / totalKehadiran) * circumference;
  const alphaArc = (dataKehadiran.alpha / totalKehadiran) * circumference;

  // ============================================================
  // KOMPONEN: InfoTooltip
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
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-slate-800 text-white text-[11px] rounded-lg p-2.5 shadow-xl z-50 animate-in fade-in zoom-in duration-150 leading-snug">
          {text}
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-slate-800 rotate-45"></div>
        </div>
      )}
    </div>
  );

  // ============================================================
  // KOMPONEN: Modal Sub (Ekspor, Absen, Nilai, Detail Kursus, Tambah Kelas, Buka Penuh)
  // ============================================================
  const SubModal = () => {
    if (!subModalOpen) return null;

    const subTitles = {
      ekspor: 'Ekspor Data',
      'buka-penuh': 'Buka Halaman Penuh',
      absen: 'Absensi Kelas',
      nilai: 'Beri Nilai Tugas',
      'detail-kursus': 'Detail Kursus',
      'tambah-kelas': 'Tambah Kelas Baru',
    };

    return (
      <div
        className="fixed inset-0 bg-black/60 z-[110] flex items-center justify-center p-4 animate-in fade-in duration-200"
        onClick={closeSubModal}
      >
        <div
          className="bg-white rounded-3xl max-w-3xl w-full max-h-[88vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                {subModalType === 'ekspor' && <Download className="w-5 h-5 text-[#6C63FF]" />}
                {subModalType === 'buka-penuh' && <ExternalLink className="w-5 h-5 text-[#6C63FF]" />}
                {subModalType === 'absen' && <UserCheck className="w-5 h-5 text-[#6C63FF]" />}
                {subModalType === 'nilai' && <Edit3 className="w-5 h-5 text-[#6C63FF]" />}
                {subModalType === 'detail-kursus' && <BookOpen className="w-5 h-5 text-[#6C63FF]" />}
                {subModalType === 'tambah-kelas' && <Plus className="w-5 h-5 text-[#6C63FF]" />}
              </div>
              <div>
                <h3 className="font-bold text-slate-800">{subTitles[subModalType]}</h3>
                <p className="text-xs text-slate-400">Informasi lengkap</p>
              </div>
            </div>
            <button
              onClick={closeSubModal}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-400"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6">

            {/* ============ EKSPOR ============ */}
            {subModalType === 'ekspor' && (
              <div className="space-y-5">
                <div className="bg-indigo-50 rounded-2xl p-4 flex items-start gap-3">
                  <Info className="w-5 h-5 text-[#6C63FF] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Pilih format dan periode ekspor</p>
                    <p className="text-xs text-slate-500 mt-1">Data akan diunduh ke perangkat Anda dalam format yang dipilih.</p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Format File</label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: 'pdf', label: 'PDF', icon: FileText, desc: 'Dokumen cetak' },
                      { id: 'excel', label: 'Excel', icon: FileSpreadsheet, desc: 'Tabel .xlsx' },
                      { id: 'csv', label: 'CSV', icon: FileDown, desc: 'Data mentah' },
                    ].map((fmt) => {
                      const Icon = fmt.icon;
                      return (
                        <label key={fmt.id} className="cursor-pointer">
                          <input type="radio" name="format" value={fmt.id} defaultChecked={fmt.id === 'excel'} className="hidden peer" />
                          <div className="border-2 border-slate-200 peer-checked:border-[#6C63FF] peer-checked:bg-indigo-50 rounded-xl p-4 text-center transition-all hover:border-slate-300">
                            <Icon className="w-6 h-6 text-slate-600 peer-checked:text-[#6C63FF] mx-auto mb-2" />
                            <p className="text-xs font-bold text-slate-700">{fmt.label}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">{fmt.desc}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Tanggal Mulai</label>
                    <input type="date" defaultValue="2026-09-01" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Tanggal Akhir</label>
                    <input type="date" defaultValue="2026-09-29" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Data yang Diekspor</label>
                  <div className="space-y-2">
                    {['Data Aktivitas Mengajar', 'Data Kehadiran Siswa', 'Data Nilai', 'Data Pendaftaran'].map((item) => (
                      <label key={item} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 cursor-pointer">
                        <input type="checkbox" defaultChecked className="w-4 h-4 accent-[#6C63FF]" />
                        <span className="text-sm text-slate-700">{item}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ============ BUKA HALAMAN PENUH ============ */}
            {subModalType === 'buka-penuh' && (
              <div className="space-y-5">
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-amber-900">Anda akan meninggalkan dashboard</p>
                    <p className="text-xs text-amber-700 mt-1">Halaman ini akan terbuka di tab baru agar Anda tidak kehilangan progres di dashboard.</p>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-2xl p-5">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Halaman yang akan dibuka</p>
                  <div className="flex items-center gap-4 p-4 bg-white rounded-xl border border-slate-100">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center flex-shrink-0">
                      <FileText className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-800">{modalData?.halaman || 'Halaman Laporan Lengkap'}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{modalData?.url || '/dashboard/guru/laporan'}</p>
                    </div>
                    <LinkIcon className="w-4 h-4 text-slate-400" />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Yang tersedia di halaman penuh:</p>
                  <div className="space-y-2">
                    {[
                      { icon: Eye, text: 'Tampilan tabel lengkap dengan filter lanjutan' },
                      { icon: Download, text: 'Fitur ekspor multiple format sekaligus' },
                      { icon: BarChart3, text: 'Grafik interaktif dengan zoom & pan' },
                      { icon: Users, text: 'Bulk action untuk banyak siswa sekaligus' },
                    ].map((item, i) => {
                      const Icon = item.icon;
                      return (
                        <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50">
                          <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0">
                            <Icon className="w-3.5 h-3.5 text-[#6C63FF]" />
                          </div>
                          <span className="text-sm text-slate-600">{item.text}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ============ ABSEN (OFFLINE) ============ */}
            {subModalType === 'absen' && (
              <div className="space-y-5">
                <div className="bg-[#6C63FF]/5 border border-[#6C63FF]/20 rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800">{subModalData?.judul}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {subModalData?.lokasi}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {subModalData?.waktu} WIB</span>
                        <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {subModalData?.siswa} siswa</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Total Hadir</p>
                      <p className="text-lg font-bold text-[#6C63FF]">
                        {absenSiswa.filter(s => s.status === 'hadir').length}/{absenSiswa.length}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bulk action */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setAbsenSiswa(prev => prev.map(s => ({ ...s, status: 'hadir' })))}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-600 text-xs font-bold hover:bg-emerald-100 transition-colors"
                  >
                    Hadir Semua
                  </button>
                  <button
                    onClick={() => setAbsenSiswa(prev => prev.map(s => ({ ...s, status: 'izin' })))}
                    className="px-3 py-1.5 rounded-lg bg-yellow-50 text-yellow-600 text-xs font-bold hover:bg-yellow-100 transition-colors"
                  >
                    Izin Semua
                  </button>
                  <button
                    onClick={() => setAbsenSiswa(prev => prev.map(s => ({ ...s, status: 'alpha' })))}
                    className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 transition-colors"
                  >
                    Alpha Semua
                  </button>
                </div>

                {/* Daftar Siswa */}
                <div className="space-y-2">
                  {absenSiswa.length === 0 ? (
                    <div className="text-center py-8">
                      <User className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                      <p className="text-sm text-slate-400">Belum ada data siswa</p>
                    </div>
                  ) : (
                    absenSiswa.map((siswa) => (
                      <div key={siswa.id} className="flex items-center gap-4 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                          {siswa.nama.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-800 text-sm truncate">{siswa.nama}</p>
                          <p className="text-[11px] text-slate-400">NIS: {siswa.nis}</p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {[
                            { id: 'hadir', label: 'H', color: 'bg-emerald-500', inactive: 'bg-slate-100 text-slate-400' },
                            { id: 'izin', label: 'I', color: 'bg-yellow-500', inactive: 'bg-slate-100 text-slate-400' },
                            { id: 'alpha', label: 'A', color: 'bg-red-500', inactive: 'bg-slate-100 text-slate-400' },
                          ].map((st) => (
                            <button
                              key={st.id}
                              onClick={() => setAbsenSiswa(prev => prev.map(s => s.id === siswa.id ? { ...s, status: st.id } : s))}
                              className={`w-8 h-8 rounded-lg font-bold text-xs transition-all ${
                                siswa.status === st.id 
                                  ? `${st.color} text-white shadow-md` 
                                  : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ============ NILAI ============ */}
            {subModalType === 'nilai' && (
              <div className="space-y-5">
                <div className="bg-[#6C63FF]/5 border border-[#6C63FF]/20 rounded-2xl p-4">
                  <p className="font-bold text-slate-800">{subModalData?.judul}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {subModalData?.jumlah}/{subModalData?.total} siswa sudah mengumpulkan tugas
                  </p>
                </div>

                {/* Daftar Siswa untuk Dinilai */}
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Daftar Siswa</p>
                  <div className="space-y-2">
                    {[
                      { id: 1, nama: 'Ahmad Fauzi', nilai: 88, status: 'Sudah Dinilai' },
                      { id: 2, nama: 'Siti Nurhaliza', nilai: 92, status: 'Sudah Dinilai' },
                      { id: 3, nama: 'Budi Santoso', nilai: null, status: 'Belum Dinilai' },
                      { id: 4, nama: 'Citra Dewi', nilai: null, status: 'Belum Dinilai' },
                    ].map((siswa) => (
                      <div key={siswa.id} className="flex items-center gap-4 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                          {siswa.nama.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-800 text-sm truncate">{siswa.nama}</p>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            siswa.status === 'Sudah Dinilai' ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'
                          }`}>
                            {siswa.status}
                          </span>
                        </div>
                        {siswa.nilai ? (
                          <div className="text-right flex-shrink-0">
                            <p className="text-[10px] text-slate-400 uppercase font-bold">Nilai</p>
                            <p className="text-lg font-bold text-emerald-600">{siswa.nilai}</p>
                          </div>
                        ) : (
                          <button
                            onClick={() => openSubModal('nilai', siswa)}
                            className="px-3 py-1.5 rounded-lg bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center gap-1"
                          >
                            <Edit3 className="w-3 h-3" /> Nilai
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Form Nilai (jika ada siswa yang dipilih) */}
                {subModalData?.nama && (
                  <div className="bg-slate-50 rounded-2xl p-5 space-y-4">
                    <p className="text-sm font-bold text-slate-800">Beri Nilai untuk: {subModalData.nama}</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1.5">Nilai (0-100)</label>
                        <input
                          type="number"
                          value={nilaiForm.nilai}
                          onChange={(e) => setNilaiForm({ ...nilaiForm, nilai: e.target.value })}
                          min="0"
                          max="100"
                          placeholder="85"
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#6C63FF] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1.5">Predikat</label>
                        <div className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm">
                          {nilaiForm.nilai >= 85 ? 'A (Sangat Baik)' : nilaiForm.nilai >= 70 ? 'B (Baik)' : nilaiForm.nilai >= 60 ? 'C (Cukup)' : '-'}
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5">Catatan untuk Siswa (opsional)</label>
                      <textarea
                        value={nilaiForm.catatan}
                        onChange={(e) => setNilaiForm({ ...nilaiForm, catatan: e.target.value })}
                        rows="3"
                        placeholder="Tulis feedback untuk siswa..."
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#6C63FF] outline-none resize-none"
                      ></textarea>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ============ DETAIL KURSUS ============ */}
            {subModalType === 'detail-kursus' && subModalData && (
              <div className="space-y-5">
                {/* Header Kursus */}
                <div className={`bg-gradient-to-br ${subModalData.warna} rounded-2xl p-6 text-white relative overflow-hidden`}>
                  <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                  <div className="relative z-10">
                    <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-white/20 uppercase tracking-wide">
                      {subModalData.kategori}
                    </span>
                    <h2 className="text-2xl font-bold mt-3">{subModalData.judul}</h2>
                    <p className="text-sm text-white/80 mt-2 leading-relaxed">{subModalData.deskripsi}</p>
                    <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-white/20">
                      <div>
                        <p className="text-[10px] uppercase tracking-wide text-white/70">Total Siswa</p>
                        <p className="text-xl font-bold mt-0.5">{subModalData.siswa}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wide text-white/70">Progres</p>
                        <p className="text-xl font-bold mt-0.5">{subModalData.progres}%</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wide text-white/70">Pertemuan</p>
                        <p className="text-xl font-bold mt-0.5">{subModalData.pertemuanSelesai}/{subModalData.totalPertemuan}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Info Jadwal */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="w-4 h-4 text-[#6C63FF]" />
                      <p className="text-[10px] uppercase tracking-wide text-slate-500 font-bold">Jadwal</p>
                    </div>
                    <p className="text-sm font-semibold text-slate-800">{subModalData.jadwal}</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="w-4 h-4 text-[#6C63FF]" />
                      <p className="text-[10px] uppercase tracking-wide text-slate-500 font-bold">Lokasi</p>
                    </div>
                    <p className="text-sm font-semibold text-slate-800">{subModalData.lokasi}</p>
                  </div>
                </div>

                {/* Tab Navigation */}
                <div className="flex items-center gap-1 border-b border-slate-100">
                  {['Silabus', 'Peserta', 'Materi'].map((tab, i) => (
                    <button
                      key={tab}
                      className={`px-4 py-2.5 text-sm font-semibold transition-colors relative ${
                        i === 0 ? 'text-[#6C63FF]' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {tab}
                      {i === 0 && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#6C63FF] rounded-full"></div>}
                    </button>
                  ))}
                </div>

                {/* Silabus List */}
                {subModalData.silabus && subModalData.silabus.length > 0 ? (
                  <div className="space-y-2">
                    {subModalData.silabus.map((item, idx) => (
                      <div key={item.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                          item.status === 'Selesai' ? 'bg-emerald-100 text-emerald-600' :
                          item.status === 'Sedang Berlangsung' ? 'bg-blue-100 text-blue-600' :
                          'bg-slate-200 text-slate-500'
                        }`}>
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">{item.judul}</p>
                          <p className="text-[11px] text-slate-400">{item.tanggal}</p>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-md whitespace-nowrap ${
                          item.status === 'Selesai' ? 'bg-emerald-50 text-emerald-600' :
                          item.status === 'Sedang Berlangsung' ? 'bg-blue-50 text-blue-600' :
                          'bg-slate-100 text-slate-500'
                        }`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FileText className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                    <p className="text-sm text-slate-400">Belum ada silabus untuk kursus ini</p>
                  </div>
                )}

                {/* Peserta Preview */}
                {subModalData.peserta && subModalData.peserta.length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">
                      Peserta Terdaftar ({subModalData.peserta.length})
                    </p>
                    <div className="space-y-2">
                      {subModalData.peserta.slice(0, 5).map((p) => (
                        <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                            {p.nama.charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-700 truncate">{p.nama}</p>
                            <p className="text-[10px] text-slate-400">{p.nis} • Kehadiran: {p.kehadiran}</p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-[10px] text-slate-400 uppercase font-bold">Nilai</p>
                            <p className="text-sm font-bold text-emerald-600">{p.nilai}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ============ TAMBAH KELAS ============ */}
            {subModalType === 'tambah-kelas' && (
              <div className="space-y-5">
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
                  <Plus className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-900">Buat kelas baru secara manual</p>
                    <p className="text-xs text-emerald-700 mt-1">Isi formulir di bawah untuk menambahkan kelas baru ke sistem Anda.</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">Nama Kelas *</label>
                    <input
                      type="text"
                      value={kelasForm.nama}
                      onChange={(e) => setKelasForm({ ...kelasForm, nama: e.target.value })}
                      placeholder="Contoh: Pemrograman Python Lanjutan"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">Kategori</label>
                      <select
                        value={kelasForm.kategori}
                        onChange={(e) => setKelasForm({ ...kelasForm, kategori: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-[#6C63FF] outline-none cursor-pointer"
                      >
                        <option>Pemrograman</option>
                        <option>Fundamental</option>
                        <option>Advanced</option>
                        <option>AI/ML</option>
                        <option>Desain</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">Tipe</label>
                      <div className="grid grid-cols-2 gap-2">
                        {['Offline', 'Online'].map((t) => (
                          <button
                            key={t}
                            onClick={() => setKelasForm({ ...kelasForm, tipe: t })}
                            className={`px-4 py-3 rounded-xl border-2 text-sm font-bold transition-all ${
                              kelasForm.tipe === t 
                                ? 'border-[#6C63FF] bg-indigo-50 text-[#6C63FF]' 
                                : 'border-slate-200 text-slate-500 hover:border-slate-300'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">Jadwal</label>
                      <input
                        type="text"
                        value={kelasForm.jadwal}
                        onChange={(e) => setKelasForm({ ...kelasForm, jadwal: e.target.value })}
                        placeholder="Senin, 08:00 - 10:00"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-[#6C63FF] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">Kapasitas</label>
                      <input
                        type="number"
                        value={kelasForm.kapasitas}
                        onChange={(e) => setKelasForm({ ...kelasForm, kapasitas: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-[#6C63FF] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">Deskripsi</label>
                    <textarea
                      value={kelasForm.deskripsi}
                      onChange={(e) => setKelasForm({ ...kelasForm, deskripsi: e.target.value })}
                      rows="3"
                      placeholder="Deskripsi singkat kelas..."
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-[#6C63FF] outline-none resize-none"
                    ></textarea>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">Materi Pembelajaran (opsional)</label>
                    <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-[#6C63FF]/40 hover:bg-indigo-50/30 transition-all cursor-pointer">
                      <Upload className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-600">Klik untuk upload file materi</p>
                      <p className="text-[10px] text-slate-400 mt-1">PDF, DOCX, atau ZIP (maks. 10MB)</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
            <button
              onClick={closeSubModal}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Tutup
            </button>
            <div className="flex items-center gap-2">
              {subModalType === 'ekspor' && (
                <button className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors">
                  <Download className="w-3.5 h-3.5" /> Mulai Ekspor
                </button>
              )}
              {subModalType === 'buka-penuh' && (
                <button className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors">
                  <ExternalLink className="w-3.5 h-3.5" /> Buka Sekarang
                </button>
              )}
              {subModalType === 'absen' && (
                <button onClick={simpanAbsen} disabled={saving || !absenSiswa.length} className="disabled:opacity-50 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors">
                  <Save className="w-3.5 h-3.5" /> Simpan Absensi
                </button>
              )}
              {subModalType === 'nilai' && subModalData?.nama && (
                <button className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors">
                  <Save className="w-3.5 h-3.5" /> Simpan Nilai
                </button>
              )}
              {subModalType === 'detail-kursus' && (
                <>
                  <button className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-2 transition-colors">
                    <Download className="w-3.5 h-3.5" /> Ekspor Silabus
                  </button>
                  <button className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors">
                    <Edit3 className="w-3.5 h-3.5" /> Edit Kursus
                  </button>
                </>
              )}
              {subModalType === 'tambah-kelas' && (
                <button className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors">
                  <Plus className="w-3.5 h-3.5" /> Tambah Kelas
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // MODAL UTAMA (yang dipanggil dari card)
  // ============================================================
  const Modal = () => {
    if (!modalOpen) return null;
    const titles = {
      aktivitas: 'Detail Aktivitas Mengajar',
      kehadiran: 'Detail Kehadiran Siswa',
      jadwal: 'Semua Jadwal Mengajar',
      kursus: 'Semua Kursus Saya',
      pendaftaran: 'Semua Pendaftaran',
      tugas: 'Semua Tugas Dikumpulkan',
    };

    return (
      <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={closeModal}>
        <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                <Info className="w-5 h-5 text-[#6C63FF]" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800">{titles[modalType]}</h3>
                <p className="text-xs text-slate-400">Informasi lengkap</p>
              </div>
            </div>
            <button onClick={closeModal} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {/* Aktivitas */}
            {modalType === 'aktivitas' && (
              <div>
                <div className="grid grid-cols-3 gap-3 mb-5">
                  <div className="bg-indigo-50 rounded-xl p-3">
                    <p className="text-[10px] text-slate-500 uppercase font-semibold">Total Jam</p>
                    <p className="text-xl font-bold text-[#6C63FF] mt-1">{jamFormatted}</p>
                  </div>
                  <div className="bg-emerald-50 rounded-xl p-3">
                    <p className="text-[10px] text-slate-500 uppercase font-semibold">Tertinggi</p>
                    <p className="text-xl font-bold text-emerald-600 mt-1">{maxJam}j</p>
                  </div>
                  <div className="bg-orange-50 rounded-xl p-3">
                    <p className="text-[10px] text-slate-500 uppercase font-semibold">Rata-rata</p>
                    <p className="text-xl font-bold text-orange-600 mt-1">{(totalJam / dataAktivitas.length).toFixed(1)}j</p>
                  </div>
                </div>
                <table className="w-full text-sm">
                  <thead className="border-b border-slate-100">
                    <tr>
                      <th className="text-left py-2 text-[10px] text-slate-400 uppercase">Periode</th>
                      <th className="text-right py-2 text-[10px] text-slate-400 uppercase">Jam Mengajar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dataAktivitas.map((d, i) => (
                      <tr key={i} className="border-b border-slate-50">
                        <td className="py-2.5 font-medium text-slate-700">{d.label}</td>
                        <td className="py-2.5 text-right font-bold text-[#6C63FF]">{d.jam} jam</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Kehadiran */}
            {modalType === 'kehadiran' && (
              <div>
                <div className="grid grid-cols-3 gap-3 mb-5">
                  <div className="bg-blue-50 rounded-xl p-3"><p className="text-[10px] text-slate-500 uppercase font-semibold">Hadir</p><p className="text-xl font-bold text-blue-600 mt-1">{dataKehadiran.hadir}</p></div>
                  <div className="bg-yellow-50 rounded-xl p-3"><p className="text-[10px] text-slate-500 uppercase font-semibold">Izin</p><p className="text-xl font-bold text-yellow-600 mt-1">{dataKehadiran.izin}</p></div>
                  <div className="bg-red-50 rounded-xl p-3"><p className="text-[10px] text-slate-500 uppercase font-semibold">Alpha</p><p className="text-xl font-bold text-red-600 mt-1">{dataKehadiran.alpha}</p></div>
                </div>
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-xs text-slate-600 mb-2">Rincian per kelas:</p>
                  {Object.entries(dataKehadiranMap).map(([kelas, data]) => (
                    <div key={kelas} className="flex items-center justify-between py-1.5 text-sm">
                      <span className="font-medium text-slate-700 capitalize">{kelas === 'semua' ? 'Semua Kelas' : `Kelas ${kelas}`}</span>
                      <span className="text-xs text-slate-500">
                        <span className="text-blue-600 font-bold">{data.hadir}H</span> • <span className="text-yellow-600 font-bold">{data.izin}I</span> • <span className="text-red-600 font-bold">{data.alpha}A</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Jadwal - Sekarang dengan tombol Absen untuk offline */}
            {modalType === 'jadwal' && (
              <div className="space-y-3">
                {jadwalHariIni.map((j) => (
                  <div key={j.id} className="flex items-center gap-4 p-4 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                    <div className="text-center w-16 flex-shrink-0">
                      <p className="text-lg font-bold text-slate-800">{j.waktu}</p>
                      <p className="text-[10px] text-slate-400">WIB</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 truncate">{j.judul}</p>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                        {j.tipe === 'Offline' ? <MapPin className="w-3 h-3" /> : <Video className="w-3 h-3" />}
                        <span>{j.tipe} • {j.lokasi} • {j.kelas} • {j.siswa} Siswa</span>
                      </div>
                    </div>
                    <button
                      onClick={() => openSubModal('absen', j)}
                      className="px-3 py-1.5 rounded-lg bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center gap-1.5 flex-shrink-0 transition-colors"
                    >
                      {j.tipe === 'Offline' ? (
                        <><UserCheck className="w-3 h-3" /> Absen</>
                      ) : (
                        <><Video className="w-3 h-3" /> Join</>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Kursus - Sekarang bisa diklik untuk detail */}
            {modalType === 'kursus' && (
              <div className="space-y-3">
                {kursusSaya.map((k) => (
                  <div
                    key={k.id}
                    onClick={() => { closeModal(); setTimeout(() => openSubModal('detail-kursus', k), 200); }}
                    className="flex items-start gap-4 p-4 rounded-xl border border-slate-100 hover:bg-slate-50 hover:border-[#6C63FF]/30 transition-all cursor-pointer group"
                  >
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${k.warna} flex items-center justify-center flex-shrink-0`}>
                      <BookOpen className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-slate-800 group-hover:text-[#6C63FF] transition-colors">{k.judul}</p>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md flex-shrink-0 ${k.status === 'Aktif' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>{k.status}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{k.deskripsi}</p>
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">📚 {k.kategori}</span>
                        <span className="flex items-center gap-1">👥 {k.siswa} Siswa</span>
                        <span className="flex items-center gap-1">📊 Progres: {k.progres}%</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#6C63FF] flex-shrink-0 mt-1" />
                  </div>
                ))}
              </div>
            )}

            {/* Pendaftaran */}
            {modalType === 'pendaftaran' && (
              <table className="w-full text-sm">
                <thead className="border-b border-slate-100">
                  <tr>
                    <th className="text-left py-2 text-[10px] text-slate-400 uppercase">Nama</th>
                    <th className="text-left py-2 text-[10px] text-slate-400 uppercase">Kursus</th>
                    <th className="text-center py-2 text-[10px] text-slate-400 uppercase">Status</th>
                    <th className="text-right py-2 text-[10px] text-slate-400 uppercase">Tanggal</th>
                  </tr>
                </thead>
                <tbody>
                  {pendaftaranTerbaru.map((p) => (
                    <tr key={p.id} className="border-b border-slate-50">
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">{p.avatar}</div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-700 text-xs truncate">{p.nama}</p>
                            <p className="text-[10px] text-slate-400 truncate">{p.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 text-xs text-slate-600">{p.kursus}</td>
                      <td className="py-3 text-center">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${p.status === 'Aktif' ? 'bg-emerald-50 text-emerald-600' : 'bg-yellow-50 text-yellow-600'}`}>{p.status}</span>
                      </td>
                      <td className="py-3 text-right text-xs text-slate-500">{p.tanggal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Tugas - Sekarang dengan tombol Nilai */}
            {modalType === 'tugas' && (
              <div className="space-y-3">
                {tugasDikumpulkan.map((t) => (
                  <div key={t.id} className="flex items-center gap-4 p-4 rounded-xl border border-slate-100">
                    <div className={`w-12 h-12 rounded-xl ${t.warna} flex items-center justify-center font-bold text-lg flex-shrink-0`}>{t.inisial}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800">{t.judul}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                        <span>{t.jumlah} dari {t.total} siswa mengumpulkan</span>
                        <span className="font-bold text-[#6C63FF]">{t.progress}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-[#6C63FF] to-[#8B83FF]" style={{ width: `${t.progress}%` }}></div>
                      </div>
                    </div>
                    <button
                      onClick={() => openSubModal('nilai', t)}
                      className="px-3 py-1.5 rounded-lg bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center gap-1.5 flex-shrink-0 transition-colors"
                    >
                      <Edit3 className="w-3 h-3" /> Nilai
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
            <button onClick={closeModal} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">Tutup</button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { closeModal(); setTimeout(() => openSubModal('ekspor'), 200); }}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-2 transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Ekspor
              </button>
              <button
                onClick={() => { closeModal(); setTimeout(() => openSubModal('buka-penuh', { halaman: titles[modalType], url: `/dashboard/guru/${modalType}` }), 200); }}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Buka Halaman Penuh
              </button>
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

      {/* BANNER */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-3xl p-6 md:p-8 shadow-xl shadow-[#6C63FF]/20">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 right-20 w-32 h-32 bg-white/10 rounded-full -mb-10"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <p className="text-white/80 text-sm font-medium mb-1">{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <h1 className="text-2xl md:text-3xl font-bold text-white">Selamat Datang, Fasilitator! 👋</h1>
            <p className="text-white/90 text-sm mt-2 max-w-xl">
              Anda memiliki <span className="font-bold">3 jadwal mengajar</span> dan <span className="font-bold">18 tugas</span> yang perlu dinilai hari ini.
            </p>
          </div>
          <button
            onClick={() => openSubModal('buka-penuh', { halaman: 'Laporan Lengkap', url: '/dashboard/guru/laporan' })}
            className="flex items-center gap-2 bg-white text-[#6C63FF] px-5 py-3 rounded-xl font-bold text-sm shadow-lg hover:bg-slate-50 hover:shadow-xl transition-all transform hover:-translate-y-0.5 group"
          >
            <FileText className="w-4 h-4" /> Lihat Laporan
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {[
          { label: 'Total Siswa', value: String(stats.totalSiswa), sub: `Di ${stats.totalKursus} kursus`, icon: Users, color: 'bg-blue-50 text-blue-600', tooltip: 'Jumlah total siswa yang Anda ampu di semua kursus.' },
          { label: 'Kursus Diampu', value: String(stats.totalKursus), sub: `${stats.kursusAktif} aktif, ${stats.pertemuanHariIni} pertemuan hari ini`, icon: BookOpen, color: 'bg-indigo-50 text-[#6C63FF]', tooltip: 'Kursus yang sedang Anda kelola saat ini.' },
          { label: 'Kehadiran Hari Ini', value: `${stats.kehadiranHariIni}%`, sub: `Dari ${stats.absenHariIni} absensi`, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600', tooltip: 'Persentase kehadiran siswa hari ini.' },
          { label: 'Tugas Perlu Dinilai', value: String(stats.tugasBelumDinilai), sub: 'Menunggu review', icon: ClipboardList, color: 'bg-orange-50 text-orange-600', tooltip: 'Tugas siswa yang belum Anda nilai.' },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="group bg-white rounded-2xl p-5 border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-xl hover:shadow-[#6C63FF]/5 transition-all duration-300 cursor-pointer relative">
              <div className="absolute top-3 right-3"><InfoTooltip id={`stat-${i}`} text={stat.tooltip} /></div>
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center transition-transform group-hover:scale-110`}>
                  <Icon className="w-6 h-6" />
                </div>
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

      {/* BARIS 1: Jadwal + Kursus */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* JADWAL */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Jadwal Mengajar Hari Ini</h3>
                <p className="text-xs text-slate-400 mt-0.5">{jadwalHariIni.length} sesi kursus terjadwal</p>
              </div>
              <InfoTooltip id="jadwal-info" text="Sesi mengajar Anda hari ini. Kelas offline bisa langsung diabsen." />
            </div>
            <button onClick={() => openModal('jadwal')} className="text-xs font-semibold text-[#6C63FF] hover:text-[#5a52d5] flex items-center gap-1 group">
              Lihat Semua <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
          <div className="space-y-2.5">
            {jadwalHariIni.map((jadwal) => (
              <div key={jadwal.id} className={`flex items-center gap-4 p-3.5 rounded-xl transition-all ${jadwal.active ? 'bg-gradient-to-r from-[#8B5CF6] to-[#A78BFA] text-white shadow-md shadow-purple-200' : 'bg-slate-50 hover:bg-slate-100'}`}>
                <div className={`flex-shrink-0 text-center w-14 ${jadwal.active ? 'text-white' : 'text-slate-700'}`}>
                  <p className="text-sm font-bold leading-none">{jadwal.waktu}</p>
                  <p className={`text-[10px] mt-0.5 ${jadwal.active ? 'text-white/70' : 'text-slate-400'}`}>WIB</p>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className={`font-semibold text-sm truncate ${jadwal.active ? 'text-white' : 'text-slate-800'}`}>{jadwal.judul}</h4>
                  <div className={`flex items-center gap-2 mt-0.5 ${jadwal.active ? 'text-white/80' : 'text-slate-400'}`}>
                    {jadwal.tipe === 'Offline' ? <MapPin className="w-3 h-3" /> : <Video className="w-3 h-3" />}
                    <p className="text-[11px] truncate">{jadwal.tipe} • {jadwal.lokasi}</p>
                  </div>
                </div>
                <div className="flex-shrink-0 text-right">
                  <p className={`text-[11px] font-semibold ${jadwal.active ? 'text-white' : 'text-slate-600'}`}>{jadwal.kelas}</p>
                  <p className={`text-[10px] ${jadwal.active ? 'text-white/70' : 'text-slate-400'}`}>{jadwal.siswa} Siswa</p>
                </div>
                <button
                  onClick={() => openSubModal('absen', jadwal)}
                  title={jadwal.tipe === 'Offline' ? 'Buka form absensi' : 'Join kelas online'}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors ${
                    jadwal.active 
                      ? 'bg-white text-[#6C63FF] hover:bg-white/90' 
                      : 'bg-[#6C63FF] text-white hover:bg-[#5a52d5]'
                  }`}
                >
                  {jadwal.tipe === 'Offline' ? <><UserCheck className="w-3 h-3" /> Absen</> : <><Video className="w-3 h-3" /> Join</>}
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={() => openSubModal('tambah-kelas')}
            className="w-full mt-5 py-2.5 rounded-xl border border-dashed border-slate-200 text-slate-500 text-xs font-semibold hover:border-[#6C63FF]/40 hover:text-[#6C63FF] hover:bg-[#6C63FF]/5 transition-all flex items-center justify-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Kelas Baru
          </button>
        </div>

        {/* KURSUS SAYA */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Kursus Saya</h3>
                <p className="text-xs text-slate-400 mt-0.5">{kursusSaya.length} kursus aktif</p>
              </div>
              <InfoTooltip id="kursus-info" text="Klik salah satu kursus untuk melihat detail silabus dan peserta." />
            </div>
            <button onClick={() => openModal('kursus')} className="text-xs font-semibold text-[#6C63FF] hover:text-[#5a52d5] flex items-center gap-1 group">
              Semua <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {kursusSaya.map((kursus) => (
              <div
                key={kursus.id}
                onClick={() => openSubModal('detail-kursus', kursus)}
                className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-all group cursor-pointer"
              >
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${kursus.warna} flex items-center justify-center flex-shrink-0 shadow-sm`}>
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-semibold text-slate-800 leading-snug line-clamp-2 group-hover:text-[#6C63FF] transition-colors">{kursus.judul}</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">{kursus.kategori} • {kursus.siswa} siswa</p>
                </div>
                <div className="flex-shrink-0 flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${kursus.status === 'Aktif' ? 'text-emerald-600 bg-emerald-50' : 'text-red-600 bg-red-50'}`}>{kursus.status}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#6C63FF] transition-colors" />
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={() => openSubModal('tambah-kelas')}
            className="w-full mt-4 py-2.5 rounded-xl border border-dashed border-slate-200 text-slate-500 text-xs font-semibold hover:border-emerald-300 hover:text-emerald-600 hover:bg-emerald-50/50 transition-all flex items-center justify-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Kursus Manual
          </button>
        </div>
      </div>

      {/* BARIS 2: Aktivitas + Kehadiran */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* AKTIVITAS */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Aktivitas Mengajar</h3>
                <p className="text-xs text-slate-400 mt-0.5">Waktu mengajar Anda</p>
              </div>
              <InfoTooltip id="aktivitas-info" text="Total waktu Anda mengajar dalam periode yang dipilih." />
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <select
                  value={periodeAktivitas}
                  onChange={(e) => setPeriodeAktivitas(e.target.value)}
                  className="appearance-none text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 pr-7 rounded-lg outline-none cursor-pointer border border-transparent focus:border-[#6C63FF]/30"
                >
                  <option value="harian">Harian</option>
                  <option value="mingguan">Mingguan</option>
                  <option value="bulanan">Bulanan</option>
                </select>
                <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
              <button onClick={() => openModal('aktivitas')} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-[#6C63FF] transition-colors">
                <BarChart3 className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="text-center mb-6">
            <h2 className="text-3xl font-bold text-slate-800">{jamFormatted}</h2>
            <p className="text-xs text-slate-400 mt-1">Total waktu mengajar ({periodeAktivitas})</p>
          </div>
          <div className="flex items-end justify-between gap-2 h-40 px-2">
            {dataAktivitas.map((d, i) => {
              const targetHeight = (d.jam / maxJam) * 100;
              const isHighest = d.jam === maxJam;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-2 relative group" onMouseEnter={() => setTooltipAktivitas(i)} onMouseLeave={() => setTooltipAktivitas(null)}>
                  {tooltipAktivitas === i && (
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] font-bold px-2 py-1 rounded-md shadow-lg whitespace-nowrap z-10">{d.jam} Jam</div>
                  )}
                  <div className="w-full bg-slate-100 rounded-full h-32 relative overflow-hidden flex items-end">
                    <div className={`w-full rounded-full transition-all ease-out ${isHighest ? 'bg-gradient-to-t from-[#7C3AED] to-[#A78BFA]' : 'bg-gradient-to-t from-[#C4B5FD] to-[#DDD6FE] group-hover:from-[#A78BFA] group-hover:to-[#C4B5FD]'}`}
                      style={{ height: chartAnimated ? `${targetHeight}%` : '0%', transitionDuration: `${800 + i * 80}ms`, transitionDelay: `${i * 60}ms` }}></div>
                    {isHighest && chartAnimated && (
                      <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-white border border-purple-200 text-purple-600 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-md whitespace-nowrap">{d.jam} Jam</div>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">{d.label}</span>
                </div>
              );
            })}
          </div>
          <button
            onClick={() => openModal('aktivitas')}
            className="w-full mt-5 py-2.5 rounded-xl border border-dashed border-slate-200 text-slate-500 text-xs font-semibold hover:border-[#6C63FF]/40 hover:text-[#6C63FF] hover:bg-[#6C63FF]/5 transition-all flex items-center justify-center gap-2"
          >
            <Eye className="w-3.5 h-3.5" /> Lihat Detail Lengkap
          </button>
        </div>

        {/* KEHADIRAN */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Kehadiran</h3>
                <p className="text-xs text-slate-400 mt-0.5">Kehadiran siswa</p>
              </div>
              <InfoTooltip id="kehadiran-info" text="Rekap kehadiran siswa per kelas yang dipilih." />
            </div>
            <div className="relative">
              <select value={filterKelas} onChange={(e) => setFilterKelas(e.target.value)} className="appearance-none text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 pr-7 rounded-lg outline-none cursor-pointer border border-transparent focus:border-[#6C63FF]/30">
                <option value="semua">Semua Kelas</option>
                {apiData.kelasFilter.map((k) => (
                  <option key={k.id} value={k.id}>{k.label}</option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
          <div className="flex items-center justify-center py-4">
            <div className="relative w-44 h-44">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#F1F5F9" strokeWidth="14" />
                <circle cx="50" cy="50" r="40" fill="none" stroke="#3B82F6" strokeWidth="14" strokeDasharray={`${chartAnimated ? hadirArc : 0} ${circumference}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(0.4, 0, 0.2, 1)' }} />
                <circle cx="50" cy="50" r="40" fill="none" stroke="#FBBF24" strokeWidth="14" strokeDasharray={`${chartAnimated ? izinArc : 0} ${circumference}`} strokeDashoffset={`-${hadirArc}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(0.4, 0, 0.2, 1) 0.3s' }} />
                <circle cx="50" cy="50" r="40" fill="none" stroke="#EF4444" strokeWidth="14" strokeDasharray={`${chartAnimated ? alphaArc : 0} ${circumference}`} strokeDashoffset={`-${hadirArc + izinArc}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(0.4, 0, 0.2, 1) 0.6s' }} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-[10px] text-slate-400 font-medium">Total Hadir</p>
                <p className="text-2xl font-bold text-slate-800">{persenHadir}%</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{dataKehadiran.hadir}/{totalKehadiran}</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-2">
            <button onClick={() => openModal('kehadiran')} className="bg-blue-500 hover:bg-blue-600 text-white rounded-lg py-2 px-2 text-center transition-colors"><p className="text-[10px] font-medium opacity-90">Hadir</p><p className="text-sm font-bold">{dataKehadiran.hadir}</p></button>
            <button onClick={() => openModal('kehadiran')} className="bg-yellow-400 hover:bg-yellow-500 text-white rounded-lg py-2 px-2 text-center transition-colors"><p className="text-[10px] font-medium opacity-90">Izin</p><p className="text-sm font-bold">{dataKehadiran.izin}</p></button>
            <button onClick={() => openModal('kehadiran')} className="bg-red-500 hover:bg-red-600 text-white rounded-lg py-2 px-2 text-center transition-colors"><p className="text-[10px] font-medium opacity-90">Alpha</p><p className="text-sm font-bold">{dataKehadiran.alpha}</p></button>
          </div>
        </div>
      </div>

      {/* BARIS 3: Pendaftaran + Tugas */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* PENDAFTARAN */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Pendaftaran Terbaru</h3>
                <p className="text-xs text-slate-400 mt-0.5">Siswa baru mendaftar kursus Anda</p>
              </div>
              <InfoTooltip id="pendaftaran-info" text="Siswa yang baru mendaftar di kursus Anda." />
            </div>
            <div className="relative">
              <select value={periodePendaftaran} onChange={(e) => setPeriodePendaftaran(e.target.value)} className="appearance-none text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 pr-7 rounded-lg outline-none cursor-pointer border border-transparent focus:border-[#6C63FF]/30">
                <option value="harian">Harian</option>
                <option value="mingguan">Mingguan</option>
                <option value="bulanan">Bulanan</option>
              </select>
              <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left py-2.5 font-semibold text-slate-400 uppercase text-[10px] tracking-wider">Kursus</th>
                  <th className="text-left py-2.5 font-semibold text-slate-400 uppercase text-[10px] tracking-wider">Siswa</th>
                  <th className="text-right py-2.5 font-semibold text-slate-400 uppercase text-[10px] tracking-wider">Tanggal</th>
                </tr>
              </thead>
              <tbody>
                {pendaftaranTerbaru.map((item) => (
                  <tr key={item.id} onClick={() => openModal('pendaftaran')} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors cursor-pointer">
                    <td className="py-3 pr-4"><p className="text-xs font-medium text-slate-700 line-clamp-2 leading-snug">{item.kursus}</p></td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">{item.avatar}</div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-700 truncate">{item.nama}</p>
                          <p className="text-[10px] text-slate-400 truncate">{item.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-right text-xs text-slate-500 whitespace-nowrap">{item.tanggal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* TUGAS */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Tugas Dikumpulkan</h3>
                <p className="text-xs text-slate-400 mt-0.5">Perlu Anda nilai</p>
              </div>
              <InfoTooltip id="tugas-info" text="Klik tombol Nilai untuk memberikan penilaian tugas siswa." />
            </div>
            <button onClick={() => openModal('tugas')} className="text-xs font-semibold text-[#6C63FF] hover:text-[#5a52d5] flex items-center gap-1 group">
              Semua <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
          <div className="space-y-2.5">
            {tugasDikumpulkan.map((tugas) => (
              <div key={tugas.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-all">
                <div className={`w-10 h-10 rounded-lg ${tugas.warna} flex items-center justify-center font-bold text-sm flex-shrink-0`}>{tugas.inisial}</div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-semibold text-slate-800 truncate">{tugas.judul}</h4>
                  <div className="flex items-center justify-between gap-2 mt-1.5">
                    <div className="flex items-center gap-1">
                      <ClipboardList className="w-3 h-3 text-slate-400" />
                      <p className="text-[10px] text-slate-400">{tugas.jumlah}/{tugas.total} Dikumpulkan</p>
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">{tugas.progress}%</span>
                  </div>
                  <div className="w-full h-1 bg-slate-200 rounded-full mt-1.5 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-full transition-all duration-1000" style={{ width: chartAnimated ? `${tugas.progress}%` : '0%' }}></div>
                  </div>
                </div>
                <button
                  onClick={() => openSubModal('nilai', tugas)}
                  className="flex-shrink-0 px-2.5 py-1.5 rounded-lg bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-[10px] font-bold flex items-center gap-1 transition-colors"
                >
                  <Edit3 className="w-3 h-3" /> Nilai
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-5 h-5 text-yellow-500" />
          <h3 className="font-bold text-slate-800">Aksi Cepat</h3>
          <span className="text-xs text-slate-400 ml-1">— pintasan favorit Anda</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Mulai Absensi', desc: 'Buka form absensi kelas hari ini', icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100', action: () => openSubModal('absen', jadwalHariIni[0]) },
            { label: 'Nilai Tugas', desc: 'Review tugas siswa yang masuk', icon: ClipboardList, color: 'bg-blue-50 text-blue-600 hover:bg-blue-100', action: () => openSubModal('nilai', tugasDikumpulkan[0]) },
            { label: 'Tambah Kelas', desc: 'Buat kelas baru secara manual', icon: Plus, color: 'bg-orange-50 text-orange-600 hover:bg-orange-100', action: () => openSubModal('tambah-kelas') },
            { label: 'Lihat E-Raport', desc: 'Generate raport per siswa', icon: Award, color: 'bg-indigo-50 text-[#6C63FF] hover:bg-indigo-100', action: () => openSubModal('buka-penuh', { halaman: 'E-Raport', url: '/dashboard/guru/e-raport' }) },
          ].map((action, idx) => {
            const Icon = action.icon;
            return (
              <button
                key={idx}
                onClick={action.action}
                title={action.desc}
                className={`group flex flex-col items-start gap-2 p-4 rounded-xl transition-all border border-transparent text-left ${action.color}`}
              >
                <Icon className="w-6 h-6 transition-transform group-hover:scale-110" />
                <div>
                  <span className="text-xs font-bold block">{action.label}</span>
                  <span className="text-[10px] opacity-70 block mt-0.5 leading-snug">{action.desc}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* MODALS */}
      <Modal />
      <SubModal />
    </div>
  );
}

// Loads /mentor/dashboard (Laravel API) and hands it to the page as `apiData`.
export default function DashboardGuru(props) {
  const { data, loading, error, reload } = useApi('/mentor/dashboard');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <DashboardGuruView {...props} apiData={data} reload={reload} />;
}
