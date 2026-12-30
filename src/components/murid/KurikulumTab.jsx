import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Circle, ClipboardList, HelpCircle, Loader2, Paperclip } from 'lucide-react';
import { berkas } from '../../lib/muridApi';
import { jenisMateri, judulPertemuan, statusTugas, waktu } from './jenis';

const BARIS = 'flex items-center gap-2 md:gap-3 px-3 py-3 md:px-4 md:py-4 rounded-xl border transition-all';

/** fokus = { id, n }: open this meeting and scroll to it (n changes on every request). */
export default function KurikulumTab({ curriculum, fokus, sibuk, onToggle, onBukaMateri, onBukaTugas }) {
  const [tertutup, setTertutup] = useState({});
  const [sorot, setSorot] = useState(null);
  const kartu = useRef({});
  const { progress, meetings } = curriculum;

  useEffect(() => {
    const el = fokus && kartu.current[fokus.id];
    if (!el) return undefined;
    setTertutup((t) => ({ ...t, [fokus.id]: false }));
    setSorot(fokus.id);
    const halus = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mulai = requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: halus ? 'smooth' : 'auto', block: 'start' });
      el.querySelector('button')?.focus({ preventScroll: true });
    });
    const t = setTimeout(() => setSorot(null), 2500);
    return () => { cancelAnimationFrame(mulai); clearTimeout(t); };
  }, [fokus]);

  return (
    <div className="space-y-4 animate-in fade-in">
      <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-2xl">
        <div>
          <h3 className="font-bold text-slate-800 text-sm">Total Progress Modul</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">{progress.completed} dari {progress.total} materi selesai</p>
        </div>
        <span aria-live="polite" className="text-2xl font-bold text-[#7B61FF]">{progress.percent}%</span>
      </div>

      {meetings.length === 0 && <p className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">Belum ada pertemuan atau materi untuk kursus ini.</p>}

      {meetings.map((m) => {
        const total = m.materials.length;
        const selesai = m.materials.filter((x) => x.completed).length;
        const beres = total > 0 && selesai === total;
        const buka = !tertutup[m.id];
        return (
          <section key={m.id} ref={(el) => { kartu.current[m.id] = el; }} data-pertemuan={m.id}
            className={`scroll-mt-24 bg-white border rounded-2xl overflow-hidden transition-all ${beres ? 'border-emerald-300 shadow-md' : 'border-slate-200 shadow-sm'} ${sorot === m.id ? 'ring-4 ring-[#7B61FF]/30' : ''}`}>
            <h3>
              <button type="button" aria-expanded={buka} onClick={() => setTertutup((t) => ({ ...t, [m.id]: buka }))}
                className={`w-full flex items-center justify-between gap-3 p-4 text-left bg-gradient-to-r from-slate-50 to-white hover:from-indigo-50/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#7B61FF] ${buka ? 'border-b border-slate-100' : ''}`}>
                <span className="flex items-center gap-3 min-w-0">
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 text-white ${beres ? 'bg-emerald-500' : 'bg-[#7B61FF]'}`}>
                    {beres ? <Check className="w-5 h-5" strokeWidth={3} /> : m.number ?? '•'}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold text-slate-800 text-sm md:text-base truncate">{judulPertemuan(m)}</span>
                    <span className="block text-[10px] text-slate-400 mt-0.5 font-normal">{total ? `${selesai}/${total} selesai` : 'Belum ada materi'}</span>
                  </span>
                </span>
                <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${buka ? 'rotate-180' : ''}`} />
              </button>
            </h3>

            {buka && (
              <div className="p-2 md:p-3 space-y-2">
                {m.materials.map((x) => {
                  const { Icon, label, color } = jenisMateri(x);
                  return (
                    <div key={x.id} className={`${BARIS} !p-0 pr-0 ${x.completed ? 'bg-emerald-50/40 border-emerald-100' : 'bg-slate-50/50 border-transparent hover:border-slate-200 hover:bg-white'}`}>
                      <button type="button" role="checkbox" aria-checked={x.completed} aria-label={`Tandai selesai: ${x.title}`} title={x.completed ? 'Batalkan tanda selesai' : 'Tandai selesai'}
                        disabled={sibuk !== null} onClick={() => onToggle(x)} className="group p-3 md:p-4 !pr-0 shrink-0 disabled:cursor-wait rounded-xl">
                        {sibuk === x.id ? <Loader2 className="w-6 h-6 text-[#7B61FF] animate-spin" />
                          : x.completed ? <span className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-sm"><Check className="w-3.5 h-3.5 text-white" strokeWidth={3} /></span>
                            : <Circle className="w-6 h-6 text-slate-300 group-hover:text-emerald-500" />}
                      </button>
                      <button type="button" onClick={() => onBukaMateri(x.id)} className="flex-1 min-w-0 flex items-center justify-between gap-2 py-3 md:py-4 pr-3 md:pr-4 text-left rounded-xl">
                        <span className="min-w-0 flex-1">
                          <span className={`text-xs md:text-sm font-medium block truncate ${x.completed ? 'text-emerald-700' : 'text-slate-700'}`}>{x.title}</span>
                          {x.description && <span className="text-[10px] text-slate-400 block truncate mt-0.5">{x.description}</span>}
                        </span>
                        {x.completed && <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100 px-2 py-1 rounded hidden md:inline-block">Selesai</span>}
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded shrink-0 ${color}`}><Icon className="w-3 h-3" /> {label}</span>
                      </button>
                    </div>
                  );
                })}

                {m.assignments.map((a) => {
                  const st = statusTugas(a);
                  const kuis = a.type === 'kuis';
                  const Icon = kuis ? HelpCircle : ClipboardList;
                  return (
                    <button key={`a${a.id}`} type="button" onClick={() => onBukaTugas(a)} className={`${BARIS} w-full text-left bg-slate-50/50 border-transparent hover:border-slate-200 hover:bg-white`}>
                      <Icon className="w-6 h-6 text-[#7B61FF] shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="text-xs md:text-sm font-medium block truncate text-slate-700">{a.title}</span>
                        <span className="text-[10px] text-slate-400 block truncate mt-0.5">{kuis ? 'Kuis' : 'Tugas'}{a.deadline ? ` • Deadline ${waktu(a.deadline)}` : ''}</span>
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-1 rounded shrink-0 ${st.color}`}>{st.label}</span>
                    </button>
                  );
                })}

                {m.score && (
                  <div className="px-3 py-3 md:px-4 rounded-xl bg-emerald-50/60 border border-emerald-100 text-xs text-slate-700">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><b className="text-emerald-700">Nilai pertemuan: {Number(m.score.total ?? 0).toLocaleString('id-ID')}</b><span>Kreativitas {m.score.creativity ?? '-'}</span><span>Program {m.score.program ?? '-'}</span><span>Desain {m.score.design ?? '-'}</span></p>
                    {m.score.feedback && <p className="mt-1.5 whitespace-pre-line break-words"><b>Komentar mentor:</b> {m.score.feedback}</p>}
                  </div>
                )}

                {m.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 px-3 md:px-4 py-2">
                    {m.attachments.map((f) => (
                      <a key={f.url} href={berkas(f.url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#7B61FF] bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg max-w-full">
                        <Paperclip className="w-3 h-3 shrink-0" /> <span className="truncate">{f.name}</span>
                      </a>
                    ))}
                  </div>
                )}

                {total === 0 && !m.score && m.assignments.length === 0 && m.attachments.length === 0 && <p className="px-3 py-4 text-xs text-slate-500">Mentor belum mengunggah materi untuk pertemuan ini.</p>}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
