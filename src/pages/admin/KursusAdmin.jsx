import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen, CalendarPlus, ExternalLink, Eye, FileText, Inbox, KeyRound, Loader2, Pencil, Presentation, Trash2, UserPlus,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { useParamUrl } from '../../lib/useParamUrl';
import KelolaMateri from '../../components/guru/KelolaMateri';
import { teksKapasitas } from '../../components/PilihSiswa';
import PengajuanModal from '../../components/admin/PengajuanModal';
import PertemuanModal from '../../components/admin/PertemuanModal';
import ScratchModal, { ScratchBadge } from '../../components/admin/ScratchModal';
import StokScratchModal from '../../components/admin/StokScratchModal';
import TambahPesertaModal from '../../components/admin/TambahPesertaModal';
import AdminResourcePage from './AdminResourcePage';
import { RESOURCE_CONFIGS } from './resources';
import {
  Badge, Card, ConfirmDialog, EmptyRow, ErrorBox, Field, Modal, PageHeader, SearchInput, Spinner, StatusBadge, Toasts,
  btnGhost, btnPrimary, iconBtn, inputCls, td, th, useToast,
} from './ui';
import Halaman from '../../components/Halaman';

/*
 * Admin: Data Kursus (list) and Detail Kursus (?kursus=ID): facts, documents, participants with
 * their Scratch account, meetings, materials and projects.
 */

const STATUS = { aktif: 'Aktif', tidak_aktif: 'Nonaktif' };
const rupiah = (n) => (n ? `Rp ${Number(n).toLocaleString('id-ID')}` : 'Gratis');
const hapusIkon = `${iconBtn} hover:!text-red-600 hover:!bg-red-50`;

function Info({ judul, isi }) {
  return (
    <div>
      <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-2">{judul}</h3>
      <dl className="space-y-1.5 text-sm">
        {isi.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex gap-2"><dt className="w-24 shrink-0 text-slate-500">{k}</dt><dd className="min-w-0 break-words font-medium text-slate-800">{v}</dd></div>)}
        {!isi.some(([, v]) => v) && <p className="text-slate-400">Belum diisi.</p>}
      </dl>
    </div>
  );
}

function DokumenModal({ kursus, onClose, onSaved, toast }) {
  const [f, setF] = useState({ rpp: kursus.rpp || '', silabus: kursus.silabus?.startsWith('http') ? kursus.silabus : '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const berkasLama = kursus.silabus && !kursus.silabus.startsWith('http');
  const simpan = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const body = { rpp: f.rpp.trim() || null };
    // An uploaded silabus file is only replaced when a link is typed
    if (!berkasLama || f.silabus.trim()) body.silabus = f.silabus.trim() || null;
    try {
      const r = await api.put(`/admin/kursus/${kursus.id}/dokumen`, body);
      toast.ok(r.message);
      onSaved();
      onClose();
    } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]])));
      toast.err(err);
    } finally { setBusy(false); }
  };
  return (
    <Modal open size="sm" title="Silabus & RPP" subtitle={kursus.nama} onClose={onClose} busy={busy} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="submit" form="dokumen-form" className={btnPrimary} disabled={busy}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Simpan</button>
      </>
    )}>
      <form id="dokumen-form" onSubmit={simpan} noValidate className="space-y-4">
        <Field label="Link RPP" error={errors.rpp} help="Google Drive atau PDF. Pastikan link bisa dibuka siswa."><input type="url" value={f.rpp} onChange={(e) => setF({ ...f, rpp: e.target.value })} placeholder="https://…" className={inputCls} /></Field>
        <Field label="Link Silabus" error={errors.silabus} help={berkasLama ? 'Saat ini memakai file unggahan. Isi link untuk menggantinya.' : undefined}><input type="url" value={f.silabus} onChange={(e) => setF({ ...f, silabus: e.target.value })} placeholder="https://…" className={inputCls} /></Field>
      </form>
    </Modal>
  );
}

