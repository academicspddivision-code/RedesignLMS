import React, { useState } from 'react';
import { ClipboardList, Clock, Edit3, ExternalLink, Plus, Save, Send } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { buatTugas, formatTanggal, isoLokal, terbitkanTugas, ubahTugas } from '../../lib/guruApi';
import ApiState from '../ApiState';
import { Btn, Field, GalatKotak, ModalShell, Pilihan, PilihFile, Progres, galatServer, useSekali } from './ui';
import NilaiModal from './NilaiModal';

const label = (tipe) => (tipe === 'kuis' ? 'Kuis' : 'Tugas');

/** Create or edit one assignment / quiz. tugas = existing item when editing. */
function TugasModal({ courseId, tugas, meetingId, pertemuan, onClose, onSaved, notify }) {
  const [awal] = useState(() => ({
    judul: tugas?.judul || '',
    tipe: tugas?.tipe || 'tugas',
    deskripsi: tugas?.deskripsi || '',
    deadline: tugas?.deadline || '',
    meetingId: String(tugas?.meetingId || meetingId || (pertemuan.length ? '' : 'baru')),
    pertemuanJudul: '',
    pertemuanTanggal: isoLokal(),
    file: null,
  }));
  const [form, setForm] = useState(awal);
  const [errors, setErrors] = useState({});
  const [galat, setGalat] = useState(null);
  const [aksi, setAksi] = useState(null); // 'draft' | 'terbit' | 'simpan' while sending
  const [progres, setProgres] = useState(null);
  const saving = aksi !== null;
  const sekali = useSekali();
  const sudahTerbit = tugas?.status === 'terbit';

  const set = (k) => (e) => {
    const v = e?.target ? e.target.value : e;
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((old) => (old[k] ? { ...old, [k]: null } : old));
  };

  const kirim = (status) => sekali(async () => {
    const e = {};
    if (!form.judul.trim()) e.judul = 'Judul wajib diisi.';
    if (!form.deskripsi.trim()) e.deskripsi = form.tipe === 'kuis' ? 'Soal wajib diisi.' : 'Instruksi wajib diisi.';
    if (!form.meetingId) e.meetingId = 'Pilih pertemuan.';
    if (form.meetingId === 'baru' && !form.pertemuanJudul.trim()) e.pertemuanJudul = 'Judul pertemuan wajib diisi.';
    if (form.meetingId === 'baru' && !form.pertemuanTanggal) e.pertemuanTanggal = 'Tanggal wajib diisi.';
    if (status === 'terbit' && !form.deadline) e.deadline = 'Isi tenggat sebelum menerbitkan.';
    // A published item may keep the deadline it already has; any new deadline must be ahead.
    if (form.deadline && form.deadline !== awal.deadline && new Date(form.deadline) <= new Date()) e.deadline = 'Tenggat harus di waktu yang akan datang.';
    if (status === 'terbit' && form.deadline && new Date(form.deadline) <= new Date()) e.deadline = 'Tenggat harus di waktu yang akan datang.';
    setErrors(e);
    setGalat(null);
    if (Object.keys(e).length) return;

    setAksi(status);
    if (form.file) setProgres(0);
    let tersimpan = false;
    try {
      let res;
      if (tugas) {
        res = await ubahTugas(courseId, tugas.id, form, form.file ? setProgres : undefined);
        tersimpan = true;
        if (status === 'terbit') res = await terbitkanTugas(tugas.id, form.deadline);
      } else {
        res = await buatTugas(courseId, { ...form, status }, form.file ? setProgres : undefined);
      }
      notify('success', res.message);
      onSaved();
      onClose();
    } catch (err) {
      const g = galatServer(err);
      setErrors({ ...g, meetingId: g.meeting_id, pertemuanJudul: g['pertemuan_baru.judul'], pertemuanTanggal: g['pertemuan_baru.tanggal'], file: g.file || g.file_attachment });
      setGalat(tersimpan ? `Perubahan tersimpan, tetapi belum diterbitkan: ${err.message}` : err.message);
      setAksi(null);
      setProgres(null);
      notify('error', err.message);
      if (tersimpan) onSaved();
    }
  });

  return (
    <ModalShell
      title={tugas ? `Edit ${label(form.tipe)}` : 'Buat Tugas / Kuis'} size="max-w-2xl" icon={ClipboardList}
      subtitle={sudahTerbit ? 'Sudah terbit, perubahan langsung terlihat siswa' : 'Draft hanya terlihat oleh Anda'}
      onClose={onClose} busy={saving} dirty={Object.keys(awal).some((k) => form[k] !== awal[k])}
      footer={sudahTerbit
        ? <Btn icon={Save} loading={saving} onClick={() => kirim('simpan')}>Simpan Perubahan</Btn>
        : (
          <>
            <Btn variant="secondary" icon={Save} loading={aksi === 'draft'} disabled={saving} onClick={() => kirim('draft')}>Simpan Draft</Btn>
            <Btn icon={Send} loading={aksi === 'terbit'} disabled={saving} onClick={() => kirim('terbit')}>Terbitkan</Btn>
          </>
        )}
    >
      <form onSubmit={(e) => e.preventDefault()} noValidate className="space-y-4">
        {!tugas && <Pilihan label="Jenis" value={form.tipe} disabled={saving} onChange={set('tipe')} options={[['tugas', 'Tugas'], ['kuis', 'Kuis']]} />}
        <Field label="Judul" required error={errors.judul}>
          {(p) => <input {...p} type="text" maxLength={255} disabled={saving} value={form.judul} onChange={set('judul')} placeholder="Contoh: Latihan Perulangan" />}
        </Field>
        <Field label={form.tipe === 'kuis' ? 'Soal' : 'Instruksi'} required error={errors.deskripsi}>
          {(p) => <textarea {...p} rows={6} maxLength={20000} disabled={saving} value={form.deskripsi} onChange={set('deskripsi')} placeholder={form.tipe === 'kuis' ? '1. …\n2. …' : 'Tulis instruksi tugas untuk siswa…'} />}
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Pertemuan" required error={errors.meetingId}>
            {(p) => (
              <select {...p} disabled={saving} value={form.meetingId} onChange={set('meetingId')}>
                <option value="" disabled>Pilih pertemuan</option>
                {pertemuan.map((m) => <option key={m.id} value={m.id}>Pertemuan {m.nomor} – {m.judul}</option>)}
                {!tugas && <option value="baru">+ Pertemuan baru</option>}
              </select>
            )}
          </Field>
          <Field label="Tenggat" required={!tugas || !sudahTerbit} error={errors.deadline} hint={sudahTerbit ? undefined : 'Boleh kosong untuk draft.'}>
            {(p) => <input {...p} type="datetime-local" disabled={saving} value={form.deadline} onChange={set('deadline')} />}
          </Field>
          {form.meetingId === 'baru' && (
            <>
              <Field label="Judul Pertemuan" required error={errors.pertemuanJudul}>
                {(p) => <input {...p} type="text" maxLength={255} disabled={saving} value={form.pertemuanJudul} onChange={set('pertemuanJudul')} placeholder="Contoh: Pengenalan" />}
              </Field>
              <Field label="Tanggal Pertemuan" required error={errors.pertemuanTanggal}>
                {(p) => <input {...p} type="date" disabled={saving} value={form.pertemuanTanggal} onChange={set('pertemuanTanggal')} />}
              </Field>
            </>
          )}
        </div>
        <div>
          <p className="text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">Lampiran (opsional)</p>
          {tugas?.file && !form.file && (
            <a href={tugas.file} target="_blank" rel="noopener noreferrer" className="mb-2 text-xs font-semibold text-[#6C63FF] hover:underline inline-flex items-center gap-1">
              <ExternalLink className="w-3 h-3" /> Lihat lampiran sekarang
            </a>
          )}
          <PilihFile file={form.file} error={errors.file} disabled={saving} onPick={set('file')} />
        </div>
        <Progres value={progres} />
        <GalatKotak>{galat}</GalatKotak>
      </form>
    </ModalShell>
  );
}

