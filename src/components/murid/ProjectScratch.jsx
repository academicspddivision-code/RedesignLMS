import React, { useState } from 'react';
import { ExternalLink, Loader2, Send } from 'lucide-react';

const POLA = /^https:\/\/scratch\.mit\.edu\/projects\/(\d+)(\/(editor|fullscreen))?\/?$/;

/** Hand in a Scratch project as a link. onKirim(link) */
export default function ProjectScratch({ awal, sending, onKirim }) {
  const [link, setLink] = useState(awal || '');
  const url = link.trim().replace(/^http:/, 'https:').replace(/[?#].*$/, '');
  const id = url.match(POLA)?.[1];
  const salah = link.trim() !== '' && !id;
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); if (id && !sending) onKirim(url); }} className="bg-white rounded-2xl md:rounded-3xl border border-slate-200 shadow-sm p-5 md:p-8 space-y-5">
      <div>
        <label htmlFor="link-scratch" className="block text-sm font-bold text-slate-800 mb-1">Link project Scratch</label>
        <p className="text-xs text-slate-500 mb-3">Di Scratch, klik <b>Share</b> dulu supaya mentor bisa membukanya, lalu salin alamat project.</p>
        <input
          id="link-scratch" type="url" maxLength={255} value={link} disabled={sending} onChange={(e) => setLink(e.target.value)} aria-invalid={salah || undefined} aria-describedby={salah ? 'link-scratch-galat' : undefined}
          placeholder="https://scratch.mit.edu/projects/123456789"
          className={`w-full px-4 py-3 bg-slate-50 border rounded-xl text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:ring-2 ${salah ? 'border-red-300 focus:ring-red-100' : 'border-slate-200 focus:border-[#7B61FF] focus:ring-[#7B61FF]/20'}`}
        />
        {salah && <p id="link-scratch-galat" className="text-xs text-red-600 mt-1.5">Gunakan link project Scratch, contoh: https://scratch.mit.edu/projects/123456789</p>}
      </div>
      {id && (
        <div className="aspect-[485/402] w-full max-w-xl mx-auto rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
          <iframe src={`https://scratch.mit.edu/projects/${id}/embed`} title="Pratinjau project Scratch" className="w-full h-full border-0" allowFullScreen loading="lazy" sandbox="allow-scripts allow-same-origin" />
        </div>
      )}
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
        {id && <a href={url} target="_blank" rel="noopener noreferrer" className="px-5 py-3 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 flex items-center justify-center gap-2"><ExternalLink className="w-4 h-4" /> Buka di Scratch</a>}
        <button type="submit" disabled={!id || sending} aria-busy={sending} className="px-6 py-3 rounded-xl text-xs font-bold text-white bg-[#7B61FF] hover:bg-[#684be3] disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed flex items-center justify-center gap-2">
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} {awal ? 'Kirim Ulang Link' : 'Kirim Link Scratch'}
        </button>
      </div>
    </form>
  );
}
