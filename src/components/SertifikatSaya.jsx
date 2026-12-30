import React, { useState } from 'react';
import { Award, ChevronRight } from 'lucide-react';
import PdfModal from './PdfModal';

/** Student dashboard: the newest certificate, shown as soon as the admin issues it. */
export default function KartuSertifikat({ sertifikat: s, onSemua }) {
  const [buka, setBuka] = useState(false);
  if (!s) return null;
  const nilai = [['Level', s.level], ['Predikat', s.predikat], ['Kode', s.kode], ['Terbit', s.tanggal]].filter(([, v]) => v);
  return (
    <section aria-label="Sertifikat terbaru" className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1 basis-60">
          <span className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0"><Award className="w-5 h-5" /></span>
          <div className="min-w-0">
            <h2 className="font-bold text-slate-800">Sertifikat terbaru</h2>
            <p className="text-xs text-slate-500 break-words">{s.nama}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onSemua} className="px-3 py-2 rounded-xl text-xs font-bold text-[#7B61FF] hover:bg-[#7B61FF]/10 inline-flex items-center gap-1">Semua sertifikat<ChevronRight className="w-3.5 h-3.5" /></button>
          {s.pdf && <button type="button" onClick={() => setBuka(true)} className="px-4 py-2 rounded-xl text-xs font-bold bg-[#7B61FF] text-white hover:bg-[#684be3]">Lihat sertifikat</button>}
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {nilai.map(([l, v]) => <div key={l} className="rounded-2xl bg-slate-50 border border-slate-100 px-3 py-2.5"><dt className="text-[11px] text-slate-500">{l}</dt><dd className="text-sm font-bold text-slate-800 break-words">{v}</dd></div>)}
      </dl>
      {buka && <PdfModal url={`/peserta/sertifikat/${s.id}/file`} title={`Sertifikat ${s.kode}`} fileName={`sertifikat-${s.kode.replace(/[^\w-]+/g, '-')}.pdf`} onClose={() => setBuka(false)} />}
    </section>
  );
}