function UbahPesertaModal({ courseId, siswa, kelas, onClose, onSaved, toast }) {
  const [f, setF] = useState({ status: siswa.status === 'aktif' ? 'aktif' : 'tidak_aktif', nis: siswa.nis || '', kelas_id: siswa.kelasId || '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const simpan = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const r = await api.put(`/admin/kursus/${courseId}/peserta/${siswa.id}`, { status: f.status, nis: f.nis.trim() || null, kelas_id: f.kelas_id || null });
      toast.ok(r.message);
      onSaved();
      onClose();
    } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]])));
      toast.err(err);
    } finally { setBusy(false); }
  };
  return (
    <Modal open size="sm" title="Ubah Peserta" subtitle={siswa.nama} onClose={onClose} busy={busy} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="submit" form="peserta-form" className={btnPrimary} disabled={busy}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Simpan</button>
      </>
    )}>
      <form id="peserta-form" onSubmit={simpan} noValidate className="space-y-4">
        <Field label="Status" error={errors.status}><select value={f.status} onChange={set('status')} className={inputCls}>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Field label="NIS" error={errors.nis}><input value={f.nis} maxLength={30} onChange={set('nis')} className={inputCls} /></Field>
        <Field label="Kelas" error={errors.kelas_id}><select value={f.kelas_id} onChange={set('kelas_id')} className={inputCls}><option value="">— Kosong —</option>{kelas.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Field>
      </form>
    </Modal>
  );
}

function Peserta({ kursus, opsi, reload, toast }) {
  const { data, error, reload: muat } = useApi(`/admin/kursus/${kursus.id}/peserta`);
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null); // 'tambah' | 'pengajuan' | { jenis: 'ubah'|'scratch'|'hapus', siswa }
  const segar = () => { muat(); reload(); };
  const rows = useMemo(() => {
    const cari = q.trim().toLowerCase();
    return (data?.data || []).filter((s) => !cari || [s.nama, s.nis, s.sekolah, s.scratch?.username].some((x) => x?.toLowerCase().includes(cari)));
  }, [data, q]);
  const hapus = async () => {
    try {
      const r = await api.delete(`/admin/kursus/${kursus.id}/peserta/${modal.siswa.id}`);
      toast.ok(r.message);
      setModal(null);
      segar();
    } catch (err) { toast.err(err); }
  };
  const penuh = kursus.kapasitas.sisa === 0;

  return (
    <Card className="overflow-hidden">
      <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100">
        <div>
          <h2 className="font-bold text-slate-800">Daftar Peserta</h2>
          <p className={`text-sm ${penuh ? 'text-red-600 font-semibold' : 'text-slate-500'}`}>{teksKapasitas(kursus.kapasitas)}{penuh && ' · penuh'}</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <SearchInput value={q} onChange={setQ} placeholder="Cari peserta…" className="sm:w-56" />
          {kursus.pengajuan > 0 && <button type="button" className={btnGhost} onClick={() => setModal('pengajuan')}><Inbox className="w-4 h-4" />Pengajuan PIC ({kursus.pengajuan})</button>}
          <button type="button" className={btnPrimary} onClick={() => setModal('tambah')}><UserPlus className="w-4 h-4" />Tambah Peserta</button>
        </div>
      </div>
      {error ? <div className="p-4"><ErrorBox error={error} onRetry={muat} /></div> : !data ? <Spinner /> : rows.length === 0 ? <EmptyRow text={q ? 'Tidak ada peserta yang cocok.' : 'Belum ada peserta. Klik Tambah Peserta untuk mendaftarkan siswa.'} /> : (
        <Halaman rows={rows} awal={q}>{(tampil) => (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50"><tr><th className={th}>Peserta</th><th className={th}>Kelas</th><th className={th}>Akun Scratch</th><th className={`${th} text-right`}>Kehadiran</th><th className={th}>Status</th><th className={`${th} text-right`}>Aksi</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {tampil.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className={td}><p className="font-semibold text-slate-800">{s.nama}</p><p className="text-xs text-slate-500">{[s.nis && `NIS ${s.nis}`, s.sekolah].filter(Boolean).join(' · ') || s.email || '—'}</p></td>
                    <td className={`${td} whitespace-nowrap`}>{[s.jenjang, s.kelas].filter(Boolean).join(' · ') || '—'}</td>
                    <td className={td}><ScratchBadge akun={s.scratch} nama={s.nama} onClick={() => setModal({ jenis: 'scratch', siswa: s })} /></td>
                    <td className={`${td} text-right tabular-nums`}>{s.kehadiran === null ? '—' : `${s.kehadiran}%`}</td>
                    <td className={td}><StatusBadge value={STATUS[s.status] || 'Nonaktif'} /></td>
                    <td className={`${td} text-right whitespace-nowrap`}>
                      <button type="button" className={iconBtn} aria-label={`Ubah ${s.nama}`} title="Ubah" onClick={() => setModal({ jenis: 'ubah', siswa: s })}><Pencil className="w-4 h-4" /></button>
                      <button type="button" className={hapusIkon} aria-label={`Keluarkan ${s.nama}`} title="Keluarkan dari kursus" onClick={() => setModal({ jenis: 'hapus', siswa: s })}><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}</Halaman>
      )}
      {modal === 'tambah' && <TambahPesertaModal kursus={kursus} opsi={opsi} toast={toast} onClose={() => setModal(null)} onSaved={segar} />}
      {modal === 'pengajuan' && <PengajuanModal courseId={kursus.id} toast={toast} onClose={() => setModal(null)} onSelesai={segar} />}
      {modal?.jenis === 'ubah' && <UbahPesertaModal courseId={kursus.id} siswa={modal.siswa} kelas={opsi.kelas || []} toast={toast} onClose={() => setModal(null)} onSaved={segar} />}
      {modal?.jenis === 'scratch' && <ScratchModal siswa={modal.siswa} toast={toast} onClose={() => setModal(null)} onSaved={() => { setModal(null); muat(); }} />}
      {modal?.jenis === 'hapus' && <ConfirmDialog open danger title="Keluarkan peserta?" message={`${modal.siswa.nama} tidak lagi terdaftar di kursus ini. Riwayat absensi dan nilainya tetap tersimpan.`} confirmLabel="Keluarkan" onConfirm={hapus} onClose={() => setModal(null)} />}
    </Card>
  );
}

