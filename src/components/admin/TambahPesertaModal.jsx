import React, { useState } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import { api } from '../../lib/api';
import { Field, Modal, Note, btnGhost, btnPrimary, inputCls } from '../../pages/admin/ui';
import PilihSiswa, { KapasitasBar } from '../PilihSiswa';
import Rahasia from '../Rahasia';

const KOSONG = { name: '', nis: '', email: '', password: '', sekolah_id: '', jenjang_id: '', kelas_id: '' };

/** Add participants: pick existing students, or register a new one. opsi = { sekolah, jenjang, kelas } */
export default function TambahPesertaModal({ kursus, opsi, onClose, onSaved, toast }) {
  const [tab, setTab] = useState('pilih');
  const [dipilih, setDipilih] = useState([]);
  const [f, setF] = useState({ ...KOSONG, sekolah_id: kursus.sekolahId || '', jenjang_id: kursus.jenjangId || '' });
  const [errors, setErrors] = useState({});
  const [kembar, setKembar] = useState(null);
  const [login, setLogin] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { const v = e.target.value; setF((s) => ({ ...s, [k]: v, ...(k === 'jenjang_id' ? { kelas_id: '' } : {}) })); setErrors((x) => ({ ...x, [k]: null })); setKembar(null); };
  const lebih = kursus.kapasitas.sisa !== null && dipilih.length > kursus.kapasitas.sisa;

  const jalan = async (fn) => {
    setBusy(true);
    setErrors({});
    try { await fn(); } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]])));
      if (err.data?.code === 'kembar') setKembar(err.message);
      else toast.err(err);
    } finally { setBusy(false); }
  };
  const tambah = () => jalan(async () => {
    const r = await api.post(`/admin/kursus/${kursus.id}/peserta`, { user_ids: dipilih });
    toast.ok(r.message);
    onSaved();
    onClose();
  });
  const buat = (paksa) => jalan(async () => {
    const r = await api.post(`/admin/kursus/${kursus.id}/peserta/baru`, { ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === '' ? null : v])), paksa });
    toast.ok(r.message);
    onSaved();
    if (r.login) setLogin({ ...r.login, nama: f.name });
    setKembar(null);
    setF((s) => ({ ...KOSONG, sekolah_id: s.sekolah_id, jenjang_id: s.jenjang_id, kelas_id: s.kelas_id }));
  });

  return (
    <Modal open size="lg" title="Tambah Peserta" subtitle={kursus.nama} onClose={onClose} busy={busy} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Tutup</button>
        {tab === 'pilih'
          ? <button type="button" className={btnPrimary} disabled={busy || !dipilih.length || lebih} onClick={tambah}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}Tambahkan {dipilih.length || ''} peserta</button>
          : <button type="submit" form="siswa-baru" className={btnPrimary} disabled={busy || !f.name.trim()}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}Buat & daftarkan</button>}
      </>
    )}>
      <div className="space-y-4">
        <KapasitasBar kapasitas={kursus.kapasitas} tambah={tab === 'pilih' ? dipilih.length : 0} />
        <div role="tablist" className="inline-flex p-1 rounded-xl bg-slate-100">
          {[['pilih', 'Siswa yang sudah ada'], ['baru', 'Siswa baru']].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-lg text-sm font-semibold ${tab === k ? 'bg-white text-[#6C63FF] shadow-sm' : 'text-slate-500'}`}>{l}</button>
          ))}
        </div>
        {tab === 'pilih' ? <PilihSiswa endpoint={`/admin/kursus/${kursus.id}/kandidat`} dipilih={dipilih} onUbah={setDipilih} sekolah={opsi.sekolah} /> : (
          <form id="siswa-baru" noValidate onSubmit={(e) => { e.preventDefault(); buat(false); }} className="grid sm:grid-cols-2 gap-4">
            {login && (
              <div role="status" className="sm:col-span-2 p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-sm text-emerald-900 space-y-1">
                <p className="font-bold">Akun {login.nama} dibuat. Catat password sekarang, tidak bisa dilihat lagi nanti.</p>
                <p>Email: {login.email}</p>
                <p className="flex items-center gap-2">Password: <Rahasia key={login.email} ambil={() => login.password} onInfo={(t, m) => (t === 'error' ? toast.err(m) : toast.ok(m))} /></p>
              </div>
            )}
            <Field label="Nama lengkap" required error={errors.name}><input value={f.name} maxLength={255} onChange={set('name')} className={inputCls} /></Field>
            <Field label="NIS" error={errors.nis}><input value={f.nis} maxLength={30} onChange={set('nis')} className={inputCls} /></Field>
            <Field label="Email" error={errors.email} help="Kosongkan jika siswa tidak perlu login."><input type="email" value={f.email} onChange={set('email')} className={inputCls} /></Field>
            <Field label="Password" error={errors.password} help="Kosongkan untuk dibuatkan otomatis. Minimal 8 karakter."><input type="password" autoComplete="new-password" value={f.password} onChange={set('password')} className={inputCls} /></Field>
            <Field label="Sekolah" error={errors.sekolah_id}><select value={f.sekolah_id} onChange={set('sekolah_id')} className={inputCls}><option value="">— Pilih —</option>{(opsi.sekolah || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Field>
            <Field label="Jenjang" error={errors.jenjang_id}><select value={f.jenjang_id} onChange={set('jenjang_id')} className={inputCls}><option value="">— Pilih —</option>{(opsi.jenjang || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Field>
            <Field label="Kelas" error={errors.kelas_id}><select value={f.kelas_id} onChange={set('kelas_id')} className={inputCls}><option value="">— Pilih —</option>{(opsi.kelas || []).filter((o) => !f.jenjang_id || String(o.jenjang_id) === String(f.jenjang_id)).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Field>
            {kembar && (
              <div className="sm:col-span-2 space-y-2"><Note tone="amber">{kembar}</Note><button type="button" className={btnGhost} disabled={busy} onClick={() => buat(true)}>Orang lain, tetap buat</button></div>
            )}
          </form>
        )}
      </div>
    </Modal>
  );
}
