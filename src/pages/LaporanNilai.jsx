import React, { useState } from 'react';
import { 
  Award, 
  Search, 
  Filter, 
  Eye, 
  Download, 
  Info,
  FileSpreadsheet,
  Users,
  BarChart2,
  Percent
} from 'lucide-react';

import { useApi } from '../lib/useApi';
import { downloadCsv } from '../lib/csv';
import ApiState from '../components/ApiState';
import BackButton from '../components/BackButton';
import Halaman from '../components/Halaman';
function LaporanNilaiView({ apiData, reload }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua Status');
  
  // State untuk berpindah ke Detail Bento Grid
  const [selectedKelas, setSelectedKelas] = useState(null);

  // State interaktif untuk filter grafik kriteria
  const [activeChartFilter, setActiveChartFilter] = useState('total');

  // State untuk Tooltip pada titik Grafik
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // Data Dummy Laporan Nilai
  const dataLaporanNilai = apiData;

  // ---- Export ----
  // Per-class PDF/Excel use the existing Blade exports (sekolah.reports.nilai.*) when the
  // course belongs to this school; otherwise a CSV is built from the data on screen.
  const exportKelasDetail = (kelas) => {
    if (kelas.exportExcelUrl) { window.location.assign(kelas.exportExcelUrl); return; }
    const meetings = kelas.pertemuan || [];
    const header = ['No', 'Nama', 'Kelas', 'Rata-rata Kreativitas', 'Rata-rata Program', 'Rata-rata Desain', 'Rata-rata Total',
      ...meetings.map((m) => `P${m.no} Total`)];
    const rows = (kelas.tabelSiswa || []).map((r) => [r.no, r.nama, r.kelas, r.p1?.c, r.p1?.p, r.p1?.d, r.p1?.t,
      ...meetings.map((m) => r.pertemuan?.[m.id]?.t ?? '')]);
    downloadCsv(`nilai-${kelas.kodeUnik || kelas.namaKelas}.csv`, [header, ...rows]);
  };
  const exportKelasPdf = (kelas) => {
    if (kelas.exportPdfUrl) { window.location.assign(kelas.exportPdfUrl); return; }
    exportKelasDetail(kelas);
  };
  const exportSemua = (list) => {
    const header = ['Kursus', 'Kode', 'Mentor', 'Status', 'Jumlah Siswa', 'Rata-rata Kelas', 'Progres Pengisian'];
    const rows = list.map((k) => [k.namaKelas, k.kodeUnik, k.mentor, k.status, k.ringkasan?.jumlahSiswa, k.ringkasan?.rataRataKelas, k.ringkasan?.progresPengisian]);
    downloadCsv('rekap-nilai-sekolah.csv', [header, ...rows]);
  };

  const filteredData = dataLaporanNilai.filter(item => {
    const matchSearch = String(item.namaKelas ?? '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                        String(item.mentor ?? '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = filterStatus === 'Semua Status' || item.status === filterStatus;
    return matchSearch && matchStatus;
  });

  // Dataset nilai rata-rata per pertemuan (tabel scores), dihitung server: selectedKelas.chart
  const CHART_COLORS = { total: '#0F172A', creativity: '#7B61FF', program: '#00BCD4', design: '#F43F5E' };
  const chartDatasets = Object.fromEntries(Object.entries(CHART_COLORS).map(([key, color]) => {
    const points = selectedKelas?.chart?.[key]?.length ? selectedKelas.chart[key] : [0];
    const step = points.length > 1 ? 440 / (points.length - 1) : 0;
    const xs = points.map((_, i) => (points.length > 1 ? 30 + i * step : 250));
    const pathD = points.map((v, i) => `${i ? 'L' : 'M'} ${xs[i]} ${140 - v * 1.2}`).join(' ');
    return [key, { color, points, xs, pathD }];
  }));
  const meetingLabels = selectedKelas?.pertemuan ?? [];

  // Menentukan mana saja kurva yang akan dirender (Jika 'total', tampilkan semuanya)
  const keysToRender = activeChartFilter === 'total' 
    ? ['creativity', 'program', 'design', 'total'] 
    : [activeChartFilter];

  return (
    <div className="w-full pb-16 animate-in fade-in duration-500 font-sans">
      
      {/* ========================================================= */}
      {/* KONDISI 1: TAMPILAN DETAIL KELAS (BENTO GRID STYLE)         */}
      {/* ========================================================= */}
      {selectedKelas ? (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-500 fade-in">
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <BackButton onClick={() => setSelectedKelas(null)} label="Kembali ke Daftar Laporan" />
              <h1 className="text-xl sm:text-2xl font-bold text-slate-800 leading-snug">Detail Laporan Nilai</h1>
            </div>
            <button type="button" 
              onClick={() => exportKelasPdf(selectedKelas)}
              className="bg-[#7B61FF] hover:bg-[#684be3] text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-[#7B61FF]/30 transition-all flex items-center gap-2 transform hover:-translate-y-0.5"
            >
              <Download className="w-4 h-4" /> Unduh Laporan Lengkap
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <span className="bg-[#7B61FF]/10 text-[#7B61FF] text-xs font-bold px-3 py-1 rounded-lg uppercase tracking-wider">
                      {selectedKelas.program} • {selectedKelas.jenjang}
                    </span>
                    <h2 className="text-2xl font-bold text-slate-800 mt-2">Detail Kursus: {selectedKelas.namaKelas}</h2>
                  </div>
                  <span className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-lg text-xs font-bold">
                    {selectedKelas.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-100 mb-6">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Kode Unik</p>
                    <p className="text-sm font-bold text-slate-700 mt-0.5">{selectedKelas.kodeUnik}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Mentor</p>
                    <p className="text-sm font-bold text-slate-700 mt-0.5">{selectedKelas.mentor}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Kategori</p>
                    <p className="text-sm font-bold text-slate-700 mt-0.5">{selectedKelas.kategori}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Level</p>
                    <p className="text-sm font-bold text-slate-700 mt-0.5">{selectedKelas.level}</p>
                  </div>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed">
                  <strong>Deskripsi:</strong> {selectedKelas.deskripsi}
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-[#7B61FF] to-[#937BFF] rounded-3xl p-6 sm:p-8 shadow-sm text-white flex flex-col justify-between relative overflow-hidden">
              <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
              
              <div className="relative z-10">
                <h3 className="font-bold text-lg mb-6 flex items-center justify-between">
                  <span>Ringkasan Nilai</span>
                  <Award className="w-5 h-5 text-amber-300" />
                </h3>
                <div className="grid grid-cols-3 gap-2 text-center mb-6">
                  <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/20">
                    <Users className="w-4 h-4 mx-auto mb-1 text-white/80" />
                    <p className="text-[9px] text-white/70 font-bold uppercase">Siswa</p>
                    <p className="text-xl font-bold mt-0.5">{selectedKelas.ringkasan.jumlahSiswa}</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/20">
                    <BarChart2 className="w-4 h-4 mx-auto mb-1 text-white/80" />
                    <p className="text-[9px] text-white/70 font-bold uppercase">Rata-rata</p>
                    <p className="text-xl font-bold mt-0.5">{selectedKelas.ringkasan.rataRataKelas || selectedKelas.rataRata}</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/20">
                    <Percent className="w-4 h-4 mx-auto mb-1 text-white/80" />
                    <p className="text-[9px] text-white/70 font-bold uppercase">Progres</p>
                    <p className="text-xl font-bold mt-0.5">{selectedKelas.ringkasan.progresPengisian}</p>
                  </div>
                </div>
              </div>
              <div className="relative z-10 pt-4 border-t border-white/20">
                <p className="text-[10px] text-white/80 font-bold mb-2">KRITERIA PENILAIAN:</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedKelas.kriteria.map((krit, idx) => (
                    <span key={idx} className="bg-white/20 text-white px-2.5 py-1 rounded-lg text-[10px] font-bold">
                      {krit.nama}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* DIAGRAM INTERAKTIF */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col justify-between">
              <div>
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 mb-6">
                  <div>
                    <h3 className="font-bold text-slate-800 text-base">Perkembangan Rata-rata Nilai Kelas</h3>
                    <p className="text-xs text-slate-400">Tren skor berdasarkan kriteria terpilih.</p>
                  </div>
                  <div className="flex flex-wrap gap-1 bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
                    {['total', 'creativity', 'program', 'design'].map((filter) => (
                      <button type="button" 
                        key={filter}
                        onClick={() => setActiveChartFilter(filter)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all duration-300 capitalize ${activeChartFilter === filter ? (filter === 'total' ? 'bg-slate-900 text-white shadow-sm' : filter === 'creativity' ? 'bg-[#7B61FF] text-white shadow-sm' : filter === 'program' ? 'bg-[#00BCD4] text-white shadow-sm' : 'bg-rose-500 text-white shadow-sm') : 'text-slate-500 hover:text-slate-800'}`}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-64 bg-slate-50/50 border border-slate-100 rounded-2xl p-5 relative flex flex-col justify-between overflow-hidden">
                  <div className="absolute inset-x-6 inset-y-6 flex flex-col justify-between text-[10px] text-slate-300 pointer-events-none">
                    <div className="border-b border-slate-200/80 pb-1">100</div>
                    <div className="border-b border-slate-200/80 pb-1">75</div>
                    <div className="border-b border-slate-200/80 pb-1">50</div>
                    <div className="border-b border-slate-200/80 pb-1">25</div>
                    <div>0</div>
                  </div>

                  {/* SVG Kurva Dinamis & Tooltip Interaktif */}
                  <div className="relative z-10 w-full h-full flex items-end px-4">
                    <svg className="w-full h-36 overflow-visible" viewBox="0 0 500 150">
                      <defs>
                        {Object.entries(chartDatasets).map(([key, data]) => (
                          <linearGradient key={`grad-${key}`} id={`grad-${key}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={data.color} stopOpacity="0.4" />
                            <stop offset="100%" stopColor={data.color} stopOpacity="0.0" />
                          </linearGradient>
                        ))}
                      </defs>

                      {keysToRender.map((key) => {
                        const dataset = chartDatasets[key];
                        return (
                          <g key={key} className="transition-all duration-500 ease-in-out">
                            {/* Area Fill */}
                            <path 
                              d={`${dataset.pathD} L ${dataset.xs[dataset.xs.length - 1]} 140 L ${dataset.xs[0]} 140 Z`}
                              fill={`url(#grad-${key})`} 
                              className="transition-all duration-500 ease-in-out"
                            />
                            {/* Line Stroke */}
                            <path 
                              d={dataset.pathD} 
                              fill="none" 
                              stroke={dataset.color} 
                              strokeWidth="3.5" 
                              strokeLinecap="round"
                              className="transition-all duration-500 ease-in-out"
                            />
                            {/* Titik Hover Interaktif */}
                            {dataset.points.map((val, idx) => {
                              const cx = dataset.xs[idx];
                              const cy = 140 - val * 1.2;
                              return (
                                <g 
                                  key={`pt-${key}-${idx}`}
                                  onMouseEnter={() => setHoveredPoint({ x: cx, y: cy, val, label: key, meet: idx + 1, color: dataset.color })}
                                  onMouseLeave={() => setHoveredPoint(null)}
                                  className="cursor-pointer group"
                                >
                                  {/* Titik Terlihat */}
                                  <circle 
                                    cx={cx} 
                                    cy={cy} 
                                    r="5" 
                                    fill={dataset.color} 
                                    className="transition-transform duration-300 group-hover:scale-[1.7] transform-gpu origin-center" 
                                  />
                                  {/* Area Deteksi Hover Lebih Lebar (Tak Terlihat) */}
                                  <circle cx={cx} cy={cy} r="15" fill="transparent" />
                                </g>
                              )
                            })}
                          </g>
                        )
                      })}

                      {/* Render Tooltip di Atas Grafik (Mencegah Tertimpa Garis) */}
                      {hoveredPoint && (
                        <g className="animate-in fade-in zoom-in duration-200 pointer-events-none">
                          {/* Kotak Latar Tooltip */}
                          <rect 
                            x={Math.max(5, Math.min(415, hoveredPoint.x - 45))} 
                            y={hoveredPoint.y - 48} 
                            width="90" 
                            height="38" 
                            rx="6" 
                            fill="#1E293B" 
                            className="shadow-2xl"
                          />
                          {/* Segitiga Panah Tooltip */}
                          <polygon 
                            points={`${hoveredPoint.x - 6},${hoveredPoint.y - 10} ${hoveredPoint.x + 6},${hoveredPoint.y - 10} ${hoveredPoint.x},${hoveredPoint.y - 4}`} 
                            fill="#1E293B" 
                          />
                          {/* Text Nama Kategori (Berdasarkan Warna Titik) */}
                          <text 
                            x={Math.max(50, Math.min(460, hoveredPoint.x))} 
                            y={hoveredPoint.y - 30} 
                            fill={hoveredPoint.color} 
                            fontSize="10" 
                            fontWeight="bold" 
                            textAnchor="middle" 
                            className="capitalize"
                          >
                            {hoveredPoint.label}
                          </text>
                          {/* Text Nilai Pertemuan */}
                          <text 
                            x={Math.max(50, Math.min(460, hoveredPoint.x))} 
                            y={hoveredPoint.y - 17} 
                            fill="#F1F5F9" 
                            fontSize="9" 
                            textAnchor="middle"
                          >
                            Pertemuan {hoveredPoint.meet}: <tspan fontWeight="bold">{hoveredPoint.val}</tspan>
                          </text>
                        </g>
                      )}
                    </svg>
                  </div>

                  <div className="relative z-10 flex justify-between text-[11px] font-bold text-slate-500 pt-2 px-1 border-t border-slate-200">
                    {meetingLabels.length === 0 && <span>Belum ada pertemuan</span>}
                    {meetingLabels.map((m) => (
                      <span key={m.id} title={m.judul}>{meetingLabels.length > 6 ? `P${m.no}` : `Pertemuan ${m.no}`}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-slate-800 text-base mb-1">Rata-rata Nilai Total Siswa</h3>
                <p className="text-xs text-slate-400 mb-6">Perbandingan performa kumulatif seluruh siswa.</p>
                <div className="h-64 bg-slate-50/50 border border-slate-100 rounded-2xl flex items-end justify-around p-6 gap-3">
                  {selectedKelas.tabelSiswa.map((siswa, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end w-full">
                      <div className="w-full max-w-[50px] bg-emerald-600 rounded-t-xl h-[85%] hover:bg-emerald-500 transition-all cursor-pointer relative group shadow-sm flex items-center justify-center animate-in slide-in-from-bottom-6 duration-700">
                        <span className="absolute -top-6 text-[10px] font-bold text-emerald-700 opacity-0 group-hover:opacity-100 transition-opacity">85.0</span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-600 truncate max-w-[70px]">{siswa.nama}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 sm:p-8 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Tabel Nilai Siswa per Pertemuan</h3>
                <p className="text-xs text-slate-400 mt-0.5">Matriks detail penilaian kriteria per sesi pertemuan.</p>
              </div>
              <button type="button" 
                onClick={() => exportKelasDetail(selectedKelas)}
                className="bg-emerald-50 hover:bg-emerald-500 text-emerald-600 hover:text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border border-emerald-200 transform hover:-translate-y-0.5"
              >
                <FileSpreadsheet className="w-4 h-4" /> Unduh Excel
              </button>
            </div>
            
            {/* Tabel Detail Dipertahankan Sesuai Aslinya */}
            <Halaman rows={selectedKelas.tabelSiswa} awal={selectedKelas.id}>{(tampil) => (
              <div className="overflow-x-auto">
                <table className="w-full text-center border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#7B61FF] text-white font-bold">
                      <th className="py-3 px-2 border-r border-indigo-400" rowSpan="2">NO</th>
                      <th className="py-3 px-4 border-r border-indigo-400 text-left" rowSpan="2">NAMA SISWA</th>
                      <th className="py-3 px-4 border-r border-indigo-400" rowSpan="2">KELAS</th>
                      <th className="py-2 px-2 border-b border-r border-indigo-400 bg-cyan-600" colSpan="4">PERTEMUAN 1<br/><span className="text-[9px] font-normal">01/08/2024</span></th>
                      <th className="py-2 px-2 border-b border-r border-indigo-400 bg-cyan-700" colSpan="4">PERTEMUAN 2<br/><span className="text-[9px] font-normal">08/08/2024</span></th>
                      <th className="py-2 px-2 border-b border-r border-indigo-400 bg-cyan-600" colSpan="4">PERTEMUAN 3<br/><span className="text-[9px] font-normal">15/08/2024</span></th>
                      <th className="py-2 px-2 border-b border-r border-indigo-400 bg-cyan-700" colSpan="4">PERTEMUAN 4<br/><span className="text-[9px] font-normal">22/08/2024</span></th>
                      <th className="py-2 px-2 border-b bg-cyan-600" colSpan="4">PERTEMUAN 5<br/><span className="text-[9px] font-normal">29/08/2024</span></th>
                    </tr>
                    <tr className="bg-cyan-500 text-white text-[10px]">
                      {[...Array(5)].map((_, i) => (
                        <React.Fragment key={i}>
                          <th className="py-1.5 px-1 border-r border-cyan-400" title="Creativity">C</th>
                          <th className="py-1.5 px-1 border-r border-cyan-400" title="Program">P</th>
                          <th className="py-1.5 px-1 border-r border-cyan-400" title="Design">D</th>
                          <th className={`py-1.5 px-1 ${i < 4 ? 'border-r border-cyan-400' : ''}`} title="Total">T</th>
                        </React.Fragment>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {tampil.map((row) => (
                      <tr key={row.no} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-2 border-r border-slate-100">{row.no}</td>
                        <td className="py-3 px-4 border-r border-slate-100 text-left font-bold">{row.nama}</td>
                        <td className="py-3 px-4 border-r border-slate-100">{row.kelas}</td>
                        <td className="py-3 px-1 border-r border-slate-100">{row.p1.c}</td>
                        <td className="py-3 px-1 border-r border-slate-100">{row.p1.p}</td>
                        <td className="py-3 px-1 border-r border-slate-100">{row.p1.d}</td>
                        <td className="py-3 px-1 border-r border-slate-200 font-bold bg-slate-50">{row.p1.t}</td>
                        {[...Array(4)].map((_, idx) => (
                          <React.Fragment key={idx}>
                            <td className="py-3 px-1 border-r border-slate-100 text-slate-300">-</td>
                            <td className="py-3 px-1 border-r border-slate-100 text-slate-300">-</td>
                            <td className="py-3 px-1 border-r border-slate-100 text-slate-300">-</td>
                            <td className="py-3 px-1 border-r border-slate-200 text-slate-300 bg-slate-50">-</td>
                          </React.Fragment>
                        ))}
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
        /* KONDISI 2: TAMPILAN UTAMA (Tabel Presisi & Sejajar)       */
        /* ========================================================= */
        <div className="space-y-6 animate-in slide-in-from-left-4 duration-500 fade-in">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 flex items-center gap-3">
                <Award className="w-8 h-8 text-[#7B61FF]" /> Laporan Nilai Peserta
              </h1>
              <div className="text-slate-500 text-sm mt-1 flex items-center gap-1.5">
                Pantau rekapitulasi nilai akademik dan kemajuan belajar seluruh kelas.
                <div className="relative group cursor-pointer inline-block ml-1">
                  <Info className="w-4 h-4 text-[#FCA341]" />
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-52 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20 pointer-events-none text-center shadow-xl">
                    Nilai diperbarui secara otomatis berdasarkan evaluasi dari mentor.
                  </div>
                </div>
              </div>
            </div>

            <button type="button" 
              onClick={() => exportSemua(dataLaporanNilai)}
              className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center justify-center gap-2 w-fit transform hover:-translate-y-0.5"
            >
              <Download className="w-4 h-4 text-slate-400" /> Ekspor Semua Nilai
            </button>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-slate-400" />
              </div>
              <input 
                type="text" 
                placeholder="Cari nama kelas atau mentor..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7B61FF]/20 transition-all text-slate-700 font-medium placeholder-slate-400"
              />
            </div>

            <div className="relative w-full md:w-48">
              <select 
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="appearance-none w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 text-sm font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]/20 cursor-pointer transition-all"
              >
                <option>Semua Status</option>
                <option>AKTIF</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-400">
                <Filter className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* MENGGUNAKAN TABLE STANDAR AGAR KOLOM PRESISI SEJAJAR */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <Halaman rows={filteredData} awal={`${searchQuery}|${filterStatus}`}>{(tampil) => (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse whitespace-nowrap min-w-[900px]">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-4 px-6 md:px-8">Nama Kelas</th>
                      <th className="py-4 px-6 md:px-8">Mentor</th>
                      <th className="py-4 px-6 md:px-8">Kategori & Program</th>
                      <th className="py-4 px-6 md:px-8 text-center">Status</th>
                      <th className="py-4 px-6 md:px-8">Periode</th>
                      <th className="py-4 px-6 md:px-8 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredData.length > 0 ? (
                      tampil.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors group">
                        
                          {/* Nama Kelas */}
                          <td className="py-4 px-6 md:px-8 align-middle">
                            <p className="font-bold text-sm text-slate-800">{item.namaKelas}</p>
                            <p className="text-xs text-slate-400 mt-1">Rata-rata: <strong className="text-[#7B61FF]">{item.rataRata}</strong></p>
                          </td>

                          {/* Mentor */}
                          <td className="py-4 px-6 md:px-8 align-middle">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-indigo-50 text-[#7B61FF] flex items-center justify-center text-xs font-bold shrink-0 shadow-sm">
                                {item.mentor.charAt(7)}
                              </div>
                              <span className="text-sm font-medium text-slate-600">{item.mentor}</span>
                            </div>
                          </td>

                          {/* Kategori & Program */}
                          <td className="py-4 px-6 md:px-8 align-middle">
                            <div className="flex flex-col items-start gap-1">
                              <span className="bg-slate-100 text-slate-600 px-2.5 py-1.5 rounded-lg text-xs font-bold inline-block leading-none">
                                {item.kategori}
                              </span>
                              <p className="text-xs text-slate-400 font-medium pl-1">{item.program}</p>
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-4 px-6 md:px-8 align-middle text-center">
                            <span className="bg-emerald-50 text-emerald-600 px-2.5 py-1 rounded-md text-[10px] font-bold">
                              {item.status}
                            </span>
                          </td>

                          {/* Periode */}
                          <td className="py-4 px-6 md:px-8 align-middle">
                            <p className="text-xs font-medium text-slate-500">{item.periode}</p>
                          </td>

                          {/* Aksi */}
                          <td className="py-4 px-6 md:px-8 align-middle text-right">
                            <button type="button" 
                              onClick={() => setSelectedKelas(item)}
                              className="bg-[#00BCD4]/10 hover:bg-[#00BCD4] text-[#00BCD4] hover:text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap transform group-hover:scale-105"
                            >
                              <Eye className="w-4 h-4" /> Detail Nilai
                            </button>
                          </td>

                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="py-20 text-center text-slate-400 text-sm">
                          Tidak ada data laporan nilai ditemukan.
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

// Loads /sekolah/laporan-nilai (Laravel API) and hands it to the page as `apiData`.
export default function LaporanNilai(props) {
  const { data, loading, error, reload } = useApi('/sekolah/laporan-nilai');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <LaporanNilaiView {...props} apiData={data} reload={reload} />;
}
