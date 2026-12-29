import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen, Check, CheckCircle2, ChevronLeft, ChevronRight, Circle, Download, ExternalLink, FileText, Info, Loader2, Menu, Radio, X,
} from 'lucide-react';
import { berkas } from '../../lib/muridApi';
import { sanitizeHtml } from '../../lib/safeHtml';
import { jenisMateri, judulPertemuan } from './jenis';
import SlideViewer from './SlideViewer';
import BackButton from '../BackButton';

const BINGKAI = 'w-full rounded-2xl overflow-hidden shadow-2xl relative border border-slate-700';

function KartuTautan({ icon: Icon, judul, isi, href, unduh, label }) {
  return (
    <div className={`${BINGKAI} aspect-[4/3] sm:aspect-video bg-gradient-to-br from-slate-900 to-slate-800 flex flex-col items-center justify-center text-center p-6`}>
      <div className="w-16 h-16 sm:w-20 sm:h-20 mb-5 rounded-full bg-[#7B61FF]/20 border border-[#7B61FF]/30 flex items-center justify-center"><Icon className="w-8 h-8 text-[#B4A5FF]" /></div>
      <h2 className="text-lg sm:text-2xl font-bold text-white mb-2 break-all">{judul}</h2>
      <p className="text-sm text-slate-300 mb-6 max-w-md">{isi}</p>
      <a href={href} {...(unduh ? { download: unduh } : { target: '_blank', rel: 'noopener noreferrer' })} className="inline-flex items-center gap-2 px-6 py-3 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-xl font-bold text-sm transition-colors">
        {unduh ? <Download className="w-4 h-4" /> : <ExternalLink className="w-4 h-4" />} {label}
      </a>
    </div>
  );
}

