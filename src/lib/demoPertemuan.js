import pptx from '../assets/demo/pertemuan-1-algoritma.pptx?url';
import slide1 from '../assets/demo/slide-1.jpg';
import slide2 from '../assets/demo/slide-2.jpg';
import slide3 from '../assets/demo/slide-3.jpg';

/*
 * One complete example meeting in the same shape as the API, for trying the page without data:
 * open /app/materi-tugas?demo=1, or the "Contoh" card shown to a student without a course.
 * Progress and answers live in sessionStorage of this browser tab. The database version of the
 * same meeting is DemoPertemuanSeeder in the backend.
 */

export const DEMO_ID = 'demo';
const KEY = 'lms.demo.pertemuan';

const deadline = () => { const d = new Date(); d.setDate(d.getDate() + 7); d.setHours(23, 59, 0, 0); return d.toISOString(); };
const tanggal = () => new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

const KUNCI = {
  1: { correct: 1, explanation: 'Algoritma adalah urutan langkah yang jelas untuk menyelesaikan masalah.' },
  2: { correct: 2, explanation: 'Belah ketupat menandai percabangan ya / tidak.' },
};

const MATERI = {
  id: 'demo-materi-1',
  title: 'Slide Deck: Pengenalan Algoritma & Flowchart',
  type: 'slide',
  description: 'Ringkasan: algoritma adalah urutan langkah yang jelas untuk menyelesaikan masalah.',
  html: '<p><strong>Ringkasan</strong></p><ul><li>Algoritma adalah urutan langkah yang jelas untuk menyelesaikan masalah.</li><li>Urutan langkah menentukan hasil. Menukar dua langkah bisa membuat hasilnya salah.</li><li>Flowchart menggambarkan algoritma: oval untuk mulai/selesai, persegi untuk proses, belah ketupat untuk keputusan.</li></ul>',
  parts: [{
    kind: 'slide',
    name: 'pertemuan-1-algoritma.pptx',
    file_url: pptx,
    embed_url: null,
    status: 'ready',
    pdf_url: null,
    slides: [
      { index: 1, image_url: slide1, title: 'Pengenalan Algoritma & Flowchart', text: ['Pertemuan 1: berpikir langkah demi langkah'], notes: 'Buka dengan pertanyaan: apa saja langkahmu dari bangun tidur sampai tiba di sekolah?' },
      { index: 2, image_url: slide2, title: 'Apa itu algoritma?', text: ['Urutan langkah yang jelas untuk menyelesaikan masalah.'], notes: 'Coba tukar langkah 2 dan 3. Apa yang terjadi? Urutan langkah menentukan hasil.' },
      { index: 3, image_url: slide3, title: 'Flowchart: algoritma dalam gambar', text: ['Oval = mulai / selesai', 'Persegi = proses', 'Belah ketupat = keputusan'], notes: null },
    ],
  }],
  attachments: [{ name: 'id.wikipedia.org', url: 'https://id.wikipedia.org/wiki/Algoritma' }],
};

const TUGAS = {
  id: 'demo-tugas-1', meeting_id: 'demo-p1', meeting_number: 1, type: 'tugas', file_url: null, questions: null, overdue: false,
  title: 'Latihan Urutan Langkah (Sequencing)',
  description: 'Buat animasi pendek di Scratch: seekor kucing berjalan ke kanan, berhenti, lalu menyapa.\n1. Tulis dulu urutan langkahnya di kertas.\n2. Susun blok sesuai urutan itu.\n3. Kumpulkan file .sb3 atau link project Scratch.',
};

const KUIS = {
  id: 'demo-kuis-1', meeting_id: 'demo-p1', meeting_number: 1, type: 'kuis', file_url: null, overdue: false,
  title: 'Kuis Singkat: Algoritma',
  description: 'Dua soal pilihan ganda. Kuis hanya bisa dikerjakan satu kali.',
  questions: [
    { id: 1, text: 'Apa yang dimaksud dengan algoritma?', options: ['Nama sebuah komputer', 'Urutan langkah untuk menyelesaikan masalah', 'Gambar kucing di Scratch', 'Kabel penghubung komputer'] },
    { id: 2, text: 'Pada flowchart, bentuk apa yang dipakai untuk keputusan (ya / tidak)?', options: ['Oval', 'Persegi', 'Belah ketupat', 'Lingkaran'] },
  ],
};

let memori = null; // used when sessionStorage is blocked
function baca() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return memori || {}; }
}
function simpan(patch) {
  memori = { ...baca(), ...patch };
  try { sessionStorage.setItem(KEY, JSON.stringify(memori)); } catch { /* memori is enough */ }
}

const progres = (selesai) => ({ completed: selesai ? 1 : 0, total: 1, percent: selesai ? 100 : 0 });
const lengkapi = (a, submission) => ({
  ...a, deadline: deadline(), submission: submission || null,
  status: !submission ? 'belum' : submission.score === null ? 'dikumpulkan' : 'dinilai',
});

export async function muatKursus() {
  const s = baca();
  return {
    overview: {
      id: DEMO_ID, title: 'Contoh: Scratch Dasar', description: 'Kursus contoh untuk mencoba halaman Materi & Tugas. Isinya tidak disimpan ke server.',
      mentor: 'Mentor Contoh', category: 'Scratch', program: 'Demo', level: 'Beginner', has_certificate: false, documents: [],
      meetings: [{ id: 'demo-p1', number: 1, title: 'Pengenalan Algoritma', description: 'Mengenal algoritma sebagai urutan langkah dan menggambarkannya dengan flowchart.', date: tanggal(), goal: null }],
    },
    curriculum: {
      course_id: DEMO_ID,
      progress: progres(s.selesai),
      meetings: [{
        id: 'demo-p1', number: 1, title: 'Pengenalan Algoritma', date: tanggal(), attachments: [],
        materials: [{ ...MATERI, completed: Boolean(s.selesai), completed_at: s.selesai || null }],
        assignments: [lengkapi(TUGAS, s.tugas), lengkapi(KUIS, s.kuis)],
      }],
      project: s.project || null,
    },
  };
}

export async function tandaiMateri(materialId, completed) {
  const at = completed ? new Date().toISOString() : null;
  simpan({ selesai: at });
  return { ok: true, material_id: materialId, completed, completed_at: at, progress: progres(completed) };
}

export async function kirimTugas(id, { file, link, notes }, onProgress) {
  onProgress?.(100);
  const submission = { id, file_url: null, file_name: file?.name, link: link || null, notes: notes || null, score: null, feedback: null, submitted_at: new Date().toISOString(), answers: null };
  simpan({ tugas: submission });
  return { ok: true, message: `"${TUGAS.title}" tersimpan di contoh ini.`, data: lengkapi(TUGAS, submission) };
}

export async function kirimKuis(id, answers) {
  const hasil = KUIS.questions.map((q) => ({ question_id: q.id, answer: answers[q.id], ...KUNCI[q.id] }));
  const benar = hasil.filter((h) => h.answer === h.correct).length;
  const submission = { id, file_url: null, link: null, notes: null, score: Math.round((benar / hasil.length) * 100), feedback: null, submitted_at: new Date().toISOString(), answers: hasil };
  simpan({ kuis: submission });
  return { ok: true, message: `Kuis selesai: ${benar} dari ${hasil.length} jawaban benar.`, data: lengkapi(KUIS, submission) };
}

export async function kirimProject(title, isi) {
  simpan({ project: { id: 'demo-project', title, html_code: '', link_scratch: null, ...isi, updated_at: new Date().toISOString() } });
  return { ok: true, message: 'Project tersimpan di contoh ini.' };
}
