import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen, Calendar, Users, TrendingUp, CheckCircle2, AlertCircle, Clock,
  Search, Filter, ChevronDown, ArrowLeft, Eye, Info, Download, Check, X,
  MessageSquare, Percent, BarChart3, FileText, FileSpreadsheet, Layers,
  Edit3, UserCheck, GraduationCap, ClipboardList, Save, Users2, Video,
  Upload, Play, Plus, Trash2, File, Link as LinkIcon, Bookmark, Home,
  FileCheck2, Image as ImageIcon, Film, Paperclip, Type, FileUp, Send
} from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';
import RincianPertemuan from '../components/RincianPertemuan';

const fileTypeOf = (name = '') => {
  if (/\.pdf($|\?)/i.test(name)) return 'pdf';
  if (/\.(ppt|pptx)($|\?)/i.test(name)) return 'ppt';
  if (/\.(doc|docx)($|\?)/i.test(name)) return 'doc';
  if (/\.(xls|xlsx)($|\?)/i.test(name)) return 'excel';
  return 'file';
};

// Turns GET /mentor/kelas/{id} into the page's per-meeting state maps
function fromDetail(d) {
  const nilai = {};
  Object.entries(d.nilai || {}).forEach(([mid, rows]) => {
    nilai[mid] = {};
    Object.entries(rows).forEach(([uid, s]) => {
      nilai[mid][uid] = { creativity: s.creativity, design: s.design, programming: s.program };
    });
  });
  const assignments = {};
  (d.assignments || []).forEach((a) => {
    assignments[a.meetingId] = {
      id: a.id, judul: a.judul, deskripsi: a.deskripsi || '', deadline: a.deadline || '',
      tipe: a.file ? 'upload' : 'manual',
      files: a.file ? [{ id: a.id, name: a.fileName, type: fileTypeOf(a.fileName), size: '', url: a.file }] : [],
      jumlah: a.jumlah, total: a.total,
    };
  });
  const materi = {};
  (d.pertemuan || []).forEach((p) => {
    materi[p.id] = {
      rangkuman: p.catatan?.materi || '',
      videoUrl: p.materi?.videos?.[0]?.url || '',
      videoFileName: '',
      eModulFiles: (p.materi?.files || []).map((url, i) => ({
        id: i + 1, name: decodeURIComponent(url.split('/').pop()), type: fileTypeOf(url), size: '', url,
      })),
    };
  });
  return { absensi: d.absensi || {}, nilai, assignments, materi };
}

