import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Loader2, Upload } from 'lucide-react';
import { apiDownload, apiUpload } from '../../lib/api';
import { Badge, Modal, Note, btnGhost, btnPrimary, td, th } from '../../pages/admin/ui';
import Halaman from '../Halaman';

const LABEL = { avg_project_score: 'Project', logic_score: 'Logika', creativity_score: 'Kreativitas', hadir_count: 'Hadir', sakit_count: 'Sakit', izin_count: 'Izin', alpha_count: 'Alfa', mentor_note: 'Catatan' };

/** Import rapor of a batch: download the prefilled template, check the file, then save. */
export default function ImporRaporModal({ batch, onClose, onSaved, toast }) {
  const [file, setFile] = useState(null);
  const [hasil, setHasil] = useState(null);
  const [lewati, setLewati] = useState(false);
  const [busy, setBusy] = useState(null);
  const [galat, setGalat] = useState(null);
  const urut = useMemo(() => [...(hasil?.baris || [])].sort((a, b) => (b.error.length > 0) - (a.error.length > 0) || a.no - b.no), [hasil]); // problems first
  const ref = useRef(null);
  const url = `/admin/eraport/batch/${batch.id}/impor`;

  const kirim = async (f, simpan) => {
    setBusy(simpan ? 'simpan' : 'cek');
    setGalat(null);
    const body = new FormData();
    body.append('file', f);
    body.append('simpan', simpan ? '1' : '0');
    body.append('lewati', lewati ? '1' : '0');
    try {
      const r = await apiUpload(url, body);
      if (simpan) { toast.ok(r.message); onSaved(); onClose(); } else setHasil(r);
    } catch (err) {
      setGalat(err.message);
      if (err.data?.baris) setHasil(err.data);
    } finally { setBusy(null); }
  };
  const pilih = (f) => { if (!f) return; setFile(f); setHasil(null); setLewati(false); kirim(f, false); };
  const unduh = async () => { setBusy('contoh'); try { await apiDownload(`${url}/contoh`, undefined, 'impor-rapor.csv'); } catch (err) { toast.err(err); } finally { setBusy(null); } };

  return (
    <Modal open size="lg" title="Impor Rapor" subtitle={`${batch.kursus} · ${batch.semester}`} onClose={onClose} busy={busy !== null} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy !== null}>Batal</button>
        <button type="button" className={btnPrimary} disabled={busy !== null || !hasil?.siap || (hasil.salah > 0 && !lewati)} onClick={() => kirim(file, true)}>{busy === 'simpan' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}Simpan {hasil?.siap || ''} rapor</button>
      </>
    )}>
      <div className="space-y-4">
        <Note>Data dicocokkan dengan Data Pengguna dan Data Sekolah: ID/NIS, nama, sekolah, NPSN, jenjang, kelas, dan semester. Sel yang kosong tidak mengubah nilai lama. Rapor PDF dilampirkan lewat tombol Isi rapor di baris siswa.</Note>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnGhost} disabled={busy !== null} onClick={unduh}>{busy === 'contoh' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}Unduh template berisi peserta</button>
          <button type="button" className={btnGhost} disabled={busy !== null} onClick={() => ref.current.click()}><Upload className="w-4 h-4" />{file ? 'Ganti file' : 'Pilih file CSV / Excel'}</button>
          <input ref={ref} type="file" hidden accept=".csv,.txt,.xlsx,.xls" onChange={(e) => { pilih(e.target.files[0]); e.target.value = ''; }} />
        </div>
        {file && <p className="flex items-center gap-2 text-sm text-slate-700"><FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" /><span className="break-all">{file.name}</span>{busy === 'cek' && <span className="inline-flex items-center gap-1 text-slate-500"><Loader2 className="w-3.5 h-3.5 animate-spin" />Memeriksa…</span>}</p>}
        {galat && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl p-3">{galat}</p>}
        {hasil && (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge tone="green">{hasil.siap} siap</Badge>{hasil.salah > 0 && <Badge tone="red">{hasil.salah} bermasalah</Badge>}
              {hasil.salah > 0 && hasil.siap > 0 && <label className="flex items-center gap-2 text-slate-700"><input type="checkbox" className="accent-[#6C63FF]" checked={lewati} onChange={(e) => setLewati(e.target.checked)} />Lewati baris bermasalah</label>}
            </div>
            <Halaman rows={urut} awal={hasil}>{(tampil) => (
              <div className="overflow-auto border border-slate-100 rounded-xl">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50 sticky top-0"><tr><th className={th}>Baris</th><th className={th}>Siswa</th><th className={th}>Isi</th><th className={th}>Hasil</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {tampil.map((r) => (
                      <tr key={r.no}>
                        <td className={td}>{r.no}</td><td className={`${td} font-semibold`}>{r.nama || '—'}</td>
                        <td className={`${td} text-xs text-slate-500 max-w-[260px]`}>{Object.entries(r.data).filter(([k]) => LABEL[k]).map(([k, v]) => `${LABEL[k]}: ${String(v).slice(0, 60)}`).join(' · ') || '—'}</td>
                        <td className={`${td} text-xs`}>{r.error.length ? <ul className="text-red-700 space-y-0.5">{r.error.map((e) => <li key={e}>{e}</li>)}</ul> : <span className="text-emerald-700">{r.info.join(' ') || 'Siap'}</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}</Halaman>
          </>
        )}
      </div>
    </Modal>
  );
}
