import React, { useEffect, useState } from 'react';
import { Code, FileText, Layers, MonitorPlay, Presentation, Signal } from 'lucide-react';
import { useApi } from '../lib/useApi';
import { takeFocusTarget } from '../lib/ui';
import { DEMO_ID } from '../lib/muridApi';
import ApiState from '../components/ApiState';
import KursusDetail from '../components/murid/KursusDetail';

// The chosen course is kept in sessionStorage, so "open course" on other pages lands on it.
const COURSE_KEY = 'lms.materi.courseId';

const TEMA = [
  { grad: 'from-[#7B61FF] to-[#5C45D6]', text: 'text-[#7B61FF]', bar: 'bg-[#7B61FF]', Icon: MonitorPlay },
  { grad: 'from-[#38BDF8] to-[#0284C7]', text: 'text-[#0284C7]', bar: 'bg-[#38BDF8]', Icon: Code },
  { grad: 'from-[#10B981] to-[#059669]', text: 'text-[#059669]', bar: 'bg-[#10B981]', Icon: Layers },
];

function DaftarKursus({ onPilih }) {
  const { data, loading, error, reload } = useApi('/courses');
  const courses = data?.data || [];

  return (
    <div className="w-full pb-10 animate-in fade-in duration-300 font-sans">
      <div className="mb-8 px-4 sm:px-0">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">Materi & Project</h1>
        <p className="text-slate-500 text-sm mt-1">Lanjutkan proses belajarmu, pantau kurikulum RPP, dan selesaikan Capstone Project.</p>
      </div>

      {!data ? <ApiState loading={loading} error={error} reload={reload} /> : courses.length === 0 ? (
        <div className="mx-4 sm:mx-0 bg-white rounded-3xl border border-slate-100 p-10 text-center">
          <p className="text-slate-500 text-sm">Kamu belum terdaftar di kursus mana pun.</p>
          <button type="button" onClick={() => onPilih(DEMO_ID)} className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7B61FF] hover:bg-[#684be3] text-white text-sm font-bold">
            <Presentation className="w-4 h-4" /> Lihat Contoh Pertemuan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 px-4 sm:px-0">
          {courses.map((c, idx) => {
            const t = TEMA[idx % 3];
            return (
              <button key={c.id} type="button" onClick={() => onPilih(c.id)} className="text-left bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group">
                <span className={`w-full h-40 bg-gradient-to-br ${t.grad} p-6 flex flex-col justify-between relative overflow-hidden`}>
                  <span className="absolute -right-6 -top-6 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
                  <span className="flex justify-between items-start relative z-10">
                    <span className="bg-white/20 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5"><FileText className="w-3 h-3" /> {c.progress.total} Materi</span>
                    {c.category && <span className="bg-[#FFCA3A] text-slate-800 text-[10px] font-bold px-3 py-1.5 rounded-lg shadow-sm">{c.category}</span>}
                  </span>
                  <span className={`relative z-10 w-12 h-12 bg-white rounded-xl shadow-lg flex items-center justify-center ${t.text} group-hover:-translate-y-2 transition-transform duration-300`}><t.Icon className="w-6 h-6" /></span>
                </span>
                <span className="p-6 flex-1 flex flex-col w-full">
                  <span className="font-bold text-lg text-slate-800 mb-2 leading-tight">{c.title}</span>
                  <span className="text-sm text-slate-500 mb-6 line-clamp-2">{c.meetings} pertemuan{c.mentor ? ` • Mentor: ${c.mentor}` : ''}</span>
                  <span className="mt-auto block">
                    <span className="flex justify-between items-center text-xs font-bold mb-2">
                      <span className="text-slate-500 flex items-center gap-1"><Signal className="w-3.5 h-3.5 text-emerald-500" /> {c.level || '-'}</span>
                      <span className={t.text}>{c.progress.percent}% Selesai</span>
                    </span>
                    <span className="block w-full h-2 bg-slate-100 rounded-full overflow-hidden"><span className={`block h-full ${t.bar} rounded-full`} style={{ width: `${c.progress.percent}%` }} /></span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Materi & Tugas: list of courses, or one course. ?demo=1 opens the built-in example meeting. */
export default function MateriTugas() {
  const [target, setTarget] = useState(() => takeFocusTarget(['lesson', 'assignment']));
  const [courseId, setCourseId] = useState(() => {
    if (new URLSearchParams(window.location.search).get('demo') === '1') return DEMO_ID;
    if (target?.courseId) sessionStorage.setItem(COURSE_KEY, String(target.courseId));
    return sessionStorage.getItem(COURSE_KEY);
  });

  const pilih = (id) => {
    // The example is not remembered: the next visit shows the real courses again
    if (id === null || id === DEMO_ID) sessionStorage.removeItem(COURSE_KEY);
    else sessionStorage.setItem(COURSE_KEY, String(id));
    if (id === null && window.location.search) window.history.replaceState(window.history.state, '', window.location.pathname);
    setCourseId(id === null ? null : String(id));
  };

  // Search result chosen while this page is already open
  useEffect(() => {
    const onFocus = () => {
      const t = takeFocusTarget(['lesson', 'assignment']);
      if (!t?.courseId) return;
      setTarget(t);
      pilih(t.courseId);
    };
    window.addEventListener('lms:focus', onFocus);
    return () => window.removeEventListener('lms:focus', onFocus);
  }, []);

  if (!courseId) return <DaftarKursus onPilih={pilih} />;
  return <KursusDetail key={`${courseId}-${target?.at}`} courseId={courseId} target={target} onKembali={() => pilih(null)} />;
}
