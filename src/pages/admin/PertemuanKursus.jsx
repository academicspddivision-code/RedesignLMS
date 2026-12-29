import React, { useEffect, useState } from 'react';
import {
  ArrowDown, ArrowUp, CalendarPlus, ClipboardCheck, ListChecks, Loader2, Paperclip, Pencil, Plus,
  Save, Trash2, Upload, X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import Halaman from '../../components/Halaman';
import {
  Card, Spinner, ErrorBox, EmptyRow, Modal, ConfirmDialog, Field, Badge, Note, Stat,
  inputCls, btnPrimary, btnGhost, iconBtn,
} from './ui';

/*
 * Admin: tab Pertemuan in Detail Kursus (?kursus=ID&tab=pertemuan), the details of every meeting.
 * /api/v1/admin/kursus/{course}/pertemuan (CRUD, bulk create, reorder) + lampiran upload.
 */

const fieldErrors = (err) => Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]]));

function LampiranEditor({ items, onChange, errors, toast }) {
  const [uploading, setUploading] = useState(false);
  const patch = (i, k) => (e) => onChange(items.map((x, n) => (n === i ? { ...x, [k]: e.target.value } : x)));
  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    setUploading(true);
    try { onChange([...items, await api.post('/admin/pertemuan/lampiran', body)]); } catch (err) { toast.err(err); } finally { setUploading(false); }
  };
  return (
    <div className="sm:col-span-2">
      <p className="text-xs font-semibold text-slate-600 mb-1.5">Lampiran / link materi</p>
      <div className="space-y-2">
        {items.map((x, i) => (
          <div key={i}>
            <div className="flex gap-2">
              <input aria-label={`Nama lampiran ${i + 1}`} value={x.label} onChange={patch(i, 'label')} placeholder="Nama" className={`${inputCls} !w-2/5`} />
              <input aria-label={`Link lampiran ${i + 1}`} value={x.url} onChange={patch(i, 'url')} placeholder="https://…" className={inputCls} />
              <button type="button" aria-label={`Hapus lampiran ${i + 1}`} className={iconBtn} onClick={() => onChange(items.filter((_, n) => n !== i))}><X className="w-4 h-4" /></button>
            </div>
            {(errors[`lampiran.${i}.label`] || errors[`lampiran.${i}.url`]) && <p className="text-xs text-red-600 mt-1">{errors[`lampiran.${i}.label`] || errors[`lampiran.${i}.url`]}</p>}
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnGhost} onClick={() => onChange([...items, { label: '', url: '' }])}><Plus className="w-4 h-4" />Tambah link</button>
          <label className={`${btnGhost} cursor-pointer`}>
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}Unggah file
            <input type="file" className="sr-only" disabled={uploading} onChange={upload} accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.png,.jpg,.jpeg,.webp" />
          </label>
        </div>
      </div>
    </div>
  );
}

