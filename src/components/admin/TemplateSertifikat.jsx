import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus, FileBadge, Loader2, Pencil, Plus, QrCode, Trash2, Type } from 'lucide-react';
import { api, apiUpload } from '../../lib/api';
import { Badge, Card, ConfirmDialog, EmptyRow, ErrorBox, Field, Note, PageHeader, Spinner, btnGhost, btnPrimary, iconBtn, inputCls } from '../../pages/admin/ui';
import PratinjauSertifikat from './PratinjauSertifikat';

const idBaru = () => Math.random().toString(36).slice(2, 10);
const teks = (o) => ({ id: idBaru(), jenis: 'teks', teks: '', x: 10, y: 45, w: 80, ukuran: 16, warna: '#1E293B', rata: 'center', tebal: false, spasi: 0, sebaris: true, ...o });
const qr = () => ({ ...teks({ teks: '' }), jenis: 'qr', x: 85, y: 78, w: 9 });
const BAWAAN = () => [
  teks({ teks: '{{nama_siswa}}', y: 42, ukuran: 34, tebal: true }), teks({ teks: '{{kursus}}', y: 56, ukuran: 16 }),
  teks({ teks: '{{tanggal}}', y: 64, ukuran: 12 }), teks({ teks: '{{kode_sertifikat}}', y: 92, ukuran: 9 }), qr(),
];

function Angka({ label, value, onChange, min = 0, max = 100, step = 0.5 }) {
  // Typed text stays local until it is a valid number, so "1" on the way to "12" is not rejected
  const [t, setT] = useState(String(value));
  useEffect(() => { setT((s) => (Number(s) === value ? s : String(value))); }, [value]);
  const n = Number(t);
  const salah = t.trim() === '' || Number.isNaN(n) || n < min || n > max;
  return (
    <Field label={label} error={salah ? `${min}–${max}` : null}>
      <input type="number" value={t} min={min} max={max} step={step} onBlur={() => salah && setT(String(value))} className={`${inputCls} !px-2.5 !py-2`}
        onChange={(e) => { setT(e.target.value); const v = Number(e.target.value); if (e.target.value.trim() !== '' && v >= min && v <= max) onChange(v); }} />
    </Field>
  );
}

