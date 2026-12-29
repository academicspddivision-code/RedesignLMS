import React, { useEffect, useMemo, useState } from 'react';
import { Award, Eye, Loader2, Send } from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { Badge, Card, EmptyRow, ErrorBox, Field, PageHeader, SearchInput, Spinner, btnGhost, btnPrimary, inputCls, td, th } from '../../pages/admin/ui';
import PdfModal from '../PdfModal';
import PratinjauSertifikat, { CONTOH } from './PratinjauSertifikat';
import Halaman from '../Halaman';

export const hariIni = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const tglPanjang = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

/** Fields printed on the certificate; the same for one or many students. */
export function IsianCetak({ f, set, errors, templates }) {
  return (
    <>
      <Field label="Template" error={errors.template_id} span={2}>
        <select value={f.template_id || ''} onChange={set('template_id')} className={inputCls}>
          <option value="">Desain bawaan sistem</option>
          {templates.filter((t) => t.aktif || String(t.id) === String(f.template_id)).map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}
        </select>
      </Field>
      <Field label="Judul di sertifikat" error={errors.judul} span={2} help="Kosongkan untuk memakai nama kursus / kegiatan."><input value={f.judul || ''} maxLength={255} onChange={set('judul')} className={inputCls} /></Field>
      <Field label="Tanggal terbit" required error={errors.tanggal_terbit}><input type="date" value={f.tanggal_terbit || ''} onChange={set('tanggal_terbit')} className={inputCls} /></Field>
      <Field label="Penandatangan" required error={errors.penandatangan}><input value={f.penandatangan || ''} maxLength={150} onChange={set('penandatangan')} className={inputCls} /></Field>
      <Field label="Jabatan" error={errors.jabatan_penandatangan}><input value={f.jabatan_penandatangan || ''} maxLength={150} onChange={set('jabatan_penandatangan')} className={inputCls} /></Field>
    </>
  );
}

