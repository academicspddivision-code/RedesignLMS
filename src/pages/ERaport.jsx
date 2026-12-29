import React from 'react';
import { Award, BookOpen, Clock, FileText, Download, Star } from 'lucide-react';

import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';
import { avatarFor } from '../lib/avatar';
import { API_ORIGIN } from '../lib/api';
import Halaman from '../components/Halaman';

const predikat = (v) => (v >= 90 ? 'Sangat Baik' : v >= 80 ? 'Baik' : v >= 70 ? 'Cukup' : v > 0 ? 'Perlu Bimbingan' : 'Belum Dinilai');

function ERaportView({ apiData, reload }) {
  const student = apiData.student;
  const comp = apiData.competency;
  // Data Riwayat Nilai & Rapor Siswa
  const raportHistory = apiData.raportHistory;

  // Data Pencapaian / Achievements
  const achievements = apiData.achievements;

  return (
    <div className="w-full pb-16 max-w-7xl mx-auto font-sans space-y-6">
      
      {/* --- HEADER TITLE --- */}
      <div>
        <h2 className="text-3xl font-bold text-slate-800 mb-1">E-Raport Saya</h2>
        <p className="text-slate-500 text-sm">Daftar rapor, rekapitulasi nilai, dan pencapaian belajar siswa.</p>
      </div>

      {/* =========================================
          BAGIAN ATAS: PROFIL SISWA & GRAFIK KOMPETENSI
          ========================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* 1. KARTU PROFIL SISWA (Gaya Kartu Biru Estetik) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] rounded-3xl p-8 text-white shadow-lg shadow-[#6C63FF]/20 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          
          <div>
            <div className="flex justify-between items-center mb-6">
              <span className="text-xs uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full font-bold backdrop-blur-sm">Siswa Aktif</span>
              <Award className="w-6 h-6 text-white/80" />
            </div>
            
            <div className="flex items-center gap-4 mb-6">
              <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 overflow-hidden flex items-center justify-center">
                <img
                  src={avatarFor(student.name)}
                  alt="Student Avatar"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="text-xl font-bold leading-tight">{student.name}</h3>
                <p className="text-xs text-white/80 mt-1">{[student.kelas, student.sekolah].filter(Boolean).join(' • ') || '-'}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-6 border-t border-white/20 text-center">
            <div className="bg-white/10 rounded-2xl p-3 backdrop-blur-sm">
              <p className="text-[10px] text-white/80 mb-1">Rata-rata Nilai</p>
              <p className="text-lg font-bold">{comp.total}</p>
            </div>
            <div className="bg-white/10 rounded-2xl p-3 backdrop-blur-sm">
              <p className="text-[10px] text-white/80 mb-1">Penilaian</p>
              <p className="text-lg font-bold">{comp.jumlahPenilaian}x</p>
            </div>
            <div className="bg-white/10 rounded-2xl p-3 backdrop-blur-sm">
              <p className="text-[10px] text-white/80 mb-1">Kehadiran</p>
              <p className="text-lg font-bold">{comp.kehadiran}%</p>
            </div>
          </div>
        </div>

        {/* 2. STATISTIK KOMPETENSI / LEARNING TIME (Kanan Atas) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-800 text-base">Grafik Kompetensi & Pemahaman Materi</h3>
            <span className="text-xs text-slate-400 font-medium">Dari {comp.jumlahPenilaian} penilaian mentor</span>
          </div>

          {/* Rata-rata per kriteria penilaian (tabel scores) */}
          <div className="space-y-4 my-auto">
            {[
              { label: 'Program / Logika Pemrograman', val: comp.program, bar: 'bg-[#6C63FF]', text: 'text-[#6C63FF]' },
              { label: 'Kreativitas', val: comp.kreativitas, bar: 'bg-emerald-500', text: 'text-emerald-500' },
              { label: 'Desain', val: comp.desain, bar: 'bg-orange-400', text: 'text-orange-400' },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                  <span>{row.label}</span>
                  <span className={row.text}>{row.val} ({predikat(row.val)})</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full ${row.bar} rounded-full`} style={{ width: `${Math.min(100, row.val)}%` }}></div>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
            <span>*Skala 0–100, rata-rata dari nilai tiap pertemuan.</span>
            <span className="font-bold text-slate-600">Status: {predikat(comp.total)}</span>
          </div>
        </div>
      </div>


      {/* =========================================
          REKAP CAPAIAN BELAJAR PER KURSUS (perKursus)
          ========================================= */}
      <RekapPerKursus list={apiData.perKursus || []} />

      {/* =========================================
          BAGIAN BAWAH: TABEL RAPOR & STATISTIK PENCAPAIAN
          ========================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* 1. LEARNING HISTORY / TABEL E-RAPORT (Kiri Bawah) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-slate-800 text-base">Riwayat E-Raport & Kursus</h3>
            <span className="text-xs bg-slate-100 text-slate-600 font-bold px-3 py-1 rounded-full">{raportHistory.length} Rapor Terbit</span>
          </div>

          <Halaman rows={raportHistory}>{(tampil) => (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase">
                    <th className="pb-3 pl-2">ID</th>
                    <th className="pb-3">Program / Kursus</th>
                    <th className="pb-3">Semester</th>
                    <th className="pb-3">Sertifikasi</th>
                    <th className="pb-3 pr-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-slate-50">
                  {raportHistory.length === 0 && (
                    <tr><td colSpan="5" className="py-10 text-center text-slate-400">Belum ada e-raport yang diterbitkan.</td></tr>
                  )}
                  {tampil.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 pl-2 font-bold text-slate-600">{item.noRaport}</td>
                      <td className="py-3.5 font-semibold text-slate-800">{item.course}</td>
                      <td className="py-3.5 text-slate-500">{item.semester}</td>
                      <td className="py-3.5">
                        <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold ${item.certification !== '-' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                          {item.certification}
                        </span>
                      </td>
                      <td className="py-3.5 pr-2 text-right">
                        {/* Existing Blade route: peserta.eraport.download (StudentEraportController@download, owner-checked) */}
                        {item.pdfAvailable === false ? (
                          <span className="text-[10px] font-bold text-slate-400" title="File PDF belum dibuat oleh admin">PDF belum tersedia</span>
                        ) : (
                          <a href={item.downloadUrl} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors inline-flex items-center gap-1 font-bold">
                            <Download className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </a>
                        )}
                        {item.lampiranUrl && <a href={`${API_ORIGIN}${item.lampiranUrl}`} className="mt-1 block text-[10px] font-bold text-blue-600 hover:underline">Unduh lampiran</a>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}</Halaman>
        </div>

        {/* 2. ACHIEVEMENTS & STATISTIC SUMMARY (Kanan Bawah) */}
        <div className="lg:col-span-5 flex flex-col space-y-6">
          
          {/* Achievements Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 text-base mb-4">Pencapaian (Achievements)</h3>
            
            <div className="space-y-4">
              {achievements.map((ach, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center flex-shrink-0 font-bold">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">{ach.title}</h4>
                      <p className="text-[10px] text-slate-400">{ach.desc}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-[#6C63FF]">{ach.progress}</span>
                    <div className="w-16 h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden">
                      <div className="h-full bg-[#6C63FF] rounded-full" style={{ width: ach.percentage }}></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Learning Statistic Summary Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 text-base mb-4">Statistik Belajar</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-2 text-slate-400 mb-1 text-xs">
                  <Clock className="w-3.5 h-3.5 text-[#6C63FF]" />
                  <span>Total Jam Belajar</span>
                </div>
                <p className="text-xl font-bold text-slate-800">40 Jam</p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-2 text-slate-400 mb-1 text-xs">
                  <Award className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Sertifikat Terbit</span>
                </div>
                <p className="text-xl font-bold text-slate-800">3 Rapor</p>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

const PREDIKAT_STYLE = {
  A: 'bg-emerald-50 text-emerald-600',
  B: 'bg-blue-50 text-blue-600',
  C: 'bg-amber-50 text-amber-600',
  D: 'bg-red-50 text-red-600',
};
const fmt = (v, suffix = '') => (v === null || v === undefined ? '–' : `${v}${suffix}`);

// Per-course recap: mentor scores, attendance, assignments, certificate, raport.
function RekapPerKursus({ list }) {
  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
      <div className="flex justify-between items-center mb-5">
        <div>
          <h3 className="font-bold text-slate-800 text-base">Rekap Capaian Belajar per Kursus</h3>
          <p className="text-xs text-slate-400 mt-0.5">Nilai dari mentor, kehadiran, dan tugas untuk setiap kursus yang Anda ikuti.</p>
        </div>
        <span className="text-xs bg-slate-100 text-slate-600 font-bold px-3 py-1 rounded-full">{list.length} Kursus</span>
      </div>

      {list.length === 0 ? (
        <div className="py-10 text-center">
          <BookOpen className="w-8 h-8 text-slate-200 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-600">Belum ada kursus yang diikuti</p>
          <p className="text-xs text-slate-400 mt-1">Rekap nilai akan muncul setelah Anda terdaftar di kursus dan mentor memberi nilai.</p>
        </div>
      ) : (
        <Halaman rows={list}>{(tampil) => (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase">
                  <th className="pb-3 pl-2">Kursus</th>
                  <th className="pb-3 text-center">Kreativitas</th>
                  <th className="pb-3 text-center">Program</th>
                  <th className="pb-3 text-center">Desain</th>
                  <th className="pb-3 text-center">Rata-rata</th>
                  <th className="pb-3 text-center">Kehadiran</th>
                  <th className="pb-3 text-center">Tugas</th>
                  <th className="pb-3 pr-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="text-xs divide-y divide-slate-50">
                {tampil.map((k) => (
                  <tr key={k.courseId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 pl-2">
                      <p className="font-semibold text-slate-800 line-clamp-1">{k.kursus}</p>
                      <p className="text-[10px] text-slate-400">{k.kategori} · {k.mentor} · {k.dinilai}/{k.pertemuan} pertemuan dinilai</p>
                    </td>
                    <td className="py-3.5 text-center text-slate-600">{fmt(k.nilai.kreativitas)}</td>
                    <td className="py-3.5 text-center text-slate-600">{fmt(k.nilai.program)}</td>
                    <td className="py-3.5 text-center text-slate-600">{fmt(k.nilai.desain)}</td>
                    <td className="py-3.5 text-center">
                      {k.nilai.rataRata === null ? (
                        <span className="text-[10px] font-bold text-slate-400">Belum dinilai</span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                          {k.nilai.rataRata}
                          <span className={`px-1.5 py-0.5 rounded text-[10px] ${PREDIKAT_STYLE[k.nilai.predikat] || ''}`}>{k.nilai.predikat}</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 text-center text-slate-600">
                      {k.kehadiran.total ? `${k.kehadiran.persen}% (${k.kehadiran.hadir}/${k.kehadiran.total})` : '–'}
                    </td>
                    <td className="py-3.5 text-center text-slate-600">
                      {k.tugas.total ? `${k.tugas.dikumpulkan}/${k.tugas.total}` : '–'}
                      {k.tugas.rataNilai !== null && <span className="block text-[10px] text-slate-400">rata-rata {k.tugas.rataNilai}</span>}
                    </td>
                    <td className="py-3.5 pr-2 text-right space-y-1">
                      {k.sertifikat && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-600"><Award className="w-3 h-3" /> Sertifikat</span>
                      )}
                      {k.raport ? (
                        <a href={k.raport.downloadUrl} className="flex justify-end items-center gap-1 text-[10px] font-bold text-blue-600 hover:underline"><FileText className="w-3 h-3" /> Rapor</a>
                      ) : (
                        !k.sertifikat && <span className="text-[10px] text-slate-400">Berjalan</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}</Halaman>
      )}
    </div>
  );
}

// Loads /peserta/eraport (Laravel API) and hands it to the page as `apiData`.
export default function ERaport(props) {
  const { data, loading, error, reload } = useApi('/peserta/eraport');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <ERaportView {...props} apiData={data} reload={reload} />;
}
