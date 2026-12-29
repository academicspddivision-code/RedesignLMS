import { api, apiDownload, apiUpload } from './api';

/*
 * Facilitator (guru) endpoints, all under /api/v1. Every call goes to Laravel: there is no
 * mock or offline fallback, so a failed request always reaches the user as an error.
 */

export const MATERI_EXT = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'zip'];
export const MATERI_ACCEPT = MATERI_EXT.map((e) => `.${e}`).join(',');
export const MAX_FILE_MB = 10;
export const VIDEO_EXT = ['mp4', 'webm'];
export const MAX_VIDEO_MB = 50;

/** Same limits as the server (StoresMaterials). video: MP4/WebM is allowed too. Returns a message, or null when the file is fine. */
export function cekFile(file, video = false) {
  if (!file) return 'Pilih file terlebih dahulu.';
  const ext = file.name.split('.').pop().toLowerCase();
  const isVideo = video && VIDEO_EXT.includes(ext);
  if (!isVideo && !MATERI_EXT.includes(ext)) return `Format .${ext} tidak didukung. Gunakan PDF, DOC, PPT, XLS, ZIP${video ? ', MP4, atau WebM' : ''}.`;
  const max = isVideo ? MAX_VIDEO_MB : MAX_FILE_MB;
  if (file.size > max * 1024 * 1024) return `Ukuran file maksimal ${max} MB.`;
  if (file.size === 0) return 'File kosong.';
  return null;
}

/** Turn a plain object into FormData; null, undefined and '' are left out. */
function toFormData(fields) {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '') return;
    form.append(key, value);
  });
  return form;
}

/** Only the value that belongs to the chosen type is sent. */
const materiFields = (m, prefix = (k) => k) => ({
  [prefix('judul')]: m.judul.trim(),
  [prefix('tipe')]: m.tipe,
  [prefix('catatan')]: m.catatan.trim(),
  [prefix(m.tipe === 'link' ? 'url' : m.tipe)]: m.tipe === 'file' ? m.file : m[m.tipe === 'link' ? 'url' : 'teks'].trim(),
});

export const buatKelas = ({ materials = [], ...kelas }, onProgress) => apiUpload('/classes', toFormData({
  ...kelas,
  ...Object.assign({}, ...materials.map((m, i) => materiFields(m, (k) => `materials[${i}][${k}]`))),
}), { onProgress });

export const unggahMateri = (courseId, materi, meetingId, onProgress) =>
  apiUpload(meetingId ? `/facilitator/classes/${courseId}/meetings/${meetingId}/materials` : `/classes/${courseId}/materials`, toFormData(materiFields(materi)), { onProgress });

export const buatTugas = (courseId, t, onProgress) => apiUpload(`/classes/${courseId}/assignments`, toFormData({
  judul: t.judul.trim(),
  tipe: t.tipe,
  deskripsi: t.deskripsi.trim(),
  status: t.status,
  deadline: t.deadline,
  file: t.file,
  ...(t.meetingId === 'baru'
    ? { 'pertemuan_baru[judul]': t.pertemuanJudul.trim(), 'pertemuan_baru[tanggal]': t.pertemuanTanggal }
    : { meeting_id: t.meetingId }),
}), { onProgress });

export const ubahTugas = (courseId, id, t, onProgress) => apiUpload(`/mentor/kelas/${courseId}/tugas`, toFormData({
  id,
  meeting_id: t.meetingId,
  judul: t.judul.trim(),
  deskripsi: t.deskripsi.trim(),
  deadline: t.deadline,
  file_attachment: t.file,
}), { onProgress });

export const terbitkanTugas = (id, deadline) => api.patch(`/assignments/${id}/publish`, deadline ? { deadline } : {});

export const simpanNilai = (submissionId, nilai, feedback) =>
  api.post(`/mentor/submissions/${submissionId}/nilai`, { nilai, feedback: feedback || null });

export const simpanAbsensi = (courseId, meetingId, status) =>
  api.post(`/mentor/kelas/${courseId}/absensi`, { meeting_id: meetingId, status });

/** format: csv | xlsx | pdf; sections: laporan, aktivitas, kehadiran, nilai, pendaftaran */
export const eksporLaporan = (format, filters = {}, sections = ['laporan']) =>
  apiDownload('/reports/facilitator/export', { ...filters, format, sections: sections.join(',') }, `laporan-fasilitator.${format}`);

// ---- dates (always in the browser's own time zone) ------------------------

const pad = (n) => String(n).padStart(2, '0');

/** Date -> "2026-12-28" (or "2026-12-28T09:30" with time), as used by date inputs. */
export function isoLokal(date = new Date(), withTime = false) {
  const d = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return withTime ? `${d}T${pad(date.getHours())}:${pad(date.getMinutes())}` : d;
}

export function hariLalu(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoLokal(d);
}

export function formatTanggal(iso, withTime = false) {
  if (!iso) return '-';
  const d = new Date(iso.length === 10 ? `${iso}T00:00` : iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}
