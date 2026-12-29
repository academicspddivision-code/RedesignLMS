import React, { useCallback, useEffect, useState } from 'react';
import {
  Users, CalendarRange, Layers, Tags, HelpCircle, School, FolderOpen, BookOpen, Code2, Award,
  CalendarDays, ClipboardCheck, LifeBuoy, FileBadge, Download, UserPlus, Eye, ExternalLink, MessageSquare,
  Loader2, Trash2, Send, Lock, Unlock, Image as ImageIcon, Presentation,
} from 'lucide-react';
import { api } from '../../lib/api';
import { htmlToText } from '../../lib/safeHtml';
import {
  Badge, StatusBadge, Dash, Modal, Spinner, ErrorBox, EmptyRow, SearchInput, useDebounced, btnPrimary, btnGhost,
  inputCls, downloadFile, apiUrl, Note,
} from './ui';
import KelolaMateri from '../../components/guru/KelolaMateri';
import { berkas } from '../../lib/muridApi';

/*
 * Per-module configuration for AdminResourcePage (columns, filters, form, extra panels).
 * Field keys match the Resources\*Resource classes of the Laravel API.
 */

const sub = (main, note) => (
  <div className="min-w-0">
    <p className="font-semibold text-slate-800">{main || <Dash />}</p>
    {note && <p className="text-xs text-slate-400 truncate max-w-[280px]">{note}</p>}
  </div>
);
const yesNo = (v, yes = 'Aktif', no = 'Nonaktif') => <Badge tone={v ? 'green' : 'slate'}>{v ? yes : no}</Badge>;
const STATUS_AKTIF = [{ value: 'Aktif', label: 'Aktif' }, { value: 'Nonaktif', label: 'Nonaktif' }];

// ------------------------------------------------------------------ panels

