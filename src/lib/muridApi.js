import { API_ORIGIN, api, apiUpload } from './api';
import * as demo from './demoPertemuan';

/*
 * Learning page of the student, all under /api/v1. JSON contract: docs/api-murid.md.
 * courseId "demo" is the built-in example (demoPertemuan.js): nothing of it is sent to the server.
 */

export const DEMO_ID = demo.DEMO_ID;
const isDemo = (courseId) => String(courseId) === DEMO_ID;

/** Files come as "/storage/…": point them at Laravel when the SPA is hosted elsewhere. */
export const berkas = (url) => (url?.startsWith('/storage/') ? `${API_ORIGIN}${url}` : url);

export async function muatKursus(courseId) {
  if (isDemo(courseId)) return demo.muatKursus();
  const [overview, curriculum] = await Promise.all([
    api.get(`/courses/${courseId}/overview`),
    api.get(`/courses/${courseId}/curriculum`),
  ]);
  return { overview, curriculum };
}

export const muatKurikulum = async (courseId) => (isDemo(courseId)
  ? (await demo.muatKursus()).curriculum
  : api.get(`/courses/${courseId}/curriculum`));

/** -> { completed, completed_at, progress: { completed, total, percent } } */
export const tandaiMateri = (courseId, materialId, completed) => (isDemo(courseId)
  ? demo.tandaiMateri(materialId, completed)
  : api.patch(`/materials/${materialId}/progress`, { completed }));

/** -> { message, data: assignment } */
export function kirimTugas(courseId, assignmentId, { file, link, notes }, onProgress) {
  if (isDemo(courseId)) return demo.kirimTugas(assignmentId, { file, link, notes }, onProgress);
  const form = new FormData();
  if (file) form.append('file', file);
  if (link) form.append('link', link);
  if (notes) form.append('notes', notes);
  return apiUpload(`/assignments/${assignmentId}/submissions`, form, { onProgress });
}

/** answers: { [questionId]: optionIndex } */
export const kirimKuis = (courseId, assignmentId, answers) => (isDemo(courseId)
  ? demo.kirimKuis(assignmentId, answers)
  : api.post(`/assignments/${assignmentId}/submissions`, { answers }));

/** isi: { html_code } or { link_scratch } */
export const kirimProject = (courseId, title, isi) => (isDemo(courseId)
  ? demo.kirimProject(title, isi)
  : api.post('/peserta/projects', { course_id: courseId, title, ...isi }));

// ---- files a student may hand in (same limits as Api\Student\SubmissionController) ----

export const TUGAS_EXT = ['sb3', 'zip', 'pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'png', 'jpg', 'jpeg'];
export const TUGAS_ACCEPT = TUGAS_EXT.map((e) => `.${e}`).join(',');

export function cekFileTugas(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (!TUGAS_EXT.includes(ext)) return `Format .${ext} tidak didukung. Gunakan SB3, ZIP, PDF, Word, PowerPoint, Excel, PNG, atau JPG.`;
  if (file.size > 10 * 1024 * 1024) return 'Ukuran file maksimal 10 MB.';
  if (file.size === 0) return 'File kosong.';
  return null;
}
