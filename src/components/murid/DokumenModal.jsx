import React, { useState } from 'react';
import { Download, ExternalLink, FileText } from 'lucide-react';
import { berkas } from '../../lib/muridApi';
import { ModalShell } from '../guru/ui';

const TAUT = 'px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#7B61FF] hover:bg-[#684be3] inline-flex items-center gap-2 transition-colors';

/** Preview of the RPP / syllabus. documents: [{ label, kind, name, file_url, embed_url }] */
export default function DokumenModal({ documents, onClose }) {
  const [i, setI] = useState(0);
  const d = documents[i];
  const url = berkas(d.file_url);
  const lihat = d.embed_url || (d.kind === 'pdf' ? url : null);
  const lokal = d.file_url.startsWith('/');

  return (
    <ModalShell
      title={d.label === 'RPP' ? 'Rencana Pelaksanaan Pembelajaran' : 'Silabus'} subtitle="Pratinjau dokumen" icon={FileText} size="max-w-5xl" onClose={onClose}
      footer={(
        <>
          {lokal && <a href={url} download={d.name} className={TAUT}><Download className="w-4 h-4" /> Unduh</a>}
          <a href={url} target="_blank" rel="noopener noreferrer" className={TAUT}><ExternalLink className="w-4 h-4" /> Buka di Tab Baru</a>
        </>
      )}
    >
      {documents.length > 1 && (
        <div className="flex gap-2 mb-4">
          {documents.map((x, n) => (
            <button key={x.label} type="button" aria-pressed={n === i} onClick={() => setI(n)} className={`px-4 py-2 rounded-xl text-xs font-bold ${n === i ? 'bg-[#7B61FF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{x.label}</button>
          ))}
        </div>
      )}
      {lihat ? <iframe key={lihat} src={lihat} title={d.label} className="w-full h-[62vh] rounded-2xl border border-slate-200 bg-slate-50" allow="fullscreen" />
        : <p className="py-16 text-center text-sm text-slate-500">Dokumen ini tidak bisa ditampilkan di sini. Buka di tab baru untuk melihatnya.</p>}
    </ModalShell>
  );
}
