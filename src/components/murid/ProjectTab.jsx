import React, { useRef, useState } from 'react';
import {
  ArrowRight, Check, ChevronLeft, Code, Copy, Eye, FileText, Folder, FolderOpen, HelpCircle, Loader2, Monitor,
  PanelLeftClose, PanelLeftOpen, Save, Send, Smartphone, Sparkles, Trash2,
} from 'lucide-react';
import { kirimProject } from '../../lib/muridApi';
import { useSekali } from '../guru/ui';
import { waktu } from './jenis';
import ProjectScratch from './ProjectScratch';

const AWAL = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Project Siswa</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; background: #f8fafc; color: #334155; }
    h1 { color: #7B61FF; margin-top: 0; font-size: 24px; }
    p { color: #64748b; line-height: 1.6; }
    .card { background: white; padding: 24px; border-radius: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
    .btn { background: #7B61FF; color: white; border: none; padding: 10px 20px; border-radius: 10px; font-weight: bold; cursor: pointer; }
    .btn:hover { background: #684be3; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Start Creating Your Page</h1>
    <p>Ini adalah halaman kosong HTML. Kamu bisa langsung mengedit kode di sebelah kiri!</p>
    <button class="btn" onclick="alert('Tombol berfungsi!')">Uji Tombol Interaktif</button>
  </div>
</body>
</html>`;

const TOUR = [
    { title: "Selamat Datang di Project Editor! 🎉", desc: "Tulis kode HTML langsung dan lihat hasilnya real-time.", icon: Sparkles, color: "#7B61FF" },
    { title: "Sidebar Projects & Pages", desc: "Klik ikon panel kiri atas untuk membuka sidebar.", icon: FolderOpen, color: "#38BDF8" },
    { title: "Editor HTML dengan Line Numbers", desc: "Tulis kode HTML. Setiap baris punya nomor.", icon: Code, color: "#10B981" },
    { title: "Live Preview Real-time", desc: "Hasil kode tampil di panel kanan. Desktop ↔ Mobile.", icon: Monitor, color: "#F59E0B" },
    { title: "Siap Dikirim! 🚀", desc: "Klik 'Kirim Project' setelah selesai.", icon: Send, color: "#7B61FF" },
];

const TOUR_KEY = 'lms.project.tour';
const baca = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const tulis = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* storage blocked */ } };

/**
 * Web project of a course. "Save" keeps a draft in this browser, "Kirim Project" stores it for the mentor.
 * project = the one already sent (or null).
 */
export default function ProjectTab({ courseId, judulKursus, mentor, project, onTerkirim, notify }) {
  const draftKey = `lms.project.draft.${courseId}`;
  const [htmlCode, setHtmlCode] = useState(() => baca(draftKey) ?? (project?.html_code || AWAL));
  const [jenis, setJenis] = useState(project?.link_scratch ? 'scratch' : 'web');
  const [codeSaved, setCodeSaved] = useState(false);
  const [sending, setSending] = useState(false);
  const [previewFlash, setPreviewFlash] = useState(false);
  const [previewMode, setPreviewMode] = useState('desktop');
  const [mobilePanel, setMobilePanel] = useState('editor');
  const [showSidebar, setShowSidebar] = useState(false);
  const [showTour, setShowTour] = useState(() => !baca(TOUR_KEY));
  const [tourStep, setTourStep] = useState(0);
  const lineNumRef = useRef(null);
  const sekali = useSekali();
  const berubah = jenis === 'web' && !project?.link_scratch && htmlCode !== project?.html_code;

  const kirim = (link) => sekali(async () => {
    if (!link && !htmlCode.trim()) { notify('error', 'Kode masih kosong. Tulis kode HTML dulu.'); return; }
    if (project && Boolean(project.link_scratch) !== Boolean(link) && !window.confirm(link ? 'Project web yang sudah dikirim akan diganti dengan link Scratch ini. Lanjutkan?' : 'Link Scratch yang sudah dikirim akan diganti dengan project web ini. Lanjutkan?')) return;
    setSending(true);
    try {
      const judul = project?.title || `Project ${judulKursus}`.slice(0, 255);
      const isi = link ? { link_scratch: link } : { html_code: htmlCode };
      if (link && project?.html_code) tulis(draftKey, htmlCode); // the server keeps only the link
      const res = await kirimProject(courseId, judul, isi);
      if (!link) tulis(draftKey, null);
      notify('success', res.message);
      onTerkirim({ id: res.id, title: judul, html_code: '', link_scratch: null, ...isi, updated_at: new Date().toISOString() });
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSending(false);
    }
  });

  const handleSaveCode = () => { tulis(draftKey, htmlCode); setCodeSaved(true); setTimeout(() => setCodeSaved(false), 2000); notify('success', 'Draft tersimpan di browser ini.'); };
  const handlePreview = () => { setPreviewFlash(true); setTimeout(() => setPreviewFlash(false), 900); if (window.innerWidth < 1024) setMobilePanel('preview'); };
  const handleCopyCode = async () => {
    try { await navigator.clipboard.writeText(htmlCode); notify('success', 'Kode disalin.'); } catch { notify('error', 'Kode tidak dapat disalin otomatis.'); }
  };
  const handleClearCode = () => { if (window.confirm('Hapus semua kode di editor?')) { setHtmlCode(''); setCodeSaved(false); } };
  const tutupTour = () => { tulis(TOUR_KEY, '1'); setShowTour(false); setTourStep(0); };
  const lanjutTour = () => (tourStep < TOUR.length - 1 ? setTourStep(tourStep + 1) : tutupTour());

  return (
    <div className="animate-in fade-in space-y-5 md:space-y-6">
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl md:rounded-3xl p-5 md:p-8 text-white shadow-xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 md:gap-4 mb-4 md:mb-6">
          <div>
            <span className="bg-[#7B61FF] text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">Tugas Akhir Kursus</span>
            <h3 className="text-base md:text-2xl font-bold mt-2">Project: {judulKursus}</h3>
          </div>
          <div className="text-left md:text-right">
            <p className="text-[10px] md:text-xs text-slate-400">Penilaian</p>
            <p className="text-xs md:text-sm font-bold text-amber-400">oleh {mentor || 'mentor'}</p>
          </div>
        </div>
        <p className="text-[11px] md:text-sm text-slate-300 leading-relaxed mb-4 md:mb-6">{jenis === 'web' ? 'Tulis kode HTML di editor, lihat hasilnya langsung, lalu klik "Kirim Project".' : 'Buat project di Scratch, lalu kirim link-nya di sini.'} Project tersimpan dan bisa dilihat oleh mentor kursus ini.</p>
        <div role="tablist" aria-label="Jenis project" className="inline-flex p-1 rounded-xl bg-slate-800 border border-slate-700 mb-4 md:mb-6">
          {[['web', 'Project Web'], ['scratch', 'Link Scratch']].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={jenis === k} disabled={sending} onClick={() => setJenis(k)} className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${jenis === k ? 'bg-[#7B61FF] text-white' : 'text-slate-300 hover:text-white'}`}>{l}</button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 md:gap-4 pt-4 border-t border-slate-700/60">
          {['Creativity', 'Program', 'Design'].map((k, i) => (
            <div key={i} className="bg-slate-800/80 p-3 md:p-4 rounded-xl border border-slate-700">
              <p className="text-[10px] text-slate-400 font-bold uppercase">Kriteria {i+1}</p>
              <p className="text-xs font-semibold text-slate-200 mt-1">{k}</p>
            </div>
          ))}
        </div>
      </div>

      {jenis === 'scratch' ? <ProjectScratch awal={project?.link_scratch} sending={sending} onKirim={kirim} /> : (
      <div className="bg-white rounded-2xl md:rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-3 md:px-4 py-2.5 bg-white border-b border-slate-200 overflow-x-auto hide-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" aria-label="Panel project" onClick={() => setShowSidebar(!showSidebar)} className="p-1.5 md:p-2 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-[#7B61FF] rounded-lg transition-all">
              {showSidebar ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
            <div className="w-px h-5 bg-slate-200 mx-0.5"></div>
            <button type="button" aria-label="Save" onClick={handleSaveCode} className="px-2.5 md:px-3 py-1.5 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all shadow-sm">
              <Save className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{codeSaved ? "Saved!" : "Save"}</span>
            </button>
            <button type="button" aria-label="Preview" onClick={handlePreview} className="px-2.5 md:px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all">
              <Eye className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Preview</span>
            </button>
            <button type="button" aria-label="Copy" onClick={handleCopyCode} className="px-2.5 md:px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all">
              <Copy className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Copy</span>
            </button>
            <button type="button" aria-label="Clear" onClick={handleClearCode} className="px-2.5 md:px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all">
              <Trash2 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Clear</span>
            </button>
            <button type="button" aria-label="Panduan" onClick={() => { setShowTour(true); setTourStep(0); }} className="p-1.5 md:p-2 bg-indigo-50 hover:bg-indigo-100 text-[#7B61FF] rounded-lg transition-all">
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <div className="px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-lg text-[11px] text-[#7B61FF] font-mono flex items-center gap-1.5">
              <FileText className="w-3 h-3" /> index.html
            </div>
            <div className="flex bg-slate-100 rounded-lg p-0.5">
              <button type="button" onClick={() => setPreviewMode('desktop')} className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 transition-all ${previewMode === 'desktop' ? 'bg-white text-[#7B61FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                <Monitor className="w-3 h-3" /> Desktop
              </button>
              <button type="button" onClick={() => setPreviewMode('mobile')} className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 transition-all ${previewMode === 'mobile' ? 'bg-white text-[#7B61FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                <Smartphone className="w-3 h-3" /> Mobile
              </button>
            </div>
          </div>

          <button type="button" disabled={sending} onClick={() => kirim()} className="px-3 md:px-4 py-1.5 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shrink-0 transition-all disabled:opacity-60 shadow-md shadow-[#7B61FF]/20">
            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />} <span className="hidden sm:inline">Kirim Project</span><span className="sm:hidden">Kirim</span>
          </button>
        </div>

        <div className="lg:hidden flex border-b border-slate-200 bg-slate-50">
          <button type="button" onClick={() => setMobilePanel('editor')} className={`flex-1 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${mobilePanel === 'editor' ? 'text-[#7B61FF] border-b-2 border-[#7B61FF] bg-white' : 'text-slate-500'}`}>
            <Code className="w-3.5 h-3.5" /> Editor
          </button>
          <button type="button" onClick={() => setMobilePanel('preview')} className={`flex-1 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${mobilePanel === 'preview' ? 'text-[#7B61FF] border-b-2 border-[#7B61FF] bg-white' : 'text-slate-500'}`}>
            <Eye className="w-3.5 h-3.5" /> Preview
          </button>
        </div>

        <div className="flex h-[560px] md:h-[640px] lg:h-[720px] overflow-hidden">
          {showSidebar && (
            <aside className="hidden lg:flex w-60 xl:w-64 bg-white border-r border-slate-200 flex-col overflow-hidden shrink-0 p-3 space-y-4">
              <div>
                <p className="flex items-center gap-2 text-slate-700 text-[11px] font-bold uppercase tracking-wider mb-2"><FolderOpen className="w-3.5 h-3.5 text-[#7B61FF]" /> Project</p>
                <div className="flex items-center gap-2 p-2 bg-indigo-50 border border-indigo-100 rounded-lg">
                  <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="text-[11px] font-bold text-[#7B61FF] truncate flex-1">{project?.title || `Project ${judulKursus}`}</span>
                </div>
              </div>
              <div>
                <p className="flex items-center gap-2 text-slate-700 text-[11px] font-bold uppercase tracking-wider mb-2"><FileText className="w-3.5 h-3.5 text-[#7B61FF]" /> Halaman</p>
                <div className="flex items-center gap-2 p-2 rounded-lg border border-[#7B61FF]">
                  <FileText className="w-3.5 h-3.5 shrink-0 text-[#7B61FF]" />
                  <span className="text-[11px] font-bold text-slate-800">index.html</span>
                </div>
              </div>
            </aside>
          )}

          <section className={`bg-[#1E1E1E] flex-col overflow-hidden flex-1 ${mobilePanel === 'editor' ? 'flex' : 'hidden lg:flex'}`}>
            <div className="flex items-center justify-between px-3 py-2 bg-[#252526] border-b border-black/40 shrink-0">
              <div className="flex items-center gap-2">
                <Code className="w-3.5 h-3.5 text-orange-400" />
                <span className="text-[11px] text-slate-200 font-bold">HTML Editor</span>
              </div>
              <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span> Ready
              </span>
            </div>
            <div className="flex flex-1 overflow-hidden">
              <div ref={lineNumRef} className="py-3 px-2 text-right font-mono text-[11px] leading-5 text-slate-600 bg-[#1E1E1E] select-none overflow-hidden shrink-0 border-r border-black/20" style={{ minWidth: '44px' }}>
                {Array.from({ length: Math.max(htmlCode.split('\n').length, 1) }, (_, i) => (<div key={i}>{i + 1}</div>))}
              </div>
              <textarea value={htmlCode} onChange={(e) => { setHtmlCode(e.target.value); setCodeSaved(false); }}
                onScroll={(e) => { if (lineNumRef.current) lineNumRef.current.scrollTop = e.target.scrollTop; }}
                wrap="off" spellCheck={false} placeholder="<!-- Tulis kode HTML kamu di sini... -->"
                className="flex-1 py-3 px-3 bg-[#1E1E1E] text-slate-100 font-mono text-[11px] leading-5 focus:outline-none resize-none placeholder:text-slate-600 overflow-auto"
                style={{ whiteSpace: 'pre' }} />
            </div>
          </section>

          <section className={`bg-[#F8FAFC] flex-col overflow-hidden lg:w-[38%] xl:w-[40%] lg:border-l lg:border-slate-200 ${mobilePanel === 'preview' ? 'flex flex-1' : 'hidden lg:flex'}`}>
            <div className="flex items-center justify-between px-3 py-2 bg-white border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2">
                <Eye className="w-3.5 h-3.5 text-[#7B61FF]" />
                <span className="text-[11px] text-slate-700 font-bold">Real-time Preview</span>
              </div>
              <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[9px] rounded font-bold uppercase">{previewMode === 'desktop' ? 'DESKTOP' : 'MOBILE'}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 border-b border-slate-200 shrink-0">
              <div className="flex gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-green-400"></span>
              </div>
              <div className="flex-1 mx-2 px-2.5 py-1 bg-white rounded-md border border-slate-200 text-[10px] text-slate-400 font-mono truncate">preview-canvas://local</div>
            </div>
            <div className={`flex-1 p-3 overflow-auto flex bg-slate-100 ${previewFlash ? 'ring-4 ring-emerald-400/50 ring-inset' : ''}`}>
              <div className={`bg-white rounded-xl shadow-sm mx-auto overflow-hidden transition-all duration-300 w-full ${previewMode === 'mobile' ? 'max-w-[375px]' : 'max-w-full'}`}>
                <iframe srcDoc={htmlCode || '<html><body style="font-family:system-ui;color:#94a3b8;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f8fafc;padding:20px;text-align:center;"><p>Preview kosong</p></body></html>'}
                  className="w-full h-full min-h-[420px] bg-white border-0" title="HTML Preview" sandbox="allow-scripts" />
              </div>
            </div>
          </section>
        </div>

        <div className="px-3 md:px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <p className="text-[10px] md:text-[11px] text-slate-500 hidden sm:block">Save menyimpan draft di browser ini. Kirim Project mengirimnya ke mentor.</p>
          <button type="button" disabled={sending} onClick={() => kirim()} className="px-4 py-2 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-lg text-[11px] font-bold flex items-center gap-2 transition-all disabled:opacity-60 shadow-md shadow-[#7B61FF]/30 ml-auto">
            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />} {project ? 'Kirim Ulang Project' : 'Submit Project'}
          </button>
        </div>
      </div>
      )}

      {project && (
        <div role="status" className="flex items-center gap-3 p-4 md:p-5 bg-emerald-50 rounded-2xl border border-emerald-100">
          <div className="w-10 h-10 bg-emerald-500 text-white rounded-xl flex items-center justify-center shrink-0"><Check className="w-5 h-5" /></div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm text-emerald-800">Project sudah dikirim</h4>
            <p className="text-[11px] text-emerald-700 mt-0.5">{waktu(project.updated_at)}. {project.link_scratch && <a href={project.link_scratch} target="_blank" rel="noopener noreferrer" className="underline font-bold break-all">{project.link_scratch}</a>} {berubah ? 'Ada perubahan yang belum dikirim.' : 'Mentor sudah bisa melihatnya.'}</p>
          </div>
        </div>
      )}

      {showTour && jenis === 'web' && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
            <div className="h-1.5 bg-slate-100">
              <div className="h-full bg-gradient-to-r from-[#7B61FF] to-[#5C45D6] transition-all duration-500" style={{ width: `${((tourStep + 1) / TOUR.length) * 100}%` }}></div>
            </div>
            <div className="p-6 md:p-8">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5 mx-auto" style={{ backgroundColor: `${TOUR[tourStep].color}15` }}>
                {React.createElement(TOUR[tourStep].icon, { className: 'w-8 h-8', style: { color: TOUR[tourStep].color } })}
              </div>
              <div className="text-center mb-6">
                <h3 className="text-lg md:text-xl font-bold text-slate-800 mb-2">{TOUR[tourStep].title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{TOUR[tourStep].desc}</p>
              </div>
              <div className="flex justify-center gap-1.5 mb-6">
                {TOUR.map((_, i) => (
                  <button type="button" key={i} aria-label={`Langkah ${i + 1}`} onClick={() => setTourStep(i)} className={`h-1.5 rounded-full transition-all ${i === tourStep ? 'w-6 bg-[#7B61FF]' : 'w-1.5 bg-slate-200 hover:bg-slate-300'}`} />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={tutupTour} className="px-4 py-2.5 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors">Lewati</button>
                <div className="flex-1"></div>
                {tourStep > 0 && (
                  <button type="button" onClick={() => setTourStep(tourStep - 1)} className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5">
                    <ChevronLeft className="w-3.5 h-3.5" /> Kembali
                  </button>
                )}
                <button type="button" onClick={lanjutTour} className="px-5 py-2.5 bg-[#7B61FF] hover:bg-[#684be3] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-[#7B61FF]/30 flex items-center gap-1.5">
                  {tourStep === TOUR.length - 1 ? (<>Mulai Coding <Check className="w-3.5 h-3.5" /></>) : (<>Lanjut <ArrowRight className="w-3.5 h-3.5" /></>)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
