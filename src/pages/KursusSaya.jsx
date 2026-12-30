import React, { useState, useEffect } from 'react';
import {
  BookOpen, Calendar, Users, TrendingUp, CheckCircle2, AlertCircle, Search, ChevronDown, Eye, Info, Download,
  FileText, Edit3, UserCheck, GraduationCap, ClipboardList, Save, Users2, Play, Plus, FileCheck2,
} from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';
import InfoTooltip from '../components/InfoTooltip';
import { downloadCsv } from '../lib/csv';
import { takeFocusTarget } from '../lib/ui';
import KelolaMateri from '../components/guru/KelolaMateri';
import KelolaTugas from '../components/guru/KelolaTugas';
import TambahKelasModal from '../components/guru/TambahKelasModal';
import BackButton from '../components/BackButton';
import Halaman from '../components/Halaman';
import RincianPertemuan from '../components/RincianPertemuan';

// Turns GET /mentor/kelas/{id} into the page's per-meeting state maps
function fromDetail(d) {
  const nilai = {};
  Object.entries(d.nilai || {}).forEach(([mid, rows]) => {
    nilai[mid] = {};
    Object.entries(rows).forEach(([uid, s]) => {
      nilai[mid][uid] = { creativity: s.creativity, design: s.design, programming: s.program, feedback: s.feedback || '' };
    });
  });
  const materi = {};
  (d.pertemuan || []).forEach((p) => {
    materi[p.id] = {
      rangkuman: p.catatan?.materi || '',
    };
  });
  return { absensi: d.absensi || {}, nilai, materi };
}

const NILAI_KOSONG = { creativity: '', design: '', programming: '', feedback: '' };