function KegiatanPesertaPanel({ row, ctx, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [qInput, setQInput] = useState('');
  const q = useDebounced(qInput);
  const [semua, setSemua] = useState(false);
  const [cands, setCands] = useState([]);
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get(`/admin/kegiatan/${row.id}/peserta`).then(setData).catch(setError), [row.id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    let live = true;
    api.get(`/admin/kegiatan/${row.id}/kandidat`, { q, semua_jenjang: semua ? 1 : '' }).then((r) => live && setCands(r || [])).catch(() => live && setCands([]));
    return () => { live = false; };
  }, [row.id, q, semua, data]);

  const add = async () => {
    setBusy(true);
    try {
      const r = await api.post(`/admin/kegiatan/${row.id}/peserta`, { user_ids: picked });
      ctx.toast.ok(r.message);
      setPicked([]);
      await load();
      ctx.reload();
    } catch (err) { ctx.toast.err(err); } finally { setBusy(false); }
  };
  const remove = async (u) => {
    if (!window.confirm(`Hapus ${u.nama} dari kegiatan ini?`)) return;
    try {
      const r = await api.delete(`/admin/kegiatan/${row.id}/peserta/${u.id}`);
      ctx.toast.ok(r.message);
      await load();
      ctx.reload();
    } catch (err) { ctx.toast.err(err); }
  };

  const kuota = data?.kegiatan?.kuota || 0;
  return (
    <Modal open size="lg" title="Peserta Kegiatan" subtitle={row.nama_kegiatan} onClose={onClose}>
      {error ? <ErrorBox error={error} /> : !data ? <Spinner /> : (
        <div className="grid md:grid-cols-2 gap-5">
          <div>
            <p className="text-sm font-bold text-slate-700 mb-2">Terdaftar ({data.peserta.length}{kuota ? ` / ${kuota}` : ''})</p>
            {data.peserta.length === 0 ? <EmptyRow text="Belum ada peserta." /> : (
              <ul className="divide-y divide-slate-100 border border-slate-100 rounded-xl max-h-[420px] overflow-y-auto">
                {data.peserta.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-2 px-3 py-2">
                    <div className="min-w-0"><p className="text-sm text-slate-800 truncate">{u.nama}</p><p className="text-[11px] text-slate-400">{u.sekolah || 'Tanpa sekolah'} · {u.terdaftar}</p></div>
                    <button type="button" aria-label={`Hapus ${u.nama}`} onClick={() => remove(u)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-700 mb-2">Tambah peserta</p>
            <SearchInput value={qInput} onChange={setQInput} placeholder="Cari nama peserta…" />
            <label className="flex items-center gap-2 mt-2 text-xs text-slate-500"><input type="checkbox" className="accent-[#6C63FF]" checked={semua} onChange={(e) => setSemua(e.target.checked)} />Tampilkan semua jenjang</label>
            <ul className="mt-2 border border-slate-100 rounded-xl max-h-[320px] overflow-y-auto divide-y divide-slate-100">
              {cands.length === 0 ? <li className="px-3 py-3 text-xs text-slate-400">Tidak ada peserta yang cocok.</li> : cands.map((c) => (
                <li key={c.id}>
                  <label className="flex items-center gap-2.5 px-3 py-2 hover:bg-slate-50">
                    <input type="checkbox" className="accent-[#6C63FF]" checked={picked.includes(c.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, c.id] : p.filter((x) => x !== c.id)))} />
                    <span className="min-w-0"><span className="block text-sm text-slate-800 truncate">{c.nama}</span><span className="block text-[11px] text-slate-400">{c.sekolah || 'Tanpa sekolah'}</span></span>
                  </label>
                </li>
              ))}
            </ul>
            <button type="button" className={`${btnPrimary} w-full mt-3`} disabled={!picked.length || busy} onClick={add}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}Tambahkan {picked.length || ''} peserta
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Upload materials (PPT, PDF, video, ...) for a course, the same form the facilitator uses. */
function MateriPanel({ row, ctx, onClose }) {
  const notify = (type, message) => (type === 'error' ? ctx.toast.err(new Error(message)) : ctx.toast.ok(message));
  return (
    <Modal open size="lg" title="Materi & Slide" subtitle={row.nama_kelas} onClose={onClose}>
      <KelolaMateri courseId={row.id} notify={notify} />
    </Modal>
  );
}

function ProjectPreviewPanel({ row, onClose }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('preview');
  useEffect(() => { api.get(`/admin/r/projects/${row.id}`).then(setD).catch(setError); }, [row.id]);
  // Scripts stay disabled: the preview shows HTML/CSS only, inside an opaque-origin sandbox.
  const doc = d ? `<!doctype html><html><head><meta charset="utf-8"><style>${d.css}</style></head><body>${d.html}</body></html>` : '';
  return (
    <Modal open size="xl" title={row.title || 'Project'} subtitle={`${row.peserta || '—'} · ${row.kursus || '—'}`} onClose={onClose}>
      {error ? <ErrorBox error={error} /> : !d ? <Spinner /> : (
        <div className="space-y-3">
          <div className="flex gap-1.5 flex-wrap">
            {[['preview', 'Pratinjau'], ['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript']].map(([k, l]) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${tab === k ? 'bg-[#6C63FF] text-white' : 'bg-slate-100 text-slate-600'}`}>{l}</button>
            ))}
          </div>
          {tab === 'preview' ? (
            <>
              <iframe title="Pratinjau project" sandbox="" srcDoc={doc} className="w-full h-[60vh] rounded-xl border border-slate-200 bg-white" />
              <p className="text-[11px] text-slate-400">Pratinjau tanpa JavaScript (demi keamanan). Kode JS dapat dilihat di tab JavaScript.</p>
            </>
          ) : (
            <pre className="w-full h-[60vh] overflow-auto rounded-xl bg-slate-900 text-slate-100 text-xs p-4 whitespace-pre-wrap">{d[tab] || '(kosong)'}</pre>
          )}
        </div>
      )}
    </Modal>
  );
}

function HelpdeskThreadPanel({ row, ctx, onClose }) {
  const [t, setT] = useState(null);
  const [error, setError] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get(`/admin/helpdesk/${row.id}`).then(setT).catch(setError); }, [row.id]);

  const act = async (path, body) => {
    setBusy(true);
    try {
      const r = await api.post(`/admin/helpdesk/${row.id}/${path}`, body);
      setT(r.ticket);
      ctx.toast.ok(r.message);
      ctx.reload();
      return true;
    } catch (err) { ctx.toast.err(err); return false; } finally { setBusy(false); }
  };
  const send = async (e) => {
    e.preventDefault();
    if (!msg.trim()) return;
    if (await act('balas', { message: msg.trim() })) setMsg('');
  };

  return (
    <Modal open size="lg" title={row.subject || 'Tiket'} subtitle={`${row.pengirim}${row.kontak ? ` · ${row.kontak}` : ''}`} onClose={onClose} busy={busy}>
      {error ? <ErrorBox error={error} /> : !t ? <Spinner /> : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge value={t.status} label={t.status === 'open' ? 'Terbuka' : 'Ditutup'} />
            {t.status === 'open'
              ? <button type="button" className={btnGhost} disabled={busy} onClick={() => act('tutup')}><Lock className="w-4 h-4" />Tutup tiket</button>
              : <button type="button" className={btnGhost} disabled={busy} onClick={() => act('buka')}><Unlock className="w-4 h-4" />Buka kembali</button>}
          </div>
          <div className="space-y-3 max-h-[46vh] overflow-y-auto pr-1">
            {t.pesan.length === 0 && <p className="text-sm text-slate-400 text-center py-6">Belum ada pesan di tiket ini.</p>}
            {t.pesan.map((m) => (
              <div key={m.id} className={`flex ${m.admin ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${m.admin ? 'bg-[#6C63FF] text-white rounded-br-md' : 'bg-slate-100 text-slate-800 rounded-bl-md'}`}>
                  <p className={`text-[11px] font-semibold ${m.admin ? 'text-white/80' : 'text-slate-500'}`}>{m.nama} · {m.waktu}</p>
                  <p className="text-sm whitespace-pre-wrap break-words mt-0.5">{m.isi}</p>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={send} className="flex gap-2">
            <textarea rows={2} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Tulis balasan…" className={`${inputCls} resize-none`} />
            <button type="submit" className={btnPrimary} disabled={busy || !msg.trim()}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}Kirim</button>
          </form>
          {t.status === 'closed' && <p className="text-xs text-slate-400">Tiket ditutup {t.ditutup}. Membalas tidak membuka kembali tiket secara otomatis.</p>}
        </div>
      )}
    </Modal>
  );
}

const dl = (ctx, url, name) => downloadFile(url, name).catch((e) => ctx.toast.err(e));

// ------------------------------------------------------------------ configs

export const RESOURCE_CONFIGS = {
  'admin-pengguna': {
    resource: 'pengguna', title: 'Data Pengguna', singular: 'Pengguna', icon: Users,
    subtitle: 'Kelola akun admin, mentor, peserta, karyawan, dan sekolah.',
    searchPlaceholder: 'Cari nama, email, NIS, atau no. WhatsApp…',
    titleOf: (r) => r.name,
    filters: [
      { key: 'role_id', label: 'Semua peran', options: 'roles' },
      { key: 'sekolah_id', label: 'Semua sekolah', options: 'sekolah' },
      { key: 'status', label: 'Semua status', options: [{ value: 'terverifikasi', label: 'Terverifikasi' }, { value: 'belum_verifikasi', label: 'Belum verifikasi' }, { value: 'pending', label: 'Menunggu ACC' }, { value: 'rejected', label: 'Ditolak' }] },
    ],
    summary: (s) => Object.entries(s || {}).map(([label, value]) => ({ label, value, tone: 'purple' })),
    columns: [
      { key: 'name', label: 'Nama', render: (r) => sub(r.name, r.email || 'Tanpa email') },
      { key: 'role', label: 'Peran', render: (r) => <Badge tone="purple">{r.role}</Badge> },
      { key: 'sekolah', label: 'Sekolah', render: (r) => sub(r.sekolah, [r.jenjang, r.kelas].filter(Boolean).join(' · ')) },
      { key: 'status', label: 'Status', render: (r) => (r.approval_status === 'pending' ? <Badge tone="amber">Menunggu ACC</Badge> : r.approval_status === 'rejected' ? <Badge tone="red">Ditolak</Badge> : yesNo(r.terverifikasi, 'Terverifikasi', 'Belum verifikasi')) },
      { key: 'dibuat', label: 'Terdaftar', className: 'whitespace-nowrap text-slate-500' },
    ],
    defaults: { role_id: '3', terverifikasi: true },
    form: [
      { key: 'name', label: 'Nama lengkap', required: true },
      { key: 'email', label: 'Email', type: 'email', help: 'Boleh kosong; sistem membuat email sementara.' },
      { key: 'password', label: 'Password', type: 'password', required: (editing) => !editing, help: (editing) => (editing ? 'Kosongkan jika tidak diubah. Minimal 8 karakter.' : 'Minimal 8 karakter.') },
      { key: 'role_id', label: 'Peran', type: 'select', options: 'roles', required: true },
      { key: 'sekolah_id', label: 'Sekolah', type: 'select', options: 'sekolah', showIf: (v) => ['3', '6'].includes(String(v.role_id)) },
      { key: 'jenjang_id', label: 'Jenjang', type: 'select', options: 'jenjang', showIf: (v) => String(v.role_id) === '3' },
      { key: 'kelas_id', label: 'Kelas', type: 'select', options: 'kelas', showIf: (v) => String(v.role_id) === '3', filter: (o, v) => !v.jenjang_id || String(o.jenjang_id) === String(v.jenjang_id), resetOn: ['jenjang_id'] },
      { key: 'nis', label: 'NIS', showIf: (v) => String(v.role_id) === '3', help: 'Dipakai untuk mencocokkan impor rapor.' },
      { key: 'no_telepon', label: 'No. WhatsApp' },
      { key: 'instansi', label: 'Instansi', showIf: (v) => ['2', '4'].includes(String(v.role_id)) },
      { key: 'jenis_kelamin', label: 'Jenis kelamin', type: 'select', options: [{ value: 'Laki-laki', label: 'Laki-laki' }, { value: 'Perempuan', label: 'Perempuan' }] },
      { key: 'terverifikasi', label: 'Verifikasi', type: 'checkbox', checkboxLabel: 'Akun terverifikasi (boleh login)' },
    ],
  },

  'admin-semester': {
    resource: 'semester', title: 'Data Semester', singular: 'Semester', icon: CalendarRange,
    subtitle: 'Periode semester. Hanya satu semester yang aktif.',
    searchPlaceholder: 'Cari nama atau tahun ajaran…',
    titleOf: (r) => `${r.name} ${r.year}`,
    columns: [
      { key: 'name', label: 'Semester', render: (r) => sub(r.name, r.year) },
      { key: 'periode', label: 'Periode', render: (r) => r.periode || <span className="text-xs text-amber-600">Tanggal belum diisi</span> },
      { key: 'is_active', label: 'Status', render: (r) => yesNo(r.is_active) },
      { key: 'peserta', label: 'Snapshot peserta', align: 'right' },
    ],
    form: [
      { key: 'name', label: 'Nama semester', required: true, placeholder: 'Ganjil / Genap' },
      { key: 'year', label: 'Tahun ajaran', required: true, placeholder: '2026/2027' },
      { key: 'start_date', label: 'Tanggal mulai', type: 'date' },
      { key: 'end_date', label: 'Tanggal selesai', type: 'date' },
      { key: 'is_active', label: 'Status', type: 'checkbox', checkboxLabel: 'Jadikan semester aktif (semester lain dinonaktifkan)', span: 2 },
    ],
  },

  'admin-program': {
    resource: 'program', title: 'Data Program', singular: 'Program', icon: Layers,
    subtitle: 'Program pembelajaran (Intrakurikuler, Ekstrakurikuler, dll).',
    searchPlaceholder: 'Cari program…',
    titleOf: (r) => r.nama_program,
    columns: [
      { key: 'nama_program', label: 'Program', render: (r) => sub(r.nama_program, r.deskripsi) },
      { key: 'kursus', label: 'Kursus', align: 'right' },
      { key: 'dibuat', label: 'Dibuat', className: 'whitespace-nowrap text-slate-500' },
    ],
    form: [
      { key: 'nama_program', label: 'Nama program', required: true, span: 2 },
      { key: 'deskripsi', label: 'Deskripsi', type: 'textarea', rows: 3 },
    ],
  },

  'admin-kategori': {
    resource: 'kategori', title: 'Data Kategori', singular: 'Kategori', icon: Tags,
    subtitle: 'Kategori kursus.',
    searchPlaceholder: 'Cari kategori…',
    titleOf: (r) => r.nama_kategori,
    columns: [
      { key: 'nama_kategori', label: 'Kategori', render: (r) => sub(r.nama_kategori, r.description) },
      { key: 'kursus', label: 'Kursus', align: 'right' },
    ],
    form: [
      { key: 'nama_kategori', label: 'Nama kategori', required: true, span: 2 },
      { key: 'description', label: 'Deskripsi', type: 'textarea', rows: 3 },
    ],
  },

  'admin-faq': {
    resource: 'faq', title: 'Data FAQ', singular: 'FAQ', icon: HelpCircle,
    subtitle: 'Pertanyaan yang sering diajukan (tampil di halaman FAQ publik).',
    searchPlaceholder: 'Cari pertanyaan atau jawaban…',
    titleOf: (r) => r.question,
    filters: [{ key: 'is_active', label: 'Semua status', options: [{ value: '1', label: 'Tampil' }, { value: '0', label: 'Disembunyikan' }] }],
    columns: [
      { key: 'question', label: 'Pertanyaan', render: (r) => sub(r.question, r.answer_preview || htmlToText(r.answer)) },
      { key: 'category', label: 'Kategori', render: (r) => (r.category ? <Badge tone="purple">{r.category}</Badge> : <Dash />) },
      { key: 'is_active', label: 'Status', render: (r) => yesNo(r.is_active, 'Tampil', 'Disembunyikan') },
    ],
    defaults: { is_active: true },
    form: [
      { key: 'question', label: 'Pertanyaan', required: true, span: 2 },
      { key: 'answer', label: 'Jawaban', type: 'textarea', rows: 6, required: true, help: 'Boleh memakai HTML sederhana (<p>, <b>, <ul>, <a>). Tag lain dibersihkan saat ditampilkan.' },
      { key: 'category', label: 'Kategori' },
      { key: 'is_active', label: 'Status', type: 'checkbox', checkboxLabel: 'Tampilkan di halaman FAQ' },
    ],
  },

  'admin-kelas': {
    resource: 'kelas', title: 'Data Kelas', singular: 'Kelas', icon: Layers,
    subtitle: 'Daftar kelas per jenjang.',
    searchPlaceholder: 'Cari kelas…',
    titleOf: (r) => r.nama,
    filters: [{ key: 'id_jenjang', label: 'Semua jenjang', options: 'jenjang' }],
    columns: [
      { key: 'nama', label: 'Kelas', render: (r) => <span className="font-semibold text-slate-800">{r.nama}</span> },
      { key: 'jenjang', label: 'Jenjang' },
      { key: 'siswa', label: 'Peserta', align: 'right' },
    ],
    form: [
      { key: 'nama', label: 'Nama kelas', required: true },
      { key: 'id_jenjang', label: 'Jenjang', type: 'select', options: 'jenjang', required: true },
    ],
  },

  'admin-sekolah': {
    resource: 'sekolah', title: 'Data Sekolah', singular: 'Sekolah', icon: School,
    subtitle: 'Sekolah mitra beserta akun PIC (role Sekolah).',
    searchPlaceholder: 'Cari nama sekolah, NPSN, atau alamat…',
    titleOf: (r) => r.nama_sekolah,
    filters: [{ key: 'jenjang_id', label: 'Semua jenjang', options: 'jenjang' }],
    columns: [
      { key: 'nama_sekolah', label: 'Sekolah', render: (r) => sub(r.nama_sekolah, [r.npsn && `NPSN ${r.npsn}`, r.alamat].filter(Boolean).join(' · ')) },
      { key: 'jenjang', label: 'Jenjang' },
      { key: 'pic', label: 'PIC', render: (r) => r.pic || <span className="text-xs text-amber-600">Belum ada PIC</span> },
      { key: 'peserta', label: 'Peserta', align: 'right' },
      { key: 'kursus', label: 'Kursus', align: 'right' },
      { key: 'dokumen', label: 'Dokumen', align: 'right' },
    ],
    form: [
      { key: 'nama_sekolah', label: 'Nama sekolah', required: true },
      { key: 'npsn', label: 'NPSN', placeholder: '8 angka', help: 'Dipakai untuk mencocokkan impor rapor.' },
      { key: 'jenjang_id', label: 'Jenjang', type: 'select', options: 'jenjang', required: true },
      { key: 'alamat', label: 'Alamat', type: 'textarea', rows: 2 },
      { key: 'pic_ids', label: 'Akun PIC sekolah', type: 'multiselect', options: 'pic', help: 'Akun role Sekolah yang mengelola sekolah ini. Akun yang sudah terhubung ke sekolah lain akan dipindahkan.' },
    ],
  },

  'admin-dokumen': {
    resource: 'dokumen-sekolah', title: 'Dokumen Sekolah', singular: 'Dokumen', icon: FolderOpen,
    subtitle: 'Dokumen yang diunggah sekolah (KTP, akreditasi, NPWP, logo, dll). Hanya baca.',
    searchPlaceholder: 'Cari nama file atau sekolah…',
    filters: [{ key: 'sekolah_id', label: 'Semua sekolah', options: 'sekolah' }, { key: 'document_type', label: 'Semua jenis', options: 'jenis' }],
    columns: [
      { key: 'file_name', label: 'Dokumen', render: (r) => sub(r.file_name, r.ukuran) },
      { key: 'jenis', label: 'Jenis', render: (r) => <Badge tone="purple">{r.jenis}</Badge> },
      { key: 'sekolah', label: 'Sekolah' },
      { key: 'diunggah_oleh', label: 'Diunggah oleh' },
      { key: 'tanggal', label: 'Tanggal', className: 'whitespace-nowrap text-slate-500' },
    ],
    rowActions: (r, ctx) => [{ icon: Download, label: 'Unduh', onClick: () => dl(ctx, r.download_url, r.file_name) }],
    form: [],
  },

  'admin-kursus': {
    resource: 'kursus', title: 'Data Kursus', singular: 'Kursus', icon: BookOpen,
    subtitle: 'Semua kursus/kelas beserta mentor, sekolah, dan periode.',
    searchPlaceholder: 'Cari nama kursus atau kode…',
    titleOf: (r) => r.nama_kelas,
    formSize: 'lg',
    filters: [
      { key: 'status', label: 'Semua status', options: STATUS_AKTIF },
      { key: 'sekolah_id', label: 'Semua sekolah', options: 'sekolah' },
      { key: 'jenjang_id', label: 'Semua jenjang', options: 'jenjang' },
      { key: 'program_id', label: 'Semua program', options: 'program' },
      { key: 'mentor_id', label: 'Semua mentor', options: 'mentor' },
    ],
    columns: [
      { key: 'nama_kelas', label: 'Kursus', render: (r) => sub(r.nama_kelas, [r.kode_unik, r.program, r.kategori].filter(Boolean).join(' · ')) },
      { key: 'mentor', label: 'Mentor', className: 'max-w-[200px]' },
      { key: 'sekolah', label: 'Sekolah', render: (r) => sub(r.sekolah, [r.jenjang, r.kelas].filter(Boolean).join(' · ')) },
      { key: 'siswa', label: 'Siswa', align: 'right' },
      { key: 'pertemuan', label: 'Pert.', align: 'right' },
      { key: 'periode', label: 'Periode', className: 'whitespace-nowrap text-slate-500 text-xs' },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    ],
    defaults: { level: 'Beginner', status: 'Aktif', jumlah_peserta: '30' },
    form: [
      { key: 'nama_kelas', label: 'Nama kursus', required: true, span: 2 },
      { key: 'deskripsi', label: 'Deskripsi singkat', required: true, span: 2, help: 'Maksimal 255 karakter.' },
      { key: 'mentor_id', label: 'Mentor utama', type: 'select', options: 'mentor', required: true },
      { key: 'mentor_id_2', label: 'Mentor 2', type: 'select', options: 'mentor', empty: '— Tidak ada —' },
      { key: 'mentor_id_3', label: 'Mentor 3', type: 'select', options: 'mentor', empty: '— Tidak ada —' },
      { key: 'kategori_id', label: 'Kategori', type: 'select', options: 'kategori', required: true },
      { key: 'program_id', label: 'Program', type: 'select', options: 'program' },
      { key: 'sekolah_id', label: 'Sekolah', type: 'select', options: 'sekolah' },
      { key: 'jenjang_id', label: 'Jenjang', type: 'select', options: 'jenjang', required: true },
      { key: 'kelas_id', label: 'Kelas', type: 'select', options: 'kelas', filter: (o, v) => !v.jenjang_id || String(o.jenjang_id) === String(v.jenjang_id), resetOn: ['jenjang_id'] },
      { key: 'semester_id', label: 'Semester', type: 'select', options: 'semester' },
      { key: 'level', label: 'Level', type: 'select', required: true, options: [{ value: 'Beginner', label: 'Beginner' }, { value: 'Intermediate', label: 'Intermediate' }, { value: 'Advanced', label: 'Advanced' }] },
      { key: 'waktu_mulai', label: 'Tanggal mulai', type: 'date', required: true },
      { key: 'waktu_akhir', label: 'Tanggal selesai', type: 'date', required: true },
      { key: 'jumlah_peserta', label: 'Kuota peserta', type: 'number', min: 0, required: true },
      { key: 'harga', label: 'Harga (Rp)', type: 'number', min: 0 },
      { key: 'status', label: 'Status', type: 'select', options: STATUS_AKTIF, required: true },
      { key: 'rpp_drive_link', label: 'Link RPP (Google Drive)', type: 'url', placeholder: 'https://…' },
    ],
    rowActions: (r, ctx) => [{ icon: Presentation, label: 'Materi & slide', onClick: () => ctx.setPanel({ type: 'materi', row: r }) }],
    panels: { materi: MateriPanel },
  },

  'admin-projects': {
    resource: 'projects', title: 'Data Projects', singular: 'Project', icon: Code2,
    subtitle: 'Project web (HTML/CSS/JS) dan Scratch buatan peserta. Hanya baca.',
    searchPlaceholder: 'Cari judul project atau nama peserta…',
    filters: [{ key: 'course_id', label: 'Semua kursus', options: 'kursus' }],
    columns: [
      { key: 'title', label: 'Project', render: (r) => sub(r.title || 'Tanpa judul', r.link ? 'Scratch' : 'Web') },
      { key: 'peserta', label: 'Peserta' },
      { key: 'kursus', label: 'Kursus' },
      { key: 'diubah', label: 'Terakhir diubah', className: 'whitespace-nowrap text-slate-500' },
    ],
    rowActions: (r, ctx) => [r.link
      ? { icon: ExternalLink, label: 'Buka project di Scratch', onClick: () => window.open(r.link, '_blank', 'noopener') }
      : { icon: Eye, label: 'Lihat project', onClick: () => ctx.setPanel({ type: 'preview', row: r }) }],
    panels: { preview: ProjectPreviewPanel },
    form: [],
  },

  'admin-sertifikat': {
    resource: 'sertifikat', title: 'Unggahan Manual', singular: 'Sertifikat', icon: Award,
    subtitle: 'Sertifikat yang filenya dibuat di luar sistem (link atau file).',
    searchPlaceholder: 'Cari kode sertifikat atau nama peserta…',
    titleOf: (r) => r.kode_sertifikat,
    filters: [
      { key: 'status', label: 'Semua status', options: [{ value: 'Diterbitkan', label: 'Diterbitkan' }, { value: 'Belum Diterbitkan', label: 'Belum Diterbitkan' }] },
      { key: 'tipe', label: 'Kursus & kegiatan', options: [{ value: 'kursus', label: 'Kursus' }, { value: 'kegiatan', label: 'Kegiatan' }] },
    ],
    columns: [
      { key: 'kode_sertifikat', label: 'Kode', render: (r) => <span className="font-mono text-xs font-semibold text-slate-700">{r.kode_sertifikat}</span> },
      { key: 'peserta', label: 'Peserta' },
      { key: 'untuk', label: 'Untuk', render: (r) => sub(r.untuk, r.tipe) },
      { key: 'terbit', label: 'Terbit', className: 'whitespace-nowrap text-slate-500' },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    ],
    rowActions: (r) => (r.file_url ? [{ icon: ExternalLink, label: 'Buka file', onClick: () => window.open(r.file_url, '_blank', 'noopener') }] : []),
    defaults: { status: 'Diterbitkan' },
    form: [
      { key: 'user_id', label: 'Peserta', type: 'user', role: 3, required: true, initial: (r) => (r ? [{ value: r.user_id, label: r.user_label }] : []) },
      { key: 'course_id', label: 'Kursus', type: 'select', options: 'kursus', help: 'Isi kursus atau kegiatan.' },
      { key: 'activities_id', label: 'Kegiatan', type: 'select', options: 'kegiatan' },
      { key: 'kode_sertifikat', label: 'Kode sertifikat', required: true },
      { key: 'tanggal_terbit', label: 'Tanggal terbit', type: 'date', required: true },
      { key: 'file_sertifikat', label: 'Link / path file sertifikat', required: true, span: 2, placeholder: 'https://drive.google.com/…' },
      { key: 'status', label: 'Status', type: 'select', required: true, options: [{ value: 'Diterbitkan', label: 'Diterbitkan' }, { value: 'Belum Diterbitkan', label: 'Belum Diterbitkan' }] },
    ],
  },

  'admin-kegiatan': {
    resource: 'kegiatan', title: 'Data Kegiatan', singular: 'Kegiatan', icon: CalendarDays,
    subtitle: 'Kegiatan/event beserta pesertanya.',
    searchPlaceholder: 'Cari nama kegiatan atau lokasi…',
    titleOf: (r) => r.nama_kegiatan,
    filters: [{ key: 'status', label: 'Semua status', options: STATUS_AKTIF }, { key: 'jenjang_id', label: 'Semua jenjang', options: 'jenjang' }],
    columns: [
      { key: 'nama_kegiatan', label: 'Kegiatan', render: (r) => sub(r.nama_kegiatan, r.lokasi) },
      { key: 'jadwal', label: 'Jadwal', className: 'text-xs text-slate-500 whitespace-nowrap' },
      { key: 'jenjang', label: 'Jenjang' },
      { key: 'peserta', label: 'Peserta', align: 'right', render: (r) => `${r.peserta}${r.jumlah_peserta ? ` / ${r.jumlah_peserta}` : ''}` },
      { key: 'absensi', label: 'Absensi', align: 'right' },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    ],
    rowActions: (r, ctx) => [{ icon: Users, label: 'Kelola peserta', onClick: () => ctx.setPanel({ type: 'peserta', row: r }) }],
    panels: { peserta: KegiatanPesertaPanel },
    defaults: { status: 'Aktif' },
    form: [
      { key: 'nama_kegiatan', label: 'Nama kegiatan', required: true, span: 2 },
      { key: 'jenjang_id', label: 'Jenjang', type: 'select', options: 'jenjang', required: true },
      { key: 'lokasi', label: 'Lokasi' },
      { key: 'waktu_mulai', label: 'Mulai', type: 'datetime-local', required: true },
      { key: 'waktu_akhir', label: 'Selesai', type: 'datetime-local', required: true },
      { key: 'jumlah_peserta', label: 'Kuota peserta', type: 'number', min: 0, help: '0 / kosong = tanpa batas.' },
      { key: 'status', label: 'Status', type: 'select', options: STATUS_AKTIF, required: true },
      { key: 'deskripsi', label: 'Deskripsi', type: 'textarea', rows: 3 },
    ],
  },

  'admin-absensi': {
    resource: 'absensi', title: 'Data Absensi', singular: 'Absensi', icon: ClipboardCheck,
    subtitle: 'Rekap absensi peserta & mentor (kursus dan kegiatan). Klik baris untuk melihat detail dan rekap orangnya.',
    searchPlaceholder: 'Cari nama…',
    filters: [
      { key: 'dari', label: 'Dari', type: 'date' },
      { key: 'sampai', label: 's/d', type: 'date' },
      { key: 'status', label: 'Semua status', options: 'status' },
      { key: 'jenis', label: 'Kursus & kegiatan', options: [{ value: 'kursus', label: 'Kursus' }, { value: 'kegiatan', label: 'Kegiatan' }] },
      { key: 'peran', label: 'Peserta & mentor', options: [{ value: 'peserta', label: 'Peserta' }, { value: 'mentor', label: 'Mentor' }] },
      { key: 'course_id', label: 'Semua kursus', options: 'kursus' },
      { key: 'sekolah_id', label: 'Semua sekolah', options: 'sekolah' },
    ],
    headerActions: (ctx) => (
      <button type="button" className={btnGhost} onClick={() => dl(ctx, apiUrl('/admin/absensi/export', { ...ctx.query, page: undefined }), 'absensi.csv')}>
        <Download className="w-4 h-4" />Ekspor CSV
      </button>
    ),
    columns: [
      { key: 'tanggal', label: 'Tanggal', className: 'whitespace-nowrap', render: (r) => sub(r.tanggal, r.waktu) },
      { key: 'nama', label: 'Nama', render: (r) => sub(r.nama, `${r.peran}${r.sekolah ? ` · ${r.sekolah}` : ''}`) },
      { key: 'untuk', label: 'Kursus / Kegiatan', render: (r) => sub(r.untuk, [r.jenis, r.pertemuan].filter(Boolean).join(' · ')) },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    ],
    rowActions: (r) => (r.foto_url ? [{ icon: ImageIcon, label: 'Lihat foto', onClick: () => window.open(berkas(r.foto_url), '_blank', 'noopener') }] : []),
    form: [],
  },

  'admin-helpdesk': {
    resource: 'helpdesk', title: 'Helpdesk', singular: 'Tiket', icon: LifeBuoy,
    subtitle: 'Tiket bantuan dari peserta, mentor, sekolah, dan tamu.',
    searchPlaceholder: 'Cari subjek atau pengirim…',
    filters: [{ key: 'status', label: 'Semua status', options: [{ value: 'open', label: 'Terbuka' }, { value: 'closed', label: 'Ditutup' }] }],
    summary: (s) => Object.entries(s || {}).map(([label, value]) => ({ label, value, display: label === 'open' ? 'Terbuka' : label === 'closed' ? 'Ditutup' : label })),
    columns: [
      { key: 'subject', label: 'Subjek', render: (r) => sub(r.subject || '(tanpa subjek)', `Dibuat ${r.dibuat}`) },
      { key: 'pengirim', label: 'Pengirim', render: (r) => sub(r.pengirim, r.tamu ? 'Tamu' : r.kontak) },
      { key: 'pesan', label: 'Pesan', align: 'right' },
      { key: 'terakhir', label: 'Aktivitas terakhir', className: 'whitespace-nowrap text-slate-500' },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} label={r.status === 'open' ? 'Terbuka' : 'Ditutup'} /> },
    ],
    rowActions: (r, ctx) => [{ icon: MessageSquare, label: 'Buka percakapan', onClick: () => ctx.setPanel({ type: 'thread', row: r }) }],
    panels: { thread: HelpdeskThreadPanel },
    form: [],
  },

  'eraport-template': {
    resource: 'eraport-template', title: 'Template E-Raport', singular: 'Template', icon: FileBadge,
    subtitle: 'Nama, kode, jenjang, dan status template. Tata letak (HTML/gambar latar) tetap seperti semula.',
    searchPlaceholder: 'Cari template…',
    titleOf: (r) => r.name,
    notice: <Note>Template baru dan perubahan tata letak dibuat oleh tim teknis, karena menyangkut file desain rapor.</Note>,
    columns: [
      { key: 'name', label: 'Template', render: (r) => sub(r.name, r.code) },
      { key: 'layout_type', label: 'Tata letak' },
      { key: 'jenjang', label: 'Jenjang' },
      { key: 'batch', label: 'Dipakai batch', align: 'right' },
      { key: 'is_active', label: 'Status', render: (r) => yesNo(r.is_active) },
    ],
    form: [
      { key: 'name', label: 'Nama template', required: true, span: 2 },
      { key: 'code', label: 'Kode' },
      { key: 'jenjang_id', label: 'Jenjang', type: 'select', options: 'jenjang', empty: 'Semua jenjang' },
      { key: 'is_active', label: 'Status', type: 'checkbox', checkboxLabel: 'Template aktif' },
    ],
  },
};
