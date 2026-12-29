import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import { Field, Modal, btnGhost, btnPrimary, inputCls } from '../../pages/admin/ui';

/** Add / change one meeting, or create several weekly meetings at once (mode "banyak"). */
export default function PertemuanModal({ courseId, row, nomor, banyak = false, onClose, onSaved, toast }) {
  const [f, setF] = useState(() => (banyak ? { jumlah: 8, tanggal_pelaksanaan: '', interval_hari: 7, jam_mulai: '', jam_selesai: '' } : {
    pertemuan: row?.nomor ?? nomor, judul: row?.judul ?? `Pertemuan ${nomor}`, tanggal_pelaksanaan: row?.tanggal ?? '', jam_mulai: row?.jamMulai ?? '', jam_selesai: row?.jamSelesai ?? '',
    description: row?.deskripsi ?? '', tujuan: row?.tujuan ?? '', materi: row?.materi ?? '',
  }));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const isi = (k, props = {}) => <input {...props} value={f[k]} onChange={(e) => setF((s) => ({ ...s, [k]: e.target.value }))} className={inputCls} />;
  const teks = (k) => <textarea rows={2} value={f[k]} onChange={(e) => setF((s) => ({ ...s, [k]: e.target.value }))} className={inputCls} />;

  const simpan = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === '' ? null : v]));
    // Parts this form does not show must survive the update
    if (row) Object.assign(body, { kegiatan_khusus: row.kegiatan, durasi_menit: row.durasiMenit, catatan_mentor: row.catatanMentor, lampiran: row.lampiran });
    const url = `/admin/kursus/${courseId}/pertemuan`;
    try {
      const r = banyak ? await api.post(`${url}/bulk`, body) : row ? await api.put(`${url}/${row.id}`, body) : await api.post(url, body);
      toast.ok(r.message);
      onSaved();
      onClose();
    } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]])));
      toast.err(err);
    } finally { setBusy(false); }
  };

  return (
    <Modal open title={banyak ? 'Buat Beberapa Pertemuan' : row ? `Ubah Pertemuan ${row.nomor}` : 'Tambah Pertemuan'} onClose={onClose} busy={busy} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="submit" form="pertemuan-form" className={btnPrimary} disabled={busy}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Simpan</button>
      </>
    )}>
      <form id="pertemuan-form" onSubmit={simpan} noValidate className="grid sm:grid-cols-2 gap-4">
        {banyak ? (
          <>
            <Field label="Jumlah pertemuan" required error={errors.jumlah}>{isi('jumlah', { type: 'number', min: 1, max: 50 })}</Field>
            <Field label="Jarak (hari)" required error={errors.interval_hari}>{isi('interval_hari', { type: 'number', min: 1, max: 60 })}</Field>
          </>
        ) : (
          <>
            <Field label="Nomor pertemuan" required error={errors.pertemuan}>{isi('pertemuan', { type: 'number', min: 1 })}</Field>
            <Field label="Judul" required error={errors.judul}>{isi('judul', { maxLength: 255 })}</Field>
          </>
        )}
        <Field label={banyak ? 'Tanggal pertama' : 'Tanggal'} required error={errors.tanggal_pelaksanaan}>{isi('tanggal_pelaksanaan', { type: 'date' })}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jam mulai" error={errors.jam_mulai}>{isi('jam_mulai', { type: 'time' })}</Field>
          <Field label="Jam selesai" error={errors.jam_selesai}>{isi('jam_selesai', { type: 'time' })}</Field>
        </div>
        {!banyak && (
          <>
            <Field label="Deskripsi" span={2} error={errors.description}>{teks('description')}</Field>
            <Field label="Tujuan" span={2} error={errors.tujuan}>{teks('tujuan')}</Field>
            <Field label="Pokok materi" span={2} error={errors.materi}>{teks('materi')}</Field>
          </>
        )}
      </form>
    </Modal>
  );
}
