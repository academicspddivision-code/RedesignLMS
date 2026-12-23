import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileBadge, Plus, ArrowLeft, ShieldCheck, Send, RotateCcw, FileArchive, FileDown, Loader2, ChevronRight,
  Pencil, Eye, Download, Printer,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import AdminResourcePage from './AdminResourcePage';
import { RESOURCE_CONFIGS } from './resources';
import {
  PageHeader, Card, Spinner, ErrorBox, Pager, EmptyRow, SearchInput, useDebounced, Field, Modal, ConfirmDialog,
  inputCls, btnPrimary, btnGhost, th, td, Badge, StatusBadge, Stat, Note, useToast, Toasts, downloadFile, fetchBlob, iconBtn, apiUrl,
} from './ui';

/*
 * Admin: Kelola Rapor. Batches (create -> validate/sync -> edit per student -> publish -> reopen,
 * preview, CSV/ZIP/PDF downloads) and template settings (resource "eraport-template").
 */

const STATUS = { DRAFT: 'Draft', VALIDATING: 'Validasi', READY: 'Siap terbit', PUBLISHED: 'Terbit' };
const readParam = (k) => new URLSearchParams(window.location.search).get(k);

function BuatBatch({ onClose, onCreated, toast }) {
  const { data: meta, loading, error } = useApi('/admin/eraport/meta');
  const [f, setF] = useState({ course_id: '', template_id: '', semester_id: '', notes: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const r = await api.post('/admin/eraport/batch', f);
      toast.ok(r.message || 'Batch dibuat.');
      onCreated(r.id);
    } catch (err) {
      if (err.errors) setErrors(Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v[0]])));
      toast.err(err);
    } finally { setBusy(false); }
  };
  return (
    <Modal open title="Buat batch e-raport" onClose={onClose} busy={busy} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="submit" form="batch-form" className={btnPrimary} disabled={busy || loading}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Buat batch</button>
      </>
    )}>
      {loading ? <Spinner /> : error ? <ErrorBox error={error} /> : (
        <form id="batch-form" onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
          <Field label="Kursus" required error={errors.course_id} span={2}>
            <select value={f.course_id} onChange={set('course_id')} className={inputCls}><option value="">— Pilih kursus —</option>{meta.kursus.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          </Field>
          <Field label="Template" required error={errors.template_id}>
            <select value={f.template_id} onChange={set('template_id')} className={inputCls}><option value="">— Pilih —</option>{meta.template.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          </Field>
          <Field label="Semester" required error={errors.semester_id}>
            <select value={f.semester_id} onChange={set('semester_id')} className={inputCls}><option value="">— Pilih —</option>{meta.semester.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          </Field>
          <Field label="Catatan" error={errors.notes} span={2}><textarea rows={3} value={f.notes} onChange={set('notes')} className={inputCls} /></Field>
        </form>
      )}
    </Modal>
  );
}

const PREDIKAT = ['EXCELLENT', 'VERY GOOD', 'GOOD', 'AVERAGE'];
const predikat = (v) => (v === '' || v === null || Number.isNaN(Number(v)) ? '' : v >= 95 ? PREDIKAT[0] : v >= 90 ? PREDIKAT[1] : v >= 80 ? PREDIKAT[2] : PREDIKAT[3]);

/** Graduation indicator: information only, never blocks publishing. */
export function Kelayakan({ k }) {
  if (!k) return null;
  const ket = k.catatan.join(' · ');
  return <span title={ket || 'Kehadiran dan nilai memenuhi batas minimal'}><Badge tone={k.layak ? 'green' : 'amber'}>{k.layak ? 'Memenuhi' : 'Perlu dicek'}</Badge></span>;
}

function EditEntri({ batch, entri, onClose, onSaved, toast }) {
  const url = `/admin/eraport/batch/${batch}/entry/${entri.id}`;
  const { data, loading, error } = useApi(url);
  const [f, setF] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v ?? '']))); }, [data]);
  const set = (k) => (e) => {
    const v = e.target.value;
    // Predicate follows the score until it is picked by hand afterwards
    setF((s) => ({ ...s, [k]: v, ...(k === 'logic_score' ? { logic_predicate: predikat(v) } : k === 'creativity_score' ? { creativity_predicate: predikat(v) } : {}) }));
  };
  const kirim = async (run) => {
    setBusy(true);
    setErrors({});
    try { const r = await run(); toast.ok(r.message); onSaved(); } catch (err) {
      if (err.errors) setErrors(Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v[0]])));
      toast.err(err);
    } finally { setBusy(false); }
  };
  const simpan = (e) => {
    e.preventDefault();
    const body = {};
    ['platform', 'category', 'mentor_note', 'avg_project_score', 'logic_score', 'logic_predicate', 'creativity_score', 'creativity_predicate', 'hadir_count', 'sakit_count', 'izin_count', 'alpha_count']
      .forEach((k) => { body[k] = f[k] === '' ? null : f[k]; });
    kirim(() => api.put(url, body));
  };
  const angka = (k, label) => <Field label={label} error={errors[k]}><input type="number" min="0" max="100" step="0.01" value={f[k]} onChange={set(k)} className={inputCls} /></Field>;
  const pilihPredikat = (k, label) => (
    <Field label={label} error={errors[k]}>
      <select value={f[k]} onChange={set(k)} className={inputCls}>
        <option value="">Otomatis dari nilai</option>
        {[...new Set([...PREDIKAT, f[k]].filter(Boolean))].map((p) => <option key={p}>{p}</option>)}
      </select>
    </Field>
  );
  return (
    <Modal open size="lg" title={`Rapor ${entri.nama}`} onClose={onClose} busy={busy} footer={(
      <>
        {data?.manual && <button type="button" className={`${btnGhost} sm:mr-auto`} disabled={busy} onClick={() => kirim(() => api.post(`${url}/otomatis`))}><RotateCcw className="w-4 h-4" />Pakai rekap otomatis</button>}
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="submit" form="entri-form" className={btnPrimary} disabled={busy || !f}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Simpan</button>
      </>
    )}>
      {error ? <ErrorBox error={error} /> : loading || !f ? <Spinner /> : (
        <form id="entri-form" onSubmit={simpan} className="space-y-5">
          {data.manual && <Note>Nilai atau absensi rapor ini pernah diubah manual, jadi Validasi tidak akan menimpanya.</Note>}
          <fieldset>
            <legend className="text-sm font-bold text-slate-800 mb-3">Nilai komponen (0–100)</legend>
            <div className="grid sm:grid-cols-3 gap-4">{angka('avg_project_score', 'Rata-rata project')}{angka('logic_score', 'Logika & computational thinking')}{angka('creativity_score', 'Kreativitas')}</div>
            <div className="grid sm:grid-cols-2 gap-4 mt-4">{pilihPredikat('logic_predicate', 'Predikat logika')}{pilihPredikat('creativity_predicate', 'Predikat kreativitas')}</div>
          </fieldset>
          <fieldset>
            <legend className="text-sm font-bold text-slate-800 mb-3">Kehadiran (jumlah pertemuan)</legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[['hadir_count', 'Hadir'], ['sakit_count', 'Sakit'], ['izin_count', 'Izin'], ['alpha_count', 'Alfa']].map(([k, l]) => (
                <Field key={k} label={l} error={errors[k]}><input type="number" min="0" step="1" required value={f[k]} onChange={set(k)} className={inputCls} /></Field>
              ))}
            </div>
          </fieldset>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Platform" error={errors.platform}><input value={f.platform} maxLength={80} onChange={set('platform')} className={inputCls} /></Field>
            <Field label="Kategori" error={errors.category}><input value={f.category} maxLength={120} onChange={set('category')} className={inputCls} /></Field>
            <Field label="Catatan akhir" span={2} error={errors.mentor_note}><textarea rows={4} maxLength={5000} value={f.mentor_note} onChange={set('mentor_note')} className={inputCls} /></Field>
          </div>
        </form>
      )}
    </Modal>
  );
}