/** One file or link of a material. */
function Bagian({ part, judul }) {
  const url = berkas(part.file_url);
  switch (part.kind) {
    case 'slide': return <SlideViewer part={part} />;
    case 'zoom': return <KartuTautan icon={Radio} judul="Zoom Live Session" isi="Sesi ini berlangsung live melalui Zoom. Klik tombol di bawah untuk bergabung." href={url} label="Join Zoom Meeting" />;
    case 'video': return <video key={url} src={url} controls className="w-full max-h-[70vh] rounded-2xl bg-black border border-slate-700"><track kind="captions" /></video>;
    case 'image': return <div className={`${BINGKAI} bg-black`}><img src={url} alt={judul} className="w-full max-h-[70vh] object-contain" /></div>;
    case 'file': return <KartuTautan icon={FileText} judul={part.name} isi="File ini dibuka dengan aplikasi di perangkatmu." href={url} unduh={part.name} label="Unduh File" />;
    case 'link': return <KartuTautan icon={ExternalLink} judul={url.replace(/^https?:\/\/(www\.)?/i, '').split(/[/?#]/)[0]} isi="Materi ini ada di situs lain dan terbuka di tab baru." href={url} label="Buka Tautan" />;
    default: return (
      <div>
        <div className={`${BINGKAI} ${part.kind === 'youtube' ? 'aspect-video' : 'h-[60vh] sm:h-[70vh]'} bg-black`}>
          <iframe key={part.embed_url || url} src={part.embed_url || url} title={judul} className="absolute inset-0 w-full h-full border-0 bg-white" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#B4A5FF] hover:text-white">
          <ExternalLink className="w-3.5 h-3.5" /> Tidak tampil? Buka di tab baru
        </a>
      </div>
    );
  }
}

/**
 * Full-screen viewer: materials per meeting on the left, slide / PDF / video / text on the right.
 * onToggle(material) stores the "finished" mark; sibuk = id of the material being stored.
 */
export default function MateriViewer({ judulKursus, meetings, progress, materiId, onPilih, onToggle, sibuk, onClose }) {
  const [menu, setMenu] = useState(false);
  const [bagian, setBagian] = useState(0);
  const boxRef = useRef(null);
  const isiRef = useRef(null);

  const grup = meetings.filter((m) => m.materials.length);
  const semua = grup.flatMap((m) => m.materials.map((x) => ({ ...x, meeting: m })));
  const idx = semua.findIndex((x) => x.id === materiId);
  const aktif = semua[idx];

  const tutup = useRef(onClose);
  tutup.current = onClose;
  useEffect(() => {
    const sebelum = document.activeElement;
    boxRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape' && !document.fullscreenElement) tutup.current(); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      sebelum?.focus?.();
    };
  }, []);
  useEffect(() => { setBagian(0); isiRef.current?.scrollTo?.(0, 0); }, [materiId]);

  if (!aktif) return null;
  const part = aktif.parts[Math.min(bagian, aktif.parts.length - 1)];
  const pilih = (x) => { if (x) { onPilih(x.id); setMenu(false); } };
  const html = aktif.html ? sanitizeHtml(aktif.html) : '';

  return createPortal(
    <div ref={boxRef} role="dialog" aria-modal="true" aria-label={aktif.title} tabIndex={-1} className="fixed inset-0 z-[100] bg-white flex flex-col font-sans outline-none">
      <div className="h-14 sm:h-16 bg-[#1E293B] flex items-center justify-between gap-3 px-3 sm:px-6 text-white shadow-md z-50 shrink-0">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <button type="button" aria-label="Daftar materi" aria-expanded={menu} onClick={() => setMenu(!menu)} className="lg:hidden p-2 bg-slate-800 hover:bg-slate-700 rounded-md">
            {menu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <BackButton onClick={onClose} label="Kembali ke Detail" />
        </div>
        <p className="font-bold text-xs sm:text-sm truncate text-slate-200">{judulPertemuan(aktif.meeting)}</p>
        <span className="text-[11px] text-slate-400 tabular-nums shrink-0">Materi {idx + 1} / {semua.length}</span>
      </div>

      <div className="flex flex-1 overflow-hidden relative bg-[#2C3036]">
        {menu && <div className="absolute inset-0 bg-black/60 z-30 lg:hidden" onClick={() => setMenu(false)} />}

        <nav aria-label="Daftar materi" className={`absolute lg:relative z-40 inset-y-0 left-0 w-[85%] sm:w-80 bg-[#F8FAFC] border-r border-slate-200 flex flex-col shrink-0 overflow-y-auto transition-transform duration-300 ${menu ? 'translate-x-0' : '-translate-x-full invisible lg:visible lg:translate-x-0'}`}>
          <div className="p-4 sm:p-6 border-b border-slate-200 bg-white">
            <h2 className="text-sm sm:text-base font-bold text-slate-800 leading-tight mb-4">{judulKursus}</h2>
            <div className="w-full h-1.5 bg-slate-100 rounded-full mb-2 overflow-hidden"><div className="h-full bg-[#7B61FF] rounded-full transition-all" style={{ width: `${progress.percent}%` }} /></div>
            <p className="text-[10px] sm:text-xs font-bold text-slate-500">{progress.percent}% Terselesaikan • {progress.completed}/{progress.total}</p>
          </div>
          <div className="p-4 space-y-6">
            {grup.map((m) => {
              const selesai = m.materials.filter((x) => x.completed).length;
              return (
                <div key={m.id}>
                  <div className="flex items-start justify-between gap-2 mb-3 text-[#7B61FF] font-bold">
                    <h3 className="text-xs sm:text-sm">{judulPertemuan(m)}</h3>
                    <span className="text-[10px] sm:text-xs">{selesai}/{m.materials.length}</span>
                  </div>
                  <div className="pl-2 ml-1.5 border-l-2 border-slate-200 space-y-1">
                    {m.materials.map((x) => {
                      const { Icon } = jenisMateri(x);
                      const ini = x.id === aktif.id;
                      return (
                        <button key={x.id} type="button" aria-current={ini ? 'true' : undefined} onClick={() => pilih(x)}
                          className={`w-full p-2.5 rounded-lg text-xs flex items-center gap-2.5 text-left transition-colors ${ini ? 'bg-indigo-50 text-[#7B61FF] font-bold' : x.completed ? 'text-emerald-700 hover:bg-emerald-50' : 'text-slate-600 hover:bg-slate-100 font-medium'}`}>
                          {x.completed ? <CheckCircle2 aria-label="Selesai" className="w-4 h-4 text-emerald-500 shrink-0" /> : <Circle className={`w-4 h-4 shrink-0 ${ini ? 'text-[#7B61FF]' : 'text-slate-300'}`} />}
                          <span className="truncate flex-1">{x.title}</span>
                          <Icon className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </nav>

        <div ref={isiRef} className="flex-1 min-w-0 bg-[#0F172A] overflow-y-auto">
          <div className="w-full max-w-5xl mx-auto p-3 sm:p-6 lg:p-8 text-white">
            {aktif.parts.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-3">
                {aktif.parts.map((p, i) => (
                  <button key={i} type="button" aria-pressed={i === bagian} onClick={() => setBagian(i)} className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap ${i === bagian ? 'bg-[#7B61FF] text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
                    {i + 1}. {jenisMateri({ type: p.kind }).label}
                  </button>
                ))}
              </div>
            )}

            {part && <Bagian key={`${aktif.id}-${bagian}`} part={part} judul={aktif.title} />}

            <div className={part ? 'mt-5 sm:mt-6' : ''}>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md bg-indigo-500/20 text-indigo-300 mb-2"><BookOpen className="w-3 h-3" /> {judulPertemuan(aktif.meeting)}</span>
              <h1 className="text-base sm:text-xl font-bold break-words">{aktif.title}</h1>
            </div>

            {(html || aktif.attachments.length > 0 || !part) && (
              <section className="mt-4 bg-white text-slate-700 rounded-2xl p-5 sm:p-6">
                <h2 className="text-xs font-bold text-[#7B61FF] uppercase tracking-wider mb-3">Bahan Bacaan</h2>
                {html
                  ? <div className={`text-sm leading-relaxed space-y-3 break-words ${/<(p|br|li|h\d)\b/i.test(html) ? '' : 'whitespace-pre-line'} [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_li]:mb-1 [&_a]:text-[#7B61FF] [&_a]:underline`} dangerouslySetInnerHTML={{ __html: html }} />
                  : aktif.attachments.length === 0 && <p className="text-sm text-slate-500">Materi ini belum berisi file atau teks. Tanyakan ke mentor kamu.</p>}
                {aktif.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {aktif.attachments.map((a) => (
                      <a key={a.url} href={berkas(a.url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7B61FF] bg-indigo-50 hover:bg-indigo-100 px-3 py-2 rounded-lg">
                        <ExternalLink className="w-3.5 h-3.5" /> {a.name}
                      </a>
                    ))}
                  </div>
                )}
              </section>
            )}

            <div className={`mt-4 flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-2xl border ${aktif.completed ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-slate-800/60 border-slate-700'}`}>
              <p className={`flex items-center gap-2 text-sm font-bold flex-1 ${aktif.completed ? 'text-emerald-400' : 'text-slate-200'}`}>
                {aktif.completed ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <Info className="w-5 h-5 shrink-0 text-slate-400" />}
                {aktif.completed ? 'Materi ini sudah selesai.' : 'Sudah selesai mempelajari materi ini?'}
              </p>
              <button type="button" disabled={sibuk !== null} onClick={() => onToggle(aktif)}
                className={`px-5 py-2.5 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-60 ${aktif.completed ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-emerald-500 hover:bg-emerald-600 text-white'}`}>
                {sibuk === aktif.id ? <Loader2 className="w-4 h-4 animate-spin" /> : !aktif.completed && <Check className="w-4 h-4" strokeWidth={3} />}
                {aktif.completed ? 'Batalkan' : 'Tandai Selesai'}
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <button type="button" disabled={idx === 0} onClick={() => pilih(semua[idx - 1])} className="px-4 sm:px-5 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-xs font-bold rounded-xl flex items-center gap-2 border border-slate-700">
                <ChevronLeft className="w-4 h-4" /> Materi Sebelumnya
              </button>
              <button type="button" disabled={idx === semua.length - 1} onClick={() => pilih(semua[idx + 1])} className="px-4 sm:px-5 py-2.5 bg-[#7B61FF] hover:bg-[#684be3] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl flex items-center gap-2">
                Materi Berikutnya <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