function TugasItem({ t, onEdit, onNilai, onTerbit, sibuk, tampilPertemuan }) {
  const draft = t.status === 'draft';
  return (
    <li className="p-4 rounded-xl border border-slate-100">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-[#5a52d5]">{label(t.tipe)}</span>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${draft ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{draft ? 'Draft' : 'Terbit'}</span>
        {tampilPertemuan && <span className="text-[11px] text-slate-500">Pertemuan {t.pertemuan}</span>}
      </div>
      <p className="text-sm font-semibold text-slate-800 mt-1.5 break-words">{t.judul}</p>
      {t.deskripsi && <p className="text-xs text-slate-600 mt-1 line-clamp-3 whitespace-pre-line break-words">{t.deskripsi}</p>}
      <p className="text-[11px] text-slate-500 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {t.deadline ? formatTanggal(t.deadline, true) : 'Tanpa tenggat'}</span>
        {!draft && <span>{t.jumlah}/{t.total} mengumpulkan</span>}
        {t.file && <a href={t.file} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#6C63FF] hover:underline">Lampiran</a>}
      </p>
      <div className="flex flex-wrap gap-2 mt-3">
        <Btn variant="secondary" icon={Edit3} className="!text-xs !px-3 !py-1.5" onClick={() => onEdit(t)}>Edit</Btn>
        {draft
          ? <Btn icon={Send} className="!text-xs !px-3 !py-1.5" loading={sibuk === t.id} disabled={sibuk !== null} onClick={() => onTerbit(t)}>Terbitkan</Btn>
          : <Btn icon={ClipboardList} className="!text-xs !px-3 !py-1.5" onClick={() => onNilai(t)}>Nilai</Btn>}
      </div>
    </li>
  );
}

/** Assignments and quizzes of a class. perPertemuan draws one card per meeting (page Kursus Saya). */
export default function KelolaTugas({ courseId, perPertemuan = false, notify, onChanged }) {
  const { data, loading, error, reload } = useApi(`/classes/${courseId}/assignments`);
  const [form, setForm] = useState(null); // { tugas?, meetingId? }
  const [nilai, setNilai] = useState(null);
  const [sibuk, setSibuk] = useState(null);

  if (!data) return <ApiState loading={loading} error={error} reload={reload} />;
  const segarkan = () => { reload(); onChanged?.(); };

  const terbitkan = async (t) => {
    // Without a usable deadline the form opens, so it can be filled in first.
    if (!t.deadline || new Date(t.deadline) <= new Date()) {
      notify('info', 'Isi tenggat yang akan datang, lalu tekan Terbitkan.');
      setForm({ tugas: t });
      return;
    }
    setSibuk(t.id);
    try {
      const res = await terbitkanTugas(t.id);
      notify('success', res.message);
      segarkan();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSibuk(null);
    }
  };

  const daftar = (list, tampilPertemuan) => (
    <ul className="space-y-2">
      {list.map((t) => <TugasItem key={t.id} t={t} sibuk={sibuk} tampilPertemuan={tampilPertemuan} onEdit={(x) => setForm({ tugas: x })} onNilai={setNilai} onTerbit={terbitkan} />)}
    </ul>
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">{data.data.length} tugas & kuis</p>
        <Btn icon={Plus} className="!text-xs" onClick={() => setForm({})}>Buat Tugas / Kuis</Btn>
      </div>

      {perPertemuan ? data.pertemuan.map((p) => {
        const list = data.data.filter((t) => t.meetingId === p.id);
        return (
          <div key={p.id} className="bg-white rounded-2xl border border-slate-100 p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Pertemuan {p.nomor}: {p.judul}</p>
              <Btn variant="secondary" icon={Plus} className="!text-xs !px-3 flex-shrink-0" onClick={() => setForm({ meetingId: p.id })}>Buat Tugas</Btn>
            </div>
            {list.length ? daftar(list, false) : <p className="text-xs text-slate-500">Belum ada tugas untuk pertemuan ini.</p>}
          </div>
        );
      }) : data.data.length ? daftar(data.data, true) : (
        <div className="text-center py-8">
          <ClipboardList className="w-10 h-10 text-slate-200 mx-auto mb-2" />
          <p className="text-sm text-slate-500">Belum ada tugas atau kuis.</p>
        </div>
      )}

      {form && <TugasModal courseId={courseId} {...form} pertemuan={data.pertemuan} notify={notify} onClose={() => setForm(null)} onSaved={segarkan} />}
      {nilai && <NilaiModal tugas={nilai} notify={notify} onClose={() => setNilai(null)} onChanged={segarkan} />}
    </div>
  );
}