function KursusSayaView({ apiData, reload }) {
  // GET /mentor/kelas/{id} per opened class: { [kelasId]: detail }
  const [details, setDetails] = useState({});
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [assignmentFile, setAssignmentFile] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [activeTab, setActiveTab] = useState('overview');
  const [meetingTab, setMeetingTab] = useState('rangkuman');
  const [selectedKelas, setSelectedKelas] = useState(null);
  const [selectedPertemuan, setSelectedPertemuan] = useState(null);
  const [selectedPertemuanDetail, setSelectedPertemuanDetail] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('semua');
  const [infoTooltip, setInfoTooltip] = useState(null);
  const [chartAnimated, setChartAnimated] = useState(false);
  const [toast, setToast] = useState(null);

  // Absensi state
  const [absensiData, setAbsensiData] = useState({});
  // Nilai state
  const [nilaiData, setNilaiData] = useState({});
  const [nilaiForm, setNilaiForm] = useState({});
  // Assignment state
  const [assignmentData, setAssignmentData] = useState({});
  // Materi state per pertemuan
  const [materiData, setMateriData] = useState({});
  const [materiForm, setMateriForm] = useState({ rangkuman: '', videoUrl: '', videoFileName: '' });
  const [eModulFiles, setEModulFiles] = useState([]);

  // Assignment Modal State
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [assignmentPertemuan, setAssignmentPertemuan] = useState(null);
  const [assignmentTab, setAssignmentTab] = useState('manual'); // 'manual' | 'upload'
  const [assignmentForm, setAssignmentForm] = useState({
    judul: '', deskripsi: '', deadline: '', fileName: '', fileSize: '', fileType: '',
  });

  // Refs
  const videoFileRef = useRef(null);
  const eModulFileRef = useRef(null);
  const assignmentFileRef = useRef(null);

  // ============================================================
  // DATA (Laravel API)
  // ============================================================
  const kelasList = apiData.map((k) => ({ ...k, status: k.statusUpper }));

  const loadDetail = async (kelasId) => {
    setDetailLoading(true);
    try {
      const d = await api.get(`/mentor/kelas/${kelasId}`);
      const maps = fromDetail(d);
      setDetails((prev) => ({ ...prev, [kelasId]: d }));
      setAbsensiData(maps.absensi);
      setNilaiData(maps.nilai);
      setAssignmentData(maps.assignments);
      setMateriData(maps.materi);
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setDetailLoading(false);
    }
  };

  const getPertemuanList = (kelasId) => (details[kelasId]?.pertemuan || []).map((p) => ({ ...p, judul: p.judul || `Pertemuan ${p.nomor}` }));

  const getSiswaList = (kelasId) => details[kelasId]?.siswa || [];

  const detailReady = (kelasId) => !!details[kelasId];

  // ============================================================
  // EFFECTS
  // ============================================================
  useEffect(() => {
    const t = setTimeout(() => setChartAnimated(true), 100);
    return () => clearTimeout(t);
  }, [viewMode, activeTab, meetingTab]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [viewMode, activeTab]);

  useEffect(() => {
    if (selectedPertemuanDetail) {
      const existing = materiData[selectedPertemuanDetail.id] || {};
      setMateriForm({
        rangkuman: existing.rangkuman || '',
        videoUrl: existing.videoUrl || '',
        videoFileName: existing.videoFileName || '',
      });
      setEModulFiles(existing.eModulFiles || []);
    }
  }, [selectedPertemuanDetail]);

  // ============================================================
  // HANDLERS
  // ============================================================
  const handleAbsen = (kelas) => { setSelectedKelas(kelas); setViewMode('absen-pertemuan'); loadDetail(kelas.id); };
  const handleDetail = (kelas) => { setSelectedKelas(kelas); setActiveTab('overview'); setViewMode('detail'); loadDetail(kelas.id); };

  const handlePilihPertemuanAbsen = (pertemuan) => {
    setSelectedPertemuan(pertemuan);
    const siswaList = getSiswaList(selectedKelas.id);
    const init = { ...(absensiData[pertemuan.id] || {}) };
    siswaList.forEach(s => { if (!init[s.id]) init[s.id] = 'hadir'; });
    setAbsensiData({ ...absensiData, [pertemuan.id]: init });
    setViewMode('absen-siswa');
  };

  const handleSetAbsen = (siswaId, status) => {
    setAbsensiData({ ...absensiData, [selectedPertemuan.id]: { ...(absensiData[selectedPertemuan.id] || {}), [siswaId]: status } });
  };

  // POST /mentor/kelas/{course}/absensi
  const handleSimpanAbsen = async () => {
    setSaving(true);
    try {
      const res = await api.post(`/mentor/kelas/${selectedKelas.id}/absensi`, { meeting_id: selectedPertemuan.id, status: absensiData[selectedPertemuan.id] || {} });
      setToast({ type: 'success', message: res.message });
      await loadDetail(selectedKelas.id);
      reload();
      setViewMode('absen-pertemuan');
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handlePilihPertemuanDetail = (pertemuan) => {
    setSelectedPertemuanDetail(pertemuan);
    setMeetingTab('rangkuman');
  };

  // Rangkuman is saved as the meeting's mentor note (mentor_notes.materi), the same
  // field shown in "Catatan". Video and e-modul belong to the lesson, which only
  // admin / karyawan can edit (LessonController), so they are read-only here.
  const handleSimpanMateri = async () => {
    if (!selectedPertemuanDetail) return;
    setSaving(true);
    try {
      await api.post('/mentor/catatan', { meeting_id: selectedPertemuanDetail.id, materi: materiForm.rangkuman });
      setMateriData({ ...materiData, [selectedPertemuanDetail.id]: { ...(materiData[selectedPertemuanDetail.id] || {}), rangkuman: materiForm.rangkuman } });
      setToast({ type: 'success', message: 'Rangkuman pertemuan berhasil disimpan!' });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const LESSON_READONLY = 'Video & e-modul dikelola admin melalui menu Materi Kursus.';

  const handleVideoFileChange = (e) => {
    if (videoFileRef.current) videoFileRef.current.value = '';
    setToast({ type: 'info', message: LESSON_READONLY });
  };

  // ============ E-MODUL: read-only (lesson files) ============
  const handleEModulFileChange = () => {
    if (eModulFileRef.current) eModulFileRef.current.value = '';
    setToast({ type: 'info', message: LESSON_READONLY });
  };

  const handleHapusEModul = () => {
    setToast({ type: 'info', message: LESSON_READONLY });
  };

  const getFileIconConfig = (type) => {
    switch (type) {
      case 'pdf': return { icon: FileText, bg: 'bg-red-500', color: 'text-white' };
      case 'ppt': return { icon: FileUp, bg: 'bg-orange-500', color: 'text-white' };
      case 'doc': return { icon: FileText, bg: 'bg-blue-500', color: 'text-white' };
      case 'excel': return { icon: FileSpreadsheet, bg: 'bg-emerald-500', color: 'text-white' };
      default: return { icon: File, bg: 'bg-slate-500', color: 'text-white' };
    }
  };

  const handleBukaNilai = (pertemuan) => { setSelectedPertemuan(pertemuan); setNilaiForm({ ...(nilaiData[pertemuan.id] || {}) }); setViewMode('nilai'); };
  const handleSetNilai = (siswaId, field, value) => {
    const current = nilaiForm[siswaId] || { creativity: '', design: '', programming: '' };
    setNilaiForm({ ...nilaiForm, [siswaId]: { ...current, [field]: value } });
  };
  // POST /mentor/kelas/{course}/nilai — only rows with all three scores filled are sent
  const handleSimpanNilai = async () => {
    const filled = (v) => v !== '' && v !== null && v !== undefined;
    const scores = {};
    Object.entries(nilaiForm).forEach(([uid, n]) => {
      if (filled(n.creativity) && filled(n.design) && filled(n.programming)) {
        scores[uid] = { creativity: Number(n.creativity), design: Number(n.design), program: Number(n.programming) };
      }
    });
    if (!Object.keys(scores).length) {
      setToast({ type: 'error', message: 'Isi ketiga nilai (Creativity, Design, Programming) minimal untuk satu siswa.' });
      return;
    }
    setSaving(true);
    try {
      const res = await api.post(`/mentor/kelas/${selectedKelas.id}/nilai`, { meeting_id: selectedPertemuan.id, scores });
      setNilaiData({ ...nilaiData, [selectedPertemuan.id]: nilaiForm });
      setToast({ type: 'success', message: res.message || `Nilai Pertemuan ${selectedPertemuan.nomor} berhasil disimpan!` });
      setViewMode('detail');
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  // ============ ASSIGNMENT: Open Modal ============
  const handleOpenAssignmentModal = (pertemuan) => {
    setAssignmentPertemuan(pertemuan);
    const existing = assignmentData[pertemuan.id];
    setAssignmentTab(existing?.tipe || 'manual');
    setAssignmentForm({
      judul: existing?.judul || `Tugas ${pertemuan.judul}`,
      deskripsi: existing?.deskripsi || '',
      deadline: existing?.deadline || '',
      fileName: existing?.files?.[0]?.name || '',
      fileSize: existing?.files?.[0]?.size || '',
      fileType: existing?.files?.[0]?.type || '',
    });
    setAssignmentFile(null);
    setAssignmentModalOpen(true);
  };

  const handleAssignmentFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!/\.(pdf|docx|zip)$/i.test(file.name) || file.size > 10 * 1024 * 1024) {
        setToast({ type: 'error', message: 'File harus PDF, DOCX, atau ZIP (maks. 10 MB).' });
        e.target.value = '';
        return;
      }
      setAssignmentFile(file);
      let type = 'file';
      if (file.name.endsWith('.pdf')) type = 'pdf';
      else if (file.name.match(/\.(ppt|pptx)$/i)) type = 'ppt';
      else if (file.name.match(/\.(doc|docx)$/i)) type = 'doc';
      setAssignmentForm({
        ...assignmentForm,
        fileName: file.name,
        fileSize: (file.size / 1024 / 1024).toFixed(2) + ' MB',
        fileType: type,
      });
      setToast({ type: 'success', message: `File "${file.name}" siap diupload` });
    }
  };

  const handleSimpanAssignment = async () => {
    if (!assignmentForm.judul.trim()) {
      setToast({ type: 'error', message: 'Judul tugas wajib diisi!' });
      return;
    }

    // POST /mentor/kelas/{course}/tugas (multipart, AssignmentController@store rules)
    const form = new FormData();
    const existing = assignmentData[assignmentPertemuan.id];
    if (existing?.id) form.append('id', existing.id);
    form.append('meeting_id', assignmentPertemuan.id);
    form.append('judul', assignmentForm.judul);
    form.append('deskripsi', assignmentForm.deskripsi || '');
    if (assignmentForm.deadline) form.append('deadline', assignmentForm.deadline);
    if (assignmentTab === 'upload' && assignmentFile) form.append('file_attachment', assignmentFile);

    setSaving(true);
    try {
      await api.post(`/mentor/kelas/${selectedKelas.id}/tugas`, form);
      setToast({ type: 'success', message: `Tugas "${assignmentForm.judul}" berhasil disimpan!` });
      setAssignmentModalOpen(false);
      await loadDetail(selectedKelas.id);
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  // There is no delete for assignments outside the admin panel
  const handleHapusAssignment = () => {
    setToast({ type: 'info', message: 'Penghapusan tugas dilakukan oleh admin.' });
  };

  const handleHapusVideo = () => {
    setMateriForm({ ...materiForm, videoFileName: '', videoUrl: '' });
    if (videoFileRef.current) videoFileRef.current.value = '';
  };

  const handleExportExcel = () => {
    const siswaList = getSiswaList(selectedKelas.id);
    const pertemuanList = getPertemuanList(selectedKelas.id);
    const headers = ['No', 'Nama Siswa', ...pertemuanList.map(p => `P${p.nomor}`), 'Total Hadir'];
    const rows = siswaList.map((s, idx) => {
      let total = 0;
      const cells = pertemuanList.map(p => {
        const status = absensiData[p.id]?.[s.id];
        if (status === 'hadir') total++;
        return status ? status.toUpperCase() : '-';
      });
      return [idx + 1, s.nama, ...cells, total];
    });
    const csvContent = [[`Rekap Absensi - ${selectedKelas.nama}`], [], headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `Absensi_${selectedKelas.id}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setToast({ type: 'success', message: 'File berhasil diunduh!' });
  };

  // ============================================================
  // KOMPONEN
  // ============================================================
  const InfoTooltip = ({ id, text }) => (
    <div className="relative inline-block">
      <button onMouseEnter={() => setInfoTooltip(id)} onMouseLeave={() => setInfoTooltip(null)} className="p-1 rounded-full text-slate-400 hover:text-[#6C63FF] hover:bg-slate-100 transition-colors">
        <Info className="w-3.5 h-3.5" />
      </button>
      {infoTooltip === id && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-slate-800 text-white text-[11px] rounded-lg p-2.5 shadow-xl z-[300] leading-snug">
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
        <div className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl ${toast.type === 'success' ? 'bg-emerald-500' : toast.type === 'info' ? 'bg-blue-500' : 'bg-red-500'} text-white`}>
          {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : toast.type === 'info' ? <Info className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span className="text-sm font-semibold">{toast.message}</span>
        </div>
      </div>
    );
  };

  // ============================================================
  // VIEW: LIST
  // ============================================================
  const ListView = () => {
    const filtered = kelasList.filter(k => {
      const matchSearch = searchTerm === '' || k.nama.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = filterStatus === 'semua' || k.status.toLowerCase() === filterStatus;
      return matchSearch && matchStatus;
    });

    return (
      <div className="space-y-5">
        <div className="relative overflow-hidden bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-3xl p-6 md:p-8 shadow-xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
          <div className="relative z-10 flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-white">Daftar Kursus Anda</h1>
              <p className="text-white/85 text-sm mt-1">Kelola dan akses detail setiap kelas yang Anda ajar.</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Kelas', value: kelasList.length, icon: GraduationCap, color: 'bg-indigo-50 text-[#6C63FF]' },
            { label: 'Total Siswa', value: kelasList.reduce((a, b) => a + b.totalSiswa, 0), icon: Users, color: 'bg-blue-50 text-blue-600' },
            { label: 'Total Pertemuan', value: kelasList.reduce((a, b) => a + b.totalPertemuan, 0), icon: Calendar, color: 'bg-emerald-50 text-emerald-600' },
            { label: 'Kelas Aktif', value: kelasList.filter(k => k.status === 'AKTIF').length, icon: CheckCircle2, color: 'bg-orange-50 text-orange-600' },
          ].map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={i} className="bg-white rounded-2xl p-5 border border-slate-100">
                <div className={`w-11 h-11 rounded-xl ${s.color} flex items-center justify-center mb-3`}>
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-xs text-slate-400 uppercase font-medium">{s.label}</p>
                <h3 className="text-2xl font-bold text-slate-800 mt-1">{s.value}</h3>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Cari nama kelas..." className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] outline-none" />
            </div>
            <div className="relative">
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] outline-none cursor-pointer">
                <option value="semua">Semua Status</option>
                <option value="aktif">Aktif</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((kelas) => (
            <div key={kelas.id} className="group bg-white rounded-3xl border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-2xl transition-all overflow-hidden flex flex-col">
              <div className="bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] p-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-emerald-500 text-white">{kelas.status}</span>
                </div>
                <h3 className="text-white font-bold text-sm mt-4 leading-snug line-clamp-3 min-h-[60px]">{kelas.nama}</h3>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {kelas.mentor.map((m, i) => (<span key={i} className="text-[10px] font-bold px-2 py-1 rounded-md bg-indigo-500 text-white">{m}</span>))}
                </div>
                <div className="grid grid-cols-3 gap-2 mb-4">
                  <div className="bg-slate-50 rounded-lg p-2.5 text-center">
                    <BookOpen className="w-3.5 h-3.5 text-slate-400 mx-auto mb-1" />
                    <p className="text-[9px] text-slate-400 uppercase font-bold">Pert.</p>
                    <p className="text-sm font-bold text-slate-700 mt-0.5">{kelas.totalPertemuan}</p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5 text-center">
                    <Users className="w-3.5 h-3.5 text-slate-400 mx-auto mb-1" />
                    <p className="text-[9px] text-slate-400 uppercase font-bold">Siswa</p>
                    <p className="text-sm font-bold text-slate-700 mt-0.5">{kelas.totalSiswa}</p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5 text-center">
                    <GraduationCap className="w-3.5 h-3.5 text-slate-400 mx-auto mb-1" />
                    <p className="text-[9px] text-slate-400 uppercase font-bold">Kelas</p>
                    <p className="text-sm font-bold text-slate-700 mt-0.5">{kelas.kelas}</p>
                  </div>
                </div>
                <div className="flex gap-2 mt-auto">
                  <button onClick={() => handleDetail(kelas)} className="flex-1 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors">
                    <Info className="w-3.5 h-3.5" /> Detail
                  </button>
                  <button onClick={() => handleAbsen(kelas)} className="flex-1 py-2.5 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-lg shadow-[#6C63FF]/20">
                    <UserCheck className="w-3.5 h-3.5" /> Absen
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // ============================================================
  // VIEW: ABSEN PERTEMUAN
  // ============================================================
  const AbsenPertemuanView = () => {
    if (!selectedKelas) return null;
    if (!detailReady(selectedKelas.id)) {
      return detailLoading
        ? <ApiState loading />
        : <ApiState error={{ message: 'Data kelas belum termuat.' }} reload={() => loadDetail(selectedKelas.id)} />;
    }
    const pertemuanList = getPertemuanList(selectedKelas.id);
    return (
      <div className="space-y-5">
        <button onClick={() => setViewMode('list')} className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#6C63FF] transition-colors">
          <ArrowLeft className="w-4 h-4" /> Kembali
        </button>
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <h1 className="text-lg font-bold text-slate-800">Absen Siswa - {selectedKelas.nama}</h1>
          <p className="text-sm text-slate-500 mt-1">Pilih pertemuan untuk melakukan absensi siswa</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-4 h-4 text-[#6C63FF]" />
            <p className="text-sm font-bold text-slate-800">Pilih Pertemuan</p>
          </div>
          <div className="border border-slate-200 rounded-2xl overflow-hidden">
            {pertemuanList.map((p, idx) => (
              <button key={p.id} onClick={() => handlePilihPertemuanAbsen(p)} className={`w-full flex items-center justify-between gap-4 px-5 py-4 text-left transition-colors ${idx !== pertemuanList.length - 1 ? 'border-b border-slate-100' : ''} hover:bg-[#6C63FF]/5`}>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-800 text-sm">Pertemuan {p.nomor}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{p.tanggal}</p>
                </div>
                <span className={`text-[10px] font-bold px-3 py-1.5 rounded-md flex-shrink-0 ${p.status === 'sudah' ? 'bg-emerald-500 text-white' : 'bg-orange-500 text-white'}`}>
                  {p.status === 'sudah' ? 'SUDAH DIABSEN' : 'BELUM DIABSEN'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // VIEW: ABSEN SISWA
  // ============================================================
  const AbsenSiswaView = () => {
    if (!selectedPertemuan || !selectedKelas) return null;
    if (!detailReady(selectedKelas.id)) {
      return detailLoading
        ? <ApiState loading />
        : <ApiState error={{ message: 'Data kelas belum termuat.' }} reload={() => loadDetail(selectedKelas.id)} />;
    }
    const siswaList = getSiswaList(selectedKelas.id);
    const absensiSaatIni = absensiData[selectedPertemuan.id] || {};
    const hadirCount = Object.values(absensiSaatIni).filter(v => v === 'hadir').length;
    const statusOpts = [
      { id: 'hadir', label: 'Hadir', color: 'bg-emerald-500', light: 'bg-emerald-50', text: 'text-emerald-700' },
      { id: 'izin', label: 'Izin', color: 'bg-yellow-500', light: 'bg-yellow-50', text: 'text-yellow-700' },
      { id: 'sakit', label: 'Sakit', color: 'bg-blue-500', light: 'bg-blue-50', text: 'text-blue-700' },
      { id: 'alpha', label: 'Alpha', color: 'bg-red-500', light: 'bg-red-50', text: 'text-red-700' },
    ];
    return (
      <div className="space-y-5">
        <button onClick={() => setViewMode('absen-pertemuan')} className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#6C63FF] transition-colors">
          <ArrowLeft className="w-4 h-4" /> Kembali
        </button>
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <h1 className="text-lg font-bold text-slate-800">Absen Siswa</h1>
          <p className="text-sm text-slate-500 mt-1">{selectedKelas.nama} - Pertemuan {selectedPertemuan.nomor} ({selectedPertemuan.tanggal})</p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-slate-100">
            <p className="text-[10px] text-slate-400 uppercase font-bold">Total Siswa</p>
            <p className="text-xl font-bold text-slate-800 mt-1">{siswaList.length}</p>
          </div>
          <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100">
            <p className="text-[10px] text-emerald-600 uppercase font-bold">Hadir</p>
            <p className="text-xl font-bold text-emerald-700 mt-1">{hadirCount}</p>
          </div>
          <div className="bg-yellow-50 rounded-2xl p-4 border border-yellow-100">
            <p className="text-[10px] text-yellow-600 uppercase font-bold">Izin</p>
            <p className="text-xl font-bold text-yellow-700 mt-1">{Object.values(absensiSaatIni).filter(v => v === 'izin').length}</p>
          </div>
          <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100">
            <p className="text-[10px] text-blue-600 uppercase font-bold">Sakit</p>
            <p className="text-xl font-bold text-blue-700 mt-1">{Object.values(absensiSaatIni).filter(v => v === 'sakit').length}</p>
          </div>
          <div className="bg-red-50 rounded-2xl p-4 border border-red-100">
            <p className="text-[10px] text-red-600 uppercase font-bold">Alpha</p>
            <p className="text-xl font-bold text-red-700 mt-1">{Object.values(absensiSaatIni).filter(v => v === 'alpha').length}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600 mr-2">Tandai Semua:</span>
          {statusOpts.map(opt => (
            <button key={opt.id} onClick={() => { const newData = { ...absensiSaatIni }; siswaList.forEach(s => newData[s.id] = opt.id); setAbsensiData({ ...absensiData, [selectedPertemuan.id]: newData }); }} className={`px-3 py-1.5 rounded-lg ${opt.light} ${opt.text} text-xs font-bold hover:opacity-80 transition-opacity`}>
              {opt.label}
            </button>
          ))}
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="font-bold text-slate-800">Daftar Siswa</h3>
          </div>
          <div className="divide-y divide-slate-50">
            {siswaList.map((s, idx) => (
              <div key={s.id} className="px-5 py-3 flex items-center gap-4 hover:bg-slate-50/50">
                <span className="text-xs text-slate-400 w-6 flex-shrink-0">{idx + 1}</span>
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-xs flex-shrink-0">{s.avatar}</div>
                <p className="flex-1 text-xs font-semibold text-slate-800 truncate">{s.nama}</p>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {statusOpts.map(opt => {
                    const isActive = absensiSaatIni[s.id] === opt.id;
                    return (
                      <button key={opt.id} onClick={() => handleSetAbsen(s.id, opt.id)} className={`w-9 h-9 rounded-lg text-[11px] font-bold transition-all ${isActive ? `${opt.color} text-white shadow-md scale-105` : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>
                        {opt.label[0]}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
            <button onClick={() => setViewMode('absen-pertemuan')} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">Batal</button>
            <button onClick={handleSimpanAbsen} disabled={saving} className="disabled:opacity-50 px-5 py-2 rounded-xl text-sm font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 shadow-lg">
              <Save className="w-4 h-4" /> Simpan Absensi
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // VIEW: DETAIL (6 Tabs)
  // ============================================================
  const DetailView = () => {
    if (!selectedKelas) return null;
    if (!detailReady(selectedKelas.id)) {
      return detailLoading
        ? <ApiState loading />
        : <ApiState error={{ message: 'Data kelas belum termuat.' }} reload={() => loadDetail(selectedKelas.id)} />;
    }
    const pertemuanList = getPertemuanList(selectedKelas.id);
    const siswaList = getSiswaList(selectedKelas.id);

    const tabs = [
      { id: 'overview', label: 'Overview', icon: Info },
      { id: 'rincian', label: 'Rincian Pertemuan', icon: ClipboardList },
      { id: 'meetings', label: 'Meetings', icon: Calendar },
      { id: 'silabus', label: 'Silabus', icon: FileText },
      { id: 'assignment', label: 'Assignment', icon: ClipboardList },
      { id: 'scores', label: 'Scores', icon: TrendingUp },
      { id: 'peserta', label: 'Peserta', icon: Users2 },
    ];

    return (
      <div className="space-y-5">
        <button onClick={() => setViewMode('list')} className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#6C63FF] transition-colors">
          <ArrowLeft className="w-4 h-4" /> Kembali
        </button>
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <h1 className="text-lg font-bold text-slate-800">{selectedKelas.nama}</h1>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-1.5 flex gap-1 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${isActive ? 'bg-[#6C63FF] text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}>
                <Icon className="w-3.5 h-3.5" /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="bg-white rounded-3xl border border-slate-100 p-6">
            <h3 className="font-bold text-slate-800 mb-5">Deskripsi Kursus</h3>
            <div className="space-y-5">
              {[
                { label: 'Semester', value: 'Ganjil 2026/2027' },
                { label: 'Jumlah Pertemuan', value: `${selectedKelas.totalPertemuan} pertemuan` },
                { label: 'Jumlah Materi', value: `${selectedKelas.totalMateri} materi` },
                { label: 'Mentor Utama', value: selectedKelas.mentorUtama },
                { label: 'Mentor Cadangan 1', value: selectedKelas.mentorCadangan1 },
                { label: 'Mentor Cadangan 2', value: selectedKelas.mentorCadangan2 },
                { label: 'Jenjang', value: selectedKelas.jenjang },
                { label: 'Kelas', value: selectedKelas.kelas },
              ].map((item, i) => (
                <div key={i} className="flex flex-col md:flex-row gap-2 pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide md:w-52">{item.label}</p>
                  <p className="text-sm font-semibold text-slate-800">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RINCIAN PERTEMUAN: diisi admin, baca saja */}
        {activeTab === 'rincian' && <RincianPertemuan path={`/mentor/kelas/${selectedKelas.id}/pertemuan`} showOwn />}

        {/* MEETINGS */}
        {activeTab === 'meetings' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-100 p-5">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-2">Pilih Pertemuan:</p>
              <div className="relative">
                <select value={selectedPertemuanDetail?.id || ''} onChange={(e) => { const id = parseInt(e.target.value); const p = pertemuanList.find(x => x.id === id); if (p) handlePilihPertemuanDetail(p); }} className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] outline-none cursor-pointer">
                  <option value="" disabled>-- Pilih Pertemuan --</option>
                  {pertemuanList.map(p => (<option key={p.id} value={p.id}>Pertemuan Ke-{p.nomor} - {p.judul}</option>))}
                </select>
                <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {selectedPertemuanDetail ? (
              <>
                <div className="relative overflow-hidden bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-2xl p-6">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20"></div>
                  <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap">
                    <div>
                      <h2 className="text-xl md:text-2xl font-bold text-white">Pertemuan Ke-{selectedPertemuanDetail.nomor}</h2>
                      <p className="text-white/85 text-sm mt-1">{selectedPertemuanDetail.judul}</p>
                    </div>
                    <p className="text-white text-sm font-semibold flex items-center gap-2">
                      <Calendar className="w-4 h-4" /> {selectedPertemuanDetail.tanggal}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-100 rounded-2xl p-1.5 grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'rangkuman', label: 'Rangkuman Materi', icon: FileText },
                    { id: 'video', label: 'Video Materi', icon: Play },
                    { id: 'emodul', label: 'E-Modul', icon: FileCheck2 },
                  ].map(t => {
                    const Icon = t.icon;
                    const isActive = meetingTab === t.id;
                    return (
                      <button key={t.id} onClick={() => setMeetingTab(t.id)} className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${isActive ? 'bg-white text-[#6C63FF] shadow-md border-b-2 border-[#6C63FF]' : 'text-slate-500 hover:text-slate-700'}`}>
                        <Icon className="w-3.5 h-3.5" /> {t.label}
                      </button>
                    );
                  })}
                </div>

                {/* RANGKUMAN */}
                {meetingTab === 'rangkuman' && (
                  <div className="bg-white rounded-2xl border border-slate-100 p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <FileText className="w-5 h-5 text-[#6C63FF]" />
                      <h3 className="font-bold text-slate-800">Rangkuman Materi</h3>
                      <InfoTooltip id="rangkuman-info" text="Tulis rangkuman materi yang disampaikan pada pertemuan ini." />
                    </div>
                    <textarea value={materiForm.rangkuman} onChange={(e) => setMateriForm({ ...materiForm, rangkuman: e.target.value })} rows="8" placeholder="Tulis rangkuman materi yang disampaikan pada pertemuan ini..." className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] outline-none resize-none" />
                    <div className="flex items-center justify-between mt-3">
                      <p className="text-[11px] text-slate-400"><span className="font-bold text-slate-500">{materiForm.rangkuman.length}</span> karakter</p>
                      <button onClick={handleSimpanMateri} disabled={saving} className="disabled:opacity-50 px-5 py-2 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center gap-1.5 shadow-lg">
                        <Save className="w-3.5 h-3.5" /> Simpan Rangkuman
                      </button>
                    </div>
                  </div>
                )}

                {/* VIDEO */}
                {meetingTab === 'video' && (
                  <div className="bg-white rounded-2xl border border-slate-100 p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Play className="w-5 h-5 text-[#6C63FF]" />
                      <h3 className="font-bold text-slate-800">Video Materi</h3>
                      <InfoTooltip id="video-info" text="Upload video sendiri atau masukkan link YouTube/Drive." />
                    </div>
                    <div className="mb-5">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-2">Upload Video Sendiri</p>
                      {materiForm.videoFileName ? (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center flex-shrink-0">
                            <Film className="w-6 h-6 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-emerald-800 truncate">{materiForm.videoFileName}</p>
                            <p className="text-[11px] text-emerald-600 mt-0.5">Video berhasil diupload</p>
                          </div>
                          <button onClick={handleHapusVideo} className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="block border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:border-[#6C63FF]/50 hover:bg-[#6C63FF]/5 transition-all cursor-pointer">
                          <input ref={videoFileRef} type="file" accept="video/*" onChange={handleVideoFileChange} className="hidden" />
                          <div className="w-14 h-14 rounded-full bg-[#6C63FF]/10 flex items-center justify-center mx-auto mb-3">
                            <Upload className="w-7 h-7 text-[#6C63FF]" />
                          </div>
                          <p className="text-sm font-bold text-slate-700">Klik untuk upload video</p>
                          <p className="text-[11px] text-slate-400 mt-1">Format: MP4, AVI, MOV (maks. 100MB)</p>
                        </label>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mb-5">
                      <div className="flex-1 h-px bg-slate-200"></div>
                      <span className="text-[11px] font-bold text-slate-400">ATAU</span>
                      <div className="flex-1 h-px bg-slate-200"></div>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-2">Link Video (YouTube/Drive)</p>
                      <div className="relative">
                        <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input type="url" readOnly value={materiForm.videoUrl} placeholder="Belum ada video untuk pertemuan ini" className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm font-medium placeholder:text-slate-400 outline-none" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3 mt-4">
                      <p className="text-[11px] text-slate-400">{LESSON_READONLY}</p>
                      {materiForm.videoUrl && (
                        <a href={materiForm.videoUrl} target="_blank" rel="noopener noreferrer" className="px-5 py-2 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center gap-1.5 shadow-lg">
                          <Play className="w-3.5 h-3.5" /> Buka Video
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* E-MODUL — MULTIPLE FILES */}
                {meetingTab === 'emodul' && (
                  <div className="bg-white rounded-2xl border border-slate-100 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <FileCheck2 className="w-5 h-5 text-[#6C63FF]" />
                        <h3 className="font-bold text-slate-800">E-Modul</h3>
                        <InfoTooltip id="emodul-info" text="Upload file e-modul (PDF, PPT, DOC) untuk siswa. Bisa upload multiple file." />
                      </div>
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-indigo-50 text-[#6C63FF]">
                        {eModulFiles.length} FILE
                      </span>
                    </div>

                    {/* List Files */}
                    {eModulFiles.length > 0 && (
                      <div className="space-y-2 mb-4">
                        {eModulFiles.map((file) => {
                          const cfg = getFileIconConfig(file.type);
                          const Icon = cfg.icon;
                          return (
                            <div key={file.id} className="bg-indigo-50 border border-indigo-200 rounded-xl p-3.5 flex items-center gap-3 hover:bg-indigo-100 transition-colors">
                              <div className={`w-11 h-11 rounded-xl ${cfg.bg} flex items-center justify-center flex-shrink-0 shadow-sm`}>
                                <Icon className="w-5 h-5 text-white" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-indigo-900 truncate">{file.name}</p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white text-[#6C63FF] uppercase">
                                    {file.type}
                                  </span>
                                  <span className="text-[11px] text-indigo-600">{file.size}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <a href={file.url} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg text-[#6C63FF] hover:bg-white transition-colors" title="Preview">
                                  <Eye className="w-4 h-4" />
                                </a>
                                <a href={file.url} download className="p-2 rounded-lg text-slate-500 hover:bg-white transition-colors" title="Download">
                                  <Download className="w-4 h-4" />
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Upload Area */}
                    <label className="block border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:border-[#6C63FF]/50 hover:bg-[#6C63FF]/5 transition-all cursor-pointer">
                      <input ref={eModulFileRef} type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx" onChange={handleEModulFileChange} multiple className="hidden" />
                      <div className="w-14 h-14 rounded-full bg-[#6C63FF]/10 flex items-center justify-center mx-auto mb-3">
                        <Upload className="w-7 h-7 text-[#6C63FF]" />
                      </div>
                      <p className="text-sm font-bold text-slate-700">Klik untuk upload e-modul</p>
                      <p className="text-[11px] text-slate-400 mt-1">PDF, PPT, DOC, Excel (bisa pilih beberapa file sekaligus)</p>
                    </label>

                    <div className="flex items-center justify-end mt-4">
                      <button onClick={handleHapusEModul} className="px-5 py-2 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center gap-1.5 shadow-lg">
                        <Info className="w-3.5 h-3.5" /> Tentang E-Modul
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center">
                <div className="w-20 h-20 rounded-3xl bg-slate-50 flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-10 h-10 text-slate-300" />
                </div>
                <h3 className="text-base font-bold text-slate-700 mb-1">Pilih Pertemuan Dulu</h3>
                <p className="text-sm text-slate-400">Silakan pilih pertemuan di dropdown atas untuk mulai mengelola materi.</p>
              </div>
            )}
          </div>
        )}

        {/* SILABUS */}
        {activeTab === 'silabus' && (
          <div className="bg-white rounded-3xl border border-slate-100 p-6">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#6C63FF]" />
                <h3 className="font-bold text-slate-800">Silabus</h3>
              </div>
              <button onClick={() => setToast({ type: 'success', message: 'Silabus diunduh' })} className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> Buka di Tab Baru
              </button>
            </div>
            <div className="bg-slate-100 rounded-2xl h-96 flex flex-col items-center justify-center text-center p-8">
              <FileText className="w-16 h-16 text-[#6C63FF] mb-4" />
              <p className="text-sm font-bold text-slate-700 mb-1">Preview Silabus</p>
              <p className="text-xs text-slate-500 mb-4">Silabus dan Rencana Pelaksanaan Pembelajaran SD Fase A</p>
              <p className="text-xs font-bold text-slate-600">Page 1 / 3</p>
            </div>
          </div>
        )}

        {/* ASSIGNMENT — DENGAN MODAL BUAT TUGAS */}
        {activeTab === 'assignment' && (
          <div className="space-y-3">
            {pertemuanList.map((p) => {
              const assignment = assignmentData[p.id];
              return (
                <div key={p.id} className="bg-white rounded-2xl border border-slate-100 p-5">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Pertemuan: {p.judul}</p>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {assignment && (
                        <button onClick={() => handleHapusAssignment(p.id)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors" title="Hapus Tugas">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button onClick={() => handleOpenAssignmentModal(p)} className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${assignment ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-[#6C63FF] hover:bg-[#5a52d5] text-white'}`}>
                        {assignment ? (<><Edit3 className="w-3.5 h-3.5" /> Edit</>) : (<><Plus className="w-3.5 h-3.5" /> Buat Tugas</>)}
                      </button>
                    </div>
                  </div>
                  {assignment ? (
                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <p className="text-sm font-bold text-emerald-800">{assignment.judul}</p>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white text-emerald-700">
                          {assignment.tipe === 'manual' ? 'MANUAL' : 'UPLOAD FILE'}
                        </span>
                      </div>
                      {assignment.deskripsi && (
                        <p className="text-xs text-emerald-700 leading-relaxed mb-2">{assignment.deskripsi}</p>
                      )}
                      <p className="text-[11px] text-emerald-700 flex items-center gap-1.5">
                        <Clock className="w-3 h-3" /> Deadline: {assignment.deadline}
                      </p>
                      {assignment.files && assignment.files.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-emerald-200 space-y-2">
                          {assignment.files.map((f, i) => {
                            const cfg = getFileIconConfig(f.type);
                            const Icon = cfg.icon;
                            return (
                              <div key={i} className="flex items-center gap-2 bg-white rounded-lg p-2">
                                <div className={`w-7 h-7 rounded-lg ${cfg.bg} flex items-center justify-center flex-shrink-0`}>
                                  <Icon className="w-3.5 h-3.5 text-white" />
                                </div>
                                <p className="text-xs font-semibold text-slate-700 flex-1 truncate">{f.name}</p>
                                <span className="text-[10px] text-slate-400">{f.size}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">Belum ada tugas untuk pertemuan ini.</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SCORES */}
        {activeTab === 'scores' && (
          <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#6C63FF]" />
              <h3 className="font-bold text-slate-800">Daftar Pertemuan</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {pertemuanList.map((p) => (
                <div key={p.id} className="p-5 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                  <div className="w-11 h-11 rounded-full bg-[#6C63FF] flex items-center justify-center text-white font-bold flex-shrink-0">{p.nomor}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-800 text-sm">{p.judul}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5"><Calendar className="w-3 h-3" /> {p.tanggal}</p>
                  </div>
                  <button onClick={() => handleBukaNilai(p)} className="px-4 py-2 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center gap-1.5 flex-shrink-0 shadow-lg">
                    <Edit3 className="w-3.5 h-3.5" /> Nilai
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PESERTA */}
        {activeTab === 'peserta' && (
          <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden">
            <div className="bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-white">Daftar Peserta</h3>
                <p className="text-white/85 text-xs mt-0.5">{selectedKelas.nama}</p>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-white/95 text-slate-700">{siswaList.length} PESERTA</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="text-left px-5 py-3 text-[10px] font-bold text-slate-500 uppercase">No</th>
                    <th className="text-left px-5 py-3 text-[10px] font-bold text-slate-500 uppercase">Nama</th>
                    <th className="text-left px-5 py-3 text-[10px] font-bold text-slate-500 uppercase">Email</th>
                    <th className="text-right px-5 py-3 text-[10px] font-bold text-slate-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {siswaList.map((s, idx) => (
                    <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                      <td className="px-5 py-3 text-xs text-slate-500">{idx + 1}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-[10px]">{s.avatar}</div>
                          <span className="text-xs font-semibold text-slate-800">{s.nama}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">{s.email}</td>
                      <td className="px-5 py-3 text-right">
                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-emerald-500 text-white">AKTIF</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ============================================================
  // MODAL: BUAT TUGAS (Assignment)
  // ============================================================
  const AssignmentModal = () => {
    if (!assignmentModalOpen || !assignmentPertemuan) return null;
    const existing = assignmentData[assignmentPertemuan.id];

    return (
      <div className="fixed inset-0 bg-black/60 z-[300] flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setAssignmentModalOpen(false)}>
        <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
          {/* Header */}
          <div className="bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] px-6 py-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20"></div>
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
                  <ClipboardList className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">{existing ? 'Edit Tugas' : 'Buat Tugas Baru'}</h3>
                  <p className="text-xs text-white/85 mt-0.5">Pertemuan {assignmentPertemuan.nomor} • {assignmentPertemuan.judul}</p>
                </div>
              </div>
              <button onClick={() => setAssignmentModalOpen(false)} className="p-2 rounded-lg hover:bg-white/20 text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Info */}
            <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 flex items-start gap-3">
              <Info className="w-5 h-5 text-[#6C63FF] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-800">Pilih metode pemberian tugas</p>
                <p className="text-xs text-slate-600 mt-1">Anda bisa mengetik tugas secara manual ATAU upload file materi sendiri supaya siswa mudah mengerjakan.</p>
              </div>
            </div>

            {/* Tabs: Manual / Upload */}
            <div className="bg-slate-100 rounded-2xl p-1.5 grid grid-cols-2 gap-1.5">
              <button onClick={() => setAssignmentTab('manual')} className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${assignmentTab === 'manual' ? 'bg-white text-[#6C63FF] shadow-md' : 'text-slate-500 hover:text-slate-700'}`}>
                <Type className="w-3.5 h-3.5" /> Ketik Manual
              </button>
              <button onClick={() => setAssignmentTab('upload')} className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${assignmentTab === 'upload' ? 'bg-white text-[#6C63FF] shadow-md' : 'text-slate-500 hover:text-slate-700'}`}>
                <FileUp className="w-3.5 h-3.5" /> Upload File Materi
              </button>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
                  Judul Tugas <span className="text-red-500">*</span>
                </label>
                <input type="text" value={assignmentForm.judul} onChange={(e) => setAssignmentForm({ ...assignmentForm, judul: e.target.value })} placeholder="Contoh: Latihan Membuat Animasi Scratch" className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] outline-none" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
                  {assignmentTab === 'manual' ? 'Deskripsi / Instruksi Tugas' : 'Deskripsi Singkat'}
                </label>
                <textarea value={assignmentForm.deskripsi} onChange={(e) => setAssignmentForm({ ...assignmentForm, deskripsi: e.target.value })} rows="5" placeholder={assignmentTab === 'manual' ? 'Tulis instruksi lengkap tugas untuk siswa...' : 'Jelaskan secara singkat tugas ini...'} className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] outline-none resize-none" />
                <p className="text-[10px] text-slate-400 mt-1.5">{assignmentForm.deskripsi.length} karakter</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">Deadline</label>
                <input type="date" value={assignmentForm.deadline} onChange={(e) => setAssignmentForm({ ...assignmentForm, deadline: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] outline-none" />
              </div>

              {/* Upload Section (hanya muncul di tab upload) */}
              {assignmentTab === 'upload' && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">File Materi Tugas</label>
                  {assignmentForm.fileName ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-emerald-800 truncate">{assignmentForm.fileName}</p>
                        <p className="text-[11px] text-emerald-600 mt-0.5">{assignmentForm.fileSize} • {assignmentForm.fileType.toUpperCase()}</p>
                      </div>
                      <button onClick={() => { setAssignmentForm({ ...assignmentForm, fileName: '', fileSize: '', fileType: '' }); setAssignmentFile(null); if (assignmentFileRef.current) assignmentFileRef.current.value = ''; }} className="p-2 rounded-lg text-red-500 hover:bg-red-50">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="block border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:border-[#6C63FF]/50 hover:bg-[#6C63FF]/5 transition-all cursor-pointer">
                      <input ref={assignmentFileRef} type="file" accept=".pdf,.docx,.zip" onChange={handleAssignmentFileChange} className="hidden" />
                      <div className="w-14 h-14 rounded-full bg-[#6C63FF]/10 flex items-center justify-center mx-auto mb-3">
                        <Upload className="w-7 h-7 text-[#6C63FF]" />
                      </div>
                      <p className="text-sm font-bold text-slate-700">Klik untuk upload file</p>
                      <p className="text-[11px] text-slate-400 mt-1">PDF, DOC, PPT, ZIP, gambar (maks. 20MB)</p>
                    </label>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
            <button onClick={() => setAssignmentModalOpen(false)} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Batal</button>
            <button onClick={handleSimpanAssignment} disabled={saving} className="disabled:opacity-50 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 shadow-lg shadow-[#6C63FF]/25">
              <Send className="w-4 h-4" /> {existing ? 'Simpan Perubahan' : 'Buat Tugas'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // VIEW: NILAI
  // ============================================================
  const NilaiView = () => {
    if (!selectedPertemuan || !selectedKelas) return null;
    if (!detailReady(selectedKelas.id)) {
      return detailLoading
        ? <ApiState loading />
        : <ApiState error={{ message: 'Data kelas belum termuat.' }} reload={() => loadDetail(selectedKelas.id)} />;
    }
    const siswaList = getSiswaList(selectedKelas.id);
    return (
      <div className="space-y-5">
        <button onClick={() => setViewMode('detail')} className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#6C63FF] transition-colors">
          <ArrowLeft className="w-4 h-4" /> Kembali
        </button>
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <h1 className="text-lg font-bold text-slate-800">Input Nilai</h1>
          <p className="text-sm text-slate-500 mt-1">Kelas: {selectedKelas.nama}</p>
          <p className="text-sm text-slate-500">Pertemuan ke-{selectedPertemuan.nomor} — {selectedPertemuan.judul}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="text-left px-5 py-3 text-[10px] font-bold text-slate-500 uppercase">Nama Peserta</th>
                  <th className="text-center px-3 py-3 text-[10px] font-bold text-slate-500 uppercase w-32">Creativity</th>
                  <th className="text-center px-3 py-3 text-[10px] font-bold text-slate-500 uppercase w-32">Design</th>
                  <th className="text-center px-3 py-3 text-[10px] font-bold text-slate-500 uppercase w-32">Programming</th>
                  <th className="text-center px-3 py-3 text-[10px] font-bold text-slate-500 uppercase w-24">Rata-rata</th>
                </tr>
              </thead>
              <tbody>
                {siswaList.map((s) => {
                  const row = nilaiForm[s.id] || { creativity: '', design: '', programming: '' };
                  const nums = [row.creativity, row.design, row.programming].map(v => parseFloat(v) || 0);
                  const avg = (nums.reduce((a, b) => a + b, 0) / 3).toFixed(2);
                  return (
                    <tr key={s.id} className="border-b border-slate-50">
                      <td className="px-5 py-3 text-xs font-semibold text-slate-800">{s.nama}</td>
                      {['creativity', 'design', 'programming'].map(field => (
                        <td key={field} className="px-3 py-3 text-center">
                          <input type="number" min="0" max="100" value={row[field]} onChange={(e) => handleSetNilai(s.id, field, e.target.value)} placeholder="0-100" className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-center text-slate-800 focus:border-[#6C63FF] outline-none" />
                        </td>
                      ))}
                      <td className="px-3 py-3 text-center">
                        <span className={`text-xs font-bold ${avg > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>{avg}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
            <button onClick={() => setViewMode('detail')} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Batal</button>
            <button onClick={handleSimpanNilai} disabled={saving} className="disabled:opacity-50 px-5 py-2 rounded-xl text-sm font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 shadow-lg">
              <Save className="w-4 h-4" /> Simpan Nilai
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
      {viewMode === 'absen-pertemuan' && AbsenPertemuanView()}
      {viewMode === 'absen-siswa' && AbsenSiswaView()}
      {viewMode === 'detail' && DetailView()}
      {viewMode === 'nilai' && NilaiView()}
      {AssignmentModal()}
      <Toast />
    </>
  );
}

// INI TAMPILAN DARI KURSUS SAYA UNTUK DAHBOARD GURU!!!!!! DITUKER

// Loads /mentor/kelas (Laravel API) and hands it to the page as `apiData`.
export default function KursusSaya(props) {
  const { data, loading, error, reload } = useApi('/mentor/kelas');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <KursusSayaView {...props} apiData={data} reload={reload} />;
}
