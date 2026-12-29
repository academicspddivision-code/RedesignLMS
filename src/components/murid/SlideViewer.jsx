import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Download, Loader2, Maximize2, MessageSquareText, Minimize2, Presentation } from 'lucide-react';
import { berkas } from '../../lib/muridApi';

const tombol = 'p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors';

/** Slide drawn from its text: while the images are still being made, or when they cannot be made. */
function SlideTeks({ slide }) {
  return (
    <div className="absolute inset-0 overflow-y-auto bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-5 sm:p-10 lg:p-14 flex flex-col">
      <div className="my-auto">
        <h2 className="text-xl sm:text-3xl lg:text-4xl font-bold text-white mb-4 sm:mb-6 leading-tight break-words">{slide.title}</h2>
        <ul className="space-y-2 sm:space-y-3">
          {slide.text.map((t, i) => (
            <li key={i} className="flex items-start gap-3 text-slate-200">
              <span className="w-5 h-5 rounded-full bg-[#7B61FF]/20 flex items-center justify-center shrink-0 mt-0.5"><Check className="w-3 h-3 text-[#B4A5FF]" /></span>
              <span className="text-xs sm:text-base leading-relaxed min-w-0 break-words">{t}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * PPT/PPTX viewer. part = { status, slides: [{ index, image_url, title, text, notes }], pdf_url, file_url, name }.
 * Shows images, else the PDF, else the slide text; the original file can always be downloaded.
 */
export default function SlideViewer({ part }) {
  const [i, setI] = useState(0);
  const [catatan, setCatatan] = useState(false);
  const [penuh, setPenuh] = useState(false);
  const [rusak, setRusak] = useState({}); // slide index -> its image did not load
  const kotak = useRef(null);

  const slides = part.slides || [];
  const adaGambar = slides.some((s) => s.image_url);
  const pakaiPdf = !adaGambar && Boolean(part.pdf_url);
  const adaTeks = slides.some((s) => s.text?.length);
  const n = slides.length;
  const slide = slides[Math.min(i, n - 1)];
  const bisaSlide = !pakaiPdf && n > 0 && (adaGambar || adaTeks);

  const pindah = useCallback((d) => setI((x) => Math.max(0, Math.min(n - 1, x + d))), [n]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select') || document.querySelector('[data-atas-viewer]')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') pindah(1);
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') pindah(-1);
    };
    const onFull = () => setPenuh(document.fullscreenElement === kotak.current && kotak.current !== null);
    document.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFull);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFull);
    };
  }, [pindah]);

  // Next image in advance, so "next" does not flash
  useEffect(() => {
    const url = slides[i + 1]?.image_url;
    if (url) new Image().src = berkas(url);
  }, [i, slides]);

  const layarPenuh = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    // iPhone has no fullscreen for elements: fill the window instead
    else if (kotak.current?.requestFullscreen) kotak.current.requestFullscreen().catch(() => setPenuh(true));
    else setPenuh((p) => !p);
  };

  const unduh = part.file_url && (
    <a href={berkas(part.file_url)} download={part.name} aria-label={`Unduh ${part.name.split('.').pop().toUpperCase()}`} className="p-2 sm:px-3 rounded-lg bg-[#7B61FF] hover:bg-[#684be3] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors">
      <Download className="w-5 h-5 sm:w-4 sm:h-4" /> <span className="hidden sm:inline">Unduh {part.name.split('.').pop().toUpperCase()}</span>
    </a>
  );

  return (
    <div ref={kotak} className={`flex flex-col bg-[#0F172A] ${penuh ? 'fixed inset-0 z-[120] w-full h-full' : 'rounded-2xl overflow-hidden border border-slate-700 shadow-2xl'}`}>
      {part.status === 'processing' && (
        <p role="status" className="flex items-center gap-2 px-4 py-2.5 bg-amber-500/15 text-amber-200 text-xs font-semibold">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" /> Slide sedang diproses. {adaTeks ? 'Sementara ini tampil teksnya, gambar muncul otomatis.' : 'Anda bisa mengunduh file aslinya dulu.'}
        </p>
      )}
      {part.status === 'text' && bisaSlide && (
        <p className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 text-slate-300 text-xs font-semibold">
          <Presentation className="w-4 h-4 shrink-0" /> Pratinjau teks. Unduh file untuk melihat gambar dan tata letak aslinya.
        </p>
      )}

      <div className={`relative w-full bg-black ${penuh ? 'flex-1 min-h-0' : pakaiPdf ? 'h-[70vh]' : 'aspect-[4/3] sm:aspect-video'}`}>
        {pakaiPdf ? <iframe src={berkas(part.pdf_url)} title={part.name} className="absolute inset-0 w-full h-full border-0 bg-white" />
          : bisaSlide ? (
            slide.image_url && !rusak[slide.index]
              ? <img src={berkas(slide.image_url)} alt={`Slide ${slide.index}: ${[slide.title, ...(slide.text || [])].join('. ')}`} onError={() => setRusak((r) => ({ ...r, [slide.index]: true }))} className="absolute inset-0 w-full h-full object-contain" />
              : <SlideTeks slide={slide} />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 text-slate-300">
              {part.status === 'processing' ? <Loader2 className="w-10 h-10 animate-spin text-[#B4A5FF]" /> : <AlertTriangle className="w-10 h-10 text-amber-400" />}
              <p className="mt-4 font-bold text-white">{part.status === 'processing' ? 'Sedang diproses' : 'Pratinjau slide belum tersedia'}</p>
              <p className="mt-1 text-sm max-w-md">Unduh file aslinya untuk membukanya di PowerPoint atau Google Slides.</p>
            </div>
          )}
      </div>

      {catatan && slide?.notes && bisaSlide && (
        <div className="px-4 py-3 bg-slate-800/80 text-slate-200 text-sm whitespace-pre-line max-h-40 overflow-y-auto">{slide.notes}</div>
      )}

      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-[#1E293B] text-white">
        {bisaSlide ? (
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Slide sebelumnya" disabled={i <= 0} onClick={() => pindah(-1)} className={tombol}><ChevronLeft className="w-5 h-5" /></button>
            <span aria-live="polite" className="text-xs sm:text-sm font-bold tabular-nums min-w-[3.5rem] text-center">{Math.min(i, n - 1) + 1} / {n}</span>
            <button type="button" aria-label="Slide berikutnya" disabled={i >= n - 1} onClick={() => pindah(1)} className={tombol}><ChevronRight className="w-5 h-5" /></button>
          </div>
        ) : <span className="text-xs text-slate-400 truncate">{part.name}</span>}
        <div className="flex items-center gap-2">
          {bisaSlide && slides.some((s) => s.notes) && (
            <button type="button" aria-label="Catatan slide" aria-pressed={catatan} title={slide.notes ? 'Catatan slide' : 'Slide ini tanpa catatan'} disabled={!slide.notes} onClick={() => setCatatan((c) => !c)} className={`${tombol} ${catatan ? '!bg-[#7B61FF]' : ''}`}><MessageSquareText className="w-5 h-5" /></button>
          )}
          {(bisaSlide || pakaiPdf) && (
            <button type="button" aria-label={penuh ? 'Keluar layar penuh' : 'Layar penuh'} onClick={() => (penuh && !document.fullscreenElement ? setPenuh(false) : layarPenuh())} className={tombol}>
              {penuh ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
          )}
          {unduh}
        </div>
      </div>
    </div>
  );
}
