import React, { useState } from 'react';
import { ChevronRight, FileBadge, FileText } from 'lucide-react';
import { useApi } from '../lib/useApi';
import { ErrorBox, Modal, Spinner, btnGhost, btnPrimary } from '../pages/admin/ui';
import PdfModal from './PdfModal';
import RaporLembar from './RaporLembar';

/** Student: one published rapor as a sheet, with its PDF. */
export function RaporModal({ id, onClose }) {
  const { data, error, reload } = useApi(`/peserta/eraport/${id}`);
  const [pdf, setPdf] = useState(false);
  if (pdf) return <PdfModal url={`/peserta/eraport/${id}/pdf`} title={`Rapor ${data.nomor}`} fileName={`rapor-${data.nomor}.pdf`} onClose={() => setPdf(false)} />;
  return (
    <Modal open size="lg" title="Rapor Siswa" subtitle={data && [data.nomor, data.kursus, `terbit ${data.terbit}`].filter(Boolean).join(' · ')} onClose={onClose} footer={data && (
      <>
        <button type="button" className={btnGhost} onClick={onClose}>Tutup</button>
        <button type="button" className={btnPrimary} onClick={() => setPdf(true)}><FileText className="w-4 h-4" />Lihat PDF</button>
      </>
    )}>
      {data ? <RaporLembar nilai={data.lembar} qr={data.qr} /> : error ? <ErrorBox error={error} onRetry={reload} /> : <Spinner text="Memuat rapor…" />}
    </Modal>
  );
}

/** Student dashboard: the newest rapor, shown as soon as the admin publishes it. */
export function KartuRapor({ rapor, onSemua }) {
  const [buka, setBuka] = useState(false);
  if (!rapor) return null;
  const nilai = [['Nilai proyek', rapor.avg_project_score?.toLocaleString('id-ID')], ['Logika', rapor.logic_predicate], ['Kreativitas', rapor.creativity_predicate], ['Hadir', rapor.hadir_count]];
  return (
    <section aria-label="Rapor terbaru" className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1 basis-60">
          <div className="w-11 h-11 shrink-0 rounded-xl bg-[#7B61FF]/10 text-[#7B61FF] flex items-center justify-center"><FileBadge className="w-5 h-5" /></div>
          <div className="min-w-0">
            <h3 className="font-bold text-slate-800 text-base">Rapor {rapor.semester}</h3>
            <p className="text-xs text-slate-500">{[rapor.kursus, `terbit ${rapor.terbit}`].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onSemua} className="px-3 py-2 rounded-xl text-xs font-bold text-[#7B61FF] hover:bg-[#7B61FF]/10 inline-flex items-center gap-1">Semua rapor<ChevronRight className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => setBuka(true)} className="px-4 py-2 rounded-xl text-xs font-bold bg-[#7B61FF] text-white hover:bg-[#684be3]">Lihat rapor</button>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {nilai.map(([l, v]) => <div key={l} className="rounded-2xl bg-slate-50 border border-slate-100 px-3 py-2.5"><dt className="text-[11px] text-slate-500">{l}</dt><dd className="text-sm font-bold text-slate-800 break-words">{v ?? '-'}</dd></div>)}
      </dl>
      {buka && <RaporModal id={rapor.id} onClose={() => setBuka(false)} />}
    </section>
  );
}