function Pertemuan({ kursus, toast }) {
  const { data, error, reload } = useApi(`/admin/kursus/${kursus.id}/pertemuan`);
  const [modal, setModal] = useState(null); // 'baru' | 'banyak' | { ubah: row } | { hapus: row }
  const rows = data?.data || [];
  const nomor = rows.reduce((m, r) => Math.max(m, r.nomor), 0) + 1;
  const hapus = async () => {
    try {
      const r = await api.delete(`/admin/kursus/${kursus.id}/pertemuan/${modal.hapus.id}`);
      toast.ok(r.message);
      reload();
    } catch (err) { toast.err(err); }
    setModal(null);
  };
  return (
    <Card className="overflow-hidden">
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100">
        <div><h2 className="font-bold text-slate-800">Pertemuan</h2><p className="text-sm text-slate-500">{rows.length} pertemuan</p></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnGhost} onClick={() => setModal('banyak')}><CalendarPlus className="w-4 h-4" />Buat beberapa</button>
          <button type="button" className={btnPrimary} onClick={() => setModal('baru')}><CalendarPlus className="w-4 h-4" />Tambah Pertemuan</button>
        </div>
      </div>
      {error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : !data ? <Spinner /> : rows.length === 0 ? <EmptyRow text="Belum ada pertemuan. Nilai dan absensi baru bisa diisi setelah pertemuan dibuat." /> : (
        <Halaman rows={rows}>{(tampil) => (
          <ul className="divide-y divide-slate-100">
            {tampil.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-4 sm:px-5 py-3">
                <span className="w-10 h-10 shrink-0 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] text-sm font-bold flex items-center justify-center">P{m.nomor}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 break-words">{m.judul}</p>
                  <p className="text-xs text-slate-500">{[m.tanggalLabel || 'Tanggal belum diisi', m.jamMulai && `${m.jamMulai}${m.jamSelesai ? `–${m.jamSelesai}` : ''}`, `Hadir ${m.absenSiswa.hadir}/${m.absenSiswa.tercatat} siswa`].filter(Boolean).join(' · ')}</p>
                </div>
                <button type="button" className={iconBtn} aria-label={`Ubah pertemuan ${m.nomor}`} onClick={() => setModal({ ubah: m })}><Pencil className="w-4 h-4" /></button>
                <button type="button" className={hapusIkon} aria-label={`Hapus pertemuan ${m.nomor}`} onClick={() => setModal({ hapus: m })}><Trash2 className="w-4 h-4" /></button>
              </li>
            ))}
          </ul>
        )}</Halaman>
      )}
      {(modal === 'baru' || modal === 'banyak' || modal?.ubah) && <PertemuanModal courseId={kursus.id} row={modal.ubah} nomor={nomor} banyak={modal === 'banyak'} toast={toast} onClose={() => setModal(null)} onSaved={reload} />}
      {modal?.hapus && <ConfirmDialog open danger title={`Hapus pertemuan ${modal.hapus.nomor}?`} message="Pertemuan yang sudah punya absensi, nilai, tugas, atau materi tidak bisa dihapus." confirmLabel="Hapus" onConfirm={hapus} onClose={() => setModal(null)} />}
    </Card>
  );
}