function KursusSayaView({ apiData, reload }) {
  // GET /mentor/kelas/{id} per opened class: { [kelasId]: detail }
  const [details, setDetails] = useState({});
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tambahKelas, setTambahKelas] = useState(false);
  const [viewMode, setViewMode] = useState('list');
  const [activeTab, setActiveTab] = useState('overview');
  const [meetingTab, setMeetingTab] = useState('rangkuman');
  const [selectedKelas, setSelectedKelas] = useState(null);
  const [selectedPertemuan, setSelectedPertemuan] = useState(null);
  const [selectedPertemuanDetail, setSelectedPertemuanDetail] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('semua');
  const [chartAnimated, setChartAnimated] = useState(false);
  const [toast, setToast] = useState(null);

  // Absensi state
  const [absensiData, setAbsensiData] = useState({});
  // Nilai state
  const [nilaiData, setNilaiData] = useState({});
  const [nilaiForm, setNilaiForm] = useState({});
  // Materi state per pertemuan
  const [materiData, setMateriData] = useState({});
  const [materiForm, setMateriForm] = useState({ rangkuman: '' });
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
      });
    }
  }, [selectedPertemuanDetail]);

  // ============================================================
  // HANDLERS
  // ============================================================
  const handleAbsen = (kelas) => { setSelectedKelas(kelas); setViewMode('absen-pertemuan'); loadDetail(kelas.id); };
  const handleDetail = (kelas) => { setSelectedKelas(kelas); setActiveTab('overview'); setSelectedPertemuanDetail(null); setViewMode('detail'); loadDetail(kelas.id); };

  // Opened from the dashboard ("Kelola Kursus") or the topbar search: go straight to that class.
  useEffect(() => {
    const target = takeFocusTarget(['course']);
    const kelas = target && kelasList.find((k) => k.id === Number(target.id));
    if (kelas) handleDetail(kelas);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  // Rangkuman is saved as the meeting's mentor note (mentor_notes.materi), the same field
  // shown in "Catatan". Video and e-modul are lessons: see KelolaMateri.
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

  const handleBukaNilai = (pertemuan) => { setSelectedPertemuan(pertemuan); setNilaiForm({ ...(nilaiData[pertemuan.id] || {}) }); setViewMode('nilai'); };
  const handleSetNilai = (siswaId, field, value) => {
    const current = nilaiForm[siswaId] || NILAI_KOSONG;
    setNilaiForm({ ...nilaiForm, [siswaId]: { ...current, [field]: value } });
  };
  // POST /mentor/kelas/{course}/nilai — a row is sent when its three scores are filled; a half-filled row is reported, never dropped
  const handleSimpanNilai = async () => {
    const filled = (v) => v !== '' && v !== null && v !== undefined;
    const scores = {};
    const kurang = [];
    Object.entries(nilaiForm).forEach(([uid, n]) => {
      if (filled(n.creativity) && filled(n.design) && filled(n.programming)) {
        scores[uid] = { creativity: Number(n.creativity), design: Number(n.design), program: Number(n.programming), feedback: (n.feedback || '').trim() || null };
      } else if (filled(n.creativity) || filled(n.design) || filled(n.programming) || (n.feedback || '').trim()) {
        kurang.push(getSiswaList(selectedKelas.id).find((s) => String(s.id) === uid)?.nama || 'siswa');
      }
    });
    if (kurang.length) {
      setToast({ type: 'error', message: `Lengkapi ketiga nilai untuk ${kurang.slice(0, 3).join(', ')}${kurang.length > 3 ? ` dan ${kurang.length - 3} lainnya` : ''}.` });
      return;
    }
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

  const eksporSilabus = () => {
    downloadCsv(`silabus-${selectedKelas.nama}.csv`, [
      ['Pertemuan', 'Judul', 'Tanggal', 'Waktu'],
      ...getPertemuanList(selectedKelas.id).map((p) => [p.nomor, p.judul, p.tanggal, p.waktu]),
    ]);
    setToast({ type: 'success', message: 'Silabus diunduh.' });
  };

  const notify = (type, message) => setToast({ type, message });

  // ============================================================
  // KOMPONEN
  // ============================================================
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
      const matchSearch = searchTerm === '' || String(k.nama ?? '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = filterStatus === 'semua' || String(k.status ?? '').toLowerCase() === filterStatus;
      return matchSearch && matchStatus;
    });

    return (
      <div className="space-y-5">
        <div className="relative overflow-hidden bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-3xl p-6 md:p-8 shadow-xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
          <div className="relative z-10 flex flex-wrap items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-white">Daftar Kursus Anda</h1>
              <p className="text-white/85 text-sm mt-1">Kelola dan akses detail setiap kelas yang Anda ajar.</p>
            </div>
            <button type="button" onClick={() => setTambahKelas(true)} className="sm:ml-auto flex items-center gap-2 bg-white text-[#6C63FF] px-5 py-3 rounded-xl font-bold text-sm shadow-lg hover:bg-slate-50 transition-colors">
              <Plus className="w-4 h-4" /> Tambah Kelas
            </button>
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
                {[...new Set(kelasList.map((k) => k.status))].map((st) => <option key={st} value={st.toLowerCase()}>{st.charAt(0) + st.slice(1).toLowerCase()}</option>)}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.length === 0 && <p className="col-span-full text-center text-sm text-slate-500 py-12">Tidak ada kelas yang cocok.</p>}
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
                  <button type="button" onClick={() => handleDetail(kelas)} className="flex-1 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors">
                    <Info className="w-3.5 h-3.5" /> Detail
                  </button>
                  <button type="button" onClick={() => handleAbsen(kelas)} className="flex-1 py-2.5 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-lg shadow-[#6C63FF]/20">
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
        <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-3">
          <BackButton onClick={() => setViewMode('list')} />
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-800">Absen Siswa - {selectedKelas.nama}</h1>
            <p className="text-sm text-slate-500 mt-1">Pilih pertemuan untuk melakukan absensi siswa</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-4 h-4 text-[#6C63FF]" />
            <p className="text-sm font-bold text-slate-800">Pilih Pertemuan</p>
          </div>
          <Halaman rows={pertemuanList}>{(tampil) => (
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              {tampil.map((p, idx) => (
                <button type="button" key={p.id} onClick={() => handlePilihPertemuanAbsen(p)} className={`w-full flex items-center justify-between gap-4 px-5 py-4 text-left transition-colors ${idx !== tampil.length - 1 ? 'border-b border-slate-100' : ''} hover:bg-[#6C63FF]/5`}>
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
          )}</Halaman>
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
    const belumDitandai = siswaList.filter((s) => !absensiSaatIni[s.id]).length;
    const hadirCount = Object.values(absensiSaatIni).filter(v => v === 'hadir').length;
    const statusOpts = [
      { id: 'hadir', label: 'Hadir', color: 'bg-emerald-500', light: 'bg-emerald-50', text: 'text-emerald-700' },
      { id: 'izin', label: 'Izin', color: 'bg-yellow-500', light: 'bg-yellow-50', text: 'text-yellow-700' },
      { id: 'sakit', label: 'Sakit', color: 'bg-blue-500', light: 'bg-blue-50', text: 'text-blue-700' },
      { id: 'alpha', label: 'Alpha', color: 'bg-red-500', light: 'bg-red-50', text: 'text-red-700' },
    ];
    return (
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-3">
          <BackButton onClick={() => setViewMode('absen-pertemuan')} />
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-800">Absen Siswa</h1>
            <p className="text-sm text-slate-500 mt-1">{selectedKelas.nama} - Pertemuan {selectedPertemuan.nomor} ({selectedPertemuan.tanggal})</p>
          </div>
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
            <button type="button" key={opt.id} onClick={() => { const newData = { ...absensiSaatIni }; siswaList.forEach(s => newData[s.id] = opt.id); setAbsensiData({ ...absensiData, [selectedPertemuan.id]: newData }); }} className={`px-3 py-1.5 rounded-lg ${opt.light} ${opt.text} text-xs font-bold hover:opacity-80 transition-opacity`}>
              {opt.label}
            </button>
          ))}
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="font-bold text-slate-800">Daftar Siswa</h3>
            {belumDitandai > 0 && <p className="text-xs text-orange-600 mt-0.5">{belumDitandai} siswa belum ditandai</p>}
          </div>
          <Halaman rows={siswaList} awal={selectedPertemuan?.id}>{(tampil, mulai) => (
            <div className="divide-y divide-slate-50">
              {tampil.map((s, idx) => (
                <div key={s.id} className="px-5 py-3 flex items-center gap-4 hover:bg-slate-50/50">
                  <span className="text-xs text-slate-400 w-6 flex-shrink-0">{mulai + idx + 1}</span>
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-xs flex-shrink-0">{s.avatar}</div>
                  <p className="flex-1 text-xs font-semibold text-slate-800 truncate">{s.nama}</p>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {statusOpts.map(opt => {
                      const isActive = absensiSaatIni[s.id] === opt.id;
                      return (
                        <button type="button" key={opt.id} onClick={() => handleSetAbsen(s.id, opt.id)} className={`w-9 h-9 rounded-lg text-[11px] font-bold transition-all ${isActive ? `${opt.color} text-white shadow-md scale-105` : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>
                          {opt.label[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}</Halaman>
          <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setViewMode('absen-pertemuan')} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">Batal</button>
            <button type="button" onClick={handleSimpanAbsen} disabled={saving} className="disabled:opacity-50 px-5 py-2 rounded-xl text-sm font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 shadow-lg">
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
      { id: 'materi', label: 'Materi', icon: BookOpen },
      { id: 'assignment', label: 'Assignment', icon: ClipboardList },
      { id: 'scores', label: 'Scores', icon: TrendingUp },
      { id: 'peserta', label: 'Peserta', icon: Users2 },
    ];

    return (
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-3">
          <BackButton onClick={() => setViewMode('list')} />
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-800">{selectedKelas.nama}</h1>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-1.5 flex gap-1 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button type="button" key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${isActive ? 'bg-[#6C63FF] text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}>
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
                { label: 'Semester', value: selectedKelas.semester || '-' },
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
                      <button type="button" key={t.id} onClick={() => setMeetingTab(t.id)} className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${isActive ? 'bg-white text-[#6C63FF] shadow-md border-b-2 border-[#6C63FF]' : 'text-slate-500 hover:text-slate-700'}`}>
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
                      <InfoTooltip text="Tulis rangkuman materi yang disampaikan pada pertemuan ini." />
                    </div>
                    <textarea value={materiForm.rangkuman} onChange={(e) => setMateriForm({ ...materiForm, rangkuman: e.target.value })} rows="8" placeholder="Tulis rangkuman materi yang disampaikan pada pertemuan ini..." className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] outline-none resize-none" />
                    <div className="flex items-center justify-between mt-3">
                      <p className="text-[11px] text-slate-400"><span className="font-bold text-slate-500">{materiForm.rangkuman.length}</span> karakter</p>
                      <button type="button" onClick={handleSimpanMateri} disabled={saving} className="disabled:opacity-50 px-5 py-2 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center gap-1.5 shadow-lg">
                        <Save className="w-3.5 h-3.5" /> Simpan Rangkuman
                      </button>
                    </div>
                  </div>
                )}

                {/* VIDEO & E-MODUL */}
                {(meetingTab === 'video' || meetingTab === 'emodul') && (
                  <div className="bg-white rounded-2xl border border-slate-100 p-6">
                    <div className="flex items-center gap-2 mb-4">
                      {meetingTab === 'video' ? <Play className="w-5 h-5 text-[#6C63FF]" /> : <FileCheck2 className="w-5 h-5 text-[#6C63FF]" />}
                      <h3 className="font-bold text-slate-800">{meetingTab === 'video' ? 'Video Materi' : 'E-Modul'}</h3>
                      <InfoTooltip text={meetingTab === 'video' ? 'Tautan video (YouTube, Drive) untuk pertemuan ini.' : 'File e-modul untuk siswa. Tekan Unggah Materi untuk menambah file.'} />
                    </div>
                    <KelolaMateri key={`${selectedPertemuanDetail.id}-${meetingTab}`} courseId={selectedKelas.id} meetingId={selectedPertemuanDetail.id} jenis={meetingTab === 'video' ? 'link' : 'file'} notify={notify} />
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
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#6C63FF]" />
                <h3 className="font-bold text-slate-800">Silabus</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedKelas.silabusUrl && (
                  <a href={selectedKelas.silabusUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" /> Buka PDF di Tab Baru
                  </a>
                )}
                <button type="button" onClick={eksporSilabus} disabled={!pertemuanList.length} className="disabled:opacity-50 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5" /> Unduh CSV
                </button>
              </div>
            </div>
            {pertemuanList.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-8">Belum ada pertemuan di kelas ini.</p>
            ) : (
              <ol className="space-y-2">
                {pertemuanList.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                    <span className="w-8 h-8 rounded-lg bg-indigo-100 text-[#5a52d5] flex items-center justify-center font-bold text-xs flex-shrink-0">{p.nomor}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800">{p.judul}</p>
                      <p className="text-[11px] text-slate-500">{p.tanggal}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {/* MATERI KELAS */}
        {activeTab === 'materi' && (
          <div className="bg-white rounded-3xl border border-slate-100 p-6">
            <KelolaMateri courseId={selectedKelas.id} notify={notify} onChanged={reload} />
          </div>
        )}

        {/* ASSIGNMENT */}
        {activeTab === 'assignment' && <KelolaTugas courseId={selectedKelas.id} perPertemuan notify={notify} />}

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
                  <button type="button" onClick={() => handleBukaNilai(p)} className="px-4 py-2 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center gap-1.5 flex-shrink-0 shadow-lg">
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
            <Halaman rows={siswaList}>{(tampil, mulai) => (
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
                    {tampil.map((s, idx) => (
                      <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                        <td className="px-5 py-3 text-xs text-slate-500">{mulai + idx + 1}</td>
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
            )}</Halaman>
          </div>
        )}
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
        <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-3">
          <BackButton onClick={() => setViewMode('detail')} />
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-800">Input Nilai</h1>
            <p className="text-sm text-slate-500 mt-1">Kelas: {selectedKelas.nama}</p>
            <p className="text-sm text-slate-500">Pertemuan ke-{selectedPertemuan.nomor} — {selectedPertemuan.judul}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
          <Halaman rows={siswaList} awal={selectedPertemuan.id}>{(tampil) => (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-5 py-3 text-[10px] font-bold text-slate-500 uppercase">Nama Peserta</th>
                    <th className="text-center px-3 py-3 text-[10px] font-bold text-slate-500 uppercase w-32">Creativity</th>
                    <th className="text-center px-3 py-3 text-[10px] font-bold text-slate-500 uppercase w-32">Design</th>
                    <th className="text-center px-3 py-3 text-[10px] font-bold text-slate-500 uppercase w-32">Programming</th>
                    <th className="text-center px-3 py-3 text-[10px] font-bold text-slate-500 uppercase w-24">Rata-rata</th>
                    <th className="text-left px-3 py-3 text-[10px] font-bold text-slate-500 uppercase">Komentar untuk Murid</th>
                  </tr>
                </thead>
                <tbody>
                  {tampil.map((s) => {
                    const row = nilaiForm[s.id] || NILAI_KOSONG;
                    const nums = [row.creativity, row.design, row.programming].map(v => parseFloat(v) || 0);
                    const avg = (nums.reduce((a, b) => a + b, 0) / 3).toFixed(2);
                    return (
                      <tr key={s.id} className="border-b border-slate-50">
                        <td className="px-5 py-3 text-xs font-semibold text-slate-800">{s.nama}</td>
                        {['creativity', 'design', 'programming'].map(field => (
                          <td key={field} className="px-3 py-3 text-center">
                            <input type="number" min="0" max="100" value={row[field]} onChange={(e) => handleSetNilai(s.id, field, e.target.value)} placeholder="0-100" aria-label={`${field} ${s.nama}`} className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-center text-slate-800 focus:border-[#6C63FF] outline-none" />
                          </td>
                        ))}
                        <td className="px-3 py-3 text-center">
                          <span className={`text-xs font-bold ${avg > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>{avg}</span>
                        </td>
                        <td className="px-3 py-3">
                          <textarea rows={2} maxLength={2000} aria-label={`Komentar untuk ${s.nama}`} value={row.feedback || ''} onChange={(e) => handleSetNilai(s.id, 'feedback', e.target.value)} placeholder="Tulis komentar (opsional)" className="w-full min-w-[220px] px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] outline-none resize-y" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}</Halaman>
          <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setViewMode('detail')} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Batal</button>
            <button type="button" onClick={handleSimpanNilai} disabled={saving} className="disabled:opacity-50 px-5 py-2 rounded-xl text-sm font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 shadow-lg">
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
      {tambahKelas && <TambahKelasModal onClose={() => setTambahKelas(false)} onSaved={reload} notify={notify} />}
      {Toast()}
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
