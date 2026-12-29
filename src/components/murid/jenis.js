import { BookOpen, ExternalLink, FileText, Image, PlayCircle, Presentation, Radio } from 'lucide-react';

const UNGU = 'text-indigo-600 bg-indigo-50';
const JENIS = {
  slide: { Icon: Presentation, label: 'Slide', color: UNGU },
  drive: { Icon: Presentation, label: 'Materi', color: UNGU },
  pdf: { Icon: FileText, label: 'PDF', color: UNGU },
  file: { Icon: FileText, label: 'File', color: UNGU },
  image: { Icon: Image, label: 'Gambar', color: UNGU },
  text: { Icon: BookOpen, label: 'Bacaan', color: UNGU },
  video: { Icon: PlayCircle, label: 'Video', color: 'text-amber-600 bg-amber-50' },
  youtube: { Icon: PlayCircle, label: 'Video', color: 'text-amber-600 bg-amber-50' },
  zoom: { Icon: Radio, label: 'Zoom', color: 'text-blue-600 bg-blue-50' },
  link: { Icon: ExternalLink, label: 'Tautan', color: 'text-blue-600 bg-blue-50' },
};

/** Icon, label and chip color of a material. */
export const jenisMateri = (m) => JENIS[m.type] || JENIS.file;

export const judulPertemuan = (m) => (m.number ? `Pertemuan ${m.number}: ${m.title}` : m.title);

export const waktu = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-');

/** Badge of a task or quiz: label + soft color. */
export function statusTugas(a) {
  if (a.status === 'dinilai') return { label: a.submission.score !== null ? `Nilai ${a.submission.score}` : 'Dinilai', color: 'bg-emerald-100 text-emerald-700' };
  if (a.status === 'dikumpulkan') return { label: 'Terkirim', color: 'bg-emerald-100 text-emerald-700' };
  if (a.overdue) return { label: 'Lewat tenggat', color: 'bg-red-100 text-red-600' };
  return { label: a.questions ? 'Belum Dikerjakan' : 'Belum Dikumpulkan', color: 'bg-amber-100 text-amber-700' };
}
