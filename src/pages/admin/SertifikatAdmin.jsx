import React, { useEffect, useMemo, useState } from 'react';
import { Award, Ban, Copy, ExternalLink, Eye, Loader2, Pencil, RotateCcw, Send } from 'lucide-react';
import { API_ORIGIN, api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { useParamUrl } from '../../lib/useParamUrl';
import PdfModal from '../../components/PdfModal';
import { salin } from '../../components/Rahasia';
import PratinjauSertifikat, { CONTOH, pakai } from '../../components/admin/PratinjauSertifikat';
import TemplateSertifikat from '../../components/admin/TemplateSertifikat';
import TerbitkanSertifikat, { IsianCetak, PREDIKAT, hariIni, tahunAjaran, tglPanjang } from '../../components/admin/TerbitkanSertifikat';
import AdminResourcePage from './AdminResourcePage';
import { RESOURCE_CONFIGS } from './resources';
import {
  Badge, Card, EmptyRow, ErrorBox, Field, Modal, PageHeader, Pager, SearchInput, Spinner, Stat, Toasts,
  btnDanger, btnGhost, btnPrimary, iconBtn, inputCls, td, th, useDebounced, useToast,
} from './ui';

/*
 * Admin: Sertifikat (/dashboard/admin/certificates). Tabs: issued certificates, templates,
 * and the older certificates whose file was uploaded by hand.
 */

const nada = { Diterbitkan: 'green', Dicabut: 'red' };

/** aksi: 'ubah' | 'ulang' (new certificate that replaces this one) | 'cabut' */
function AksiModal({ aksi, row, templates, saran, onClose, onSaved, toast }) {
  const [f, setF] = useState({
    nama_penerima: row.nama || '', judul: row.judul || row.untuk || '', kode_sertifikat: row.kode, template_id: row.templateId || '',
    tanggal_terbit: aksi === 'ulang' ? hariIni() : row.tanggal || hariIni(), penandatangan: row.penandatangan || '', jabatan_penandatangan: row.jabatan || '', alasan: '',
    level: row.isian?.level || saran?.level[0] || '', predikat: row.isian?.predikat || '', tahun_ajaran: row.isian?.tahun_ajaran || tahunAjaran(row.tanggal), sekolah: row.isian?.sekolah || '',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { const v = e.target.value; setF((s) => ({ ...s, [k]: v })); setErrors((x) => ({ ...x, [k]: null })); };
  const tpl = templates.find((t) => String(t.id) === String(f.template_id));
  const judul = { ubah: 'Ubah Sertifikat', ulang: 'Terbitkan Ulang', cabut: 'Cabut Sertifikat' }[aksi];

  const simpan = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    // Texts the chosen template does not print are left as they were
    const isi = Object.fromEntries(Object.entries(f).filter(([k]) => !['level', 'predikat', 'tahun_ajaran', 'sekolah'].includes(k) || pakai(tpl, k)).map(([k, v]) => [k, v === '' ? null : v]));
    try {
      const r = aksi === 'cabut' ? await api.post(`/admin/sertifikat/${row.id}/cabut`, { alasan: f.alasan })
        : aksi === 'ulang' ? await api.post(`/admin/sertifikat/${row.id}/terbit-ulang`, isi) : await api.put(`/admin/sertifikat/${row.id}`, isi);
      toast.ok(r.message);
      onSaved();
      onClose();
    } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]])));
      toast.err(err);
    } finally { setBusy(false); }
  };

  return (
    <Modal open size={aksi === 'cabut' ? 'sm' : 'md'} title={judul} subtitle={`${row.nama} · ${row.kode}`} onClose={onClose} busy={busy} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="submit" form="sertifikat-form" className={aksi === 'cabut' ? btnDanger : btnPrimary} disabled={busy || (aksi === 'cabut' && !f.alasan.trim())}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}{aksi === 'cabut' ? 'Cabut' : aksi === 'ulang' ? 'Terbitkan ulang' : 'Simpan'}</button>
      </>
    )}>
      <form id="sertifikat-form" onSubmit={simpan} noValidate className="grid sm:grid-cols-2 gap-4">
        {aksi === 'cabut' ? <Field label="Alasan" required span={2} error={errors.alasan} help="Sertifikat hilang dari akun siswa dan halaman verifikasi menampilkan Dicabut."><textarea rows={3} maxLength={500} value={f.alasan} onChange={set('alasan')} className={inputCls} /></Field> : (
          <>
            {tpl && (
              <div className="sm:col-span-2 max-w-md mx-auto w-full">
                <PratinjauSertifikat template={tpl} nilai={{ ...CONTOH, '{{nama_siswa}}': f.nama_penerima, '{{kode_sertifikat}}': aksi === 'ulang' ? '(kode baru)' : f.kode_sertifikat, '{{kursus}}': f.judul, '{{tanggal}}': tglPanjang(f.tanggal_terbit), '{{sekolah}}': f.sekolah || row.sekolah || '', '{{level}}': f.level, '{{predikat}}': f.predikat, '{{tahun_ajaran}}': f.tahun_ajaran, '{{penandatangan}}': f.penandatangan, '{{jabatan}}': f.jabatan_penandatangan }} />
              </div>
            )}
            <Field label="Nama penerima" required error={errors.nama_penerima}><input value={f.nama_penerima} maxLength={255} onChange={set('nama_penerima')} className={inputCls} /></Field>
            {aksi === 'ubah' && <Field label="Kode sertifikat" required error={errors.kode_sertifikat}><input value={f.kode_sertifikat} maxLength={100} onChange={set('kode_sertifikat')} className={inputCls} /></Field>}
            {pakai(tpl, 'sekolah') && <Field label="Sekolah tercetak" error={errors.sekolah}><input value={f.sekolah} maxLength={160} placeholder={row.sekolah || ''} onChange={set('sekolah')} className={inputCls} /></Field>}
            {pakai(tpl, 'predikat') && <Field label="Predikat" required error={errors.predikat}><select value={f.predikat} onChange={set('predikat')} className={inputCls}><option value="">Pilih</option>{[...new Set([...PREDIKAT, f.predikat])].filter(Boolean).map((p) => <option key={p}>{p}</option>)}</select></Field>}
            <IsianCetak f={f} set={set} errors={errors} templates={templates} saran={saran} />
            {aksi === 'ulang' && <Field label="Alasan diganti" span={2} error={errors.alasan} help="Sertifikat lama dicabut dan digantikan yang baru."><input value={f.alasan} maxLength={500} onChange={set('alasan')} className={inputCls} /></Field>}
          </>
        )}
      </form>
    </Modal>
  );
}