/** Issue certificates: target, printed text, then the students with their own name / code. */
export default function TerbitkanSertifikat({ opsi, templates, onBack, onSaved, toast }) {
  const [jenis, setJenis] = useState('course_id');
  const [target, setTarget] = useState(() => new URLSearchParams(window.location.search).get('course_id') || '');
  const [f, setF] = useState({ template_id: templates.find((t) => t.aktif)?.id || '', judul: '', tanggal_terbit: hariIni(), penandatangan: opsi.terakhir.penandatangan || '', jabatan_penandatangan: opsi.terakhir.jabatan_penandatangan || '' });
  const { data: kandidat, error, loading, reload } = useApi(target ? '/admin/sertifikat/kandidat' : null, target ? { [jenis]: target } : undefined);
  const [pilih, setPilih] = useState([]);
  const [khusus, setKhusus] = useState({});
  const [q, setQ] = useState('');
  const [errors, setErrors] = useState({});
  const [tuju, setTuju] = useState(null); // opens the table page of the first row with an error
  const [busy, setBusy] = useState(false);
  const [pdf, setPdf] = useState(null);
  useEffect(() => { setPilih([]); setKhusus({}); }, [target, jenis]);
  const set = (k) => (e) => { const v = e.target.value; setF((s) => ({ ...s, [k]: v })); setErrors((x) => ({ ...x, [k]: null })); };
  const ubahKhusus = (id, k, v) => { setKhusus((s) => ({ ...s, [id]: { ...s[id], [k]: v } })); setErrors((x) => ({ ...x, [`khusus.${id}.${k}`]: null })); };

  const daftar = target && !loading ? kandidat || [] : [];
  const rows = useMemo(() => daftar.filter((s) => !q.trim() || s.nama.toLowerCase().includes(q.trim().toLowerCase())), [daftar, q]);
  const bisa = rows.filter((s) => !s.sertifikat);
  const pilihanTarget = (jenis === 'course_id' ? opsi.kursus : opsi.kegiatan).find((o) => String(o.value) === String(target));
  const tpl = templates.find((t) => String(t.id) === String(f.template_id));
  const contoh = daftar.find((s) => s.id === pilih[0]);
  const judul = f.judul.trim() || pilihanTarget?.label || CONTOH['{{kursus}}'];
  const nilai = {
    ...CONTOH, '{{nama_siswa}}': khusus[contoh?.id]?.nama || contoh?.nama || CONTOH['{{nama_siswa}}'], '{{kode_sertifikat}}': khusus[contoh?.id]?.kode || '(kode otomatis)',
    '{{kursus}}': judul, ...(jenis === 'course_id' && target ? { '{{periode}}': '(periode kursus)' } : {}), '{{tanggal}}': tglPanjang(f.tanggal_terbit), '{{sekolah}}': contoh?.sekolah || CONTOH['{{sekolah}}'], '{{penandatangan}}': f.penandatangan, '{{jabatan}}': f.jabatan_penandatangan,
  };
  const query = { ...f, judul, course_id: jenis === 'course_id' ? target : '', nama_penerima: contoh ? nilai['{{nama_siswa}}'] : '', kode_sertifikat: khusus[contoh?.id]?.kode || '' };

  const terbitkan = async () => {
    setBusy(true);
    setErrors({});
    try {
      const r = await api.post('/admin/sertifikat/terbitkan', {
        ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === '' ? null : v])), [jenis]: target, user_ids: pilih,
        khusus: Object.fromEntries(pilih.filter((id) => khusus[id]).map((id) => [id, khusus[id]])),
      });
      toast.ok(r.message);
      onSaved();
    } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]])));
      setTuju({ index: rows.findIndex((s) => Object.keys(err.errors || {}).some((k) => k.startsWith(`khusus.${s.id}.`))) });
      toast.err(err);
    } finally { setBusy(false); }
  };
  const lengkap = target && f.tanggal_terbit && f.penandatangan.trim();

  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={Award} title="Terbitkan Sertifikat" subtitle="Sertifikat yang terbit langsung muncul di akun siswa." onBack={onBack} backLabel="Kembali ke daftar sertifikat">
        <button type="button" className={btnGhost} disabled={!f.tanggal_terbit || !f.penandatangan.trim()} onClick={() => setPdf(query)}><Eye className="w-4 h-4" />Lihat PDF contoh</button>
        <button type="button" className={btnPrimary} disabled={busy || !lengkap || !pilih.length} onClick={terbitkan}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}Terbitkan {pilih.length || ''}</button>
      </PageHeader>
      <div className="grid xl:grid-cols-2 gap-5 items-start">
        <Card className="p-5 grid sm:grid-cols-2 gap-4">
          <Field label="Untuk"><select value={jenis} onChange={(e) => { setJenis(e.target.value); setTarget(''); }} className={inputCls}><option value="course_id">Kursus</option><option value="activities_id">Kegiatan</option></select></Field>
          <Field label={jenis === 'course_id' ? 'Kursus' : 'Kegiatan'} required error={errors.course_id || errors.activities_id}>
            <select value={target} onChange={(e) => setTarget(e.target.value)} className={inputCls}><option value="">— Pilih —</option>{(jenis === 'course_id' ? opsi.kursus : opsi.kegiatan).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          </Field>
          <IsianCetak f={f} set={set} errors={errors} templates={templates} />
        </Card>
        <div>
          {tpl ? <PratinjauSertifikat template={tpl} nilai={nilai} /> : <Card className="p-8 text-center text-sm text-slate-500">Desain bawaan sistem. Klik "Lihat PDF contoh" untuk melihat hasilnya.</Card>}
        </div>
      </div>
      {target && (
        <Card className="overflow-hidden">
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100">
            <h2 className="font-bold text-slate-800">Penerima ({pilih.length} dipilih)</h2>
            <SearchInput value={q} onChange={setQ} placeholder="Cari siswa…" className="sm:w-64" />
          </div>
          {error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : loading ? <Spinner /> : rows.length === 0 ? <EmptyRow text={q ? 'Tidak ada siswa yang cocok.' : 'Belum ada peserta di kursus/kegiatan ini.'} /> : (
            <Halaman rows={rows} awal={`${jenis}|${target}|${q}`} tuju={tuju}>{(tampil) => (
              <div className="overflow-x-auto max-h-[60vh]">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50 sticky top-0 z-10"><tr>
                    <th className={th}><input type="checkbox" aria-label="Pilih semua" className="accent-[#6C63FF]" disabled={!bisa.length} checked={bisa.length > 0 && bisa.every((s) => pilih.includes(s.id))} onChange={(e) => setPilih(e.target.checked ? [...new Set([...pilih, ...bisa.map((s) => s.id)])] : pilih.filter((id) => !bisa.some((s) => s.id === id)))} /></th>
                    <th className={th}>Siswa</th><th className={th}>Kelayakan</th><th className={th}>Nama tercetak</th><th className={th}>Kode</th>
                  </tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {tampil.map((s) => {
                      const on = pilih.includes(s.id);
                      return (
                        <tr key={s.id} className={on ? 'bg-[#6C63FF]/5' : ''}>
                          <td className={td}><input type="checkbox" aria-label={`Pilih ${s.nama}`} className="accent-[#6C63FF]" disabled={Boolean(s.sertifikat)} checked={on} onChange={(e) => setPilih(e.target.checked ? [...pilih, s.id] : pilih.filter((x) => x !== s.id))} /></td>
                          <td className={td}><p className="font-semibold text-slate-800">{s.nama}</p><p className="text-xs text-slate-500">{s.sekolah || 'Tanpa sekolah'}</p></td>
                          <td className={td}>{s.sertifikat ? <Badge tone="blue">Sudah punya</Badge> : s.kelayakan ? <span title={s.kelayakan.catatan?.join('; ')}><Badge tone={s.kelayakan.layak ? 'green' : 'amber'}>{s.kelayakan.layak ? 'Layak' : 'Belum layak'}</Badge></span> : '—'}</td>
                          {s.sertifikat ? <td colSpan={2} className={`${td} font-mono text-xs`}>{s.sertifikat}</td> : [['nama', s.nama, 255], ['kode', 'Otomatis', 100]].map(([k, ph, max]) => (
                            <td key={k} className={td}>
                              <input aria-label={`${k === 'nama' ? 'Nama tercetak' : 'Kode sertifikat'} ${s.nama}`} disabled={!on} value={khusus[s.id]?.[k] || ''} maxLength={max} placeholder={ph} onChange={(e) => ubahKhusus(s.id, k, e.target.value)} className={`${inputCls} !py-1.5 min-w-[170px]`} />
                              {errors[`khusus.${s.id}.${k}`] && <p className="text-xs text-red-600 mt-1">{errors[`khusus.${s.id}.${k}`]}</p>}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}</Halaman>
          )}
        </Card>
      )}
      {pdf && <PdfModal url="/admin/sertifikat/contoh" query={pdf} title="Contoh sertifikat" fileName="contoh-sertifikat.pdf" onClose={() => setPdf(null)} />}
    </div>
  );
}