function PertemuanForm({ courseId, row, nextNo, onClose, onSaved, toast }) {
  const [f, setF] = useState(() => ({
    pertemuan: row?.nomor ?? nextNo, judul: row?.judul ?? '', description: row?.deskripsi ?? '',
    tanggal_pelaksanaan: row?.tanggal ?? '', jam_mulai: row?.jamMulai ?? '', jam_selesai: row?.jamSelesai ?? '',
    durasi_menit: row?.durasiMenit ?? '', tujuan: row?.tujuan ?? '', materi: row?.materi ?? '',
    kegiatan_khusus: row?.kegiatan ?? '', catatan_mentor: row?.catatanMentor ?? '', lampiran: row?.lampiran ?? [],
  }));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === '' ? null : v]));
    try {
      const base = `/admin/kursus/${courseId}/pertemuan`;
      const r = row ? await api.put(`${base}/${row.id}`, body) : await api.post(base, body);
      toast.ok(r.message);
      onSaved();
    } catch (err) { setErrors(fieldErrors(err)); toast.err(err); } finally { setBusy(false); }
  };
  const area = (k, label, help, rows = 3) => (
    <Field label={label} help={help} error={errors[k]} span={2}><textarea rows={rows} value={f[k]} onChange={set(k)} className={inputCls} /></Field>
  );

  return (
    <Modal open size="lg" busy={busy} onClose={onClose} title={row ? `Ubah Pertemuan ${row.nomor}` : 'Tambah pertemuan'} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="submit" form="pertemuan-form" className={btnPrimary} disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}Simpan</button>
      </>
    )}>
      <form id="pertemuan-form" onSubmit={submit} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Nomor pertemuan" required error={errors.pertemuan}><input type="number" min="1" value={f.pertemuan} onChange={set('pertemuan')} className={inputCls} /></Field>
        <Field label="Tanggal" required error={errors.tanggal_pelaksanaan}><input type="date" value={f.tanggal_pelaksanaan} onChange={set('tanggal_pelaksanaan')} className={inputCls} /></Field>
        <Field label="Judul" required error={errors.judul} span={2}><input value={f.judul} onChange={set('judul')} className={inputCls} /></Field>
        <Field label="Jam mulai" error={errors.jam_mulai}><input type="time" value={f.jam_mulai} onChange={set('jam_mulai')} className={inputCls} /></Field>
        <Field label="Jam selesai" error={errors.jam_selesai}><input type="time" value={f.jam_selesai} onChange={set('jam_selesai')} className={inputCls} /></Field>
        <Field label="Durasi (menit)" help="Kosongkan untuk mengikuti jam mulai–selesai." error={errors.durasi_menit}><input type="number" min="1" value={f.durasi_menit} onChange={set('durasi_menit')} className={inputCls} /></Field>
        {area('description', 'Deskripsi singkat', null, 2)}
        {area('tujuan', 'Tujuan pembelajaran')}
        {area('materi', 'Materi')}
        {area('kegiatan_khusus', 'Aktivitas / kegiatan khusus', 'Agenda, praktik, tugas, atau kegiatan di luar materi rutin.', 4)}
        {area('catatan_mentor', 'Catatan untuk mentor', 'Hanya terlihat oleh admin dan mentor, tidak oleh siswa atau sekolah.', 2)}
        <LampiranEditor items={f.lampiran} errors={errors} toast={toast} onChange={(lampiran) => setF((v) => ({ ...v, lampiran }))} />
      </form>
    </Modal>
  );
}

function BulkForm({ courseId, start, onClose, onSaved, toast }) {
  const [f, setF] = useState({ jumlah: 8, tanggal_pelaksanaan: start || '', interval_hari: 7, jam_mulai: '', jam_selesai: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.post(`/admin/kursus/${courseId}/pertemuan/bulk`, Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === '' ? null : v])));
      toast.ok(r.message);
      onSaved();
    } catch (err) { setErrors(fieldErrors(err)); toast.err(err); } finally { setBusy(false); }
  };
  const input = (k, label, type, required, help) => <Field label={label} required={required} help={help} error={errors[k]}><input type={type} min={type === 'number' ? 1 : undefined} value={f[k]} onChange={set(k)} className={inputCls} /></Field>;
  return (
    <Modal open title="Buat beberapa pertemuan" subtitle="Nomor melanjutkan pertemuan terakhir. Judul dan rinciannya bisa diisi setelahnya." busy={busy} onClose={onClose} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="submit" form="bulk-form" className={btnPrimary} disabled={busy}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Buat pertemuan</button>
      </>
    )}>
      <form id="bulk-form" onSubmit={submit} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {input('jumlah', 'Jumlah pertemuan', 'number', true)}
        {input('interval_hari', 'Jarak antar pertemuan (hari)', 'number', true, '7 = setiap minggu')}
        {input('tanggal_pelaksanaan', 'Tanggal pertama', 'date', true)}
        <span className="hidden sm:block" />
        {input('jam_mulai', 'Jam mulai', 'time')}
        {input('jam_selesai', 'Jam selesai', 'time')}
      </form>
    </Modal>
  );
}

