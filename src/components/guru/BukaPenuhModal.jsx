import React from 'react';
import { ArrowRight, BarChart3, Download, ExternalLink, Eye, FileText, Users } from 'lucide-react';
import { pathnameForPage } from '../../lib/routes';
import { Btn, ModalShell } from './ui';

const ISI_LAPORAN = [
  { icon: Eye, text: 'Tabel lengkap dengan filter kelas, tanggal, dan status' },
  { icon: Download, text: 'Ekspor ke CSV, Excel, dan PDF' },
  { icon: BarChart3, text: 'Grafik interaktif dengan zoom dan geser' },
  { icon: Users, text: 'Ringkasan kehadiran dan nilai per pertemuan' },
];

/** page = page key from lib/routes, so the address shown is always a page that exists. */
export default function BukaPenuhModal({ page, judul, onNavigate, onClose }) {
  const path = pathnameForPage(page);
  return (
    <ModalShell
      title="Buka Halaman Penuh" subtitle="Dashboard ini tetap terbuka di tab sekarang" icon={ExternalLink} size="max-w-2xl" onClose={onClose}
      footer={(
        <>
          <Btn variant="secondary" icon={ArrowRight} onClick={() => { onClose(); onNavigate(page); }}>Buka di Tab Ini</Btn>
          <a href={path} target="_blank" rel="noopener" onClick={() => setTimeout(onClose, 0)} className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2 transition-colors">
            <ExternalLink className="w-3.5 h-3.5" /> Buka Sekarang
          </a>
        </>
      )}
    >
      <div className="space-y-5">
        <div className="bg-slate-50 rounded-2xl p-5">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Halaman yang akan dibuka</p>
          <div className="flex items-center gap-4 p-4 bg-white rounded-xl border border-slate-100">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center flex-shrink-0">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-slate-800">{judul}</p>
              <p className="text-xs text-slate-500 mt-0.5 break-all">{path}</p>
            </div>
          </div>
        </div>
        {page === 'laporan-guru' && (
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Yang tersedia di halaman penuh</p>
            <ul className="space-y-2">
              {ISI_LAPORAN.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 p-2.5">
                  <span className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0"><Icon className="w-3.5 h-3.5 text-[#6C63FF]" /></span>
                  <span className="text-sm text-slate-600">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
