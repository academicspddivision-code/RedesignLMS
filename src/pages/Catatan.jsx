import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen, Calendar, Users, ClipboardList, CheckCircle2, AlertCircle,
  MessageSquare, Lightbulb, FileText, Folder, Info, X, Save, RotateCcw,
  Send, Eye, Edit3, ChevronRight, ChevronDown, Search, Filter, Plus,
  TrendingUp, Target, Award, Sparkles, Layers, Bookmark, ArrowLeft,
  ArrowRight, Clock, MapPin, GraduationCap, User, Check, Star, List,
  FileCheck2, AlertTriangle, ThumbsUp, Download, Printer, FileDown
} from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';
function CatatanView({ apiData, reload }) {
  const [saving, setSaving] = useState(false);
  // ============================================================
  // STATE
  // ============================================================
  const [activeTab, setActiveTab] = useState('kelas');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'form' | 'detail'
  const [selectedKelas, setSelectedKelas] = useState(null);
  const [selectedCatatan, setSelectedCatatan] = useState(null);
  const [editCatatanId, setEditCatatanId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('semua');
  const [infoTooltip, setInfoTooltip] = useState(null);
  const [chartAnimated, setChartAnimated] = useState(false);
  const [toast, setToast] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [riwayatCatatan, setRiwayatCatatan] = useState(apiData.riwayatCatatan);

  // Form state
  const [formData, setFormData] = useState({
    topik: '',
    materi: '',
    project: '',
    sikap: '',
    hambatan: '',
    solusi: '',
    masukan: '',
    lainnya: '',
  });

  // Animasi
  useEffect(() => {
    const t = setTimeout(() => setChartAnimated(true), 100);
    return () => clearTimeout(t);
  }, [viewMode, activeTab]);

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
  // DATA KELAS
  // ============================================================
  const kelasList = apiData.kelasList;

  const kelasFiltered = kelasList.filter((k) => k.judul.toLowerCase().includes(searchTerm.toLowerCase()));

  const catatanFiltered = riwayatCatatan.filter((c) => {
    const matchSearch =
      searchTerm === '' ||
      c.topik.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.kelasNama.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = filterStatus === 'semua' ||
      (filterStatus === 'lengkap' && c.materi && c.project && c.sikap && c.solusi) ||
      (filterStatus === 'draft' && (!c.materi || !c.project || !c.sikap));
    return matchSearch && matchStatus;
  });

  // ============================================================
  // HANDLERS
  // ============================================================
  // A note belongs to one meeting (mentor_notes.meeting_id): default to the first meeting without a note
  const handleCreateCatatan = (kelas) => {
    setSelectedKelas(kelas);
    const first = kelas.pertemuanTanpaCatatan?.[0];
    setFormData({ meetingId: first?.id || '', topik: first?.judul || '', materi: '', project: '', sikap: '', hambatan: '', solusi: '', masukan: '', lainnya: '' });
    setEditCatatanId(null);
    setViewMode('form');
  };

  const handleEditCatatan = (catatan) => {
    setSelectedCatatan(catatan);
    setSelectedKelas(kelasList.find(k => k.id === catatan.kelasId));
    setFormData({
      meetingId: catatan.meetingId,
      topik: catatan.topik || '',
      materi: catatan.materi || '',
      project: catatan.project || '',
      sikap: catatan.sikap || '',
      hambatan: catatan.hambatan || '',
      solusi: catatan.solusi || '',
      masukan: catatan.masukan || '',
      lainnya: catatan.lainnya || '',
    });
    setEditCatatanId(catatan.id);
    setViewMode('form');
  };

  const handleViewDetail = (catatan) => {
    setSelectedCatatan(catatan);
    setViewMode('detail');
  };

  // POST /mentor/catatan (updateOrCreate by meeting). Draft and final are the same record;
  // the list shows "draft" while materi/project/sikap are still empty.
  const handleSaveCatatan = async (isDraft = false) => {
    if (!formData.meetingId) {
      setToast({ type: 'error', message: 'Pilih pertemuan terlebih dahulu!' });
      return;
    }
    setSaving(true);
    try {
      const { meetingId, topik, ...fields } = formData;
      await api.post('/mentor/catatan', { meeting_id: meetingId, ...fields });
      setToast({
        type: 'success',
        message: editCatatanId
          ? (isDraft ? 'Draft berhasil diperbarui!' : 'Catatan berhasil diperbarui!')
          : (isDraft ? 'Draft berhasil disimpan!' : 'Catatan berhasil dikirim!'),
      });
      const fresh = await api.get('/mentor/catatan');
      setRiwayatCatatan(fresh.riwayatCatatan);
      reload();
      setViewMode('list');
      setActiveTab('riwayat');
      setEditCatatanId(null);
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // DOWNLOAD PDF
  // ============================================================
  const handleDownloadPDF = (catatan) => {
    const c = catatan || selectedCatatan;
    if (!c) return;

    const htmlContent = `
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>Catatan Pertemuan - ${c.topik}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; background: #f8fafc; color: #1e293b; padding: 40px 20px; }
  .container { max-width: 800px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
  .header { background: linear-gradient(135deg, #06b6d4, #3b82f6); color: white; padding: 32px; }
  .header h1 { font-size: 24px; margin-bottom: 8px; }
  .header p { opacity: 0.9; font-size: 14px; margin-top: 4px; }
  .badge { display: inline-block; padding: 4px 12px; background: rgba(255,255,255,0.25); border-radius: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; }
  .topik-box { background: #eef2ff; padding: 20px 32px; display: flex; align-items: center; gap: 12px; border-bottom: 1px solid #e2e8f0; }
  .topik-box strong { color: #6C63FF; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 4px; }
  .topik-box p { font-size: 16px; font-weight: 700; color: #1e293b; }
  .section { padding: 24px 32px; border-bottom: 1px solid #f1f5f9; }
  .section:last-child { border-bottom: none; }
  .section-header { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; padding-bottom: 10px; border-bottom: 2px solid #f1f5f9; }
  .section-icon { width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 16px; color: white; font-weight: bold; }
  .section-title { font-size: 14px; font-weight: 700; color: #1e293b; }
  .section-body { font-size: 13px; line-height: 1.7; color: #475569; }
  .section-body.empty { color: #94a3b8; font-style: italic; }
  .footer { padding: 20px 32px; background: #f8fafc; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
  .meta { display: flex; gap: 24px; margin-top: 12px; font-size: 12px; opacity: 0.85; }
  @media print { body { background: white; padding: 0; } .container { box-shadow: none; border-radius: 0; } }
</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="badge">Catatan Pertemuan ke-${c.pertemuan}</div>
      <h1>${c.topik}</h1>
      <p>${c.kelasNama}</p>
      <div class="meta"><span>📅 ${c.tanggal}</span></div>
    </div>
    <div class="topik-box">
      <div>
        <strong>Topik Pertemuan</strong>
        <p>${c.topik}</p>
      </div>
    </div>
    <div class="section">
      <div class="section-header"><div class="section-icon" style="background: #6366f1;">📘</div><div class="section-title">Materi yang Disampaikan</div></div>
      <div class="section-body ${!c.materi ? 'empty' : ''}">${c.materi || 'Belum ada catatan untuk bagian ini.'}</div>
    </div>
    <div class="section">
      <div class="section-header"><div class="section-icon" style="background: #10b981;">📁</div><div class="section-title">Project yang Dikerjakan</div></div>
      <div class="section-body ${!c.project ? 'empty' : ''}">${c.project || 'Belum ada catatan untuk bagian ini.'}</div>
    </div>
    <div class="section">
      <div class="section-header"><div class="section-icon" style="background: #06b6d4;">👥</div><div class="section-title">Sikap Siswa</div></div>
      <div class="section-body ${!c.sikap ? 'empty' : ''}">${c.sikap || 'Belum ada catatan untuk bagian ini.'}</div>
    </div>
    <div class="section">
      <div class="section-header"><div class="section-icon" style="background: #f97316;">⚠️</div><div class="section-title">Hambatan</div></div>
      <div class="section-body ${!c.hambatan ? 'empty' : ''}">${c.hambatan || 'Belum ada catatan untuk bagian ini.'}</div>
    </div>
    <div class="section">
      <div class="section-header"><div class="section-icon" style="background: #84cc16;">💡</div><div class="section-title">Solusi</div></div>
      <div class="section-body ${!c.solusi ? 'empty' : ''}">${c.solusi || 'Belum ada catatan untuk bagian ini.'}</div>
    </div>
    <div class="section">
      <div class="section-header"><div class="section-icon" style="background: #64748b;">💬</div><div class="section-title">Masukan</div></div>
      <div class="section-body ${!c.masukan ? 'empty' : ''}">${c.masukan || 'Belum ada catatan untuk bagian ini.'}</div>
    </div>
    <div class="footer"><p>Dicetak dari ruanganagata.id — ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Catatan_Pertemuan_${c.pertemuan}_${c.topik.replace(/[^a-z0-9]/gi, '_')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setToast({ type: 'success', message: 'File catatan berhasil diunduh!' });
  };

  // ============================================================
  // PRINT PDF
  // ============================================================
  const handlePrintPDF = (catatan) => {
    const c = catatan || selectedCatatan;
    if (!c) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      setToast({ type: 'error', message: 'Popup diblokir. Izinkan popup untuk print.' });
      return;
    }

    printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
<title>Catatan - ${c.topik}</title>
<style>
  body { font-family: Arial, sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: 0 auto; }
  h1 { color: #6C63FF; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; }
  .meta { color: #64748b; font-size: 13px; margin-bottom: 24px; }
  .section { margin-bottom: 20px; padding: 16px; background: #f8fafc; border-radius: 8px; }
  .section h3 { color: #6C63FF; font-size: 14px; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px; }
  .section p { font-size: 13px; line-height: 1.6; color: #334155; }
  @media print { body { padding: 20px; } }
</style>
</head>
<body>
  <h1>Catatan Pertemuan ke-${c.pertemuan}</h1>
  <div class="meta"><strong>${c.topik}</strong><br>${c.kelasNama} • ${c.tanggal}</div>
  <div class="section"><h3>Materi yang Disampaikan</h3><p>${c.materi || '-'}</p></div>
  <div class="section"><h3>Project yang Dikerjakan</h3><p>${c.project || '-'}</p></div>
  <div class="section"><h3>Sikap Siswa</h3><p>${c.sikap || '-'}</p></div>
  <div class="section"><h3>Hambatan</h3><p>${c.hambatan || '-'}</p></div>
  <div class="section"><h3>Solusi</h3><p>${c.solusi || '-'}</p></div>
  <div class="section"><h3>Masukan</h3><p>${c.masukan || '-'}</p></div>
</body>
</html>`);
    printWindow.document.close();
    setTimeout(() => { printWindow.print(); }, 300);
  };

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
  // COMPONENT: KELAS CARD
  // ============================================================
  const KelasCard = ({ kelas }) => (
    <div className="group bg-white rounded-2xl border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-xl hover:shadow-[#6C63FF]/5 transition-all duration-300 p-5 flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1 min-w-0">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wide ${
            kelas.tipe === 'Intrakurikuler' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'
          }`}>
            {kelas.tipe}
          </span>
          <h3 className="font-bold text-slate-800 text-sm mt-2 leading-snug line-clamp-2 group-hover:text-[#6C63FF] transition-colors">
            {kelas.judul}
          </h3>
        </div>
      </div>
      <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
        <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
        <span className="truncate">{kelas.tanggalMulai} - {kelas.tanggalSelesai}</span>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {kelas.guru.map((g, i) => (
          <span key={i} className={`text-[10px] font-bold px-2 py-1 rounded-md ${
            i === 0 ? 'bg-indigo-500 text-white' : i === 1 ? 'bg-cyan-500 text-white' : 'bg-cyan-400 text-white'
          }`}>
            {g.toUpperCase()}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2 mb-4">
        <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-emerald-500 text-white uppercase tracking-wide">
          {kelas.status}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-slate-50 rounded-lg p-2">
          <div className="flex items-center gap-1.5 mb-0.5">
            <Users className="w-3 h-3 text-slate-400" />
            <p className="text-[9px] text-slate-400 uppercase font-bold">Siswa</p>
          </div>
          <p className="text-sm font-bold text-slate-700">{kelas.totalSiswa}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-2">
          <div className="flex items-center gap-1.5 mb-0.5">
            <BookOpen className="w-3 h-3 text-slate-400" />
            <p className="text-[9px] text-slate-400 uppercase font-bold">Pertemuan</p>
          </div>
          <p className="text-sm font-bold text-slate-700">{kelas.totalPertemuan}</p>
        </div>
      </div>
      <button
        onClick={() => handleCreateCatatan(kelas)}
        className="mt-auto w-full py-2.5 rounded-xl border-2 border-dashed border-slate-200 text-slate-500 text-xs font-bold hover:border-[#6C63FF]/40 hover:text-[#6C63FF] hover:bg-[#6C63FF]/5 transition-all flex items-center justify-center gap-2"
      >
        <Edit3 className="w-3.5 h-3.5" /> Isi Catatan
      </button>
    </div>
  );

  // ============================================================
  // COMPONENT: RINGKASAN CATATAN
  // ============================================================
  const RingkasanCatatan = () => {
    const totalBagian = 7;
    const bagianTerisi = 7;
    const kelengkapan = Math.round((bagianTerisi / totalBagian) * 100);
    const totalKarakter = 106;

    return (
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <div className="flex items-center justify-center gap-2 mb-6">
          <TrendingUp className="w-5 h-5 text-[#6C63FF]" />
          <h3 className="font-bold text-slate-800 text-lg">Ringkasan Catatan</h3>
          <InfoTooltip id="ringkasan-info" text="Ringkasan kelengkapan catatan Anda hari ini." />
        </div>
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-2">
              <Check className="w-6 h-6 text-emerald-500" />
            </div>
            <p className="text-2xl font-bold text-emerald-500">{bagianTerisi}</p>
            <p className="text-[11px] text-slate-500 mt-1">Bagian Terisi</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center mx-auto mb-2">
              <List className="w-6 h-6 text-[#6C63FF]" />
            </div>
            <p className="text-2xl font-bold text-[#6C63FF]">{totalBagian}</p>
            <p className="text-[11px] text-slate-500 mt-1">Total Bagian</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-cyan-50 flex items-center justify-center mx-auto mb-2">
              <span className="text-xl font-bold text-cyan-500">%</span>
            </div>
            <p className="text-2xl font-bold text-cyan-500">{kelengkapan}%</p>
            <p className="text-[11px] text-slate-500 mt-1">Kelengkapan</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-2">
              <span className="text-base font-bold text-slate-500">Aa</span>
            </div>
            <p className="text-2xl font-bold text-slate-500">{totalKarakter}</p>
            <p className="text-[11px] text-slate-500 mt-1">Total Karakter</p>
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-slate-700">Kelengkapan Catatan</p>
            <p className="text-xs font-bold text-emerald-500">{kelengkapan}%</p>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full transition-all duration-1000"
              style={{ width: chartAnimated ? `${kelengkapan}%` : '0%' }}></div>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // COMPONENT: RIWAYAT CARD
  // ============================================================
  const RiwayatCard = ({ catatan }) => (
    <div
      onClick={() => handleViewDetail(catatan)}
      className="group bg-white rounded-2xl border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-lg transition-all duration-300 p-5 cursor-pointer relative overflow-hidden"
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-[#6C63FF] to-[#8B83FF]"></div>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-slate-800 text-sm truncate group-hover:text-[#6C63FF] transition-colors">
            Pertemuan ke-{catatan.pertemuan} • {catatan.topik}
          </h4>
          <p className="text-[11px] text-slate-400 mt-0.5">{catatan.kelasNama}</p>
        </div>
        <span className="text-[10px] font-semibold text-slate-400 whitespace-nowrap">{catatan.tanggal}</span>
      </div>
      <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
        <span className="font-semibold text-slate-700">Materi:</span> {catatan.materi}
      </p>
      <div className="flex items-center justify-between mt-3">
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-[#6C63FF]">
          {catatan.sikap ? 'Catatan Lengkap' : 'Draft'}
        </span>
        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#6C63FF] group-hover:translate-x-0.5 transition-all" />
      </div>
    </div>
  );

  // ============================================================
  // VIEW: FORM (CREATE & EDIT)
  // ============================================================
  const FormCatatan = () => {
    const isEditMode = !!editCatatanId;

    const sections = [
      { id: 'materi', label: 'Materi yang Disampaikan', icon: BookOpen, color: 'from-indigo-500 to-indigo-600', placeholder: 'Jelaskan materi apa saja yang telah disampaikan pada pertemuan ini...' },
      { id: 'project', label: 'Project yang Dikerjakan', icon: Folder, color: 'from-emerald-500 to-emerald-600', placeholder: 'Deskripsikan project atau tugas praktik yang dikerjakan siswa...' },
      { id: 'sikap', label: 'Sikap Siswa', icon: Users, color: 'from-cyan-500 to-cyan-600', placeholder: 'Bagaimana sikap dan antusiasme siswa selama pembelajaran...' },
      { id: 'hambatan', label: 'Hambatan', icon: AlertTriangle, color: 'from-orange-500 to-orange-600', placeholder: 'Kendala atau hambatan yang dihadapi selama pembelajaran...' },
      { id: 'solusi', label: 'Solusi', icon: Lightbulb, color: 'from-lime-500 to-lime-600', placeholder: 'Solusi yang diterapkan untuk mengatasi hambatan...' },
      { id: 'masukan', label: 'Masukan', icon: MessageSquare, color: 'from-slate-500 to-slate-600', placeholder: 'Saran atau masukan untuk pembelajaran selanjutnya...' },
      { id: 'lainnya', label: 'Lain-lain', icon: Layers, color: 'from-slate-700 to-slate-800', placeholder: 'Catatan tambahan atau hal lain yang perlu dicatat...' },
    ];

    const filledCount = sections.filter(s => formData[s.id]?.trim()).length;
    const progress = Math.round((filledCount / sections.length) * 100);

    const handleReset = () => {
      if (isEditMode && selectedCatatan) {
        setFormData({
          topik: selectedCatatan.topik,
          materi: selectedCatatan.materi,
          project: selectedCatatan.project,
          sikap: selectedCatatan.sikap,
          hambatan: selectedCatatan.hambatan,
          solusi: selectedCatatan.solusi,
          masukan: selectedCatatan.masukan,
          lainnya: selectedCatatan.lainnya || '',
        });
        setToast({ type: 'info', message: 'Formulir dikembalikan ke data awal' });
      } else {
        setFormData({ topik: '', materi: '', project: '', sikap: '', hambatan: '', solusi: '', masukan: '', lainnya: '' });
        setToast({ type: 'info', message: 'Formulir direset' });
      }
    };

    return (
      <div className="space-y-5">
        <button
          onClick={() => { setViewMode('list'); setEditCatatanId(null); }}
          className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#6C63FF] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> {isEditMode ? 'Batal Edit' : 'Kembali ke Daftar Kelas'}
        </button>

        <div className={`relative overflow-hidden bg-gradient-to-r ${isEditMode ? 'from-orange-500 to-amber-500' : 'from-[#8B5CF6] to-[#A78BFA]'} rounded-3xl p-6 md:p-8 shadow-xl`}>
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
          <div className="absolute bottom-0 right-20 w-32 h-32 bg-white/10 rounded-full -mb-10"></div>
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
                {isEditMode ? <Edit3 className="w-7 h-7 text-white" /> : <FileText className="w-7 h-7 text-white" />}
              </div>
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-white">
                  {isEditMode ? 'Edit Catatan Pembelajaran' : 'Buat Catatan Pembelajaran'}
                </h1>
                <p className="text-white/85 text-sm mt-1">
                  {isEditMode
                    ? `Memperbarui catatan pertemuan ke-${selectedCatatan?.pertemuan}`
                    : `${formData.topik || 'Pilih pertemuan'} • ${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`
                  }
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

        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Kelas</p>
              <p className="text-sm font-semibold text-slate-800 truncate">{selectedKelas?.judul}</p>
            </div>
            <InfoTooltip id="form-kelas-info" text="Catatan akan disimpan untuk kelas ini." />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
              Pertemuan <span className="text-red-500">*</span>
            </label>
            {isEditMode ? (
              <input
                type="text"
                readOnly
                value={`Pertemuan ${selectedCatatan?.pertemuan} — ${formData.topik}`}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm font-medium outline-none"
              />
            ) : (selectedKelas?.pertemuanTanpaCatatan || []).length === 0 ? (
              <p className="text-sm text-slate-500 bg-slate-50 rounded-xl px-4 py-3">Semua pertemuan di kelas ini sudah memiliki catatan. Edit catatan dari tab Riwayat.</p>
            ) : (
              <select
                value={formData.meetingId}
                onChange={(e) => {
                  const m = selectedKelas.pertemuanTanpaCatatan.find((p) => String(p.id) === e.target.value);
                  setFormData({ ...formData, meetingId: m?.id || '', topik: m?.judul || '' });
                }}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all"
              >
                {selectedKelas.pertemuanTanpaCatatan.map((p) => (
                  <option key={p.id} value={p.id}>Pertemuan {p.nomor} — {p.judul}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {sections.map((section) => {
            const Icon = section.icon;
            const value = formData[section.id] || '';
            const isFilled = value.trim().length > 0;
            return (
              <div key={section.id} className={`bg-white rounded-2xl border border-slate-100 overflow-hidden ${section.id === 'lainnya' ? 'lg:col-span-2' : ''}`}>
                <div className={`bg-gradient-to-r ${section.color} px-5 py-3.5 flex items-center gap-3`}>
                  <div className="w-9 h-9 rounded-lg bg-white/25 backdrop-blur flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 flex items-center gap-2">
                    <h3 className="text-white font-bold text-sm">{section.label}</h3>
                    <div className="w-5 h-5 rounded-full bg-white/25 flex items-center justify-center">
                      {isFilled ? <Check className="w-3 h-3 text-white" /> : <span className="w-1.5 h-1.5 rounded-full bg-white/70"></span>}
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <textarea
                    value={value}
                    onChange={(e) => setFormData({ ...formData, [section.id]: e.target.value })}
                    rows="3"
                    placeholder={section.placeholder}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none resize-none transition-all"
                  ></textarea>
                  <div className="flex items-center justify-between mt-2">
                    <p className="text-[10px] text-slate-400"><span className="font-bold text-slate-500">Karakter:</span> {value.length}</p>
                    <p className="text-[10px] text-slate-400"><span className="font-bold text-slate-500">Kata:</span> {value.trim() ? value.trim().split(/\s+/).length : 0}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-5 sticky bottom-4 shadow-lg">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
                <Target className="w-5 h-5 text-slate-500" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-700">Status Pengisian Catatan</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{filledCount} dari {sections.length} bagian terisi</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={handleReset}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-2 transition-colors">
                <RotateCcw className="w-4 h-4" /> {isEditMode ? 'Kembalikan' : 'Reset Formulir'}
              </button>
              <button disabled={saving} onClick={() => handleSaveCatatan(true)}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-[#6C63FF] bg-indigo-50 hover:bg-indigo-100 flex items-center gap-2 transition-colors">
                <Save className="w-4 h-4" /> Simpan Draft
              </button>
              <button disabled={saving} onClick={() => handleSaveCatatan(false)}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold text-white ${isEditMode ? 'bg-orange-500 hover:bg-orange-600' : 'bg-[#6C63FF] hover:bg-[#5a52d5]'} flex items-center gap-2 shadow-lg transition-all transform hover:-translate-y-0.5`}>
                {isEditMode ? <><Save className="w-4 h-4" /> Simpan Perubahan</> : <><Send className="w-4 h-4" /> Kirim Catatan</>}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // VIEW: DETAIL CATATAN (RINGKASAN → BANNER → TOPIK → DETAIL → ACTION)
  // ============================================================
  const DetailCatatan = () => {
    if (!selectedCatatan) return null;
    const c = selectedCatatan;

    const detailSections = [
      { id: 'materi', label: 'Materi yang Disampaikan', icon: BookOpen, value: c.materi, color: 'from-indigo-500 to-indigo-600' },
      { id: 'project', label: 'Project yang Dikerjakan', icon: Folder, value: c.project, color: 'from-emerald-500 to-emerald-600' },
      { id: 'sikap', label: 'Sikap Siswa', icon: Users, value: c.sikap, color: 'from-cyan-500 to-cyan-600' },
      { id: 'hambatan', label: 'Hambatan', icon: AlertTriangle, value: c.hambatan, color: 'from-orange-500 to-orange-600' },
      { id: 'solusi', label: 'Solusi', icon: Lightbulb, value: c.solusi, color: 'from-lime-500 to-lime-600' },
      { id: 'masukan', label: 'Masukan', icon: MessageSquare, value: c.masukan, color: 'from-slate-500 to-slate-600' },
    ];

    const filled = detailSections.filter(s => s.value?.trim()).length;
    const totalChars = detailSections.reduce((sum, s) => sum + (s.value?.length || 0), 0);
    const progress = Math.round((filled / detailSections.length) * 100);

    return (
      <div className="space-y-5">
        {/* Back button */}
        <button
          onClick={() => setViewMode('list')}
          className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#6C63FF] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Riwayat
        </button>

        {/* ============ 1. RINGKASAN CATATAN (PALING ATAS) ============ */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <div className="flex items-center justify-center gap-2 mb-5">
            <TrendingUp className="w-5 h-5 text-[#6C63FF]" />
            <h3 className="font-bold text-slate-800">Ringkasan Catatan</h3>
            <InfoTooltip id="detail-ringkasan" text="Kelengkapan catatan pertemuan ini." />
          </div>
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="w-11 h-11 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-2">
                <Check className="w-5 h-5 text-emerald-500" />
              </div>
              <p className="text-xl font-bold text-emerald-500">{filled}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Bagian Terisi</p>
            </div>
            <div className="text-center">
              <div className="w-11 h-11 rounded-full bg-indigo-50 flex items-center justify-center mx-auto mb-2">
                <List className="w-5 h-5 text-[#6C63FF]" />
              </div>
              <p className="text-xl font-bold text-[#6C63FF]">{detailSections.length}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Total Bagian</p>
            </div>
            <div className="text-center">
              <div className="w-11 h-11 rounded-full bg-cyan-50 flex items-center justify-center mx-auto mb-2">
                <span className="text-base font-bold text-cyan-500">%</span>
              </div>
              <p className="text-xl font-bold text-cyan-500">{progress}%</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Kelengkapan</p>
            </div>
            <div className="text-center">
              <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-2">
                <span className="text-sm font-bold text-slate-500">Aa</span>
              </div>
              <p className="text-xl font-bold text-slate-500">{totalChars}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Total Karakter</p>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-slate-700">Kelengkapan Catatan</p>
              <p className="text-xs font-bold text-emerald-500">{progress}%</p>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full transition-all duration-1000"
                style={{ width: chartAnimated ? `${progress}%` : '0%' }}></div>
            </div>
          </div>
        </div>

        {/* ============ 2. BANNER CATATAN PERTEMUAN ============ */}
        <div className="relative overflow-hidden bg-gradient-to-r from-cyan-400 to-blue-500 rounded-3xl p-6 md:p-8 shadow-xl shadow-blue-200/50">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
          <div className="relative z-10 flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center flex-shrink-0 shadow-lg">
              <FileCheck2 className="w-8 h-8 text-blue-500" />
            </div>
            <div className="flex-1">
              <h1 className="text-xl md:text-2xl font-bold text-white">Catatan Pertemuan</h1>
              <p className="text-white/90 text-sm mt-1">Pertemuan ke-{c.pertemuan}</p>
              <div className="flex items-center gap-2 text-white/85 text-xs mt-2">
                <Calendar className="w-3.5 h-3.5" />
                <span>{c.tanggal}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ============ 3. TOPIK PERTEMUAN ============ */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0">
            <Bookmark className="w-5 h-5 text-[#6C63FF]" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Topik Pertemuan</p>
            <p className="text-sm font-bold text-slate-800 mt-1">{c.topik}</p>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-600">
            {c.kelasNama}
          </span>
        </div>

        {/* ============ 4. DETAIL SECTIONS ============ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {detailSections.map((s) => {
            const Icon = s.icon;
            const hasValue = s.value?.trim();
            return (
              <div key={s.id} className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
                <div className={`bg-gradient-to-r ${s.color} px-5 py-3.5 flex items-center gap-3`}>
                  <div className="w-9 h-9 rounded-lg bg-white/25 backdrop-blur flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-white font-bold text-sm">{s.label}</h3>
                </div>
                <div className="p-5">
                  <p className={`text-sm leading-relaxed ${hasValue ? 'text-slate-700' : 'text-slate-400 italic'}`}>
                    {hasValue || 'Belum ada catatan untuk bagian ini.'}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-3">
                    <span className="font-bold text-slate-500">Aa</span> {s.value?.length || 0} karakter
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* ============ 5. ACTION FOOTER ============ */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <FileText className="w-4 h-4 text-slate-400" />
            <span>Catatan dibuat pada <span className="font-bold text-slate-700">{c.tanggal}</span></span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setPreviewOpen(true)}
              title="Lihat preview sebelum download"
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-2 transition-colors"
            >
              <Eye className="w-4 h-4" /> Preview
            </button>
            <button
              onClick={() => handlePrintPDF(c)}
              title="Buka dialog print browser"
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-2 transition-colors"
            >
              <Printer className="w-4 h-4" /> Print
            </button>
            <button
              onClick={() => handleDownloadPDF(c)}
              title="Unduh catatan sebagai file"
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
            <button
              onClick={() => handleEditCatatan(c)}
              title="Edit catatan ini"
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors shadow-lg shadow-[#6C63FF]/25"
            >
              <Edit3 className="w-4 h-4" /> Edit Catatan
            </button>
          </div>
        </div>

        {/* ============ 6. PREVIEW MODAL ============ */}
        {previewOpen && (
          <div className="fixed inset-0 bg-black/60 z-[250] flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setPreviewOpen(false)}>
            <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-cyan-400 to-blue-500">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/25 backdrop-blur flex items-center justify-center">
                    <Eye className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white">Preview Catatan</h3>
                    <p className="text-xs text-white/85">Pertemuan ke-{c.pertemuan} • {c.topik}</p>
                  </div>
                </div>
                <button onClick={() => setPreviewOpen(false)} className="p-2 rounded-lg hover:bg-white/20 text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                <div className="bg-white rounded-2xl shadow-sm p-8 max-w-2xl mx-auto">
                  <h2 className="text-2xl font-bold text-slate-800 mb-2">{c.topik}</h2>
                  <p className="text-sm text-slate-500 mb-6">{c.kelasNama} • {c.tanggal}</p>
                  <div className="space-y-4">
                    {detailSections.map((s) => (
                      <div key={s.id} className="border-l-4 border-[#6C63FF] pl-4">
                        <h4 className="text-xs font-bold text-[#6C63FF] uppercase tracking-wide mb-1">{s.label}</h4>
                        <p className="text-sm text-slate-700 leading-relaxed">{s.value || '-'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-white">
                <button onClick={() => setPreviewOpen(false)} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">Tutup</button>
                <div className="flex items-center gap-2">
                  <button onClick={() => { setPreviewOpen(false); handlePrintPDF(c); }}
                    className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-2">
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>
                  <button onClick={() => { setPreviewOpen(false); handleDownloadPDF(c); }}
                    className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 shadow-lg shadow-[#6C63FF]/25">
                    <FileDown className="w-3.5 h-3.5" /> Download
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ============================================================
  // RENDER: LIST VIEW
  // ============================================================
  const ListView = () => (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center shadow-lg shadow-[#6C63FF]/20">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Catatan Pembelajaran</h1>
            <p className="text-sm text-slate-500 mt-0.5">Kelola catatan pertemuan untuk setiap kelas yang Anda ajar</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-2 inline-flex gap-1">
        <button onClick={() => setActiveTab('kelas')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'kelas' ? 'bg-[#6C63FF] text-white shadow-lg shadow-[#6C63FF]/25' : 'text-slate-500 hover:bg-slate-50'}`}>
          <GraduationCap className="w-4 h-4" /> Kelas Saya
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${activeTab === 'kelas' ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'}`}>{kelasList.length}</span>
        </button>
        <button onClick={() => setActiveTab('riwayat')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'riwayat' ? 'bg-[#6C63FF] text-white shadow-lg shadow-[#6C63FF]/25' : 'text-slate-500 hover:bg-slate-50'}`}>
          <ClipboardList className="w-4 h-4" /> Riwayat Catatan
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${activeTab === 'riwayat' ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'}`}>{riwayatCatatan.length}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-[#6C63FF]" />
          <p className="text-sm font-bold text-slate-800">Pencarian & Filter</p>
          <InfoTooltip id="filter-info" text="Cari kelas atau catatan berdasarkan kata kunci dan status." />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={activeTab === 'kelas' ? 'Cari nama kelas...' : 'Cari topik atau kelas...'}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none transition-all" />
          </div>
          {activeTab === 'riwayat' && (
            <div className="relative">
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] outline-none cursor-pointer">
                <option value="semua">Semua Status</option>
                <option value="lengkap">Catatan Lengkap</option>
                <option value="draft">Draft</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          )}
        </div>
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Menampilkan <span className="font-bold text-slate-700">{activeTab === 'kelas' ? kelasFiltered.length : catatanFiltered.length}</span> dari{' '}
            <span className="font-bold text-slate-700">{activeTab === 'kelas' ? kelasList.length : riwayatCatatan.length}</span>{' '}
            {activeTab === 'kelas' ? 'kelas' : 'catatan'}
          </p>
          {(searchTerm || filterStatus !== 'semua') && (
            <button onClick={() => { setSearchTerm(''); setFilterStatus('semua'); }}
              className="text-xs font-semibold text-red-500 hover:text-red-600 flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-red-50 transition-colors">
              <X className="w-3 h-3" /> Reset
            </button>
          )}
        </div>
      </div>

      {activeTab === 'kelas' ? (
        kelasFiltered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center">
            <div className="w-20 h-20 rounded-3xl bg-slate-50 flex items-center justify-center mx-auto mb-4"><Search className="w-10 h-10 text-slate-300" /></div>
            <h3 className="text-lg font-bold text-slate-700 mb-2">Tidak Ada Kelas Ditemukan</h3>
            <p className="text-sm text-slate-400">Coba ubah kata kunci pencarian Anda.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {kelasFiltered.map((kelas) => <KelasCard key={kelas.id} kelas={kelas} />)}
          </div>
        )
      ) : (
        <div className="space-y-5">
          <RingkasanCatatan />
          {catatanFiltered.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center">
              <div className="w-20 h-20 rounded-3xl bg-slate-50 flex items-center justify-center mx-auto mb-4"><FileText className="w-10 h-10 text-slate-300" /></div>
              <h3 className="text-lg font-bold text-slate-700 mb-2">Belum Ada Catatan</h3>
              <p className="text-sm text-slate-400">Mulai buat catatan dari tab "Kelas Saya".</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {catatanFiltered.map((c) => <RiwayatCard key={c.id} catatan={c} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );

  // ============================================================
  // MAIN RENDER
  // ============================================================
  return (
    <>
      {/* Called as functions so the textareas keep focus while typing */}
      {viewMode === 'list' && ListView()}
      {viewMode === 'form' && FormCatatan()}
      {viewMode === 'detail' && DetailCatatan()}
      <Toast />
    </>
  );
}

// Loads /mentor/catatan (Laravel API) and hands it to the page as `apiData`.
export default function Catatan(props) {
  const { data, loading, error, reload } = useApi('/mentor/catatan');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <CatatanView {...props} apiData={data} reload={reload} />;
}
