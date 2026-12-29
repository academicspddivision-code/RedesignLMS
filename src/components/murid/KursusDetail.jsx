import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Briefcase, PlayCircle, UploadCloud } from 'lucide-react';
import { DEMO_ID, muatKurikulum, muatKursus, tandaiMateri } from '../../lib/muridApi';
import ApiState from '../ApiState';
import { useToast } from '../Toast';
import { useSekali } from '../guru/ui';
import { judulPertemuan } from './jenis';
import OverviewTab from './OverviewTab';
import KurikulumTab from './KurikulumTab';
import UploadTab from './UploadTab';
import ProjectTab from './ProjectTab';
import MateriViewer from './MateriViewer';
import KuisModal from './KuisModal';
import DokumenModal from './DokumenModal';
import BackButton from '../BackButton';
import RincianPertemuan from '../RincianPertemuan';
import AkunScratchCard from './AkunScratchCard';

const HIJAU = 'bg-emerald-100 text-emerald-600';
const KUNING = 'bg-amber-100 text-amber-600';

/** One course of the student. target = { type: 'lesson' | 'assignment', id } opens it right away (topbar search). */
export default function KursusDetail({ courseId, target, onKembali }) {
  const [data, setData] = useState(null); // { overview, curriculum }
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('overview');
  const [fokus, setFokus] = useState(null);
  const [materiId, setMateriId] = useState(null);
  const [kuisId, setKuisId] = useState(null);
  const [tugasId, setTugasId] = useState(null);
  const [filter, setFilter] = useState(null);
  const [rpp, setRpp] = useState(false);
  const [sibuk, setSibuk] = useState(null);
  const [toast, notify] = useToast();
  const sekali = useSekali();

  const muat = useCallback(async () => {
    setError(null);
    try { setData(await muatKursus(courseId)); } catch (err) { setError(err); }
  }, [courseId]);
  useEffect(() => { muat(); }, [muat]);

  const ubahKurikulum = (fn) => setData((d) => ({ ...d, curriculum: fn(d.curriculum) }));
  const pertemuan = data?.curriculum.meetings || [];
  const tugas = pertemuan.flatMap((m) => m.assignments);

  // Slides that are still being converted: look again until they are ready
  const diproses = pertemuan.some((m) => m.materials.some((x) => x.parts.some((p) => p.status === 'processing')));
  useEffect(() => {
    if (!diproses) return undefined;
    const t = setInterval(() => { muatKurikulum(courseId).then((c) => setData((d) => ({ ...d, curriculum: c }))).catch(() => {}); }, 4000);
    return () => clearInterval(t);
  }, [diproses, courseId]);

  const bukaTugas = (a) => {
    if (a.questions) { setKuisId(a.id); return; }
    const m = pertemuan.find((x) => x.id === a.meeting_id);
    setFilter(m ? { id: m.id, label: judulPertemuan(m) } : null);
    setTugasId(a.id);
    setTab('upload');
  };

  const sudahDibuka = useRef(false);
  useEffect(() => {
    if (!data || !target || sudahDibuka.current) return;
    sudahDibuka.current = true;
    if (target.type === 'lesson' && pertemuan.some((m) => m.materials.some((x) => x.id === target.id))) { setTab('kurikulum'); setMateriId(target.id); }
    const a = target.type === 'assignment' && tugas.find((x) => x.id === target.id);
    if (a) bukaTugas(a);
  });

  const toggle = (x) => sekali(async () => {
    setSibuk(x.id);
    try {
      const res = await tandaiMateri(courseId, x.id, !x.completed);
      ubahKurikulum((c) => ({
        ...c,
        progress: res.progress,
        meetings: c.meetings.map((m) => ({ ...m, materials: m.materials.map((y) => (y.id === x.id ? { ...y, completed: res.completed, completed_at: res.completed_at } : y)) })),
      }));
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSibuk(null);
    }
  });

  const simpanTugas = (baru) => ubahKurikulum((c) => ({
    ...c, meetings: c.meetings.map((m) => ({ ...m, assignments: m.assignments.map((a) => (a.id === baru.id ? baru : a)) })),
  }));

  if (!data) {
    return (
      <div className="font-sans">
        <ApiState loading={!error} error={error} reload={muat} />
        {error && <button type="button" onClick={onKembali} className="block mx-auto -mt-16 text-sm font-bold text-[#7B61FF] underline">Kembali ke Daftar Modul</button>}
      </div>
    );
  }
  const { overview, curriculum } = data;
  const { progress, project } = curriculum;

  const lanjut = () => {
    const semua = pertemuan.flatMap((m) => m.materials);
    const x = semua.find((y) => !y.completed) || semua[0];
    if (x) setMateriId(x.id);
    else notify('info', 'Kursus ini belum punya materi.');
  };
  const bukaRpp = () => {
    if (overview.documents.length) setRpp(true);
    else notify('info', 'RPP / silabus kursus ini belum diunggah admin.');
  };

  // Multiple-choice quizzes open in their own window; the rest is handed in on the tab "Upload Tugas"
  const unggahan = tugas.filter((a) => !a.questions);
  const belum = unggahan.filter((a) => !a.submission).length;
  const kuis = tugas.find((a) => a.id === kuisId);
  const TABS = [
    ['overview', 'Overview & RPP'],
    ['kurikulum', 'Kurikulum & Modul'],
    ...(courseId === DEMO_ID ? [] : [['pertemuan', 'Pertemuan']]),
    ['upload', 'Upload Tugas', UploadCloud, unggahan.length > 0 && (belum ? [`${belum} Pending`, KUNING] : ['Terkirim', HIJAU])],
    ['project', 'Project', Briefcase, project ? ['Submitted', HIJAU] : ['Wajib', KUNING]],
  ];
  const pindahTab = (id) => { setTab(id); setFokus(null); setFilter(null); };

  return (
    <div className="w-full pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 font-sans">
      {courseId === DEMO_ID && <p className="mb-4 rounded-xl bg-amber-50 border border-amber-100 text-amber-800 text-xs font-semibold px-4 py-3">Ini kursus contoh. Progress dan jawaban hanya tersimpan di tab browser ini.</p>}

      <div className="bg-white rounded-[2rem] p-5 sm:p-6 md:p-10 border border-slate-100 shadow-sm mb-6 md:mb-8 flex flex-col md:flex-row gap-6 md:gap-8 items-center relative overflow-hidden">
        <div className="hidden md:block absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-[#7B61FF]/10 to-transparent rounded-bl-full pointer-events-none" />
        <div className="w-full md:w-1/2 flex flex-col items-start justify-center z-10">
          <div className="bg-indigo-50 text-[#7B61FF] text-[10px] font-bold px-3 py-1.5 rounded-lg mb-4 uppercase">{overview.category || 'Kursus'}</div>
          <div className="flex items-start gap-3 mb-4">
            <BackButton onClick={onKembali} label="Kembali ke Daftar Modul" />
            <h1 className="text-xl sm:text-2xl md:text-4xl font-bold text-slate-800 leading-tight min-w-0 break-words pt-1 md:pt-0">{overview.title}</h1>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm mb-6 md:mb-8 leading-relaxed line-clamp-3">{overview.description || 'Materi dan tugas dari mentor kamu.'}</p>
          <div className="w-full max-w-md space-y-2 mb-2">
            <div className="flex justify-between text-xs font-bold text-slate-600">
              <span>Progress Belajar</span>
              <span className="text-[#7B61FF]">{progress.percent}% • {progress.completed}/{progress.total} Selesai</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-[#7B61FF] rounded-full transition-all duration-500" style={{ width: `${progress.percent}%` }} /></div>
          </div>
        </div>
        <button type="button" aria-label="Lanjutkan Belajar" onClick={lanjut} className="w-full md:w-1/2 aspect-video bg-slate-900 rounded-2xl flex items-center justify-center overflow-hidden relative shadow-lg group">
          <span className="absolute inset-0 bg-gradient-to-tr from-[#7B61FF]/40 to-transparent mix-blend-overlay" />
          <PlayCircle className="w-12 h-12 md:w-16 md:h-16 text-white/90 drop-shadow-lg group-hover:scale-110 transition-transform z-10" />
          <span className="absolute bottom-2 left-2 right-2 md:bottom-4 md:left-4 md:right-4 flex justify-between items-center z-10">
            <span className="bg-black/60 text-white text-[10px] md:text-xs font-bold px-2 py-1 md:px-3 md:py-1.5 rounded-lg">Lanjutkan Belajar</span>
            <span className="text-white text-[10px] md:text-xs font-medium drop-shadow-md">{progress.total} Materi</span>
          </span>
        </button>
      </div>

      <div className="flex gap-3 md:gap-6 border-b border-slate-200 mb-6 md:mb-8 overflow-x-auto pb-1">
        {TABS.map(([id, label, Icon, badge]) => (
          <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => pindahTab(id)}
            className={`pb-4 px-1 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${tab === id ? 'border-[#7B61FF] text-[#7B61FF]' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>
            {Icon && <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />} {label}
            {badge && <span className={`${badge[1]} text-[9px] px-1.5 py-0.5 rounded-md font-bold`}>{badge[0]}</span>}
          </button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab overview={overview} curriculum={curriculum} onBukaRpp={bukaRpp} onBukaPertemuan={(id) => { setFokus({ id, n: Date.now() }); setTab('kurikulum'); }} />}
      {tab === 'kurikulum' && <KurikulumTab curriculum={curriculum} fokus={fokus} sibuk={sibuk} onToggle={toggle} onBukaMateri={setMateriId} onBukaTugas={bukaTugas} />}
      {tab === 'pertemuan' && <RincianPertemuan path={`/peserta/kursus/${courseId}/pertemuan`} showOwn />}
      {(tab === 'upload' || tab === 'project') && <AkunScratchCard notify={notify} />}
      {tab === 'upload' && <UploadTab courseId={courseId} tugas={unggahan} filter={filter} onHapusFilter={() => setFilter(null)} pilihan={tugasId} onPilih={setTugasId} onTerkirim={simpanTugas} notify={notify} />}
      {tab === 'project' && <ProjectTab courseId={courseId} judulKursus={overview.title} mentor={overview.mentor} project={project} notify={notify} onTerkirim={(p) => ubahKurikulum((c) => ({ ...c, project: p }))} />}

      {materiId !== null && <MateriViewer judulKursus={overview.title} meetings={pertemuan} progress={progress} materiId={materiId} onPilih={setMateriId} onToggle={toggle} sibuk={sibuk} onClose={() => setMateriId(null)} />}
      {kuis && <KuisModal courseId={courseId} kuis={kuis} notify={notify} onSelesai={simpanTugas} onClose={() => setKuisId(null)} />}
      {rpp && <DokumenModal documents={overview.documents} onClose={() => setRpp(false)} />}
      {toast}
    </div>
  );
}
