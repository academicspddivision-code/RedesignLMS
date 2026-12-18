import React, { useEffect, useMemo, useState } from 'react';
import {
  FileBadge, Plus, ArrowLeft, ShieldCheck, Send, RotateCcw, FileArchive, FileDown, Loader2, ChevronRight,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import AdminResourcePage from './AdminResourcePage';
import { RESOURCE_CONFIGS } from './resources';
import {
  PageHeader, Card, Spinner, ErrorBox, Pager, EmptyRow, SearchInput, useDebounced, Field, Modal, ConfirmDialog,
  inputCls, btnPrimary, btnGhost, th, td, Badge, StatusBadge, Stat, Note, useToast, Toasts, downloadFile,
} from './ui';

/*
 * Admin: E-Raport. Batches (create -> validate/sync -> publish -> reopen, ZIP/PDF downloads)
 * through the classic EraportBatchController, and template settings (resource "eraport-template").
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

function BatchDetail({ id, onBack, toast }) {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi(`/admin/eraport/batch/${id}`, { page });
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const aksi = (a) => async () => {
    try {
      const r = await api.post(`/admin/eraport/batch/${id}/${a}`);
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
        {!terbit && <button type="button" className={btnGhost} onClick={() => setConfirm({ title: 'Validasi & sinkronkan?', message: 'Data nilai, absensi, dan catatan mentor akan disalin ulang ke entri e-raport batch ini.', run: aksi('validasi') })}><ShieldCheck className="w-4 h-4" />Validasi</button>}
        {!terbit && <button type="button" className={btnPrimary} onClick={() => setConfirm({ title: 'Terbitkan e-raport?', message: 'Entri dikunci dan PDF rapor dibuat untuk setiap peserta. Pastikan nilai & absensi sudah lengkap.', run: aksi('publish') })}><Send className="w-4 h-4" />Terbitkan</button>}
        {terbit && <button type="button" className={btnGhost} onClick={() => setConfirm({ title: 'Buka kembali batch?', message: 'Rapor yang sudah terbit akan ditarik dan entri dibuka lagi untuk revisi.', danger: true, run: aksi('reopen') })}><RotateCcw className="w-4 h-4" />Buka kembali</button>}
        {data.zipUrl && <button type="button" className={btnPrimary} disabled={busy} onClick={() => unduh(data.zipUrl, `eraport-batch-${b.id}.zip`)}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileArchive className="w-4 h-4" />}Unduh ZIP</button>}
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Stat label="Status" value={STATUS[b.status] || b.status} tone={terbit ? 'green' : 'amber'} />
        <Stat label="Peserta" value={r.peserta} />
        <Stat label="Pertemuan" value={r.pertemuan} tone="blue" />
        <Stat label="Nilai belum lengkap" value={r.nilaiKosong} tone={r.nilaiKosong ? 'red' : 'green'} />
        <Stat label="Absensi belum lengkap" value={r.absensiKosong} tone={r.absensiKosong ? 'red' : 'green'} />
      </div>
      {!terbit && (r.nilaiKosong > 0 || r.absensiKosong > 0) && (
        <Note tone="amber">Batch belum bisa diterbitkan selama masih ada nilai atau absensi yang kosong.{r.nilaiKosongNama.length > 0 && <> Nilai kosong: {r.nilaiKosongNama.slice(0, 10).join(', ')}{r.nilaiKosongNama.length > 10 ? ', …' : ''}.</>}</Note>
      )}

      <Card className="overflow-hidden">
        <h3 className="font-bold text-slate-800 p-5 pb-3">Entri peserta</h3>
        {data.entri.length === 0 ? <EmptyRow text="Belum ada entri. Jalankan Validasi untuk menyalin data peserta." /> : (
          <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50"><tr>
                <th className={th}>Peserta</th><th className={`${th} text-right`}>Nilai project</th><th className={th}>Logika</th><th className={th}>Kreativitas</th>
                <th className={`${th} text-right`}>H / S / I / A</th><th className={th}>Status</th><th className={th} />
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.entri.map((e) => (
                  <tr key={e.id}>
                    <td className={td}><p className="font-semibold text-slate-800">{e.nama}</p>{e.mentor && <p className="text-xs text-slate-400">Mentor: {e.mentor}</p>}</td>
                    <td className={`${td} text-right tabular-nums`}>{e.nilaiProject ?? '—'}</td>
                    <td className={td}>{e.logika || '—'}</td>
                    <td className={td}>{e.kreativitas || '—'}</td>
                    <td className={`${td} text-right tabular-nums whitespace-nowrap`}>{e.hadir} / {e.sakit} / {e.izin} / {e.alpha}</td>
                    <td className={td}>{e.terkunci ? <Badge tone="green">Terkunci</Badge> : <Badge tone="slate">Terbuka</Badge>}</td>
                    <td className={`${td} text-right`}>{e.pdfUrl && <button type="button" disabled={busy} onClick={() => unduh(e.pdfUrl, `eraport-${e.nama}.pdf`)} className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C63FF] hover:underline"><FileDown className="w-4 h-4" />PDF</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager meta={data.meta} onPage={setPage} loading={loading} />
      </Card>
      {confirm && <ConfirmDialog open title={confirm.title} message={confirm.message} danger={confirm.danger} onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
    </div>
  );
}

function BatchList({ onOpen, toast }) {
  const [qInput, setQInput] = useState('');
  const q = useDebounced(qInput.trim());
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [buat, setBuat] = useState(false);
  useEffect(() => { setPage(1); }, [q, status]);
  const query = useMemo(() => ({ q, status, page }), [q, status, page]);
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
        <div className="p-4 flex flex-col md:flex-row gap-3 border-b border-slate-100">
          <SearchInput value={qInput} onChange={setQInput} placeholder="Cari kursus atau semester…" className="flex-1" />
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
          <PageHeader icon={FileBadge} title="E-Raport" subtitle="Kelola batch rapor per kursus & semester, dan pengaturan template." />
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