function Daftar({ opsi, templates, toast }) {
  const [qInput, setQInput] = useState('');
  const q = useDebounced(qInput.trim());
  const [f, setF] = useState({ course_id: '', status: '', sumber: '' });
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [q, f]);
  const query = useMemo(() => ({ q, ...f, page }), [q, f, page]);
  const { data, loading, error, reload } = useApi('/admin/sertifikat', query);
  const [modal, setModal] = useState(null); // { aksi, row } | { pdf: row }
  const rows = data?.data || [];
  const pilih = (k, label, opts) => (
    <select aria-label={label} value={f[k]} onChange={(e) => setF((s) => ({ ...s, [k]: e.target.value }))} className={`${inputCls} md:!w-44`}><option value="">{label}</option>{opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
  );
  const salinLink = async (r) => ((await salin(r.verifyUrl)) ? toast.ok('Link verifikasi disalin.') : toast.err('Link tidak bisa disalin otomatis.'));

  return (
    <div className="space-y-4">
      {data && <div className="grid grid-cols-3 gap-3"><Stat label="Berlaku" value={data.ringkasan.berlaku} tone="green" /><Stat label="Draf" value={data.ringkasan.draf} tone="amber" /><Stat label="Dicabut" value={data.ringkasan.dicabut} tone="red" /></div>}
      <Card className="overflow-hidden">
        <div className="p-4 flex flex-col md:flex-row gap-3 border-b border-slate-100">
          <SearchInput value={qInput} onChange={setQInput} placeholder="Cari nama atau kode…" className="flex-1" />
          {pilih('course_id', 'Semua kursus', opsi.kursus)}
          {pilih('status', 'Semua status', [{ value: 'berlaku', label: 'Berlaku' }, { value: 'draf', label: 'Draf' }, { value: 'dicabut', label: 'Dicabut' }])}
          {pilih('sumber', 'Semua sumber', [{ value: 'sistem', label: 'Dibuat sistem' }, { value: 'manual', label: 'Unggahan' }])}
        </div>
        {error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : !data ? <Spinner /> : rows.length === 0 ? <EmptyRow text={q || Object.values(f).some(Boolean) ? 'Tidak ada sertifikat yang cocok.' : 'Belum ada sertifikat. Klik Terbitkan untuk membuatnya.'} /> : (
          <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50"><tr><th className={th}>Penerima</th><th className={th}>Kode</th><th className={th}>Untuk</th><th className={th}>Terbit</th><th className={th}>Status</th><th className={`${th} text-right`}>Aksi</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => {
                  const sistem = r.sumber === 'sistem';
                  const aktif = r.status !== 'Dicabut';
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className={td}><p className="font-semibold text-slate-800">{r.nama || '—'}</p><p className="text-xs text-slate-500">{r.sekolah || 'Tanpa sekolah'}</p></td>
                      <td className={`${td} font-mono text-xs`}>{r.kode}</td>
                      <td className={td}>{r.untuk || '—'}<span className="block text-xs text-slate-400">{r.tipe}{sistem ? '' : ' · unggahan'}</span></td>
                      <td className={`${td} whitespace-nowrap text-slate-500`}>{tglPanjang(r.tanggal) || '—'}</td>
                      <td className={td}><span title={r.alasanCabut || undefined}><Badge tone={nada[r.status] || 'amber'}>{r.status === 'Diterbitkan' ? 'Terbit' : r.status}</Badge></span></td>
                      <td className={`${td} text-right whitespace-nowrap`}>
                        {sistem ? <button type="button" className={iconBtn} aria-label={`Lihat sertifikat ${r.nama}`} title="Lihat PDF" onClick={() => setModal({ pdf: r })}><Eye className="w-4 h-4" /></button>
                          : r.fileUrl && <a href={r.fileUrl.startsWith('/') ? `${API_ORIGIN}${r.fileUrl}` : r.fileUrl} target="_blank" rel="noopener noreferrer" className={`${iconBtn} inline-block`} aria-label={`Buka file ${r.nama}`} title="Buka file"><ExternalLink className="w-4 h-4" /></a>}
                        {r.verifyUrl && <button type="button" className={iconBtn} aria-label={`Salin link verifikasi ${r.nama}`} title="Salin link verifikasi" onClick={() => salinLink(r)}><Copy className="w-4 h-4" /></button>}
                        {sistem && aktif && <button type="button" className={iconBtn} aria-label={`Ubah sertifikat ${r.nama}`} title="Ubah" onClick={() => setModal({ aksi: 'ubah', row: r })}><Pencil className="w-4 h-4" /></button>}
                        {sistem && <button type="button" className={iconBtn} aria-label={`Terbitkan ulang ${r.nama}`} title="Terbitkan ulang" onClick={() => setModal({ aksi: 'ulang', row: r })}><RotateCcw className="w-4 h-4" /></button>}
                        {aktif && <button type="button" className={`${iconBtn} hover:!text-red-600 hover:!bg-red-50`} aria-label={`Cabut sertifikat ${r.nama}`} title="Cabut" onClick={() => setModal({ aksi: 'cabut', row: r })}><Ban className="w-4 h-4" /></button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager meta={data?.meta} onPage={setPage} loading={loading} />
      </Card>
      {modal?.aksi && <AksiModal {...modal} templates={templates} saran={opsi.saran} toast={toast} onClose={() => setModal(null)} onSaved={reload} />}
      {modal?.pdf && <PdfModal url={`/admin/sertifikat/${modal.pdf.id}/file`} title={`Sertifikat ${modal.pdf.nama}`} fileName={`sertifikat-${modal.pdf.kode.replace(/[^\w-]+/g, '-')}.pdf`} onClose={() => setModal(null)} />}
    </div>
  );
}

const TABS = [['', 'Sertifikat'], ['template', 'Template'], ['manual', 'Unggahan manual']];

export default function SertifikatAdmin() {
  const [tab, setTab] = useParamUrl('tab');
  const [edit, setEdit] = useState(null); // template editor
  const opsi = useApi('/admin/sertifikat/opsi');
  const template = useApi('/admin/sertifikat/template');
  const toast = useToast();
  const galat = opsi.error || template.error;
  const siap = opsi.data && template.data;
  const penuh = tab === 'terbitkan' || (tab === 'template' && edit);

  return (
    <div className="space-y-5 pb-10">
      {!penuh && (
        <>
          <PageHeader icon={Award} title="Sertifikat" subtitle="Terbitkan sertifikat, atur template, dan kelola yang sudah terbit.">
            <button type="button" className={btnPrimary} disabled={!siap} onClick={() => setTab('terbitkan')}><Send className="w-4 h-4" />Terbitkan</button>
          </PageHeader>
          <div role="tablist" className="inline-flex max-w-full overflow-x-auto p-1 rounded-xl bg-white border border-slate-100 shadow-sm">
            {TABS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setEdit(null); setTab(k); }} className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap ${tab === k ? 'bg-[#6C63FF] text-white' : 'text-slate-500 hover:text-slate-700'}`}>{l}</button>)}
          </div>
        </>
      )}
      {tab === 'manual' ? <AdminResourcePage config={RESOURCE_CONFIGS['admin-sertifikat']} />
        : galat ? <ErrorBox error={galat} onRetry={() => { opsi.reload(); template.reload(); }} />
          : !siap ? <Spinner />
            : tab === 'template' ? <TemplateSertifikat api={template} edit={edit} setEdit={setEdit} toast={toast} />
              : tab === 'terbitkan' ? <TerbitkanSertifikat opsi={opsi.data} templates={template.data.data} toast={toast} onBack={() => setTab('')} onSaved={() => setTab('')} />
                : <Daftar opsi={opsi.data} templates={template.data.data} toast={toast} />}
      <Toasts {...toast} />
    </div>
  );
}