function Editor({ awal, placeholder, huruf = ['Montserrat'], onBatal, onSaved, toast }) {
  const [t, setT] = useState(() => awal || { nama: '', orientasi: 'landscape', aktif: true, fields: BAWAAN() });
  const [file, setFile] = useState(null);
  const [aktif, setAktif] = useState(t.fields[0]?.id);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [kotor, setKotor] = useState(false);
  const [tanya, setTanya] = useState(false);
  const fileRef = useRef(null);
  const url = useRef(null);
  useEffect(() => () => { if (url.current) URL.revokeObjectURL(url.current); }, []);

  const ubah = (v) => { setT((s) => ({ ...s, ...v })); setKotor(true); };
  const ubahField = (id, v) => { setT((s) => ({ ...s, fields: s.fields.map((f) => (f.id === id ? { ...f, ...v } : f)) })); setKotor(true); };
  const tambah = (f) => { setT((s) => ({ ...s, fields: [...s.fields, f] })); setAktif(f.id); setKotor(true); };
  const hapus = (id) => { setT((s) => ({ ...s, fields: s.fields.filter((f) => f.id !== id) })); setKotor(true); };
  const f = t.fields.find((x) => x.id === aktif);

  const pilihLatar = (fl) => {
    if (!fl) return;
    if (!/^image\/(png|jpeg)$/.test(fl.type)) { toast.err('Latar harus gambar JPG atau PNG. Dari Canva, pilih unduh sebagai PNG/JPG.'); return; }
    if (fl.size > 8 * 1024 * 1024) { toast.err('Gambar latar maksimal 8 MB.'); return; }
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = URL.createObjectURL(fl);
    const img = new Image();
    img.onload = () => { setFile(fl); ubah({ latarLokal: url.current, orientasi: img.width >= img.height ? 'landscape' : 'portrait' }); };
    img.onerror = () => toast.err('Gambar rusak atau tidak bisa dibaca.');
    img.src = url.current;
  };

  const simpan = async () => {
    setBusy(true);
    setErrors({});
    const body = new FormData();
    body.append('nama', t.nama.trim());
    body.append('aktif', t.aktif ? '1' : '0');
    body.append('fields', JSON.stringify(t.fields));
    if (file) body.append('background', file);
    try {
      const r = await apiUpload(`/admin/sertifikat/template${awal ? `/${awal.id}` : ''}`, body);
      toast.ok(r.message);
      onSaved();
    } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]])));
      toast.err(err);
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={FileBadge} title={awal ? 'Ubah Template' : 'Template Baru'} subtitle="Geser teks langsung di pratinjau. Ukuran mengikuti kertas A4." onBack={() => (kotor ? setTanya(true) : onBatal())} backLabel="Kembali ke daftar template">
        <button type="button" className={btnPrimary} disabled={busy || !t.nama.trim() || !(file || t.backgroundUrl) || !t.fields.length} onClick={simpan}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Simpan template</button>
      </PageHeader>
      <div className="grid xl:grid-cols-[1fr_340px] gap-5 items-start">
        <div className="space-y-3 xl:sticky xl:top-4">
          <PratinjauSertifikat template={t} aktif={aktif} onPilih={setAktif} onGeser={ubahField} />
          <Note>Gambar latar jangan memuat nama siswa, kode, atau tanggal. Bagian itu diisi otomatis dari data.</Note>
        </div>
        <div className="space-y-4">
          <Card className="p-4 space-y-4">
            <Field label="Nama template" required error={errors.nama}><input value={t.nama} maxLength={150} onChange={(e) => ubah({ nama: e.target.value })} className={inputCls} /></Field>
            <div>
              <button type="button" className={`${btnGhost} w-full`} onClick={() => fileRef.current.click()}><ImagePlus className="w-4 h-4" />{file || t.backgroundUrl ? 'Ganti gambar latar' : 'Pilih gambar latar'}</button>
              <input ref={fileRef} type="file" hidden accept="image/png,image/jpeg" onChange={(e) => { pilihLatar(e.target.files[0]); e.target.value = ''; }} />
              <p className={`text-xs mt-1.5 ${errors.background ? 'text-red-600' : 'text-slate-400'}`}>{errors.background || 'JPG/PNG maksimal 8 MB, disarankan 2000 × 1414 piksel (tegak: 1414 × 2000).'}</p>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="accent-[#6C63FF]" checked={t.aktif} onChange={(e) => ubah({ aktif: e.target.checked })} />Tampil di pilihan saat menerbitkan</label>
          </Card>
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-slate-800 text-sm">Elemen</h3>
              <div className="flex gap-1.5">
                <button type="button" className={`${btnGhost} !px-3 !py-1.5 !text-xs`} disabled={t.fields.length >= 30} onClick={() => tambah(teks({ teks: 'Teks baru' }))}><Type className="w-3.5 h-3.5" />Teks</button>
                <button type="button" className={`${btnGhost} !px-3 !py-1.5 !text-xs`} disabled={t.fields.some((x) => x.jenis === 'qr')} onClick={() => tambah(qr())}><QrCode className="w-3.5 h-3.5" />QR</button>
              </div>
            </div>
            {errors.fields && <p className="text-xs text-red-600">{errors.fields}</p>}
            <ul className="space-y-1">
              {t.fields.map((x) => (
                <li key={x.id} className={`flex items-center rounded-lg ${aktif === x.id ? 'bg-[#6C63FF]/10' : 'hover:bg-slate-50'}`}>
                  <button type="button" onClick={() => setAktif(x.id)} className={`flex-1 min-w-0 text-left px-3 py-2 text-sm truncate ${aktif === x.id ? 'text-[#6C63FF] font-semibold' : 'text-slate-600'}`}>{x.jenis === 'qr' ? 'QR verifikasi' : x.teks || '(kosong)'}</button>
                  <button type="button" className={iconBtn} aria-label={`Hapus elemen ${x.jenis === 'qr' ? 'QR' : x.teks}`} onClick={() => hapus(x.id)}><Trash2 className="w-4 h-4" /></button>
                </li>
              ))}
            </ul>
          </Card>
          {f && (
            <Card className="p-4 space-y-3">
              {f.jenis === 'teks' && (
                <>
                  <Field label="Isi teks"><textarea rows={2} maxLength={300} value={f.teks} onChange={(e) => ubahField(f.id, { teks: e.target.value })} className={inputCls} /></Field>
                  <select aria-label="Sisipkan data" value="" onChange={(e) => ubahField(f.id, { teks: `${f.teks}${e.target.value}` })} className={`${inputCls} !py-2`}>
                    <option value="">+ Sisipkan data…</option>
                    {Object.entries(placeholder).map(([k, l]) => <option key={k} value={k}>{l} {k}</option>)}
                  </select>
                </>
              )}
              <div className="grid grid-cols-3 gap-2">
                <Angka label="Kiri %" value={f.x} onChange={(v) => ubahField(f.id, { x: v })} />
                <Angka label="Atas %" value={f.y} onChange={(v) => ubahField(f.id, { y: v })} />
                <Angka label="Lebar %" value={f.w} min={2} onChange={(v) => ubahField(f.id, { w: v })} />
                {f.jenis === 'teks' && (
                  <>
                    <Angka label="Huruf (pt)" value={f.ukuran} min={6} max={120} onChange={(v) => ubahField(f.id, { ukuran: v })} />
                    <Angka label="Spasi" value={f.spasi} max={30} onChange={(v) => ubahField(f.id, { spasi: v })} />
                    <Field label="Warna"><input type="color" value={f.warna} onChange={(e) => ubahField(f.id, { warna: e.target.value })} className="w-full h-[38px] rounded-xl border border-slate-200 bg-white p-1" /></Field>
                  </>
                )}
              </div>
              {f.jenis === 'teks' && (
                <>
                  <select aria-label="Jenis huruf" value={f.huruf || 'Montserrat'} onChange={(e) => ubahField(f.id, { huruf: e.target.value })} className={`${inputCls} !py-2`}>{huruf.map((h) => <option key={h} value={h}>Huruf {h}</option>)}</select>
                  <select aria-label="Perataan" value={f.rata} onChange={(e) => ubahField(f.id, { rata: e.target.value })} className={`${inputCls} !py-2`}><option value="left">Rata kiri</option><option value="center">Rata tengah</option><option value="right">Rata kanan</option></select>
                  <div className="flex flex-wrap gap-4 text-sm text-slate-700">
                    <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#6C63FF]" checked={f.tebal} onChange={(e) => ubahField(f.id, { tebal: e.target.checked })} />Tebal</label>
                    <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#6C63FF]" checked={Boolean(f.miring)} onChange={(e) => ubahField(f.id, { miring: e.target.checked })} />Miring</label>
                    <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#6C63FF]" checked={f.sebaris} onChange={(e) => ubahField(f.id, { sebaris: e.target.checked })} />Satu baris (mengecil jika panjang)</label>
                  </div>
                </>
              )}
            </Card>
          )}
        </div>
      </div>
      {tanya && <ConfirmDialog open danger title="Buang perubahan?" message="Perubahan template belum disimpan." confirmLabel="Buang" onConfirm={async () => onBatal()} onClose={() => setTanya(false)} />}
    </div>
  );
}

