import React, { useState, useEffect, useRef } from 'react';
import {
  ClipboardCheck, Calendar, Users, TrendingUp, CheckCircle2, AlertCircle,
  Clock, Search, Filter, ChevronDown, ArrowLeft, Eye, Info, Download,
  Check, X, MessageSquare, MapPin, UserCheck, Layers, FileSpreadsheet,
  Save, Send, History, Sparkles, Award, Target, Camera, CameraOff,
  Upload, Trash2, Image as ImageIcon, Play, Square, Loader2, RefreshCw,
  ShieldCheck, ShieldAlert, ZoomIn, UserX
} from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useAuth } from '../context/AuthContext';
import ApiState from '../components/ApiState';
function AbsenKegiatanView({ apiData, reload }) {
  // Current session user (the page-load data in window.__LMS__ is stale after an SPA login).
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  // ============================================================
  // STATE
  // ============================================================
  const [activeTab, setActiveTab] = useState('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterKategori, setFilterKategori] = useState('semua');
  const [infoTooltip, setInfoTooltip] = useState(null);
  const [chartAnimated, setChartAnimated] = useState(false);
  const [toast, setToast] = useState(null);

  // Modal Absen
  const [absenModalOpen, setAbsenModalOpen] = useState(false);
  const [selectedKegiatan, setSelectedKegiatan] = useState(null);
  const [absenStatus, setAbsenStatus] = useState('hadir'); // 'hadir' | 'tidak-hadir'
  const [absenCatatan, setAbsenCatatan] = useState('');

  // Foto state
  const [fotoMode, setFotoMode] = useState('idle'); // 'idle' | 'camera' | 'preview'
  const [fotoData, setFotoData] = useState(null); // base64
  const [cameraState, setCameraState] = useState('idle'); // idle | loading | active | error
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  // Preview foto modal (untuk lihat di riwayat)
  const [previewFoto, setPreviewFoto] = useState(null);

  // Data kegiatan
  const [kegiatanList, setKegiatanList] = useState(apiData);

  // ============================================================
  // EFFECTS
  // ============================================================
  useEffect(() => {
    const t = setTimeout(() => setChartAnimated(true), 100);
    return () => clearTimeout(t);
  }, [activeTab]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  // Cleanup kamera saat modal tutup
  useEffect(() => {
    if (!absenModalOpen) {
      stopCamera();
    }
  }, [absenModalOpen]);

  // ============================================================
  // KAMERA HANDLERS
  // ============================================================
  const startCamera = async () => {
    setCameraState('loading');
    setFotoMode('camera');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraState('active');
    } catch (error) {
      setCameraState('error');
      console.error('Camera error:', error);
      setFotoMode('idle');
      setToast({ type: 'error', message: 'Kamera tidak dapat diakses. Cek izin browser.' });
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

  const captureFoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    setFotoData(dataUrl);
    setFotoMode('preview');
    stopCamera();
    setToast({ type: 'success', message: 'Foto berhasil diambil!' });
  };

  const handleUploadFoto = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
        setToast({ type: 'error', message: 'Foto harus berupa gambar (maks. 5 MB).' });
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        setFotoData(event.target.result);
        setFotoMode('preview');
        setToast({ type: 'success', message: 'Foto berhasil diupload!' });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleHapusFoto = () => {
    setFotoData(null);
    setFotoMode('idle');
    stopCamera();
  };

  // ============================================================
  // ABSEN HANDLERS
  // ============================================================
  const handleBukaAbsen = (kegiatan) => {
    setSelectedKegiatan(kegiatan);
    setAbsenStatus('hadir');
    setAbsenCatatan('');
    setFotoData(null);
    setFotoMode('idle');
    setCameraState('idle');
    setAbsenModalOpen(true);
  };

  // POST /mentor/kegiatan/{id}/absen (photo is stored as attendances.file_attache).
  // attendances has no note column, so the catatan is only kept on this screen.
  const handleKonfirmasiAbsen = async () => {
    if (!selectedKegiatan) return;
    if (absenStatus === 'hadir' && !fotoData) {
      setToast({ type: 'error', message: 'Foto wajib diambil/diupload untuk absen hadir!' });
      return;
    }

    setSaving(true);
    try {
      await api.post(`/mentor/kegiatan/${selectedKegiatan.id}/absen`, { status: absenStatus, photo_capture: fotoData || null });
      setKegiatanList(prev => prev.map(k =>
        k.id === selectedKegiatan.id
          ? {
              ...k,
              status: 'sudah',
              absenStatus,
              absenAt: new Date().toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
              absenBy: user?.name || '-',
              catatan: absenCatatan,
              fotoAbsen: fotoData,
            }
          : k
      ));
      setToast({ type: 'success', message: `Absen "${selectedKegiatan.nama}" berhasil disimpan!` });
      setAbsenModalOpen(false);
      setSelectedKegiatan(null);
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleExportExcel = () => {
    const data = activeTab === 'pending' ? filteredBelum : filteredRiwayat;
    const headers = ['No', 'Nama Kegiatan', 'Kategori', 'Tanggal', 'Waktu', 'Lokasi', 'Penyelenggara', 'Status', 'Waktu Absen'];
    const rows = data.map((k, idx) => [
      idx + 1, k.nama, k.kategori, k.tanggalMulai, k.waktu, k.lokasi, k.penyelenggara,
      k.status === 'sudah' ? (k.absenStatus === 'hadir' ? 'Hadir' : 'Tidak Hadir') : 'Belum Diabsen',
      k.absenAt || '-',
    ]);
    const csvContent = [[`Daftar Kegiatan - ${activeTab}`], [], headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `Absen_Kegiatan_${Date.now()}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setToast({ type: 'success', message: 'File berhasil diunduh!' });
  };

  // ============================================================
  // HELPERS
  // ============================================================
  const kegiatanBelumDiabsen = kegiatanList.filter(k => k.status === 'belum');
  const riwayatKegiatan = kegiatanList.filter(k => k.status === 'sudah');

  const filteredBelum = kegiatanBelumDiabsen.filter(k =>
    k.nama.toLowerCase().includes(searchTerm.toLowerCase()) &&
    (filterKategori === 'semua' || k.kategori === filterKategori)
  );
  const filteredRiwayat = riwayatKegiatan.filter(k =>
    k.nama.toLowerCase().includes(searchTerm.toLowerCase()) &&
    (filterKategori === 'semua' || k.kategori === filterKategori)
  );

  const stats = [
    { label: 'Kegiatan Hari Ini', value: kegiatanBelumDiabsen.length, sub: 'Perlu diabsen', icon: ClipboardCheck, color: 'bg-orange-50 text-orange-600', tooltip: 'Jumlah kegiatan yang belum diabsen.' },
    { label: 'Hadir', value: riwayatKegiatan.filter(k => k.absenStatus === 'hadir').length, sub: 'Sudah diabsen', icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600', tooltip: 'Total kegiatan yang Anda hadiri.' },
    { label: 'Tidak Hadir', value: riwayatKegiatan.filter(k => k.absenStatus === 'tidak-hadir').length, sub: 'Berhalangan', icon: UserX, color: 'bg-red-50 text-red-600', tooltip: 'Total kegiatan yang Anda tidak hadiri.' },
    { label: 'Persentase', value: kegiatanList.length > 0 ? `${Math.round((riwayatKegiatan.filter(k => k.absenStatus === 'hadir').length / kegiatanList.length) * 100)}%` : '0%', sub: 'Tingkat kehadiran', icon: TrendingUp, color: 'bg-blue-50 text-blue-600', tooltip: 'Persentase kehadiran Anda.' },
  ];

  const getKategoriConfig = (kategori) => {
    switch (kategori) {
      case 'Rapat': return { bg: 'bg-blue-100', text: 'text-blue-700', dot: 'bg-blue-500' };
      case 'Workshop': return { bg: 'bg-purple-100', text: 'text-purple-700', dot: 'bg-purple-500' };
      case 'Pelatihan': return { bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' };
      case 'Sosialisasi': return { bg: 'bg-pink-100', text: 'text-pink-700', dot: 'bg-pink-500' };
      default: return { bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-500' };
    }
  };

  // ============================================================
  // KOMPONEN KECIL
  // ============================================================
  const InfoTooltip = ({ id, text }) => (
    <div className="relative inline-block">
      <button onMouseEnter={() => setInfoTooltip(id)} onMouseLeave={() => setInfoTooltip(null)}
        className="p-1 rounded-full text-slate-400 hover:text-[#6C63FF] hover:bg-slate-100 transition-colors">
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
  // CARD KEGIATAN (dengan pembeda Hadir/Tidak Hadir)
  // ============================================================
  const KegiatanCard = ({ kegiatan, isPending }) => {
    const cfg = getKategoriConfig(kegiatan.kategori);
    const isHadir = kegiatan.absenStatus === 'hadir';
    const isTidakHadir = kegiatan.absenStatus === 'tidak-hadir';

    // Warna header berdasarkan status
    let headerGradient = 'from-orange-400 to-orange-500'; // default pending
    if (!isPending && isHadir) headerGradient = 'from-emerald-500 to-emerald-600';
    if (!isPending && isTidakHadir) headerGradient = 'from-red-500 to-red-600';

    return (
      <div className={`group bg-white rounded-3xl border-2 transition-all duration-300 overflow-hidden flex flex-col ${
        !isPending && isHadir ? 'border-emerald-200 hover:border-emerald-400 hover:shadow-2xl hover:shadow-emerald-200' :
        !isPending && isTidakHadir ? 'border-red-200 hover:border-red-400 hover:shadow-2xl hover:shadow-red-200' :
        'border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-2xl hover:shadow-[#6C63FF]/10'
      }`}>
        {/* Header */}
        <div className={`bg-gradient-to-br ${headerGradient} p-5 relative overflow-hidden`}>
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
              {!isPending && isHadir ? <CheckCircle2 className="w-6 h-6 text-white" /> :
               !isPending && isTidakHadir ? <UserX className="w-6 h-6 text-white" /> :
               <ClipboardCheck className="w-6 h-6 text-white" />}
            </div>
            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md bg-white/95 ${cfg.text}`}>
              <span className={`inline-block w-1.5 h-1.5 rounded-full ${cfg.dot} mr-1.5`}></span>
              {kegiatan.kategori}
            </span>
          </div>
          <h3 className="text-white font-bold text-sm mt-4 leading-snug line-clamp-3 min-h-[60px]">
            {kegiatan.nama}
          </h3>
        </div>

        {/* Badge status besar */}
        {!isPending && (
          <div className={`px-5 py-3 border-b-2 ${
            isHadir ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50 border-red-100'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                isHadir ? 'bg-emerald-500' : 'bg-red-500'
              }`}>
                {isHadir ? <ShieldCheck className="w-5 h-5 text-white" /> : <ShieldAlert className="w-5 h-5 text-white" />}
              </div>
              <div className="flex-1">
                <p className={`text-xs font-bold uppercase tracking-wide ${
                  isHadir ? 'text-emerald-700' : 'text-red-700'
                }`}>
                  {isHadir ? 'HADIR TERVERIFIKASI' : 'TIDAK HADIR'}
                </p>
                <p className={`text-[11px] mt-0.5 ${
                  isHadir ? 'text-emerald-600' : 'text-red-600'
                }`}>
                  {kegiatan.absenAt}
                </p>
              </div>
              {/* Foto thumbnail jika hadir */}
              {isHadir && kegiatan.fotoAbsen && (
                <button
                  onClick={() => setPreviewFoto(kegiatan.fotoAbsen)}
                  className="w-12 h-12 rounded-xl overflow-hidden border-2 border-white shadow-md hover:scale-110 transition-transform flex-shrink-0 relative group">
                  <img src={kegiatan.fotoAbsen} alt="Foto absen" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <ZoomIn className="w-4 h-4 text-white" />
                  </div>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-5 flex-1 flex flex-col">
          <div className="grid grid-cols-2 gap-2 mb-4">
            <div className="bg-slate-50 rounded-lg p-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                <Calendar className="w-3 h-3 text-slate-400" />
                <p className="text-[9px] text-slate-400 uppercase font-bold">Tanggal</p>
              </div>
              <p className="text-[11px] font-bold text-slate-700">{kegiatan.tanggalMulai}</p>
              {kegiatan.tanggalSelesai !== kegiatan.tanggalMulai && (
                <p className="text-[9px] text-slate-400 mt-0.5">s/d {kegiatan.tanggalSelesai}</p>
              )}
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                <Clock className="w-3 h-3 text-slate-400" />
                <p className="text-[9px] text-slate-400 uppercase font-bold">Waktu</p>
              </div>
              <p className="text-[11px] font-bold text-slate-700">{kegiatan.waktu}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 mb-3 text-[11px] text-slate-500">
            <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
            <span className="truncate">{kegiatan.lokasi}</span>
          </div>

          <div className="flex items-center gap-1.5 mb-4 text-[11px] text-slate-500">
            <Users className="w-3 h-3 text-slate-400 flex-shrink-0" />
            <span className="truncate">oleh <span className="font-semibold text-slate-700">{kegiatan.penyelenggara}</span></span>
          </div>

          {kegiatan.deskripsi && (
            <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2 mb-4">
              {kegiatan.deskripsi}
            </p>
          )}

          {/* Catatan untuk tidak hadir */}
          {!isPending && isTidakHadir && kegiatan.catatan && (
            <div className="mb-4 p-3 bg-red-50 rounded-xl border border-red-100">
              <p className="text-[10px] font-bold text-red-700 uppercase mb-1 flex items-center gap-1.5">
                <MessageSquare className="w-3 h-3" /> Catatan
              </p>
              <p className="text-[11px] text-red-700 leading-relaxed">{kegiatan.catatan}</p>
            </div>
          )}

          {/* Action */}
          {isPending ? (
            <button onClick={() => handleBukaAbsen(kegiatan)}
              className="w-full mt-auto py-2.5 rounded-xl bg-[#6C63FF] hover:bg-[#5a52d5] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-[#6C63FF]/20">
              <UserCheck className="w-3.5 h-3.5" /> Absen Sekarang
            </button>
          ) : (
            <div className={`mt-auto py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 ${
              isHadir ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
            }`}>
              {isHadir ? (<><CheckCircle2 className="w-3.5 h-3.5" /> Hadir</>) : (<><UserX className="w-3.5 h-3.5" /> Tidak Hadir</>)}
            </div>
          )}
        </div>
      </div>
    );
  };

  // ============================================================
  // MODAL ABSEN DENGAN FOTO
  // ============================================================
  const AbsenModal = () => {
    if (!absenModalOpen || !selectedKegiatan) return null;
    const k = selectedKegiatan;

    return (
      <div className="fixed inset-0 bg-black/60 z-[300] flex items-center justify-center p-4 animate-in fade-in duration-200"
        onClick={() => setAbsenModalOpen(false)}>
        <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}>

          {/* Header */}
          <div className="bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] px-6 py-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20"></div>
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
                  <UserCheck className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Absen Kegiatan</h3>
                  <p className="text-xs text-white/85 mt-0.5">Konfirmasi kehadiran</p>
                </div>
              </div>
              <button onClick={() => setAbsenModalOpen(false)} className="p-2 rounded-lg hover:bg-white/20 text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Info Kegiatan */}
            <div className="bg-slate-50 rounded-2xl p-4">
              <p className="font-bold text-slate-800 text-sm">{k.nama}</p>
              <div className="mt-2 space-y-1.5">
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <Calendar className="w-3 h-3" /> {k.tanggalMulai} {k.tanggalSelesai !== k.tanggalMulai ? `- ${k.tanggalSelesai}` : ''}
                </p>
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <Clock className="w-3 h-3" /> {k.waktu}
                </p>
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <MapPin className="w-3 h-3" /> {k.lokasi}
                </p>
              </div>
            </div>

            {/* Status Kehadiran */}
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">Status Kehadiran</label>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setAbsenStatus('hadir')}
                  className={`flex items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                    absenStatus === 'hadir' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}>
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${absenStatus === 'hadir' ? 'bg-emerald-500' : 'bg-slate-100'}`}>
                    <Check className={`w-5 h-5 ${absenStatus === 'hadir' ? 'text-white' : 'text-slate-400'}`} />
                  </div>
                  <div className="text-left">
                    <p className={`text-sm font-bold ${absenStatus === 'hadir' ? 'text-emerald-700' : 'text-slate-700'}`}>Hadir</p>
                    <p className="text-[10px] text-slate-500">+ Foto</p>
                  </div>
                </button>
                <button onClick={() => setAbsenStatus('tidak-hadir')}
                  className={`flex items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                    absenStatus === 'tidak-hadir' ? 'border-red-500 bg-red-50' : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}>
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${absenStatus === 'tidak-hadir' ? 'bg-red-500' : 'bg-slate-100'}`}>
                    <X className={`w-5 h-5 ${absenStatus === 'tidak-hadir' ? 'text-white' : 'text-slate-400'}`} />
                  </div>
                  <div className="text-left">
                    <p className={`text-sm font-bold ${absenStatus === 'tidak-hadir' ? 'text-red-700' : 'text-slate-700'}`}>Tidak Hadir</p>
                    <p className="text-[10px] text-slate-500">Tanpa foto</p>
                  </div>
                </button>
              </div>
            </div>

            {/* SECTION FOTO — HANYA MUNCUL JIKA HADIR */}
            {absenStatus === 'hadir' && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
                  Foto Bukti Kehadiran <span className="text-red-500">*</span>
                </label>

                {/* IDLE */}
                {fotoMode === 'idle' && (
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={startCamera}
                      className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl border-2 border-dashed border-slate-200 hover:border-[#6C63FF]/50 hover:bg-[#6C63FF]/5 transition-all group">
                      <div className="w-12 h-12 rounded-full bg-[#6C63FF]/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Camera className="w-6 h-6 text-[#6C63FF]" />
                      </div>
                      <p className="text-xs font-bold text-slate-700">Ambil Foto</p>
                      <p className="text-[10px] text-slate-400">Kamera langsung</p>
                    </button>
                    <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl border-2 border-dashed border-slate-200 hover:border-[#6C63FF]/50 hover:bg-[#6C63FF]/5 transition-all cursor-pointer group">
                      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleUploadFoto} className="hidden" />
                      <div className="w-12 h-12 rounded-full bg-[#6C63FF]/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Upload className="w-6 h-6 text-[#6C63FF]" />
                      </div>
                      <p className="text-xs font-bold text-slate-700">Upload Foto</p>
                      <p className="text-[10px] text-slate-400">Dari galeri</p>
                    </label>
                  </div>
                )}

                {/* CAMERA LOADING */}
                {fotoMode === 'camera' && cameraState === 'loading' && (
                  <div className="bg-blue-50 rounded-2xl p-8 text-center border-2 border-blue-200">
                    <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-3" />
                    <p className="text-sm font-bold text-blue-800">Menyiapkan Kamera...</p>
                  </div>
                )}

                {/* CAMERA ACTIVE */}
                {fotoMode === 'camera' && cameraState === 'active' && (
                  <div className="space-y-3">
                    <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-[4/3]">
                      <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                      {/* Corner markers */}
                      <div className="absolute top-3 left-3 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-lg"></div>
                      <div className="absolute top-3 right-3 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-lg"></div>
                      <div className="absolute bottom-3 left-3 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-lg"></div>
                      <div className="absolute bottom-3 right-3 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-lg"></div>
                      {/* Guide overlay */}
                      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center pointer-events-none">
                        <div className="px-4 py-2 bg-black/60 backdrop-blur rounded-full">
                          <p className="text-[10px] font-bold text-white">Posisikan wajah dalam frame</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={handleHapusFoto}
                        className="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 flex items-center justify-center gap-2 transition-colors">
                        <X className="w-3.5 h-3.5" /> Batal
                      </button>
                      <button onClick={captureFoto}
                        className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center justify-center gap-2 shadow-lg shadow-[#6C63FF]/25 transition-colors">
                        <Camera className="w-3.5 h-3.5" /> Ambil Foto
                      </button>
                    </div>
                    <canvas ref={canvasRef} className="hidden" />
                  </div>
                )}

                {/* PREVIEW FOTO */}
                {fotoMode === 'preview' && fotoData && (
                  <div className="space-y-3">
                    <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-square max-w-[280px] mx-auto">
                      <img src={fotoData} alt="Preview" className="w-full h-full object-cover" />
                      <div className="absolute top-2 right-2 bg-emerald-500 rounded-full p-1.5 shadow-md">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={handleHapusFoto}
                        className="flex-1 py-2.5 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 flex items-center justify-center gap-2 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" /> Hapus Foto
                      </button>
                      <button onClick={startCamera}
                        className="flex-1 py-2.5 rounded-xl text-xs font-bold text-[#6C63FF] bg-indigo-50 hover:bg-indigo-100 flex items-center justify-center gap-2 transition-colors">
                        <RefreshCw className="w-3.5 h-3.5" /> Ambil Ulang
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Catatan */}
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
                Catatan {absenStatus === 'tidak-hadir' && <span className="text-red-500">*</span>}
              </label>
              <textarea value={absenCatatan} onChange={(e) => setAbsenCatatan(e.target.value)}
                rows="3"
                placeholder={absenStatus === 'hadir' ? 'Catatan tambahan (opsional)...' : 'Alasan tidak hadir (wajib)...'}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-2 focus:ring-[#6C63FF]/10 outline-none resize-none transition-all" />
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
            <button onClick={() => setAbsenModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">
              Batal
            </button>
            <button onClick={handleKonfirmasiAbsen} disabled={saving}
              disabled={absenStatus === 'hadir' && !fotoData}
              className={`px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all shadow-lg ${
                absenStatus === 'hadir' && !fotoData
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                  : 'bg-[#6C63FF] hover:bg-[#5a52d5] text-white shadow-[#6C63FF]/25'
              }`}>
              <Save className="w-4 h-4" /> Konfirmasi Absen
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // MODAL PREVIEW FOTO
  // ============================================================
  const PreviewFotoModal = () => {
    if (!previewFoto) return null;
    return (
      <div className="fixed inset-0 bg-black/80 z-[400] flex items-center justify-center p-4 animate-in fade-in duration-200"
        onClick={() => setPreviewFoto(null)}>
        <div className="relative max-w-lg w-full animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
          <img src={previewFoto} alt="Preview" className="w-full rounded-3xl shadow-2xl" />
          <button onClick={() => setPreviewFoto(null)}
            className="absolute top-3 right-3 w-10 h-10 rounded-full bg-black/60 backdrop-blur flex items-center justify-center text-white hover:bg-black/80 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  };

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] rounded-3xl p-6 md:p-8 shadow-xl shadow-[#6C63FF]/20">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 right-20 w-32 h-32 bg-white/10 rounded-full -mb-10"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
              <ClipboardCheck className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-white">Absen Kegiatan</h1>
              <p className="text-white/85 text-sm mt-1">Absen kegiatan dengan bukti foto untuk verifikasi kehadiran.</p>
            </div>
          </div>
          <button onClick={handleExportExcel}
            className="flex items-center gap-2 bg-white text-[#6C63FF] px-4 py-2.5 rounded-xl font-bold text-sm shadow-lg hover:bg-slate-50 transition-all group">
            <FileSpreadsheet className="w-4 h-4" /> Export Excel
            <Download className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
          </button>
        </div>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="group bg-white rounded-2xl p-5 border border-slate-100 hover:border-[#6C63FF]/30 hover:shadow-xl transition-all duration-300 relative">
              <div className="absolute top-3 right-3"><InfoTooltip id={`stat-${i}`} text={stat.tooltip} /></div>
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

      {/* TABS */}
      <div className="bg-white rounded-2xl border border-slate-100 p-2 inline-flex gap-1">
        <button onClick={() => setActiveTab('pending')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
            activeTab === 'pending' ? 'bg-[#6C63FF] text-white shadow-lg shadow-[#6C63FF]/25' : 'text-slate-500 hover:bg-slate-50'
          }`}>
          <AlertCircle className="w-4 h-4" /> Belum Diabsen
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${activeTab === 'pending' ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'}`}>
            {kegiatanBelumDiabsen.length}
          </span>
        </button>
        <button onClick={() => setActiveTab('riwayat')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
            activeTab === 'riwayat' ? 'bg-[#6C63FF] text-white shadow-lg shadow-[#6C63FF]/25' : 'text-slate-500 hover:bg-slate-50'
          }`}>
          <History className="w-4 h-4" /> Riwayat Absensi
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${activeTab === 'riwayat' ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'}`}>
            {riwayatKegiatan.length}
          </span>
        </button>
      </div>

      {/* FILTER */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-[#6C63FF]" />
          <p className="text-sm font-bold text-slate-800">Pencarian & Filter</p>
          <InfoTooltip id="filter-info" text="Cari kegiatan berdasarkan nama atau filter berdasarkan kategori." />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama kegiatan..."
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:border-[#6C63FF] outline-none" />
          </div>
          <div className="relative">
            <select value={filterKategori} onChange={(e) => setFilterKategori(e.target.value)}
              className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:border-[#6C63FF] outline-none cursor-pointer">
              <option value="semua">Semua Kategori</option>
              {[...new Set(kegiatanList.map((k) => k.kategori))].map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* CONTENT */}
      {activeTab === 'pending' ? (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center">
              <AlertCircle className="w-4 h-4 text-orange-600" />
            </div>
            <h2 className="font-bold text-slate-800 text-base">Daftar Kegiatan yang Belum Diabsen</h2>
          </div>
          {filteredBelum.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center">
              <div className="w-20 h-20 rounded-3xl bg-emerald-50 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10 text-emerald-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Semua Kegiatan Sudah Diabsen Hari Ini! 🎉</h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto">Anda telah menyelesaikan semua absensi kegiatan untuk hari ini.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredBelum.map(kegiatan => (<KegiatanCard key={kegiatan.id} kegiatan={kegiatan} isPending={true} />))}
            </div>
          )}
        </div>
      ) : (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
              <History className="w-4 h-4 text-emerald-600" />
            </div>
            <h2 className="font-bold text-slate-800 text-base">Riwayat Absensi Kegiatan</h2>
          </div>
          {filteredRiwayat.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center">
              <div className="w-20 h-20 rounded-3xl bg-slate-50 flex items-center justify-center mx-auto mb-4">
                <History className="w-10 h-10 text-slate-300" />
              </div>
              <h3 className="text-lg font-bold text-slate-700 mb-2">Belum Ada Riwayat Absensi Kegiatan</h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto">Riwayat absensi akan muncul di sini.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredRiwayat.map(kegiatan => (<KegiatanCard key={kegiatan.id} kegiatan={kegiatan} isPending={false} />))}
            </div>
          )}
        </div>
      )}

      {/* MODALS */}
      {AbsenModal()}
      {PreviewFotoModal()}
      <Toast />
    </div>
  );
}

// Loads /mentor/kegiatan (Laravel API) and hands it to the page as `apiData`.
export default function AbsenKegiatan(props) {
  const { data, loading, error, reload } = useApi('/mentor/kegiatan');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <AbsenKegiatanView {...props} apiData={data} reload={reload} />;
}