/** PDF shown inside the page (fetched with the session, also when the API is on another origin). */
export function PdfPreview({ url, title, onClose }) {
  const [src, setSrc] = useState(null);
  const [error, setError] = useState(null);
  const frame = useRef(null);
  useEffect(() => {
    let href;
    let off = false;
    fetchBlob(url).then(({ blob }) => { if (!off) { href = URL.createObjectURL(blob); setSrc(href); } }).catch((e) => { if (!off) setError(e); });
    return () => { off = true; if (href) URL.revokeObjectURL(href); };
  }, [url]);
  return (
    <Modal open size="xl" title={title} onClose={onClose} footer={src && (
      <>
        <a href={src} target="_blank" rel="noopener noreferrer" className={btnGhost}><Eye className="w-4 h-4" />Buka di tab baru</a>
        <button type="button" className={btnPrimary} onClick={() => frame.current?.contentWindow?.print()}><Printer className="w-4 h-4" />Cetak</button>
      </>
    )}>
      {error ? <ErrorBox error={error} /> : !src ? <Spinner text="Menyiapkan pratinjau…" /> : <iframe ref={frame} src={src} title={title} className="w-full h-[68vh] rounded-lg border border-slate-200" />}
    </Modal>
  );
}

function BatchDetail({ id, onBack, toast }) {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi(`/admin/eraport/batch/${id}`, { page });
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState(null);
  const [lihat, setLihat] = useState(null);

  const aksi = (a, body) => async () => {
    try {
      const r = await api.post(`/admin/eraport/batch/${id}/${a}`, body);
      toast.ok(r.hasil ? `${r.message} Status: ${STATUS[r.hasil.status] || r.hasil.status}${r.hasil.kurang ? `, ${r.hasil.kurang} peserta masih kurang data` : ''}.` : r.message);
      setConfirm(null);
      reload();
    } catch (err) { toast.err(err); setConfirm(null); }
  };
  const unduh = async (url, name) => {
    setBusy(true);
    try { await downloadFile(url, name); } catch (err) { toast.err(err); } finally { setBusy(false); }
  };

  if (!data && loading) return <Spinner />;
  if (!data && error) return <ErrorBox error={error} onRetry={reload} />;
  const b = data.batch;
  const r = data.ringkasan;
  const terbit = b.status === 'PUBLISHED';

  return (
    <div className="space-y-5 pb-10">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#6C63FF]"><ArrowLeft className="w-4 h-4" />Kembali ke daftar batch</button>
      <PageHeader icon={FileBadge} title={b.kursus || `Batch #${b.id}`} subtitle={`${b.semester || '—'} · Template: ${b.template || '—'}${b.terbit ? ` · Terbit ${b.terbit}` : ''}`}>
        {!terbit && <button type="button" className={btnGhost} onClick={() => setConfirm({ title: 'Validasi & sinkronkan?', message: 'Nilai dan absensi terbaru disalin ulang ke rapor batch ini. Rapor yang diisi manual dan catatan akhir tidak ditimpa.', run: aksi('validasi') })}><ShieldCheck className="w-4 h-4" />Validasi</button>}
        {!terbit && <button type="button" className={btnPrimary} onClick={() => setConfirm({ title: 'Terbitkan e-raport?', message: r.absensiKosong > 0 ? `Absensi ${r.absensiKosong} peserta belum lengkap dan akan terbit apa adanya. Entri dikunci, lalu rapor tampil di akun siswa dan sekolah.` : 'Entri dikunci, PDF dibuat, lalu rapor tampil di akun siswa dan sekolah.', confirmLabel: r.absensiKosong > 0 ? 'Tetap terbitkan' : 'Terbitkan', run: aksi('publish', { abaikan_absensi: r.absensiKosong > 0 }) })} disabled={r.nilaiKosong > 0 || !data.meta.total}><Send className="w-4 h-4" />Terbitkan</button>}
        {terbit && <button type="button" className={btnGhost} onClick={() => setConfirm({ title: 'Buka kembali batch?', message: 'Rapor yang sudah terbit akan ditarik dan entri dibuka lagi untuk revisi.', danger: true, run: aksi('reopen') })}><RotateCcw className="w-4 h-4" />Buka kembali</button>}
        <button type="button" className={btnGhost} disabled={busy || !data.meta.total} onClick={() => unduh(apiUrl(`/admin/eraport/batch/${id}/export`), `rapor-batch-${id}.csv`)}><Download className="w-4 h-4" />Export CSV</button>
        {data.zipUrl && <button type="button" className={btnPrimary} disabled={busy} onClick={() => unduh(apiUrl(data.zipUrl.replace(/^\/api\/v1/, '')), `eraport-batch-${b.id}.zip`)}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileArchive className="w-4 h-4" />}Unduh ZIP</button>}
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Stat label="Status" value={STATUS[b.status] || b.status} tone={terbit ? 'green' : 'amber'} />
        <Stat label="Peserta" value={r.peserta} />
        <Stat label="Pertemuan" value={r.pertemuan} tone="blue" />
        <Stat label="Nilai belum lengkap" value={r.nilaiKosong} tone={r.nilaiKosong ? 'red' : 'green'} />
        <Stat label="Absensi belum lengkap" value={r.absensiKosong} tone={r.absensiKosong ? 'red' : 'green'} />
      </div>
      {!terbit && (r.nilaiKosong > 0 || r.absensiKosong > 0) && (
        <Note tone="amber">{r.nilaiKosong > 0 ? 'Rapor belum bisa diterbitkan sampai semua peserta punya nilai. Jalankan Validasi, atau isi nilainya lewat tombol ubah.' : 'Absensi belum lengkap. Rapor tetap bisa diterbitkan setelah dikonfirmasi.'}{r.nilaiKosongNama.length > 0 && <> Nilai kosong: {r.nilaiKosongNama.slice(0, 10).join(', ')}{r.nilaiKosongNama.length > 10 ? ', …' : ''}.</>}</Note>
      )}

      <Card className="overflow-hidden">
        <h3 className="font-bold text-slate-800 p-5 pb-3">Entri peserta</h3>
        {data.entri.length === 0 ? <EmptyRow text="Belum ada entri. Jalankan Validasi untuk menyalin data peserta." /> : (
          <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50"><tr>
                <th className={th}>Peserta</th><th className={`${th} text-right`}>Nilai project</th><th className={th}>Logika</th><th className={th}>Kreativitas</th>
                <th className={`${th} text-right`}>H / S / I / A</th><th className={th}>Kelayakan</th><th className={th}>Status</th><th className={th}><span className="sr-only">Aksi</span></th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.entri.map((e) => (
                  <tr key={e.id}>
                    <td className={td}><p className="font-semibold text-slate-800">{e.nama}</p>{e.mentor && <p className="text-xs text-slate-400">Mentor: {e.mentor}</p>}</td>
                    <td className={`${td} text-right tabular-nums`}>{e.nilaiProject ?? '—'}</td>
                    <td className={td}>{e.logika || '—'}</td>
                    <td className={td}>{e.kreativitas || '—'}</td>
                    <td className={`${td} text-right tabular-nums whitespace-nowrap`}>{e.hadir} / {e.sakit} / {e.izin} / {e.alpha}</td>
                    <td className={td}><Kelayakan k={e.kelayakan} />{!e.kelayakan.layak && <p className="text-xs text-slate-400 mt-1 max-w-[220px]">{e.kelayakan.catatan[0]}</p>}</td>
                    <td className={td}><div className="flex flex-wrap gap-1">{e.terkunci ? <Badge tone="green">Terbit</Badge> : <Badge tone="slate">Draft</Badge>}{e.manual && <Badge tone="purple">Manual</Badge>}</div></td>
                    <td className={`${td} text-right whitespace-nowrap`}>
                      {!e.terkunci && <button type="button" title="Ubah nilai & catatan" aria-label={`Ubah rapor ${e.nama}`} onClick={() => setEdit(e)} className={iconBtn}><Pencil className="w-4 h-4" /></button>}
                      <button type="button" title="Pratinjau & cetak" aria-label={`Pratinjau rapor ${e.nama}`} onClick={() => setLihat(e)} className={iconBtn}><Eye className="w-4 h-4" /></button>
                      {e.pdfUrl && <button type="button" title="Unduh PDF" aria-label={`Unduh PDF ${e.nama}`} disabled={busy} onClick={() => unduh(apiUrl(e.pdfUrl.replace(/^\/api\/v1/, '')), `eraport-${e.nama}.pdf`)} className={iconBtn}><FileDown className="w-4 h-4" /></button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager meta={data.meta} onPage={setPage} loading={loading} />
      </Card>
      {edit && <EditEntri batch={id} entri={edit} toast={toast} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
      {lihat && <PdfPreview url={apiUrl(`/admin/eraport/batch/${id}/entry/${lihat.id}/preview`)} title={`Rapor ${lihat.nama}`} onClose={() => setLihat(null)} />}
      {confirm && <ConfirmDialog open title={confirm.title} message={confirm.message} confirmLabel={confirm.confirmLabel} danger={confirm.danger} onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
    </div>
  );
}

function BatchList({ onOpen, toast }) {
  const [qInput, setQInput] = useState('');
  const q = useDebounced(qInput.trim());
  const [status, setStatus] = useState('');
  const [f, setF] = useState({ course_id: readParam('course_id') || '', kelas_id: '', semester_id: '' });
  const { data: meta } = useApi('/admin/eraport/meta');
  const [page, setPage] = useState(1);
  const [buat, setBuat] = useState(false);
  useEffect(() => { setPage(1); }, [q, status, f]);
  const query = useMemo(() => ({ q, status, page, ...f }), [q, status, page, f]);
  const { data, loading, error, reload } = useApi('/admin/eraport/batch', query);
  const rows = data?.data || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {Object.entries(data?.summary || {}).map(([k, n]) => (
          <span key={k} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-100 shadow-sm text-xs"><StatusBadge value={k} label={STATUS[k] || k} /><b className="text-slate-700">{n}</b></span>
        ))}
      </div>
      <Card className="overflow-hidden">
        <div className="p-4 flex flex-wrap gap-3 border-b border-slate-100">
          <SearchInput value={qInput} onChange={setQInput} placeholder="Cari kursus atau semester…" className="flex-1 min-w-[220px]" />
          {[['course_id', 'Semua kursus', 'kursus'], ['kelas_id', 'Semua kelas', 'kelas'], ['semester_id', 'Semua periode', 'semester']].map(([k, l, o]) => (
            <select key={k} aria-label={l} value={f[k]} onChange={(e) => setF((s) => ({ ...s, [k]: e.target.value }))} className={`${inputCls} md:!w-44`}>
              <option value="">{l}</option>{(meta?.[o] || []).map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
            </select>
          ))}
          <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} md:!w-44`}>
            <option value="">Semua status</option>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <button type="button" className={btnPrimary} onClick={() => setBuat(true)}><Plus className="w-4 h-4" />Buat batch</button>
        </div>
        {!data && loading ? <Spinner /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : rows.length === 0 ? <EmptyRow /> : (
          <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50"><tr><th className={th}>Kursus</th><th className={th}>Semester</th><th className={th}>Template</th><th className={th}>Status</th><th className={th}>Dibuat</th><th className={th} /></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/60 cursor-pointer" onClick={() => onOpen(b.id)}>
                    <td className={`${td} font-semibold text-slate-800`}>{b.kursus || `#${b.course_id}`}</td>
                    <td className={td}>{b.semester || '—'}</td>
                    <td className={td}>{b.template || '—'}</td>
                    <td className={td}><StatusBadge value={b.status} label={STATUS[b.status] || b.status} /></td>
                    <td className={`${td} text-slate-500 whitespace-nowrap`}>{b.dibuat}</td>
                    <td className={`${td} text-right`}><ChevronRight className="w-4 h-4 text-slate-300 inline" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager meta={data?.meta} onPage={setPage} loading={loading} />
      </Card>
      {buat && <BuatBatch toast={toast} onClose={() => setBuat(false)} onCreated={(id) => { setBuat(false); if (id) onOpen(id); else reload(); }} />}
    </div>
  );
}

export default function ERaportAdmin() {
  const [tab, setTab] = useState(readParam('tab') === 'template' ? 'template' : 'batch');
  const [batch, setBatch] = useState(Number(readParam('batch')) || null);
  const toast = useToast();

  const push = (t, b) => {
    setTab(t);
    setBatch(b);
    const qs = t === 'template' ? '?tab=template' : b ? `?batch=${b}` : '';
    window.history.pushState(window.history.state, '', `${window.location.pathname}${qs}`);
  };
  useEffect(() => {
    const onPop = () => { setTab(readParam('tab') === 'template' ? 'template' : 'batch'); setBatch(Number(readParam('batch')) || null); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return (
    <div className="space-y-5 pb-10">
      {!batch && (
        <>
          <PageHeader icon={FileBadge} title="Kelola Rapor" subtitle="Isi, periksa, dan terbitkan rapor per kursus dan semester." />
          <div className="inline-flex p-1 rounded-xl bg-white border border-slate-100 shadow-sm" role="tablist">
            {[['batch', 'Batch rapor'], ['template', 'Template']].map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => push(k, null)} className={`px-4 py-2 rounded-lg text-sm font-semibold ${tab === k ? 'bg-[#6C63FF] text-white' : 'text-slate-500 hover:text-slate-700'}`}>{l}</button>
            ))}
          </div>
        </>
      )}
      {tab === 'template' ? <AdminResourcePage config={RESOURCE_CONFIGS['eraport-template']} />
        : batch ? <BatchDetail id={batch} toast={toast} onBack={() => push('batch', null)} />
          : <BatchList toast={toast} onOpen={(id) => push('batch', id)} />}
      <Toasts {...toast} />
    </div>
  );
}
