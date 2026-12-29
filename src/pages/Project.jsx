import React, { useState, useEffect } from 'react';
import {
  FolderKanban, Search, Filter, ChevronDown, Eye, Download, Edit3, CheckCircle2, Clock, AlertCircle, Calendar,
  FileText, Award, TrendingUp, X, Save, MessageSquare, Paperclip, Code2, Palette,
} from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { downloadCsv } from '../lib/csv';
import ApiState from '../components/ApiState';
import InfoTooltip from '../components/InfoTooltip';
import Halaman from '../components/Halaman';
function ProjectView({ apiData, reload }) {
  const [saving, setSaving] = useState(false);
  // ============================================================
  // STATE
  // ============================================================
  const [searchTerm, setSearchTerm] = useState('');
  const [filterKursus, setFilterKursus] = useState('semua');
  const [filterKelas, setFilterKelas] = useState('semua');
  const [filterStatus, setFilterStatus] = useState('semua');
  const [sortBy, setSortBy] = useState('terbaru');
  const [chartAnimated, setChartAnimated] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState(null);
  const [modalData, setModalData] = useState(null);
  const [nilaiForm, setNilaiForm] = useState({ nilai: '', predikat: '-', catatan: '' });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setChartAnimated(true), 100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  // ============================================================
  // DATA DUMMY
  // ============================================================
  const kursusList = apiData.kursusList;

  const kelasList = apiData.kelasList;

  const statusList = [
    { id: 'semua', label: 'Semua Status' },
    { id: 'menunggu', label: 'Menunggu Review' },
    { id: 'dinilai', label: 'Sudah Dinilai' },
    { id: 'revisi', label: 'Perlu Revisi' },
  ];

  const sortList = [
    { id: 'terbaru', label: 'Terbaru' },
    { id: 'terlama', label: 'Terlama' },
    { id: 'nilai-tinggi', label: 'Nilai Tertinggi' },
    { id: 'nilai-rendah', label: 'Nilai Terendah' },
  ];

  // The API sends no icon or colour; pick them from the kind of work.
  const projects = apiData.projects.map((p) => ({
    ...p,
    icon: p.source === 'project' ? Code2 : FileText,
    warna: p.source === 'project' ? 'from-[#6C63FF] to-[#8B83FF]' : 'from-blue-500 to-cyan-500',
  }));

  // ============================================================
  // FILTER LOGIC
  // ============================================================
  const filteredProjects = projects
    .filter((p) => {
      const matchSearch =
        searchTerm === '' ||
        String(p.judul ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(p.siswa ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.nis.includes(searchTerm);
      const matchKursus = filterKursus === 'semua' || p.kursusId === filterKursus;
      const matchKelas = filterKelas === 'semua' || p.kelas === filterKelas;
      const matchStatus = filterStatus === 'semua' || p.status === filterStatus;
      return matchSearch && matchKursus && matchKelas && matchStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'terbaru') return new Date(b.tanggalKumpul) - new Date(a.tanggalKumpul);
      if (sortBy === 'terlama') return new Date(a.tanggalKumpul) - new Date(b.tanggalKumpul);
      if (sortBy === 'nilai-tinggi') return (b.nilai || 0) - (a.nilai || 0);
      if (sortBy === 'nilai-rendah') return (a.nilai || 0) - (b.nilai || 0);
      return 0;
    });

  // ============================================================
  // STATISTIK
  // ============================================================
  const stats = [
    { label: 'Total Project', value: projects.length, sub: 'Semua kursus', icon: FolderKanban, color: 'bg-indigo-50 text-[#6C63FF]', tooltip: 'Total project yang dikumpulkan siswa.' },
    { label: 'Menunggu Review', value: projects.filter(p => p.status === 'menunggu').length, sub: 'Perlu dinilai', icon: Clock, color: 'bg-orange-50 text-orange-600', tooltip: 'Project yang belum Anda review.' },
    { label: 'Sudah Dinilai', value: projects.filter(p => p.status === 'dinilai').length, sub: 'Selesai', icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600', tooltip: 'Project yang sudah selesai dinilai.' },
    { label: 'Perlu Revisi', value: projects.filter(p => p.status === 'revisi').length, sub: 'Perlu perbaikan', icon: AlertCircle, color: 'bg-red-50 text-red-600', tooltip: 'Project yang perlu direvisi siswa.' },
  ];

  // ============================================================
  // HANDLERS
  // ============================================================
  const openModal = (type, data = null) => {
    setModalType(type);
    setModalData(data);
    setModalOpen(true);
    if (type === 'nilai' && data) {
      setNilaiForm({
        nilai: data.nilai || '',
        predikat: data.nilai ? (data.nilai >= 85 ? 'A' : data.nilai >= 70 ? 'B' : data.nilai >= 60 ? 'C' : 'D') : '-',
        catatan: data.feedback || '',
      });
    }
  };
  const closeModal = () => {
    setModalOpen(false);
    setModalType(null);
    setModalData(null);
  };

  // POST /mentor/submissions/{id}/nilai — only assignment submissions carry a grade
  // (assignment_submissions.nilai / feedback); web projects have no grade column.
  const handleSaveNilai = async () => {
    if (modalData?.source !== 'submission') return;
    setSaving(true);
    try {
      await api.post(`/mentor/submissions/${modalData.sourceId}/nilai`, { nilai: Number(nilaiForm.nilai), feedback: nilaiForm.catatan || null });
      const siswa = modalData?.siswa;
      closeModal();
      setToast({ type: 'success', message: `Nilai berhasil disimpan untuk ${siswa}` });
      reload();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const eksporProject = () => {
    downloadCsv('project-siswa.csv', [
      ['Judul', 'Siswa', 'Kelas', 'Kursus', 'Kategori', 'Dikumpulkan', 'Deadline', 'Status', 'Nilai'],
      ...filteredProjects.map((p) => [p.judul, p.siswa, p.kelas, p.kursus, p.kategori, p.tanggalKumpul, p.deadline, getStatusBadge(p.status).label, p.nilai ?? '']),
    ]);
    setToast({ type: 'success', message: `${filteredProjects.length} project diunduh.` });
  };

  // Where "Download"/"Buka" leads: submitted file, Scratch link, or the Blade project page
  const openUrlOf = (p) => p?.files?.[0]?.url || p?.link || p?.viewUrl || null;

  // FIX: Explicit style mapping (tidak pakai .replace() yang bikin bug)
  const getStatusBadge = (status) => {
    switch (status) {
      case 'menunggu':
        return { label: 'Menunggu Review', bg: 'bg-orange-100', text: 'text-orange-700', dot: 'bg-orange-500' };
      case 'dinilai':
        return { label: 'Sudah Dinilai', bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' };
      case 'revisi':
        return { label: 'Perlu Revisi', bg: 'bg-red-100', text: 'text-red-700', dot: 'bg-red-500' };
      default:
        return { label: 'Unknown', bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-500' };
    }
  };

  // ============================================================
  // COMPONENTS
  // ============================================================
  const Toast = () => {
    if (!toast) return null;
    return (
      <div className="fixed bottom-6 right-6 z-[200] animate-in slide-in-from-right fade-in duration-300">
        <div className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl ${
          toast.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'
        } text-white`}>
          {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span className="text-sm font-semibold">{toast.message}</span>
        </div>
      </div>
    );
  };

  // ============================================================
  // MODAL
  // ============================================================
  const Modal = () => {
    if (!modalOpen) return null;

    return (
      <div
        className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200"
        onClick={closeModal}
      >
        <div
          className="bg-white rounded-3xl max-w-3xl w-full max-h-[88vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                {modalType === 'detail' && <Eye className="w-5 h-5 text-[#6C63FF]" />}
                {modalType === 'nilai' && <Edit3 className="w-5 h-5 text-[#6C63FF]" />}
              </div>
              <div>
                <h3 className="font-bold text-slate-800">
                  {modalType === 'detail' ? 'Detail Project' : 'Beri Nilai Project'}
                </h3>
                <p className="text-xs text-slate-400">
                  {modalType === 'detail' ? 'Informasi lengkap project' : 'Review & berikan penilaian'}
                </p>
              </div>
            </div>
            <button type="button" aria-label="Tutup" onClick={closeModal} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6">
            {/* ============ DETAIL PROJECT ============ */}
            {modalType === 'detail' && modalData && (
              <div className="space-y-5">
                <div className={`bg-gradient-to-br ${modalData.warna} rounded-2xl p-6 text-white relative overflow-hidden`}>
                  <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                  <div className="relative z-10">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                        <modalData.icon className="w-6 h-6 text-white" />
                      </div>
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-white/20 uppercase tracking-wide">
                        {modalData.kategori}
                      </span>
                    </div>
                    <h2 className="text-xl font-bold">{modalData.judul}</h2>
                    <p className="text-sm text-white/85 mt-2 leading-relaxed">{modalData.deskripsi}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                    {modalData.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-800">{modalData.siswa}</p>
                    <p className="text-xs text-slate-500 mt-0.5">NIS: {modalData.nis} • {modalData.kelas}</p>
                    <p className="text-xs text-slate-400 mt-1">{modalData.kursus}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {(() => {
                      const s = getStatusBadge(modalData.status);
                      return (
                        <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md ${s.bg} ${s.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`}></span>
                          {s.label}
                        </span>
                      );
                    })()}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-slate-50 rounded-xl p-3">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-[#6C63FF]" />
                      <p className="text-[10px] text-slate-500 uppercase font-bold">Deadline</p>
                    </div>
                    <p className="text-sm font-semibold text-slate-800">{modalData.deadline}</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3">
                    <div className="flex items-center gap-1.5 mb-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <p className="text-[10px] text-slate-500 uppercase font-bold">Dikumpul</p>
                    </div>
                    <p className="text-sm font-semibold text-slate-800">{modalData.tanggalKumpul}</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Clock className="w-3.5 h-3.5 text-orange-500" />
                      <p className="text-[10px] text-slate-500 uppercase font-bold">Durasi</p>
                    </div>
                    <p className="text-sm font-semibold text-slate-800">{modalData.waktuPengerjaan || '-'}</p>
                  </div>
                </div>

                {modalData.nilai && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-emerald-700 uppercase tracking-wide">Nilai Akhir</p>
                        <p className="text-3xl font-bold text-emerald-600 mt-1">{modalData.nilai}</p>
                      </div>
                      <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center shadow-sm">
                        <span className="text-2xl font-bold text-emerald-600">
                          {modalData.nilai >= 85 ? 'A' : modalData.nilai >= 70 ? 'B' : modalData.nilai >= 60 ? 'C' : 'D'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">
                    File Lampiran ({modalData.files.length})
                  </p>
                  <div className="space-y-2">
                    {modalData.files.map((f) => (
                      <div key={f.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors group">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          f.type === 'zip' ? 'bg-yellow-50 text-yellow-600' :
                          f.type === 'pdf' ? 'bg-red-50 text-red-600' :
                          f.type === 'code' ? 'bg-blue-50 text-blue-600' :
                          f.type === 'image' ? 'bg-purple-50 text-purple-600' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {f.type === 'image' ? <Palette className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">{f.name}</p>
                          <p className="text-[10px] text-slate-400">{f.size}</p>
                        </div>
                        {f.url && (
                          <a href={f.url} target="_blank" rel="noopener noreferrer" aria-label={`Unduh ${f.name}`} className="p-2 rounded-lg text-slate-400 hover:bg-white hover:text-[#6C63FF] transition-colors" title="Unduh file">
                            <Download className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {modalData.catatan && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                    <div className="flex items-start gap-3">
                      <MessageSquare className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-amber-700 uppercase tracking-wide mb-1">Catatan Siswa</p>
                        <p className="text-sm text-amber-900 leading-relaxed">{modalData.catatan}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ============ BERI NILAI ============ */}
            {modalType === 'nilai' && modalData && (
              <div className="space-y-5">
                <div className="bg-[#6C63FF]/5 border border-[#6C63FF]/20 rounded-2xl p-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${modalData.warna} flex items-center justify-center flex-shrink-0`}>
                      <modalData.icon className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-800 truncate">{modalData.judul}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {modalData.siswa} • {modalData.kelas} • {modalData.tanggalKumpul}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">
                      Nilai (0-100) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={nilaiForm.nilai}
                      onChange={(e) => {
                        const val = e.target.value;
                        const predikat = val >= 85 ? 'A' : val >= 70 ? 'B' : val >= 60 ? 'C' : val > 0 ? 'D' : '-';
                        setNilaiForm({ ...nilaiForm, nilai: val, predikat });
                      }}
                      min="0"
                      max="100"
                      placeholder="Contoh: 85"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">Predikat</label>
                    <div className={`w-full px-4 py-3 rounded-xl border-2 flex items-center justify-between ${
                      nilaiForm.predikat === 'A' ? 'border-emerald-300 bg-emerald-50 text-emerald-700' :
                      nilaiForm.predikat === 'B' ? 'border-blue-300 bg-blue-50 text-blue-700' :
                      nilaiForm.predikat === 'C' ? 'border-yellow-300 bg-yellow-50 text-yellow-700' :
                      nilaiForm.predikat === 'D' ? 'border-red-300 bg-red-50 text-red-700' :
                      'border-slate-200 bg-slate-50 text-slate-400'
                    }`}>
                      <span className="text-2xl font-bold">{nilaiForm.predikat}</span>
                      <span className="text-xs font-semibold">
                        {nilaiForm.predikat === 'A' ? 'Sangat Baik' :
                         nilaiForm.predikat === 'B' ? 'Baik' :
                         nilaiForm.predikat === 'C' ? 'Cukup' :
                         nilaiForm.predikat === 'D' ? 'Kurang' : '-'}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">Template Feedback Cepat</label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'Sangat baik, pertahankan!',
                      'Bagus, tingkatkan lagi.',
                      'Perlu perbaikan pada beberapa bagian.',
                      'Kurang lengkap, silakan revisi.',
                    ].map((txt) => (
                      <button type="button"
                        key={txt}
                        onClick={() => setNilaiForm({ ...nilaiForm, catatan: txt })}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-[#6C63FF]/10 hover:text-[#6C63FF] text-xs font-semibold text-slate-600 transition-colors"
                      >
                        {txt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">
                    Catatan & Feedback
                  </label>
                  <textarea
                    value={nilaiForm.catatan}
                    onChange={(e) => setNilaiForm({ ...nilaiForm, catatan: e.target.value })}
                    rows="4"
                    placeholder="Tulis feedback konstruktif untuk siswa..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none resize-none transition-all"
                  ></textarea>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
            <button type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Tutup
            </button>
            <div className="flex items-center gap-2">
              {modalType === 'detail' && (
                <>
                  {openUrlOf(modalData) && (
                    <a href={openUrlOf(modalData)} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-2 transition-colors">
                      <Download className="w-3.5 h-3.5" /> {modalData?.files?.length ? 'Download' : 'Buka'}
                    </a>
                  )}
                  {modalData?.source === 'submission' && (
                    <button type="button"
                      onClick={() => { closeModal(); setTimeout(() => openModal('nilai', modalData), 200); }}
                      className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Beri Nilai
                    </button>
                  )}
                </>
              )}
              {modalType === 'nilai' && (
                <>
                  <button type="button"
                    onClick={handleSaveNilai}
                    disabled={!nilaiForm.nilai || saving || modalData?.source !== 'submission'}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold text-white flex items-center gap-2 transition-colors ${
                      nilaiForm.nilai ? 'bg-[#6C63FF] hover:bg-[#5a52d5]' : 'bg-slate-300 cursor-not-allowed'
                    }`}
                  >
                    <Save className="w-3.5 h-3.5" /> Simpan Nilai
                  </button>
                </>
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

      {/* ============ HEADER PAGE ============ */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center shadow-lg shadow-[#6C63FF]/20">
            <FolderKanban className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Daftar Project Peserta</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Kelola dan review project yang dikumpulkan oleh siswa Anda
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button"
            onClick={eksporProject}
            disabled={!filteredProjects.length}
            title="Unduh daftar project yang tampil (CSV)"
            className="disabled:opacity-50 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-2 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4" /> Ekspor
          </button>
        </div>
      </div>

      {/* ============ STAT CARDS ============ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={i}
              className="group bg-white rounded-2xl p-5 border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-xl hover:shadow-[#6C63FF]/5 transition-all duration-300 cursor-pointer relative"
            >
              <div className="absolute top-3 right-3">
                <InfoTooltip text={stat.tooltip} />
              </div>
              <div className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center transition-transform group-hover:scale-110 mb-4`}>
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
          <p className="text-sm font-bold text-slate-800">Filter & Pencarian</p>
          <InfoTooltip text="Gunakan filter untuk mempersempit daftar project yang ditampilkan." />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search - FIX: tambah text-slate-800 */}
          <div className="lg:col-span-2 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama siswa, NIS, atau judul project..."
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
            />
          </div>
          {/* Filter Kursus */}
          <div className="relative">
            <select
              value={filterKursus}
              onChange={(e) => setFilterKursus(e.target.value)}
              className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] outline-none cursor-pointer transition-all"
            >
              {kursusList.map((k) => (
                <option key={k.id} value={k.id}>{k.label}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
          {/* Filter Kelas */}
          <div className="relative">
            <select
              value={filterKelas}
              onChange={(e) => setFilterKelas(e.target.value)}
              className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] outline-none cursor-pointer transition-all"
            >
              {kelasList.map((k) => (
                <option key={k.id} value={k.id}>{k.label}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
          {/* Filter Status */}
          <div className="relative">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] outline-none cursor-pointer transition-all"
            >
              {statusList.map((k) => (
                <option key={k.id} value={k.id}>{k.label}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Menampilkan <span className="font-bold text-slate-700">{filteredProjects.length}</span> dari{' '}
            <span className="font-bold text-slate-700">{projects.length}</span> project
          </p>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Urutkan:</span>
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="appearance-none pl-3 pr-8 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 outline-none cursor-pointer transition-colors"
              >
                {sortList.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
            {(searchTerm || filterKursus !== 'semua' || filterKelas !== 'semua' || filterStatus !== 'semua') && (
              <button type="button"
                onClick={() => { setSearchTerm(''); setFilterKursus('semua'); setFilterKelas('semua'); setFilterStatus('semua'); }}
                className="text-xs font-semibold text-red-500 hover:text-red-600 flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
              >
                <X className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ============ PROJECT GRID ============ */}
      {filteredProjects.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-12">
          <div className="flex flex-col items-center justify-center text-center max-w-md mx-auto">
            <div className="w-20 h-20 rounded-3xl bg-slate-50 flex items-center justify-center mb-4">
              <Search className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-700 mb-2">Tidak Ada Project Ditemukan</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Tidak ada project yang sesuai dengan filter Anda. Coba ubah filter atau kata kunci pencarian.
            </p>
            <button type="button"
              onClick={() => { setSearchTerm(''); setFilterKursus('semua'); setFilterKelas('semua'); setFilterStatus('semua'); }}
              className="mt-5 px-5 py-2.5 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-sm font-bold flex items-center gap-2 transition-colors"
            >
              <X className="w-4 h-4" /> Reset Filter
            </button>
          </div>
        </div>
      ) : (
        <Halaman rows={filteredProjects} awal={`${searchTerm}|${filterKursus}|${filterKelas}|${filterStatus}`}>{(tampil) => (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {tampil.map((project) => {
              const statusInfo = getStatusBadge(project.status);
              const Icon = project.icon;
              return (
                <div
                  key={project.id}
                  className="bg-white rounded-3xl border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-xl hover:shadow-[#6C63FF]/5 transition-all duration-300 group overflow-hidden"
                >
                  {/* Header */}
                  <div className={`bg-gradient-to-br ${project.warna} p-5 relative overflow-hidden`}>
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                    <div className="relative z-10 flex items-start justify-between gap-3">
                      <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      {/* FIX: Badge sekarang pakai style yang benar */}
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 ${statusInfo.bg} ${statusInfo.text} shadow-sm`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`}></span>
                        {statusInfo.label}
                      </span>
                    </div>
                    <h3 className="text-white font-bold text-base mt-4 leading-snug line-clamp-2">
                      {project.judul}
                    </h3>
                    <p className="text-white/80 text-xs mt-1.5">{project.kategori}</p>
                  </div>

                  {/* Body */}
                  <div className="p-5">
                    <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                        {project.avatar}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-800 text-sm truncate">{project.siswa}</p>
                        <p className="text-[11px] text-slate-400">
                          NIS: {project.nis} • {project.kelas}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed mt-3 line-clamp-2">
                      {project.deskripsi}
                    </p>

                    <div className="grid grid-cols-3 gap-2 mt-4">
                      <div className="bg-slate-50 rounded-lg p-2 text-center">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 mx-auto mb-1" />
                        <p className="text-[9px] text-slate-400 uppercase font-bold">Deadline</p>
                        <p className="text-[11px] font-semibold text-slate-700 mt-0.5">{project.deadline}</p>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-2 text-center">
                        <Paperclip className="w-3.5 h-3.5 text-slate-400 mx-auto mb-1" />
                        <p className="text-[9px] text-slate-400 uppercase font-bold">File</p>
                        <p className="text-[11px] font-semibold text-slate-700 mt-0.5">{project.files.length} file</p>
                      </div>
                      <div className={`rounded-lg p-2 text-center ${
                        project.nilai ? 'bg-emerald-50' : 'bg-slate-50'
                      }`}>
                        <Award className={`w-3.5 h-3.5 mx-auto mb-1 ${project.nilai ? 'text-emerald-600' : 'text-slate-400'}`} />
                        <p className={`text-[9px] uppercase font-bold ${project.nilai ? 'text-emerald-600' : 'text-slate-400'}`}>Nilai</p>
                        <p className={`text-[11px] font-bold mt-0.5 ${project.nilai ? 'text-emerald-700' : 'text-slate-400'}`}>
                          {project.nilai || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-5">
                      <button type="button"
                        onClick={() => openModal('detail', project)}
                        className="flex-1 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" /> Detail
                      </button>
                      <button type="button"
                        onClick={() => openModal('nilai', project)}
                        className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                          project.status === 'dinilai'
                            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                            : 'bg-[#6C63FF] hover:bg-[#5a52d5] text-white'
                        }`}
                      >
                        {project.status === 'dinilai' ? (
                          <><CheckCircle2 className="w-3.5 h-3.5" /> Sudah Dinilai</>
                        ) : (
                          <><Edit3 className="w-3.5 h-3.5" /> Beri Nilai</>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}</Halaman>
      )}

      {/* ============ MODAL & TOAST ============ */}
      {Modal()}
      {Toast()}
    </div>
  );
}

// Loads /mentor/projects (Laravel API) and hands it to the page as `apiData`.
export default function Project(props) {
  const { data, loading, error, reload } = useApi('/mentor/projects');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <ProjectView {...props} apiData={data} reload={reload} />;
}
