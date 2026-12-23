import React, { useEffect, useMemo, useState } from 'react';
import { Award, Ban, Copy, Download, ExternalLink, Eye, Loader2, Pencil, RefreshCw } from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import AdminResourcePage from './AdminResourcePage';
import { RESOURCE_CONFIGS } from './resources';
import { Kelayakan, PdfPreview } from './rapor';
import {
  PageHeader, Card, Spinner, ErrorBox, Pager, EmptyRow, SearchInput, useDebounced, Field, Modal, Badge, StatusBadge, Note, Dash,
  inputCls, btnPrimary, btnGhost, btnDanger, iconBtn, th, td, useToast, Toasts, downloadFile, apiUrl,
} from './ui';

/*
 * Admin: Kelola Sertifikat. Tab "Penerima" (every certificate: preview, edit, revoke, re-issue),
 * tab "Terbitkan" (pick participants of a course/activity), tab "Unggahan manual" (old module:
 * certificates that only hold a file or link).
 */

const TABS = [['penerima', 'Penerima'], ['terbitkan', 'Terbitkan'], ['manual', 'Unggahan manual']];
const param = (k) => new URLSearchParams(window.location.search).get(k) || '';
const readTab = () => (TABS.some(([k]) => k === param('tab')) ? param('tab') : 'penerima');
const tglIndo = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');
const hariIni = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const firstErrors = (err) => Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]]));

/** Printed fields shared by "issue", "edit" and "re-issue". */
function MetaFields({ f, set, errors, judulHint, wajibJudul }) {
  return (
    <>
      <Field label="Tanggal terbit" required error={errors.tanggal_terbit}><input type="date" value={f.tanggal_terbit} onChange={set('tanggal_terbit')} className={inputCls} /></Field>
      <Field label="Judul pada sertifikat" required={wajibJudul} error={errors.judul}><input value={f.judul} maxLength={255} onChange={set('judul')} placeholder={judulHint} className={inputCls} /></Field>
      <Field label="Nama penandatangan" required error={errors.penandatangan}><input value={f.penandatangan} maxLength={150} onChange={set('penandatangan')} className={inputCls} /></Field>
      <Field label="Jabatan" error={errors.jabatan_penandatangan}><input value={f.jabatan_penandatangan} maxLength={150} onChange={set('jabatan_penandatangan')} placeholder="Contoh: Direktur" className={inputCls} /></Field>
    </>
  );
}

/** mode: ubah | ulang | cabut */
function AksiModal({ mode, row, opsi, onClose, onDone, toast }) {
  const [f, setF] = useState({
    nama_penerima: row.nama || '', judul: row.judul || row.untuk || '', tanggal_terbit: mode === 'ubah' ? row.tanggal : hariIni(),
    penandatangan: row.penandatangan || opsi?.terakhir?.penandatangan || '', jabatan_penandatangan: row.jabatan || opsi?.terakhir?.jabatan_penandatangan || '', alasan: '',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const [judul, tombol] = { ubah: ['Ubah sertifikat', 'Simpan'], ulang: ['Terbitkan ulang', 'Terbitkan ulang'], cabut: ['Cabut sertifikat', 'Cabut sertifikat'] }[mode];
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const { alasan, ...meta } = f;
      const url = `/admin/sertifikat/${row.id}`;
      const r = mode === 'ubah' ? await api.put(url, meta) : mode === 'cabut' ? await api.post(`${url}/cabut`, { alasan }) : await api.post(`${url}/terbit-ulang`, { ...meta, alasan: alasan || null });
      toast.ok(r.message);
      onDone();
    } catch (err) { setErrors(firstErrors(err)); toast.err(err); } finally { setBusy(false); }
  };
  return (
    <Modal open title={judul} subtitle={`${row.kode} · ${row.nama}`} size={mode === 'cabut' ? 'sm' : 'md'} onClose={onClose} busy={busy} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="submit" form="aksi-form" className={mode === 'cabut' ? btnDanger : btnPrimary} disabled={busy}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}{tombol}</button>
      </>
    )}>
      <form id="aksi-form" onSubmit={submit} className="space-y-4">
        {mode === 'cabut' && <p className="text-sm text-slate-600">Siswa tidak bisa lagi mengunduhnya dan halaman verifikasi akan menampilkan “Dicabut”. Untuk memberi pengganti, pakai Terbitkan ulang.</p>}
        {mode === 'ulang' && <Note>Sertifikat baru mendapat nomor dan QR baru.{row.status !== 'Dicabut' ? ` Nomor ${row.kode} otomatis dicabut.` : ''}</Note>}
        {mode !== 'cabut' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nama penerima" required span={2} error={errors.nama_penerima}><input value={f.nama_penerima} maxLength={255} onChange={set('nama_penerima')} className={inputCls} /></Field>
            <MetaFields f={f} set={set} errors={errors} wajibJudul />
          </div>
        )}
        {mode !== 'ubah' && !(mode === 'ulang' && row.status === 'Dicabut') && (
          <Field label={mode === 'cabut' ? 'Alasan pencabutan' : 'Alasan penggantian'} required={mode === 'cabut'} error={errors.alasan} help={mode === 'cabut' ? 'Alasan ini terlihat oleh siswa.' : undefined}>
            <textarea rows={3} maxLength={500} value={f.alasan} onChange={set('alasan')} className={inputCls} />
          </Field>
        )}
      </form>
    </Modal>
  );
}