/** Tab "Template": list, editor, delete. data = { data, placeholder } from GET /admin/sertifikat/template */
export default function TemplateSertifikat({ api: sumber, edit, setEdit, toast }) {
  const { data, error, reload } = sumber;
  const [hapus, setHapus] = useState(null);
  const row = useMemo(() => (edit && edit !== 'baru' ? data?.data.find((x) => x.id === edit) : null), [edit, data]);
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Spinner />;
  if (edit === 'baru' || row) return <Editor key={edit} awal={row} placeholder={data.placeholder} huruf={data.huruf} toast={toast} onBatal={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />;
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><button type="button" className={btnPrimary} onClick={() => setEdit('baru')}><Plus className="w-4 h-4" />Template baru</button></div>
      {data.data.length === 0 ? <Card><EmptyRow text="Belum ada template. Sertifikat memakai desain bawaan sistem." /></Card> : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
          {data.data.map((t) => (
            <Card key={t.id} className="p-3 space-y-3">
              <PratinjauSertifikat template={t} />
              <div className="flex items-center gap-2 px-1">
                <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800 truncate">{t.nama}</p><p className="text-xs text-slate-500">Dipakai {t.dipakai} sertifikat</p></div>
                {!t.aktif && <Badge>Nonaktif</Badge>}
                <button type="button" className={iconBtn} aria-label={`Ubah ${t.nama}`} onClick={() => setEdit(t.id)}><Pencil className="w-4 h-4" /></button>
                <button type="button" className={`${iconBtn} hover:!text-red-600 hover:!bg-red-50`} aria-label={`Hapus ${t.nama}`} onClick={() => setHapus(t)}><Trash2 className="w-4 h-4" /></button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {hapus && <ConfirmDialog open danger title="Hapus template?" message={`"${hapus.nama}" dihapus permanen beserta gambar latarnya.`} confirmLabel="Hapus" onClose={() => setHapus(null)}
        onConfirm={async () => { try { const r = await api.delete(`/admin/sertifikat/template/${hapus.id}`); toast.ok(r.message); reload(); } catch (err) { toast.err(err); } setHapus(null); }} />}
    </div>
  );
}