const Bagian = ({ judul, isi }) => (isi ? <div><p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{judul}</p><p className="text-sm text-slate-600 whitespace-pre-line mt-0.5">{isi}</p></div> : null);

export default function PertemuanKursus({ courseId, onNavigate, toast }) {
  const { data, loading, error, reload } = useApi(`/admin/kursus/${courseId}/pertemuan`);
  const [form, setForm] = useState(null); // null | 'new' | 'bulk' | row
  const [hapus, setHapus] = useState(null);
  const [order, setOrder] = useState(null); // ids while reordering
  const [busy, setBusy] = useState(false);
  useEffect(() => { setOrder(null); }, [data]);

  if (!data && loading) return <Spinner />;
  if (!data) return <ErrorBox error={error} onRetry={reload} />;

  const k = data.kursus;
  const byId = Object.fromEntries(data.data.map((m) => [m.id, m]));
  const rows = order ? order.map((id) => byId[id]) : data.data;
  const geser = (i, d) => {
    const ids = rows.map((m) => m.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    setOrder(ids);
  };
  const simpanUrutan = async () => {
    setBusy(true);
    try { toast.ok((await api.put(`/admin/kursus/${courseId}/pertemuan/reorder`, { ids: order })).message); reload(); } catch (err) { toast.err(err); } finally { setBusy(false); }
  };
  const saved = () => { setForm(null); reload(); };
  const terisi = data.data.filter((m) => m.tujuan || m.materi || m.kegiatan).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-bold text-slate-800 text-lg">Pertemuan</h2>
        <div className="flex flex-wrap gap-2">
        <button type="button" className={btnGhost} onClick={() => onNavigate('admin-absensi', null, { query: `?lihat=kursus&course_id=${courseId}` })}><ClipboardCheck className="w-4 h-4" />Rekap absensi</button>
        <button type="button" className={btnGhost} onClick={() => setForm('bulk')}><CalendarPlus className="w-4 h-4" />Buat beberapa</button>
        <button type="button" className={btnPrimary} onClick={() => setForm('new')}><Plus className="w-4 h-4" />Tambah pertemuan</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Pertemuan" value={data.data.length} icon={ListChecks} />
        <Stat label="Rincian terisi" value={`${terisi} / ${data.data.length}`} icon={Pencil} tone={terisi === data.data.length ? 'green' : 'amber'} />
        <Stat label="Siswa aktif" value={k.siswa} icon={ClipboardCheck} tone="blue" />
      </div>

      {order && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Note>Urutan berubah. Nomor akan disusun ulang mulai dari 1; tanggal dan absensi tetap ikut pertemuannya.</Note>
          <div className="flex gap-2">
            <button type="button" className={btnGhost} disabled={busy} onClick={() => setOrder(null)}>Batal</button>
            <button type="button" className={btnPrimary} disabled={busy} onClick={simpanUrutan}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}Simpan urutan</button>
          </div>
        </div>
      )}

      {rows.length === 0 ? <Card><EmptyRow text="Belum ada pertemuan. Tambah satu, atau buat beberapa sekaligus." /></Card> : (
        <Halaman rows={rows}>{(tampil, mulai) => (
        <ol className={`space-y-3 ${loading ? 'opacity-60' : ''}`}>
          {tampil.map((m, n0) => {
            const i = mulai + n0; // position in the whole list, for reordering across pages
            return (
            <li key={m.id}>
              <Card className="p-4 sm:p-5">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 shrink-0 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] font-bold flex items-center justify-center tabular-nums">{order ? i + 1 : m.nomor}</div>
                  <div className="flex-1 min-w-0 space-y-3">
                    <div>
                      <p className="font-bold text-slate-800">{m.judul}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{[m.tanggalLabel, m.jamMulai && `${m.jamMulai}–${m.jamSelesai || '?'}`, m.durasi && `${m.durasi} menit`].filter(Boolean).join(' · ')}</p>
                    </div>
                    {m.deskripsi && <p className="text-sm text-slate-500 whitespace-pre-line">{m.deskripsi}</p>}
                    <div className="grid gap-3 md:grid-cols-2">
                      <Bagian judul="Tujuan" isi={m.tujuan} />
                      <Bagian judul="Materi" isi={m.materi} />
                      <Bagian judul="Kegiatan khusus" isi={m.kegiatan} />
                      <Bagian judul="Catatan untuk mentor" isi={m.catatanMentor} />
                    </div>
                    {m.lampiran.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {m.lampiran.map((l, n) => <a key={n} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C63FF] bg-[#6C63FF]/10 rounded-lg px-2.5 py-1.5 hover:underline"><Paperclip className="w-3.5 h-3.5" />{l.label}</a>)}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={m.absenMentor.hadir ? 'green' : m.absenMentor.tercatat ? 'amber' : 'slate'}>Mentor: {m.absenMentor.tercatat ? `${m.absenMentor.hadir} hadir dari ${m.absenMentor.tercatat}` : 'belum absen'}</Badge>
                      <Badge tone={m.absenSiswa.tercatat ? 'blue' : 'slate'}>Siswa: {m.absenSiswa.tercatat ? `${m.absenSiswa.hadir} hadir dari ${m.absenSiswa.tercatat}` : 'belum absen'}</Badge>
                      <button type="button" onClick={() => onNavigate('admin-absensi', null, { query: `?lihat=kursus&course_id=${courseId}&meeting_id=${m.id}` })} className="text-xs font-semibold text-[#6C63FF] hover:underline">Lihat absensi</button>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row shrink-0">
                    <button type="button" aria-label={`Naikkan pertemuan ${m.nomor}`} className={iconBtn} disabled={i === 0} onClick={() => geser(i, -1)}><ArrowUp className="w-4 h-4" /></button>
                    <button type="button" aria-label={`Turunkan pertemuan ${m.nomor}`} className={iconBtn} disabled={i === rows.length - 1} onClick={() => geser(i, 1)}><ArrowDown className="w-4 h-4" /></button>
                    <button type="button" aria-label={`Ubah pertemuan ${m.nomor}`} className={iconBtn} onClick={() => setForm(m)}><Pencil className="w-4 h-4" /></button>
                    <button type="button" aria-label={`Hapus pertemuan ${m.nomor}`} className={`${iconBtn} hover:!text-red-600 hover:!bg-red-50`} onClick={() => setHapus(m)}><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              </Card>
            </li>
            );
          })}
        </ol>
        )}</Halaman>
      )}

      {form === 'bulk' && <BulkForm courseId={courseId} start={k.mulai} toast={toast} onClose={() => setForm(null)} onSaved={saved} />}
      {form && form !== 'bulk' && <PertemuanForm courseId={courseId} row={form === 'new' ? null : form} nextNo={Math.max(0, ...data.data.map((m) => m.nomor)) + 1} toast={toast} onClose={() => setForm(null)} onSaved={saved} />}
      {hapus && (
        <ConfirmDialog open danger title={`Hapus Pertemuan ${hapus.nomor}?`} confirmLabel="Hapus" onClose={() => setHapus(null)}
          message={`"${hapus.judul}" beserta rinciannya dihapus permanen. Pertemuan yang sudah punya absensi, nilai, tugas, atau materi tidak bisa dihapus.`}
          onConfirm={async () => {
            try { toast.ok((await api.delete(`/admin/kursus/${courseId}/pertemuan/${hapus.id}`)).message); reload(); } catch (err) { toast.err(err); }
            setHapus(null);
          }} />
      )}
    </div>
  );
}
