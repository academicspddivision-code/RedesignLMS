import React, { useState } from 'react';
import { BookOpen, ChevronRight, ExternalLink, Loader2, Pencil, Send, UserPlus, X } from 'lucide-react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useParamUrl } from '../lib/useParamUrl';
import PilihSiswa, { KapasitasBar, teksKapasitas } from '../components/PilihSiswa';
import {
  Badge, Card, ConfirmDialog, EmptyRow, ErrorBox, Field, Modal, Note, PageHeader, SearchInput, Spinner, StatusBadge, Toasts,
  btnGhost, btnPrimary, iconBtn, inputCls, td, th, useToast,
} from './admin/ui';
import Halaman from '../components/Halaman';

/*
 * PIC Sekolah: courses of the school, its own students in them, and requests to add students.
 *   GET /api/v1/sekolah/kursus, GET /sekolah/kursus/{id}/peserta, GET .../kandidat, POST .../pengajuan
 *   DELETE /sekolah/pengajuan/{id}, PUT /sekolah/peserta/{user}/scratch
 */

function AjukanModal({ kursus, langsung, onClose, onSaved, toast }) {
  const [dipilih, setDipilih] = useState([]);
  const [catatan, setCatatan] = useState('');
  const [busy, setBusy] = useState(false);
  const lebih = kursus.kapasitas.kuota !== null && dipilih.length > kursus.kapasitas.sisa;
  const kirim = async () => {
    setBusy(true);
    try {
      const r = await api.post(`/sekolah/kursus/${kursus.id}/pengajuan`, { user_ids: dipilih, catatan: catatan.trim() || null });
      toast.ok(r.message);
      onSaved();
      onClose();
    } catch (err) { toast.err(err); setBusy(false); }
  };
  return (
    <Modal open size="lg" title={langsung ? 'Tambah Siswa' : 'Ajukan Siswa'} subtitle={kursus.nama} onClose={onClose} busy={busy} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="button" className={btnPrimary} onClick={kirim} disabled={busy || !dipilih.length || lebih}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}{langsung ? 'Tambahkan' : 'Ajukan'} {dipilih.length || ''} siswa</button>
      </>
    )}>
      <div className="space-y-4">
        <KapasitasBar kapasitas={kursus.kapasitas} tambah={dipilih.length} />
        {!langsung && <Note>Siswa masuk ke kursus setelah Admin menyetujui pengajuan.</Note>}
        <PilihSiswa endpoint={`/sekolah/kursus/${kursus.id}/kandidat`} dipilih={dipilih} onUbah={setDipilih} />
        {!langsung && <Field label="Catatan untuk Admin (opsional)"><textarea rows={2} maxLength={500} value={catatan} onChange={(e) => setCatatan(e.target.value)} className={inputCls} /></Field>}
      </div>
    </Modal>
  );
}

function ScratchSiswaModal({ siswa, onClose, onSaved, toast }) {
  const [username, setUsername] = useState(siswa.scratch?.username || '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const simpan = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const r = await api.put(`/sekolah/peserta/${siswa.id}/scratch`, { username: username.trim(), password: password || null });
      toast.ok(r.message);
      onSaved();
      onClose();
    } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]])));
      toast.err(err);
      setBusy(false);
    }
  };
  return (
    <Modal open size="sm" title="Akun Scratch" subtitle={siswa.nama} onClose={onClose} busy={busy} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="submit" form="scratch-siswa" className={btnPrimary} disabled={busy || !username.trim()}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Simpan</button>
      </>
    )}>
      <form id="scratch-siswa" onSubmit={simpan} noValidate autoComplete="off" className="space-y-4">
        <Field label="Username Scratch" required error={errors.username}><input autoFocus autoComplete="off" maxLength={20} value={username} onChange={(e) => setUsername(e.target.value)} className={inputCls} /></Field>
        <Field label="Password" error={errors.password} help={siswa.scratch?.punyaPassword ? 'Kosongkan jika tidak diganti.' : 'Opsional. Disimpan terenkripsi, hanya siswa dan Admin yang bisa melihatnya.'}><input type="password" autoComplete="new-password" maxLength={100} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} /></Field>
      </form>
    </Modal>
  );
}