function ProjectKursus({ courseId }) {
  const { data, error, reload } = useApi(`/admin/kursus/${courseId}/project`);
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Spinner />;
  return (
    <Card className="overflow-hidden">
      <h2 className="font-bold text-slate-800 p-4 sm:p-5 border-b border-slate-100">Project Peserta</h2>
      {data.length === 0 ? <EmptyRow text="Belum ada project yang dikirim." /> : (
        <Halaman rows={data}>{(tampil) => (
          <ul className="divide-y divide-slate-100">
            {tampil.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3">
                <div className="min-w-0"><p className="text-sm font-semibold text-slate-800 break-words">{p.judul}</p><p className="text-xs text-slate-500">{p.peserta} · {p.diubah}</p></div>
                {p.link ? <a href={p.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C63FF] hover:underline shrink-0"><ExternalLink className="w-3.5 h-3.5" />Buka di Scratch</a> : <Badge tone="purple">Web</Badge>}
              </li>
            ))}
          </ul>
        )}</Halaman>
      )}
    </Card>
  );
}

function DetailKursus({ id, onBack, toast }) {
  const { data: k, error, reload } = useApi(`/admin/kursus/${id}/detail`);
  const [opsi, setOpsi] = useState({});
  const [tab, setTab] = useState('peserta');
  const [dokumen, setDokumen] = useState(false);
  useEffect(() => { api.get('/admin/r/kursus', { meta: 1 }).then((r) => setOpsi(r.options || {})).catch(() => {}); }, []);
  const notify = useCallback((t, m) => (t === 'error' ? toast.err(m) : toast.ok(m)), [toast.ok, toast.err]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!k) return <div className="space-y-5"><PageHeader icon={BookOpen} title="Detail Kursus" onBack={onBack} backLabel="Kembali ke Data Kursus" />{error ? <ErrorBox error={error} onRetry={reload} /> : <Spinner />}</div>;
  const tautan = (url, label) => (url
    ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6C63FF] hover:underline"><ExternalLink className="w-4 h-4" />{label}</a>
    : <span className="text-sm text-slate-400">{label}: belum ada</span>);

  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={BookOpen} title={k.nama} subtitle={[k.kode, k.periode].filter(Boolean).join(' · ')} onBack={onBack} backLabel="Kembali ke Data Kursus">
        <StatusBadge value={k.status} />
      </PageHeader>
      <Card className="p-5 space-y-5">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-6">
          <Info judul="Informasi Mentor" isi={[['Utama', k.mentor], ['Mentor 2', k.mentor2], ['Mentor 3', k.mentor3]]} />
          <Info judul="Institusi & Program" isi={[['Sekolah', k.sekolah], ['NPSN', k.npsn], ['Program', k.program]]} />
          <Info judul="Detail Kelas" isi={[['Kategori', k.kategori], ['Jenjang', k.jenjang], ['Kelas', k.kelas], ['Level', k.level]]} />
          <Info judul="Waktu & Biaya" isi={[['Periode', k.periode], ['Jadwal', k.jadwal], ['Harga', rupiah(k.harga)]]} />
        </div>
        {k.deskripsi && <div><h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5">Deskripsi</h3><p className="text-sm text-slate-600 whitespace-pre-line break-words">{k.deskripsi}</p></div>}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-3">
          {tautan(k.silabus, 'Silabus')}{tautan(k.rpp, 'RPP')}
          <button type="button" className={`${btnGhost} sm:ml-auto`} onClick={() => setDokumen(true)}><FileText className="w-4 h-4" />Atur Silabus & RPP</button>
        </div>
      </Card>
      <div role="tablist" className="flex gap-1 p-1 rounded-xl bg-white border border-slate-100 shadow-sm overflow-x-auto w-fit max-w-full">
        {[['peserta', 'Peserta'], ['pertemuan', 'Pertemuan'], ['materi', 'Materi & Slide'], ['project', 'Project']].map(([key, l]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap ${tab === key ? 'bg-[#6C63FF] text-white' : 'text-slate-500 hover:text-slate-700'}`}>{l}</button>
        ))}
      </div>
      {tab === 'peserta' && <Peserta kursus={k} opsi={opsi} reload={reload} toast={toast} />}
      {tab === 'pertemuan' && <Pertemuan kursus={k} toast={toast} />}
      {tab === 'materi' && <Card className="p-5"><KelolaMateri courseId={k.id} notify={notify} /></Card>}
      {tab === 'project' && <ProjectKursus courseId={k.id} />}
      {dokumen && <DokumenModal kursus={k} toast={toast} onClose={() => setDokumen(false)} onSaved={reload} />}
    </div>
  );
}

export default function KursusAdmin() {
  const [id, setId] = useParamUrl('kursus');
  const [modal, setModal] = useState(null); // 'stok' | 'pengajuan'
  const [pending, setPending] = useState(0);
  const toast = useToast();
  const hitung = useCallback(() => { api.get('/admin/pengajuan-peserta', { status: 'PENDING' }).then((r) => setPending(r.pending)).catch(() => {}); }, []);
  useEffect(() => { if (!id) hitung(); }, [id, hitung]);

  const config = useMemo(() => {
    const dasar = RESOURCE_CONFIGS['admin-kursus'];
    return {
      ...dasar,
      headerActions: () => (
        <>
          <button type="button" className={btnGhost} onClick={() => setModal('pengajuan')}><Inbox className="w-4 h-4" />Pengajuan PIC{pending > 0 && ` (${pending})`}</button>
          <button type="button" className={btnGhost} onClick={() => setModal('stok')}><KeyRound className="w-4 h-4" />Stok Akun Scratch</button>
        </>
      ),
      columns: dasar.columns.map((c) => (c.key === 'nama_kelas'
        ? { ...c, render: (r) => <button type="button" onClick={() => setId(r.id)} className="text-left hover:[&_p:first-child]:text-[#6C63FF]">{dasar.columns[0].render(r)}</button> } : c)),
      rowActions: (r, ctx) => [
        { icon: Eye, label: 'Detail kursus', onClick: () => setId(r.id) },
        { icon: Presentation, label: 'Materi & slide', onClick: () => ctx.setPanel({ type: 'materi', row: r }) },
      ],
    };
  }, [pending, setId]);

  return (
    <>
      {id ? <DetailKursus key={id} id={id} toast={toast} onBack={() => setId('')} /> : <AdminResourcePage config={config} />}
      {modal === 'stok' && <StokScratchModal toast={toast} onClose={() => setModal(null)} />}
      {modal === 'pengajuan' && <PengajuanModal toast={toast} onClose={() => setModal(null)} onSelesai={hitung} />}
      <Toasts {...toast} />
    </>
  );
}