function Penerima({ opsi, toast, onTerbitkan }) {
  const [f, setF] = useState({ course_id: param('course_id'), status: '', sumber: '' });
  const [qInput, setQInput] = useState('');
  const q = useDebounced(qInput.trim());
  const [page, setPage] = useState(1);
  const [aksi, setAksi] = useState(null); // { mode, row }
  const [lihat, setLihat] = useState(null);
  useEffect(() => { setPage(1); }, [q, f]);
  const { data, loading, error, reload } = useApi('/admin/sertifikat', useMemo(() => ({ ...f, q, page }), [f, q, page]));
  const rows = data?.data || [];
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const unduh = async (r) => { try { await downloadFile(apiUrl(`/admin/sertifikat/${r.id}/file`, { download: 1 }), `${r.kode}.pdf`); } catch (err) { toast.err(err); } };
  const salin = async (r) => { try { await navigator.clipboard.writeText(r.verifyUrl); toast.ok('Tautan verifikasi disalin.'); } catch { toast.err(new Error(`Tidak bisa menyalin otomatis. Tautan: ${r.verifyUrl}`)); } };
  const ringkas = data?.ringkasan;

  return (
    <Card className="overflow-hidden">
      <div className="p-4 flex flex-wrap gap-3 border-b border-slate-100">
        <SearchInput value={qInput} onChange={setQInput} placeholder="Cari nama atau nomor sertifikat…" className="flex-1 min-w-[220px]" />
        <select aria-label="Kursus" value={f.course_id} onChange={set('course_id')} className={`${inputCls} md:!w-56`}><option value="">Semua kursus & kegiatan</option>{(opsi?.kursus || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        <select aria-label="Status" value={f.status} onChange={set('status')} className={`${inputCls} md:!w-52`}>
          <option value="">Semua status</option>
          {[['berlaku', 'Diterbitkan'], ['draf', 'Belum diterbitkan'], ['dicabut', 'Dicabut']].map(([k, l]) => <option key={k} value={k}>{l}{ringkas ? ` (${ringkas[k]})` : ''}</option>)}
        </select>
        <select aria-label="Sumber" value={f.sumber} onChange={set('sumber')} className={`${inputCls} md:!w-44`}><option value="">Semua sumber</option><option value="sistem">Dibuat sistem</option><option value="manual">Unggahan manual</option></select>
      </div>
      {!data && loading ? <Spinner /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : rows.length === 0 ? (
        <div className="text-center pb-8"><EmptyRow text="Belum ada sertifikat yang cocok." /><button type="button" className={btnPrimary} onClick={onTerbitkan}><Award className="w-4 h-4" />Terbitkan sertifikat</button></div>
      ) : (
        <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50"><tr><th className={th}>Penerima</th><th className={th}>Nomor</th><th className={th}>Untuk</th><th className={th}>Terbit</th><th className={th}>Status</th><th className={th}><span className="sr-only">Aksi</span></th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/60">
                  <td className={td}><p className="font-semibold text-slate-800">{r.nama || `#${r.userId}`}</p>{r.sekolah && <p className="text-xs text-slate-400">{r.sekolah}</p>}</td>
                  <td className={`${td} font-mono text-xs whitespace-nowrap`}>{r.kode}</td>
                  <td className={td}>{r.untuk || <Dash />}<p className="text-xs text-slate-400">{r.tipe}{r.sumber === 'manual' ? ' · unggahan manual' : ''}</p></td>
                  <td className={`${td} whitespace-nowrap`}>{tglIndo(r.tanggal)}{r.penandatangan && <p className="text-xs text-slate-400">{r.penandatangan}</p>}</td>
                  <td className={td}>{r.status === 'Dicabut' ? <Badge tone="red">Dicabut</Badge> : <StatusBadge value={r.status} />}{r.alasanCabut && <p className="text-xs text-slate-400 mt-1 max-w-[200px]">{r.alasanCabut}</p>}</td>
                  <td className={`${td} text-right whitespace-nowrap`}>
                    {r.sumber === 'sistem' ? (
                      <>
                        <button type="button" title="Pratinjau & cetak" aria-label={`Pratinjau ${r.kode}`} className={iconBtn} onClick={() => setLihat(r)}><Eye className="w-4 h-4" /></button>
                        <button type="button" title="Unduh PDF" aria-label={`Unduh ${r.kode}`} className={iconBtn} onClick={() => unduh(r)}><Download className="w-4 h-4" /></button>
                        <button type="button" title="Salin tautan verifikasi" aria-label={`Salin tautan verifikasi ${r.kode}`} className={iconBtn} onClick={() => salin(r)}><Copy className="w-4 h-4" /></button>
                        {r.status !== 'Dicabut' && <button type="button" title="Ubah" aria-label={`Ubah ${r.kode}`} className={iconBtn} onClick={() => setAksi({ mode: 'ubah', row: r })}><Pencil className="w-4 h-4" /></button>}
                      </>
                    ) : r.fileUrl && <a href={r.fileUrl} target="_blank" rel="noopener noreferrer" title="Buka file" aria-label={`Buka file ${r.kode}`} className={`${iconBtn} inline-block`}><ExternalLink className="w-4 h-4" /></a>}
                    <button type="button" title="Terbitkan ulang" aria-label={`Terbitkan ulang ${r.kode}`} className={iconBtn} onClick={() => setAksi({ mode: 'ulang', row: r })}><RefreshCw className="w-4 h-4" /></button>
                    {r.status !== 'Dicabut' && <button type="button" title="Cabut" aria-label={`Cabut ${r.kode}`} className={`${iconBtn} hover:!text-red-600 hover:!bg-red-50`} onClick={() => setAksi({ mode: 'cabut', row: r })}><Ban className="w-4 h-4" /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager meta={data?.meta} onPage={setPage} loading={loading} />
      {aksi && <AksiModal {...aksi} opsi={opsi} toast={toast} onClose={() => setAksi(null)} onDone={() => { setAksi(null); reload(); }} />}
      {lihat && <PdfPreview url={apiUrl(`/admin/sertifikat/${lihat.id}/file`)} title={`Sertifikat ${lihat.nama}`} onClose={() => setLihat(null)} />}
    </Card>
  );
}

function Terbitkan({ opsi, reloadOpsi, toast, onSelesai }) {
  const [jenis, setJenis] = useState('course_id');
  const [target, setTarget] = useState(param('course_id'));
  const [f, setF] = useState({ tanggal_terbit: hariIni(), judul: '', penandatangan: '', jabatan_penandatangan: '' });
  const [errors, setErrors] = useState({});
  const [pilih, setPilih] = useState(new Set());
  const [cari, setCari] = useState('');
  const [busy, setBusy] = useState(false);
  const [contoh, setContoh] = useState(null);
  const { data, loading, error, reload } = useApi(target ? '/admin/sertifikat/kandidat' : null, { [jenis]: target });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  // Start with the signatory of the last certificate
  useEffect(() => { if (opsi?.terakhir) setF((s) => ({ ...s, penandatangan: s.penandatangan || opsi.terakhir.penandatangan || '', jabatan_penandatangan: s.jabatan_penandatangan || opsi.terakhir.jabatan_penandatangan || '' })); }, [opsi]);
  useEffect(() => { setPilih(new Set()); }, [target, jenis]);

  const daftar = target && data ? data : [];
  const tampil = daftar.filter((k) => `${k.nama} ${k.sekolah || ''}`.toLowerCase().includes(cari.toLowerCase()));
  const bisa = tampil.filter((k) => !k.sertifikat);
  const semua = bisa.length > 0 && bisa.every((k) => pilih.has(k.id));
  const belumLayak = daftar.filter((k) => pilih.has(k.id) && k.kelayakan && !k.kelayakan.layak).length;
  const toggle = (id) => setPilih((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const pilihan = (jenis === 'course_id' ? opsi?.kursus : opsi?.kegiatan) || [];
  const namaTarget = pilihan.find((o) => String(o.value) === String(target))?.label;

  const kirim = async () => {
    setBusy(true);
    setErrors({});
    try {
      const r = await api.post('/admin/sertifikat/terbitkan', { [jenis]: target, user_ids: [...pilih], ...f, judul: f.judul || null });
      toast.ok(r.message);
      reloadOpsi();
      if (r.dibuat.length) onSelesai(); else { setPilih(new Set()); reload(); }
    } catch (err) { setErrors(firstErrors(err)); toast.err(err); } finally { setBusy(false); }
  };

  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-5 items-start">
      <Card className="overflow-hidden">
        <div className="p-4 flex flex-wrap gap-3 border-b border-slate-100">
          <select aria-label="Jenis" value={jenis} onChange={(e) => { setJenis(e.target.value); setTarget(''); }} className={`${inputCls} sm:!w-36`}><option value="course_id">Kursus</option><option value="activities_id">Kegiatan</option></select>
          <select aria-label={jenis === 'course_id' ? 'Pilih kursus' : 'Pilih kegiatan'} value={target} onChange={(e) => setTarget(e.target.value)} className={`${inputCls} flex-1 min-w-[200px] sm:!w-auto`}><option value="">{jenis === 'course_id' ? 'Pilih kursus' : 'Pilih kegiatan'}</option>{pilihan.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          {target && <SearchInput value={cari} onChange={setCari} placeholder="Cari peserta…" className="flex-1 min-w-[180px]" />}
        </div>
        {!target ? <EmptyRow text="Pilih kursus atau kegiatan untuk melihat pesertanya." /> : !data && loading ? <Spinner /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : tampil.length === 0 ? <EmptyRow text="Tidak ada peserta." /> : (
          <div className={`overflow-x-auto max-h-[560px] ${loading ? 'opacity-60' : ''}`}>
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50 sticky top-0"><tr>
                <th className={th}><input type="checkbox" aria-label="Pilih semua" checked={semua} disabled={!bisa.length} onChange={() => setPilih((s) => { const n = new Set(s); bisa.forEach((k) => (semua ? n.delete(k.id) : n.add(k.id))); return n; })} className="w-4 h-4 accent-[#6C63FF]" /></th>
                <th className={th}>Peserta</th>{jenis === 'course_id' && <><th className={`${th} text-right`}>Kehadiran</th><th className={`${th} text-right`}>Nilai</th><th className={th}>Kelayakan</th></>}<th className={th}>Sertifikat</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {tampil.map((k) => (
                  <tr key={k.id} className={pilih.has(k.id) ? 'bg-[#6C63FF]/5' : ''}>
                    <td className={td}><input type="checkbox" aria-label={`Pilih ${k.nama}`} checked={pilih.has(k.id)} disabled={Boolean(k.sertifikat)} onChange={() => toggle(k.id)} className="w-4 h-4 accent-[#6C63FF]" /></td>
                    <td className={td}><p className="font-semibold text-slate-800">{k.nama}</p>{k.sekolah && <p className="text-xs text-slate-400">{k.sekolah}</p>}</td>
                    {jenis === 'course_id' && (
                      <>
                        <td className={`${td} text-right tabular-nums`}>{k.kelayakan?.kehadiran != null ? `${k.kelayakan.kehadiran.toLocaleString('id-ID')}%` : '—'}</td>
                        <td className={`${td} text-right tabular-nums`}>{k.kelayakan?.nilai?.toLocaleString('id-ID') ?? '—'}</td>
                        <td className={td}><Kelayakan k={k.kelayakan} />{k.kelayakan?.catatan?.[0] && <p className="text-xs text-slate-400 mt-1 max-w-[220px]">{k.kelayakan.catatan[0]}</p>}</td>
                      </>
                    )}
                    <td className={`${td} text-xs`}>{k.sertifikat ? <span className="font-mono">{k.sertifikat}</span> : <Dash />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Card className="p-5 space-y-4">
        <h2 className="font-bold text-slate-800">Isi sertifikat</h2>
        <MetaFields f={f} set={set} errors={errors} judulHint={namaTarget || 'Mengikuti nama kursus'} />
        {belumLayak > 0 && <Note tone="amber">{belumLayak} peserta terpilih belum memenuhi batas kehadiran {opsi?.batas?.kehadiran}% atau nilai {opsi?.batas?.nilai}. Sertifikat tetap bisa diterbitkan.</Note>}
        <div className="flex flex-col gap-2">
          <button type="button" className={btnPrimary} disabled={busy || !pilih.size} onClick={kirim}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />}{pilih.size ? `Terbitkan ${pilih.size} sertifikat` : 'Pilih peserta dulu'}</button>
          <button type="button" className={btnGhost} disabled={!f.penandatangan || !f.tanggal_terbit} onClick={() => setContoh(apiUrl('/admin/sertifikat/contoh', { ...f, judul: f.judul || namaTarget, course_id: jenis === 'course_id' ? target : '' }))}><Eye className="w-4 h-4" />Lihat contoh</button>
        </div>
        <p className="text-xs text-slate-500">Nomor dibuat otomatis dan tidak pernah dipakai dua kali.</p>
      </Card>
      {contoh && <PdfPreview url={contoh} title="Contoh sertifikat" onClose={() => setContoh(null)} />}
    </div>
  );
}

export default function SertifikatAdmin() {
  const [tab, setTab] = useState(readTab);
  const { data: opsi, reload } = useApi('/admin/sertifikat/opsi');
  const toast = useToast();
  const buka = (t) => {
    setTab(t);
    window.history.pushState(window.history.state, '', `${window.location.pathname}${t === 'penerima' ? '' : `?tab=${t}`}`);
  };
  useEffect(() => {
    const onPop = () => setTab(readTab());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={Award} title="Kelola Sertifikat" subtitle="Terbitkan, cabut, dan periksa sertifikat peserta." />
      <div className="inline-flex p-1 rounded-xl bg-white border border-slate-100 shadow-sm" role="tablist">
        {TABS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => buka(k)} className={`px-4 py-2 rounded-lg text-sm font-semibold ${tab === k ? 'bg-[#6C63FF] text-white' : 'text-slate-500 hover:text-slate-700'}`}>{l}</button>)}
      </div>
      {tab === 'manual' ? <AdminResourcePage config={RESOURCE_CONFIGS['admin-sertifikat']} />
        : tab === 'terbitkan' ? <Terbitkan opsi={opsi} reloadOpsi={reload} toast={toast} onSelesai={() => buka('penerima')} />
          : <Penerima opsi={opsi} toast={toast} onTerbitkan={() => buka('terbitkan')} />}
      <Toasts {...toast} />
    </div>
  );
}
