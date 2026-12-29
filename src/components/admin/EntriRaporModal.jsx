import React, { useRef, useState } from 'react';
import { Download, Loader2, RotateCcw, Trash2, Upload } from 'lucide-react';
import { api, apiDownload, apiUpload } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { ErrorBox, Field, Modal, Note, Spinner, btnGhost, btnPrimary, inputCls } from '../../pages/admin/ui';

const SKOR = [['avg_project_score', 'Nilai project'], ['logic_score', 'Nilai logika'], ['creativity_score', 'Nilai kreativitas']];
const PREDIKAT = [['logic_predicate', 'Predikat logika'], ['creativity_predicate', 'Predikat kreativitas']];
const ABSEN = [['hadir_count', 'Hadir'], ['sakit_count', 'Sakit'], ['izin_count', 'Izin'], ['alpha_count', 'Alfa']];

function Isi({ url, d, baris, onClose, onSaved, toast }) {
  const [f, setF] = useState(() => Object.fromEntries([...SKOR, ...PREDIKAT, ...ABSEN, ['platform'], ['category'], ['mentor_note']].map(([k]) => [k, d[k] ?? ''])));
  const [awal] = useState(f);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null);
  const [lampiran, setLampiran] = useState(baris.lampiran);
  const fileRef = useRef(null);
  const set = (k) => (e) => { const v = e.target.value; setF((s) => ({ ...s, [k]: v, ...(k === 'logic_score' ? { logic_predicate: '' } : k === 'creativity_score' ? { creativity_predicate: '' } : {}) })); setErrors((x) => ({ ...x, [k]: null })); };
  const jalan = async (nama, fn) => {
    setBusy(nama);
    setErrors({});
    try { await fn(); } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]])));
      toast.err(err);
    } finally { setBusy(null); }
  };
  const selesai = (r) => { toast.ok(r.message); onSaved(); onClose(); };
  // Only what changed is sent: untouched automatic scores stay automatic
  const simpan = (e) => { e.preventDefault(); jalan('simpan', async () => selesai(await api.put(url, Object.fromEntries(Object.entries(f).filter(([k, v]) => v !== awal[k]).map(([k, v]) => [k, v === '' ? (k.endsWith('_count') ? 0 : null) : v]))))); };
  const unggah = (file) => jalan('lampiran', async () => {
    const body = new FormData();
    body.append('file', file);
    const r = await apiUpload(`${url}/lampiran`, body);
    setLampiran(r.lampiran);
    toast.ok(r.message);
    onSaved();
  });
  const berubah = Object.keys(f).some((k) => f[k] !== awal[k]);

  return (
    <Modal open title="Isi Rapor" subtitle={[d.nama, baris.nis && `NIS ${baris.nis}`, baris.sekolah, baris.kelas].filter(Boolean).join(' · ')} onClose={onClose} busy={busy !== null} footer={(
      <>
        {d.manual && <button type="button" className={`${btnGhost} mr-auto`} disabled={busy !== null} onClick={() => jalan('otomatis', async () => selesai(await api.post(`${url}/otomatis`)))}>{busy === 'otomatis' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}Pakai rekap otomatis</button>}
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy !== null}>Batal</button>
        <button type="submit" form="rapor-form" className={btnPrimary} disabled={busy !== null || !berubah}>{busy === 'simpan' && <Loader2 className="w-4 h-4 animate-spin" />}Simpan</button>
      </>
    )}>
      <form id="rapor-form" onSubmit={simpan} noValidate className="space-y-5">
        <Note>{d.manual ? 'Nilai rapor ini diisi manual dan tidak ditimpa saat validasi.' : 'Nilai mengikuti rekap otomatis. Jika diubah, rapor ini menjadi manual.'}</Note>
        <div className="grid sm:grid-cols-3 gap-4">{SKOR.map(([k, l]) => <Field key={k} label={l} error={errors[k]}><input type="number" min="0" max="100" step="0.01" value={f[k]} onChange={set(k)} className={inputCls} /></Field>)}</div>
        <div className="grid sm:grid-cols-2 gap-4">{PREDIKAT.map(([k, l]) => <Field key={k} label={l} error={errors[k]} help="Kosong = mengikuti nilai."><input maxLength={30} value={f[k]} onChange={set(k)} className={inputCls} /></Field>)}</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">{ABSEN.map(([k, l]) => <Field key={k} label={l} error={errors[k]}><input type="number" min="0" step="1" value={f[k]} onChange={set(k)} className={inputCls} /></Field>)}</div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Platform" error={errors.platform}><input maxLength={80} value={f.platform} onChange={set('platform')} className={inputCls} /></Field>
          <Field label="Kategori" error={errors.category}><input maxLength={120} value={f.category} onChange={set('category')} className={inputCls} /></Field>
        </div>
        <Field label="Catatan akhir" error={errors.mentor_note}><textarea rows={4} maxLength={5000} value={f.mentor_note} onChange={set('mentor_note')} className={inputCls} /></Field>
        <div>
          <p className="text-xs font-semibold text-slate-600 mb-1.5">Lampiran PDF</p>
          <div className="flex flex-wrap items-center gap-2">
            {lampiran ? (
              <>
                <span className="text-sm text-slate-700 break-all">{lampiran}</span>
                <button type="button" className={`${btnGhost} !px-3 !py-1.5 !text-xs`} disabled={busy !== null} onClick={() => jalan('unduh', () => apiDownload(`${url}/lampiran`, undefined, 'lampiran-rapor.pdf'))}><Download className="w-3.5 h-3.5" />Unduh</button>
                <button type="button" className={`${btnGhost} !px-3 !py-1.5 !text-xs`} disabled={busy !== null} onClick={() => jalan('hapus', async () => { const r = await api.delete(`${url}/lampiran`); setLampiran(null); toast.ok(r.message); onSaved(); })}><Trash2 className="w-3.5 h-3.5" />Hapus</button>
              </>
            ) : <span className="text-sm text-slate-400">Belum ada.</span>}
            <button type="button" className={`${btnGhost} !px-3 !py-1.5 !text-xs`} disabled={busy !== null} onClick={() => fileRef.current.click()}>{busy === 'lampiran' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}{lampiran ? 'Ganti PDF' : 'Unggah PDF'}</button>
            <input ref={fileRef} type="file" hidden accept="application/pdf,.pdf" onChange={(e) => { const x = e.target.files[0]; e.target.value = ''; if (x) unggah(x); }} />
          </div>
          <p className="text-xs text-slate-400 mt-1">Siswa bisa mengunduhnya setelah rapor terbit. Nilai di dalam PDF tidak dibaca otomatis.</p>
        </div>
      </form>
    </Modal>
  );
}

/** Manual input of one student's rapor. baris = row of the batch table. */
export default function EntriRaporModal({ batchId, baris, ...rest }) {
  const url = `/admin/eraport/batch/${batchId}/entry/${baris.id}`;
  const { data, error, reload } = useApi(url);
  if (!data) return <Modal open title="Isi Rapor" subtitle={baris.nama} onClose={rest.onClose}>{error ? <ErrorBox error={error} onRetry={reload} /> : <Spinner />}</Modal>;
  return <Isi url={url} d={data} baris={baris} {...rest} />;
}