function DetailKursus({ id, langsung, onBack, toast }) {
  const { data, error, reload } = useApi(`/sekolah/kursus/${id}/peserta`);
  const [modal, setModal] = useState(null); // 'ajukan' | { scratch: siswa } | { batal: pengajuan }
  const [cari, setCari] = useState('');
  if (!data) {
    return <div className="space-y-5"><PageHeader icon={BookOpen} title="Peserta Kursus" onBack={onBack} backLabel="Kembali ke daftar kursus" />{error ? <ErrorBox error={error} onRetry={reload} /> : <Spinner />}</div>;
  }
  const { kursus, pengajuan } = data;
  const peserta = data.peserta.filter((p) => `${p.nama} ${p.nis || ''} ${p.scratch?.username || ''}`.toLowerCase().includes(cari.trim().toLowerCase()));
  const batalkan = async () => {
    try { const r = await api.delete(`/sekolah/pengajuan/${modal.batal.id}`); toast.ok(r.message); } catch (err) { toast.err(err); }
    setModal(null);
    reload();
  };
  const penuh = kursus.kapasitas.sisa === 0;

  return (
    <div className="space-y-5">
      <PageHeader icon={BookOpen} title={kursus.nama} subtitle={teksKapasitas(kursus.kapasitas)} onBack={onBack} backLabel="Kembali ke daftar kursus">
        <button type="button" className={btnPrimary} disabled={kursus.status !== 'Aktif' || penuh} title={kursus.status !== 'Aktif' ? 'Kursus tidak aktif' : penuh ? 'Kuota penuh' : undefined} onClick={() => setModal('ajukan')}><UserPlus className="w-4 h-4" />{langsung ? 'Tambah siswa' : 'Ajukan siswa'}</button>
      </PageHeader>

      {pengajuan.length > 0 && (
        <Card className="overflow-hidden">
          <h2 className="px-4 py-3 text-sm font-bold text-slate-800 border-b border-slate-100">Pengajuan</h2>
          <Halaman rows={pengajuan}>{(tampil) => (
            <ul className="divide-y divide-slate-100">
              {tampil.map((p) => (
                <li key={p.id} className="px-4 py-3 flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800 break-words">{p.nama}</p>
                    <p className="text-xs text-slate-500">Diajukan {p.tanggal}{p.alasan && ` · Alasan: ${p.alasan}`}</p>
                  </div>
                  {p.status === 'PENDING' ? <Badge tone="amber">Menunggu Admin</Badge> : <Badge tone="red">Ditolak</Badge>}
                  {p.status === 'PENDING' && <button type="button" className={iconBtn} aria-label={`Batalkan pengajuan ${p.nama}`} title="Batalkan" onClick={() => setModal({ batal: p })}><X className="w-4 h-4" /></button>}
                </li>
              ))}
            </ul>
          )}</Halaman>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="p-4 flex flex-col sm:flex-row sm:items-center gap-3 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-800 flex-1">Siswa sekolah Anda ({data.peserta.length})</h2>
          <SearchInput value={cari} onChange={setCari} placeholder="Cari siswa…" className="sm:w-64" />
        </div>
        {peserta.length === 0 ? <EmptyRow text={data.peserta.length ? 'Tidak ada siswa yang cocok.' : 'Belum ada siswa sekolah Anda di kursus ini.'} /> : (
          <Halaman rows={peserta} awal={cari}>{(tampil) => (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50"><tr><th className={th}>Nama</th><th className={th}>Kelas</th><th className={th}>Status</th><th className={th}>Akun Scratch</th><th className={`${th} text-right`}>Aksi</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {tampil.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className={td}><p className="font-semibold text-slate-800">{p.nama}</p>{p.nis && <p className="text-xs text-slate-500">NIS {p.nis}</p>}</td>
                      <td className={td}>{p.kelas || '—'}</td>
                      <td className={td}><StatusBadge value={p.status} /></td>
                      <td className={td}>{p.scratch ? <a href={p.scratch.profil} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#6C63FF] hover:underline">{p.scratch.username}<ExternalLink className="w-3 h-3" /></a> : <Badge tone="amber">Belum ada</Badge>}</td>
                      <td className={`${td} text-right`}><button type="button" className={iconBtn} aria-label={`Isi akun Scratch ${p.nama}`} title="Isi akun Scratch" onClick={() => setModal({ scratch: p })}><Pencil className="w-4 h-4" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}</Halaman>
        )}
      </Card>

      {modal === 'ajukan' && <AjukanModal kursus={kursus} langsung={langsung} toast={toast} onClose={() => setModal(null)} onSaved={reload} />}
      {modal?.scratch && <ScratchSiswaModal siswa={modal.scratch} toast={toast} onClose={() => setModal(null)} onSaved={reload} />}
      {modal?.batal && <ConfirmDialog open danger title="Batalkan pengajuan" message={`Pengajuan ${modal.batal.nama} akan dibatalkan.`} confirmLabel="Ya, batalkan" onConfirm={batalkan} onClose={() => setModal(null)} />}
    </div>
  );
}

export default function KursusSekolah() {
  const [kursus, setKursus] = useParamUrl('kursus');
  const [cari, setCari] = useState('');
  const { data, error, reload } = useApi('/sekolah/kursus');
  const toast = useToast();
  const rows = (data?.data || []).filter((k) => `${k.nama} ${k.mentor || ''}`.toLowerCase().includes(cari.trim().toLowerCase()));

  return (
    <div className="pb-10">
      {kursus ? <DetailKursus key={kursus} id={kursus} langsung={!!data?.langsung} toast={toast} onBack={() => { setKursus(''); reload(); }} /> : (
        <div className="space-y-5">
          <PageHeader icon={BookOpen} title="Kursus & Pendaftaran" subtitle="Lihat kursus sekolah Anda, ajukan siswa, dan isi akun Scratch mereka." />
          {!data ? (error ? <ErrorBox error={error} onRetry={reload} /> : <Spinner />) : (
            <Card className="overflow-hidden">
              <div className="p-4 border-b border-slate-100"><SearchInput value={cari} onChange={setCari} placeholder="Cari kursus atau mentor…" /></div>
              {rows.length === 0 ? <EmptyRow text={data.data.length ? 'Tidak ada kursus yang cocok.' : 'Belum ada kursus untuk sekolah Anda.'} /> : (
                <Halaman rows={rows} awal={cari}>{(tampil) => (
                  <ul className="divide-y divide-slate-100">
                    {tampil.map((k) => (
                      <li key={k.id}>
                        <button type="button" onClick={() => setKursus(k.id)} className="w-full text-left px-4 py-4 flex items-center gap-3 hover:bg-slate-50">
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2"><span className="font-semibold text-slate-800 break-words">{k.nama}</span><StatusBadge value={k.status} />{k.pending > 0 && <Badge tone="amber">{k.pending} menunggu</Badge>}</span>
                            <span className="block text-xs text-slate-500 mt-1">{[k.mentor && `Mentor ${k.mentor}`, k.kelas, k.periode].filter(Boolean).join(' · ')}</span>
                            <span className="block text-xs text-slate-500 mt-0.5">{k.siswa} siswa Anda · {teksKapasitas(k.kapasitas)}</span>
                          </span>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}</Halaman>
              )}
            </Card>
          )}
        </div>
      )}
      <Toasts {...toast} />
    </div>
  );
}
