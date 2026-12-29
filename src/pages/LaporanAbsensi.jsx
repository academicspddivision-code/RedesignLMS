import React, { useState, useMemo } from 'react';
import {
  CalendarDays, Download, RefreshCw, Search, CheckCircle2, Clock, AlertCircle, XCircle, Info, Eye, Filter, Mail,
  BookOpen,
} from 'lucide-react';

import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';
import BackButton from '../components/BackButton';
import { downloadCsv } from '../lib/csv';
import { useToast } from '../components/Toast';
import Halaman from '../components/Halaman';
function LaporanAbsensiView({ apiData, reload }) {
  // State untuk filter
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('Semua Kursus');
  const [statusFilter, setStatusFilter] = useState('Semua Status');

  // State interaktif
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  
  const [toast, notify] = useToast();
  const ekspor = (nama, baris) => { downloadCsv(nama, baris); notify('success', `${baris.length - 1} baris diunduh.`); };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await reload();
    setIsRefreshing(false);
  };

  // Rekap absensi peserta sekolah (tabel attendances), dari GET /api/v1/sekolah/laporan-absensi
  const dataAbsensi = apiData;
  const kursusOptions = [...new Set(dataAbsensi.map((d) => d.kursus))].filter((k) => k && k !== '-').sort();

  // Helper untuk render badge status dengan warna yang sesuai
  const renderStatusBadge = (status) => {
    switch(status) {
      case 'HADIR':
        return <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-600 border border-emerald-200 px-2.5 py-1 rounded-lg text-[10px] font-bold"><CheckCircle2 className="w-3.5 h-3.5" /> HADIR</span>;
      case 'IZIN':
        return <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-600 border border-amber-200 px-2.5 py-1 rounded-lg text-[10px] font-bold"><Clock className="w-3.5 h-3.5" /> IZIN</span>;
      case 'SAKIT':
        return <span className="inline-flex items-center gap-1 bg-sky-50 text-sky-600 border border-sky-200 px-2.5 py-1 rounded-lg text-[10px] font-bold"><AlertCircle className="w-3.5 h-3.5" /> SAKIT</span>;
      default:
        return <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-1 rounded-lg text-[10px] font-bold"><XCircle className="w-3.5 h-3.5" /> ALFA</span>;
    }
  };

  // LOGIKA FILTER OTOMATIS
  const filteredData = useMemo(() => {
    return dataAbsensi.filter((item) => {
      const matchSearch = String(item.nama ?? '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          String(item.email ?? '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchCourse = courseFilter === 'Semua Kursus' || item.kursus === courseFilter;
      const wanted = statusFilter === 'Tidak Hadir' ? 'ALFA' : statusFilter.toUpperCase();
      const matchStatus = statusFilter === 'Semua Status' || item.status.toUpperCase() === wanted;
      
      // Filter tanggal disesuaikan dengan format jika ada
      const matchDate = dateFilter === '' || item.tanggal.includes(dateFilter);

      return matchSearch && matchCourse && matchStatus && matchDate;
    });
  }, [dataAbsensi, searchQuery, dateFilter, courseFilter, statusFilter]);


  return (
    <div className="w-full pb-16 animate-in fade-in duration-500 font-sans space-y-6">
      {toast}
      
      {/* ========================================================= */}
      {/* KONDISI 1: TAMPILAN DETAIL SISWA                          */}
      {/* ========================================================= */}
      {selectedStudent ? (
        <div className="space-y-6 animate-in slide-in-from-right-8 duration-500 fade-in">
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <BackButton onClick={() => setSelectedStudent(null)} label="Kembali ke Data Absensi" />
              <h1 className="text-xl sm:text-2xl font-bold text-slate-800 leading-snug">Riwayat Absensi Siswa</h1>
            </div>
            <button type="button"
              onClick={() => ekspor(`riwayat-absensi-${selectedStudent.nama}.csv`, [['Tanggal', 'Materi', 'Status'], ...selectedStudent.riwayat.map((r) => [r.tgl, r.materi, r.status])])}
              disabled={!selectedStudent.riwayat.length}
              className="disabled:opacity-50 disabled:pointer-events-none bg-emerald-50 hover:bg-emerald-500 text-emerald-600 hover:text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-2 border border-emerald-200 transform hover:-translate-y-0.5"
            >
              <Download className="w-4 h-4" /> Export Riwayat Siswa
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Profil Card */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col items-center text-center relative overflow-hidden">
              <div className="absolute top-0 w-full h-24 bg-gradient-to-r from-[#7B61FF]/20 to-[#00BCD4]/20"></div>
              
              <div className={`w-24 h-24 rounded-full ${selectedStudent.color} text-white flex items-center justify-center text-3xl font-bold shadow-lg mt-6 relative z-10 border-4 border-white`}>
                {selectedStudent.inisial}
              </div>
              
              <h2 className="text-xl font-bold text-slate-800 mt-4">{selectedStudent.nama}</h2>
              <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold mt-2">
                {selectedStudent.role}
              </span>

              <div className="w-full mt-6 space-y-3">
                <div className="flex items-center gap-3 text-sm text-slate-600 bg-slate-50 p-3 rounded-xl">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <span className="font-medium">{selectedStudent.email}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-600 bg-slate-50 p-3 rounded-xl">
                  <BookOpen className="w-4 h-4 text-slate-400" />
                  <span className="font-medium">{selectedStudent.kursus}</span>
                </div>
              </div>
            </div>

            {/* Statistik Kehadiran Card */}
            <div className="lg:col-span-2 flex flex-col gap-6">
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col justify-between h-full">
                <div>
                  <h3 className="font-bold text-slate-800 text-base mb-1">Tingkat Kehadiran</h3>
                  <p className="text-xs text-slate-400 mb-6">Persentase partisipasi siswa dalam kelas ini.</p>
                </div>
                
                <div className="flex flex-col sm:flex-row items-center gap-8">
                  {/* Circular Progress Dummy */}
                  <div className="relative w-32 h-32 flex shrink-0 items-center justify-center rounded-full bg-emerald-50 border-[8px] border-emerald-500">
                    <div className="text-center">
                      <span className="text-2xl font-bold text-slate-800">
                        {selectedStudent.statistik.total ? `${Math.round((selectedStudent.statistik.hadir / selectedStudent.statistik.total) * 100)}%` : '–'}
                      </span>
                    </div>
                  </div>

                  <div className="w-full grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Total Hadir</p>
                      <p className="text-xl font-bold text-emerald-600 mt-1">{selectedStudent.statistik.hadir} <span className="text-sm font-medium text-slate-400">Sesi</span></p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Total Izin</p>
                      <p className="text-xl font-bold text-amber-500 mt-1">{selectedStudent.statistik.izin} <span className="text-sm font-medium text-slate-400">Sesi</span></p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Total Sakit</p>
                      <p className="text-xl font-bold text-sky-500 mt-1">{selectedStudent.statistik.sakit} <span className="text-sm font-medium text-slate-400">Sesi</span></p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Total Alfa</p>
                      <p className="text-xl font-bold text-rose-500 mt-1">{selectedStudent.statistik.alfa} <span className="text-sm font-medium text-slate-400">Sesi</span></p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tabel Riwayat Halaman Detail */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
             <div className="p-6 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-base">Riwayat Pertemuan</h3>
             </div>
             <Halaman rows={selectedStudent.riwayat} awal={selectedStudent.id}>{(tampil, mulai) => (
               <div className="overflow-x-auto w-full">
                  <table className="w-full text-left border-collapse whitespace-nowrap">
                    <thead>
                      <tr className="bg-slate-50 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-4 px-6 w-12 text-center">#</th>
                        <th className="py-4 px-6">Tanggal</th>
                        <th className="py-4 px-6">Materi / Topik Pembahasan</th>
                        <th className="py-4 px-6">Status Kehadiran</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {tampil.map((row, index) => (
                        <tr key={index} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-4 px-6 text-center text-xs font-medium text-slate-400">{mulai + index + 1}</td>
                          <td className="py-4 px-6 text-sm font-bold text-slate-700">{row.tgl}</td>
                          <td className="py-4 px-6 text-sm text-slate-600">{row.materi}</td>
                          <td className="py-4 px-6">{renderStatusBadge(row.status)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
               </div>
             )}</Halaman>
          </div>
        </div>

      ) : (

        /* ========================================================= */
        /* KONDISI 2: TAMPILAN UTAMA (Daftar Absensi & Filter)       */
        /* ========================================================= */
        <div className="space-y-6 animate-in slide-in-from-left-8 duration-500 fade-in">
          
          {/* HEADER SECTION */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 flex items-center gap-3">
                <CalendarDays className="w-8 h-8 text-[#7B61FF]" /> Laporan Absensi Siswa
              </h1>
              <div className="text-slate-500 text-sm mt-1">
                Kelola dan pantau kehadiran siswa secara real-time.
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="bg-white text-slate-600 px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 shadow-sm flex items-center gap-2">
                Total Data: <span className="text-[#7B61FF] text-sm">{filteredData.length}</span>
              </span>
            </div>
          </div>

          {/* METRIC CARDS (Dengan Info Tooltip) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Hadir */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm relative overflow-visible group">
              <div className="absolute -right-4 -top-4 w-20 h-20 bg-emerald-50 rounded-full transition-transform duration-500 group-hover:scale-[2] pointer-events-none z-0"></div>
              
              {/* Tooltip Info Hover */}
              <div className="absolute top-4 right-4 z-20 cursor-help group/tooltip">
                <Info className="w-4 h-4 text-slate-300 hover:text-emerald-500 transition-colors" />
                <div className="absolute bottom-full right-1/2 translate-x-1/2 mb-2 w-48 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 pointer-events-none group-hover/tooltip:opacity-100 transition-opacity duration-200 text-center shadow-xl">
                  Total siswa yang hadir tepat waktu atau sesuai jadwal.
                </div>
              </div>

              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider relative z-10 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Hadir
              </p>
              <p className="text-3xl font-bold text-slate-800 mt-2 relative z-10">182</p>
            </div>
            
            {/* Izin */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm relative overflow-visible group">
              <div className="absolute -right-4 -top-4 w-20 h-20 bg-amber-50 rounded-full transition-transform duration-500 group-hover:scale-[2] pointer-events-none z-0"></div>
              
              <div className="absolute top-4 right-4 z-20 cursor-help group/tooltip">
                <Info className="w-4 h-4 text-slate-300 hover:text-amber-500 transition-colors" />
                <div className="absolute bottom-full right-1/2 translate-x-1/2 mb-2 w-48 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 pointer-events-none group-hover/tooltip:opacity-100 transition-opacity duration-200 text-center shadow-xl">
                  Siswa yang memberikan surat izin/keterangan sebelum kelas dimulai.
                </div>
              </div>

              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider relative z-10 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-500" /> Izin
              </p>
              <p className="text-3xl font-bold text-slate-800 mt-2 relative z-10">12</p>
            </div>

            {/* Sakit */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm relative overflow-visible group">
              <div className="absolute -right-4 -top-4 w-20 h-20 bg-sky-50 rounded-full transition-transform duration-500 group-hover:scale-[2] pointer-events-none z-0"></div>
              
              <div className="absolute top-4 right-4 z-20 cursor-help group/tooltip">
                <Info className="w-4 h-4 text-slate-300 hover:text-sky-500 transition-colors" />
                <div className="absolute bottom-full right-1/2 translate-x-1/2 mb-2 w-48 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 pointer-events-none group-hover/tooltip:opacity-100 transition-opacity duration-200 text-center shadow-xl">
                  Siswa yang absen karena alasan kesehatan (sakit).
                </div>
              </div>

              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider relative z-10 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-sky-500" /> Sakit
              </p>
              <p className="text-3xl font-bold text-slate-800 mt-2 relative z-10">4</p>
            </div>

            {/* Tidak Hadir */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm relative overflow-visible group">
              <div className="absolute -right-4 -top-4 w-20 h-20 bg-rose-50 rounded-full transition-transform duration-500 group-hover:scale-[2] pointer-events-none z-0"></div>
              
              <div className="absolute top-4 right-4 z-20 cursor-help group/tooltip">
                <Info className="w-4 h-4 text-slate-300 hover:text-rose-500 transition-colors" />
                <div className="absolute bottom-full right-1/2 translate-x-1/2 mb-2 w-48 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 pointer-events-none group-hover/tooltip:opacity-100 transition-opacity duration-200 text-center shadow-xl">
                  Siswa yang tidak hadir tanpa keterangan yang jelas (Alfa).
                </div>
              </div>

              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider relative z-10 flex items-center gap-1.5">
                <XCircle className="w-4 h-4 text-rose-500" /> Tidak Hadir
              </p>
              <p className="text-3xl font-bold text-slate-800 mt-2 relative z-10">1</p>
            </div>
          </div>

          {/* FILTER SECTION (Auto-Filter & Search di Kanan Atas) */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#7B61FF] to-[#00BCD4]"></div>
            
            {/* Header Filter: Title di Kiri, Search & Export di Kanan */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-[#7B61FF]" />
                <h3 className="text-base font-bold text-slate-800">Filter Pencarian Data</h3>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
                {/* Search Bar Pindah ke Sini */}
                <div className="relative w-full sm:w-72">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-4 w-4 text-slate-400" />
                  </div>
                  <input 
                    type="text" 
                    placeholder="Cari nama atau email..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="block w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7B61FF]/30 transition-all font-medium text-slate-700"
                  />
                </div>
                
                <button type="button" disabled={!filteredData.length} onClick={() => ekspor('laporan-absensi.csv', [['Nama', 'Email', 'Kursus', 'Tanggal', 'Status'], ...filteredData.map((d) => [d.nama, d.email, d.kursus, d.tanggal, d.status])])} className="disabled:opacity-50 disabled:pointer-events-none w-full sm:w-auto flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#00BCD4] text-white hover:bg-[#00a3b8] shadow-md shadow-[#00BCD4]/20 transition-transform transform hover:-translate-y-0.5">
                  <Download className="w-4 h-4" /> Export CSV
                </button>
              </div>
            </div>

            {/* Dropdown Filters (Otomatis Filter saat onChange) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Tanggal</label>
                <input 
                  type="date" 
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]/30 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Kursus / Kegiatan</label>
                <select 
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]/30 transition-all cursor-pointer appearance-none"
                >
                  <option>Semua Kursus</option>
                  {kursusOptions.map((k) => <option key={k}>{k}</option>)}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Status Kehadiran</label>
                <select 
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]/30 transition-all cursor-pointer appearance-none"
                >
                  <option>Semua Status</option>
                  <option>Hadir</option>
                  <option>Izin</option>
                  <option>Sakit</option>
                  <option>Tidak Hadir</option>
                </select>
              </div>
            </div>
          </div>

          {/* DATA TABLE SECTION */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-white">
              <h2 className="text-base font-bold text-slate-800">Detail Data Absensi</h2>
              <button type="button" aria-label="Refresh Data" 
                onClick={handleRefresh}
                className={`text-slate-400 hover:text-[#7B61FF] p-2 bg-slate-50 rounded-lg border border-slate-100 shadow-sm transition-all ${isRefreshing ? 'animate-spin text-[#7B61FF]' : ''}`}
                title="Refresh Data"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <Halaman rows={filteredData} awal={filteredData}>{(tampil, mulai) => (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse whitespace-nowrap">
                  <thead>
                    <tr className="bg-white border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-4 px-6 w-12 text-center">#</th>
                      <th className="py-4 px-6">Nama Siswa</th>
                      <th className="py-4 px-6">Role & Kursus</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6">Tanggal</th>
                      <th className="py-4 px-6 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredData.length > 0 ? (
                      tampil.map((row, index) => (
                        <tr key={row.id} className="hover:bg-slate-50/70 transition-colors group">
                        
                          <td className="py-4 px-6 text-center text-xs font-medium text-slate-400">
                            {mulai + index + 1}
                          </td>
                        
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-full ${row.color} text-white flex items-center justify-center text-xs font-bold shadow-sm shrink-0`}>
                                {row.inisial}
                              </div>
                              <div className="flex flex-col">
                                <span className="text-sm font-bold text-slate-800">{row.nama}</span>
                                <span className="text-xs text-slate-400">{row.email}</span>
                              </div>
                            </div>
                          </td>
                        
                          <td className="py-4 px-6 align-middle">
                            <div className="flex flex-col gap-1 items-start">
                              <span className="border border-slate-200 text-slate-500 bg-white px-2 py-0.5 rounded text-[9px] font-bold tracking-wider">
                                {row.role}
                              </span>
                              <span className="text-sm font-medium text-slate-700">{row.kursus}</span>
                            </div>
                          </td>
                        
                          <td className="py-4 px-6 align-middle">
                            {renderStatusBadge(row.status)}
                          </td>
                        
                          <td className="py-4 px-6 align-middle">
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-slate-700">{row.tanggal}</span>
                              <span className="text-[11px] text-slate-400">{row.hari}</span>
                            </div>
                          </td>
                        
                          <td className="py-4 px-6 align-middle text-right">
                            {/* Tombol Detail Memicu Transisi ke Halaman Detail */}
                            <button type="button" 
                              onClick={() => setSelectedStudent(row)}
                              className="bg-white hover:bg-indigo-50 text-[#7B61FF] border border-indigo-100 px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 shadow-sm transform group-hover:-translate-y-0.5"
                            >
                              <Eye className="w-3.5 h-3.5" /> Detail
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="py-16 text-center text-slate-400 text-sm">
                          Tidak ada data absensi yang sesuai dengan filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}</Halaman>
          </div>
        </div>
      )}
    </div>
  );
}

// Loads /sekolah/laporan-absensi (Laravel API) and hands it to the page as `apiData`.
export default function LaporanAbsensi(props) {
  const { data, loading, error, reload } = useApi('/sekolah/laporan-absensi');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <LaporanAbsensiView {...props} apiData={data} reload={reload} />;
}
