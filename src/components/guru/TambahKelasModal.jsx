import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { buatKelas, isoLokal } from '../../lib/guruApi';
import { Btn, Field, GalatKotak, ModalShell, Pilihan, Progres, galatServer, useSekali } from './ui';
import { MateriFields, cekMateri, materiKosong } from './materiForm';

const kosong = () => ({
  nama: '', kategori_id: '', jenjang_id: '', tipe: 'Offline', jadwal: '', kapasitas: '30', deskripsi: '',
  tanggal_mulai: isoLokal(), tanggal_selesai: '',
});

/** "Tambah Kelas Baru". The whole draft lives here and is gone when the modal closes. */
export default function TambahKelasModal({ onClose, onSaved, notify }) {
  const { data: opsi, loading: opsiLoading, error: opsiError, reload: muatOpsi } = useApi('/classes/options');
  const [awal] = useState(kosong);
  const [form, setForm] = useState(awal);
  const [materi, setMateri] = useState([]);
  const [errors, setErrors] = useState({});
  const [progres, setProgres] = useState(null);
  const [galat, setGalat] = useState(null);
  const saving = progres !== null;
  const sekali = useSekali();
  const dirty = materi.length > 0 || Object.keys(awal).some((k) => form[k] !== awal[k]);

  const set = (k) => (e) => {
    const v = e?.target ? e.target.value : e;
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((old) => (old[k] ? { ...old, [k]: null } : old));
  };
  const ubahMateri = (i, patch) => {
    setMateri((list) => list.map((m, n) => (n === i ? { ...m, ...patch } : m)));
    setErrors((old) => {
      const next = { ...old };
      Object.keys(patch).forEach((k) => delete next[`materials.${i}.${k}`]);
      return next;
    });
  };

  const validasi = () => {
    const e = {};
    if (form.nama.trim().length < 3) e.nama = form.nama.trim() ? 'Nama kelas minimal 3 karakter.' : 'Nama kelas wajib diisi.';
    if (!form.kategori_id) e.kategori_id = 'Pilih kategori.';
    if (!form.jenjang_id) e.jenjang_id = 'Pilih jenjang.';
    if (!/^\d+$/.test(form.kapasitas) || +form.kapasitas < 1 || +form.kapasitas > 1000) e.kapasitas = 'Isi angka 1 sampai 1000.';
    if (!form.tanggal_mulai) e.tanggal_mulai = 'Tanggal mulai wajib diisi.';
    if (!form.tanggal_selesai) e.tanggal_selesai = 'Tanggal selesai wajib diisi.';
    else if (form.tanggal_selesai < form.tanggal_mulai) e.tanggal_selesai = 'Tidak boleh sebelum tanggal mulai.';
    materi.forEach((m, i) => Object.entries(cekMateri(m)).forEach(([k, v]) => { e[`materials.${i}.${k}`] = v; }));
    return e;
  };

  const simpan = async () => {
    const e = validasi();
    setErrors(e);
    if (Object.keys(e).length) {
      setGalat('Periksa lagi isian yang ditandai merah.');
      return;
    }
    setGalat(null);
    setProgres(0);
    try {
      const res = await buatKelas({ ...form, nama: form.nama.trim(), materials: materi }, setProgres);
      notify('success', res.message);
      onSaved();
      onClose();
    } catch (err) {
      setErrors(galatServer(err));
      setGalat(err.message);
      setProgres(null);
      notify('error', err.message);
    }
  };

  return (
    <ModalShell
      title="Tambah Kelas Baru" subtitle="Kelas langsung aktif setelah disimpan" icon={Plus}
      onClose={onClose} dirty={dirty} busy={saving}
      footer={<Btn type="submit" form="form-tambah-kelas" icon={Plus} loading={saving} disabled={!opsi}>{saving ? 'Menyimpan…' : 'Tambah Kelas'}</Btn>}
    >
      <form id="form-tambah-kelas" onSubmit={(e) => { e.preventDefault(); sekali(simpan); }} noValidate className="space-y-4">
        {opsiError && (
          <div className="space-y-2">
            <GalatKotak>Daftar kategori gagal dimuat: {opsiError.message}</GalatKotak>
            <Btn variant="secondary" onClick={muatOpsi} loading={opsiLoading}>Coba lagi</Btn>
          </div>
        )}
        <Field label="Nama Kelas" required error={errors.nama}>
          {(p) => <input {...p} type="text" maxLength={255} disabled={saving} value={form.nama} onChange={set('nama')} placeholder="Contoh: Pemrograman Python Lanjutan" />}
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Kategori" required error={errors.kategori_id}>
            {(p) => (
              <select {...p} disabled={saving || !opsi} value={form.kategori_id} onChange={set('kategori_id')}>
                <option value="">{opsiLoading ? 'Memuat…' : 'Pilih kategori'}</option>
                {opsi?.kategori.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
              </select>
            )}
          </Field>
          <Field label="Jenjang" required error={errors.jenjang_id}>
            {(p) => (
              <select {...p} disabled={saving || !opsi} value={form.jenjang_id} onChange={set('jenjang_id')}>
                <option value="">{opsiLoading ? 'Memuat…' : 'Pilih jenjang'}</option>
                {opsi?.jenjang.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
              </select>
            )}
          </Field>
          <Pilihan label="Tipe" value={form.tipe} disabled={saving} onChange={set('tipe')} options={[['Offline', 'Offline'], ['Online', 'Online']]} />
          <Field label="Kapasitas" required error={errors.kapasitas}>
            {(p) => <input {...p} type="number" min={1} max={1000} disabled={saving} value={form.kapasitas} onChange={set('kapasitas')} />}
          </Field>
          <Field label="Tanggal Mulai" required error={errors.tanggal_mulai}>
            {(p) => <input {...p} type="date" disabled={saving} value={form.tanggal_mulai} onChange={set('tanggal_mulai')} />}
          </Field>
          <Field label="Tanggal Selesai" required error={errors.tanggal_selesai}>
            {(p) => <input {...p} type="date" min={form.tanggal_mulai || undefined} disabled={saving} value={form.tanggal_selesai} onChange={set('tanggal_selesai')} />}
          </Field>
        </div>
        <Field label="Jadwal" error={errors.jadwal}>
          {(p) => <input {...p} type="text" maxLength={255} disabled={saving} value={form.jadwal} onChange={set('jadwal')} placeholder="Senin, 08:00 - 10:00" />}
        </Field>
        <Field label="Deskripsi" error={errors.deskripsi}>
          {(p) => <textarea {...p} rows={3} maxLength={5000} disabled={saving} value={form.deskripsi} onChange={set('deskripsi')} placeholder="Deskripsi singkat kelas…" />}
        </Field>

        <div className="pt-2">
          <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">Materi Awal (opsional)</p>
          <p className="text-[11px] text-slate-500 mt-1 mb-3">Materi bisa juga ditambahkan nanti dari detail kursus.</p>
          <div className="space-y-3">
            {materi.map((m, i) => (
              <div key={m.key} className="border border-slate-200 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-bold text-slate-700">Materi {i + 1}</p>
                  <button
                    type="button" disabled={saving} aria-label={`Hapus materi ${i + 1}`}
                    onClick={() => { setMateri((l) => l.filter((x) => x.key !== m.key)); setErrors((o) => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('materials.')))); }}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <MateriFields
                  value={m} disabled={saving} onChange={(patch) => ubahMateri(i, patch)}
                  errors={Object.fromEntries(['judul', 'file', 'url', 'teks', 'catatan'].map((k) => [k, errors[`materials.${i}.${k}`]]))}
                />
              </div>
            ))}
            {materi.length < 10 && (
              <button
                type="button" disabled={saving} onClick={() => setMateri((l) => [...l, materiKosong()])}
                className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 text-slate-600 text-xs font-semibold hover:border-[#6C63FF]/40 hover:text-[#6C63FF] hover:bg-[#6C63FF]/5 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Materi
              </button>
            )}
          </div>
        </div>
        <Progres value={materi.some((m) => m.tipe === 'file') ? progres : null} />
        <GalatKotak>{galat}</GalatKotak>
      </form>
    </ModalShell>
  );
}
