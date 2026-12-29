import React, { useState } from 'react';
import { Award, CheckCircle2, ChevronRight, Clock, Cpu, Download, FileText, Info, UserCheck } from 'lucide-react';

/** Course facts, description and the RPP with a clickable list of meetings. */
export default function OverviewTab({ overview, curriculum, onBukaPertemuan, onBukaRpp }) {
  const [sub, setSub] = useState('deskripsi');
  const materi = curriculum.meetings.flatMap((m) => m.materials);
  const tugas = curriculum.meetings.flatMap((m) => m.assignments);
  const isi = Object.fromEntries(curriculum.meetings.map((m) => [m.id, m]));
  const tab = (id) => `flex-1 py-3 md:py-4 px-3 md:px-6 text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-colors ${sub === id ? 'text-[#7B61FF] border-b-2 border-[#7B61FF] bg-white' : 'text-slate-500 hover:text-slate-700'}`;

  return (
    <div className="animate-in fade-in space-y-6 md:space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {[
          { icon: UserCheck, bg: 'bg-indigo-50', color: 'text-[#7B61FF]', label: 'Instruktur Utama', val: overview.mentor || '-' },
          { icon: Clock, bg: 'bg-emerald-50', color: 'text-emerald-600', label: 'Jumlah Pertemuan', val: `${overview.meetings.length} Pertemuan` },
          { icon: Cpu, bg: 'bg-amber-50', color: 'text-amber-600', label: 'Kategori / Program', val: [overview.category, overview.program].filter(Boolean).join(' • ') || '-' },
          { icon: Award, bg: 'bg-purple-50', color: 'text-purple-600', label: 'Sertifikat Kelulusan', val: overview.has_certificate ? 'Sudah Terbit' : 'Belum Terbit' },
        ].map((m) => (
          <div key={m.label} className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm flex items-center gap-3 sm:gap-4">
            <div className={`w-10 h-10 sm:w-12 sm:h-12 ${m.bg} ${m.color} rounded-xl flex items-center justify-center shrink-0`}><m.icon className="w-5 h-5 sm:w-6 sm:h-6" /></div>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-slate-400 font-medium">{m.label}</p>
              <p className="text-xs sm:text-sm font-bold text-slate-800 truncate" title={m.val}>{m.val}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl md:rounded-3xl overflow-hidden shadow-sm">
        <div className="flex border-b border-slate-200 bg-slate-50/50">
          <button type="button" aria-pressed={sub === 'deskripsi'} onClick={() => setSub('deskripsi')} className={tab('deskripsi')}>
            <Info className="w-4 h-4" /> <span className="hidden sm:inline">Deskripsi Umum</span><span className="sm:hidden">Deskripsi</span>
          </button>
          <button type="button" aria-pressed={sub === 'rpp'} onClick={() => setSub('rpp')} className={tab('rpp')}>
            <FileText className="w-4 h-4" /> <span className="hidden sm:inline">Rencana Pelaksanaan Pembelajaran (RPP)</span><span className="sm:hidden">RPP</span>
          </button>
        </div>

        <div className="p-4 md:p-8">
          {sub === 'deskripsi' ? (
            <div className="space-y-6">
              <div>
                <h4 className="text-xs font-bold text-[#7B61FF] mb-2 uppercase tracking-wider">Tentang Modul Ini</h4>
                <p className="text-xs md:text-sm text-slate-600 leading-relaxed whitespace-pre-line">{overview.description || 'Belum ada deskripsi kursus.'}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {[
                  ['Ringkasan Materi', [`${materi.length} materi (${materi.filter((m) => m.completed).length} selesai)`, `${tugas.length} tugas & kuis (${tugas.filter((a) => a.submission).length} sudah dikumpulkan)`]],
                  ['Level & Program', [`Level: ${overview.level || '-'}`, `Program: ${overview.program || '-'}`, `Mentor: ${overview.mentor || '-'}`]],
                ].map(([judul, baris]) => (
                  <div key={judul} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <h5 className="font-bold text-sm text-slate-800 mb-2">{judul}</h5>
                    <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4">{baris.map((b) => <li key={b}>{b}</li>)}</ul>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-xs sm:text-sm text-slate-800">Dokumen Silabus & RPP Format PDF</h4>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">Unduh RPP resmi untuk keperluan administrasi.</p>
                </div>
                <button type="button" onClick={onBukaRpp} className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition-colors shrink-0 bg-[#7B61FF] hover:bg-[#684be3] text-white">
                  <Download className="w-4 h-4" /> Buka RPP / Silabus
                </button>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Rincian Pertemuan ({overview.meetings.length} Pertemuan)</h4>
                {overview.meetings.length === 0 && <p className="text-sm text-slate-500">Jadwal pertemuan belum dibuat.</p>}
                {overview.meetings.map((m) => {
                  const mat = isi[m.id]?.materials || [];
                  const jml = isi[m.id]?.assignments.length || 0;
                  const selesai = mat.filter((x) => x.completed).length;
                  const beres = mat.length > 0 && selesai === mat.length;
                  return (
                    <button key={m.id} type="button" onClick={() => onBukaPertemuan(m.id)}
                      className="group w-full text-left p-3 md:p-4 border border-slate-200 rounded-2xl flex items-center gap-3 transition-all hover:border-[#7B61FF]/50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#7B61FF]">
                      <span className="flex-1 min-w-0">
                        <span className="flex justify-between items-center mb-2 gap-2 flex-wrap">
                          <span className={`text-[10px] md:text-xs font-bold px-2 md:px-2.5 py-1 rounded-md ${beres ? 'text-emerald-600 bg-emerald-50' : 'text-[#7B61FF] bg-indigo-50'}`}>Pertemuan {m.number}</span>
                          <span className="text-[10px] md:text-xs text-slate-400">{m.date}</span>
                        </span>
                        <span className="block font-bold text-xs md:text-sm text-slate-800 mb-1">{m.title}</span>
                        {m.description && <span className="block text-[11px] md:text-xs text-slate-500">{m.description}</span>}
                        {m.goal && <span className="block text-[11px] md:text-xs text-slate-500 mt-1 whitespace-pre-line"><b>Tujuan:</b> {m.goal}</span>}
                        <span className="block text-[11px] text-slate-500 mt-2">
                          {mat.length ? `${selesai}/${mat.length} materi selesai` : 'Belum ada materi'}{jml ? ` • ${jml} tugas/kuis` : ''}
                        </span>
                      </span>
                      {beres
                        ? <CheckCircle2 aria-label="Selesai" className="w-5 h-5 text-emerald-500 shrink-0" />
                        : <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-[#7B61FF] group-hover:translate-x-0.5 transition-all shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
