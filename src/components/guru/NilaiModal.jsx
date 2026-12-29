import React, { useState } from 'react';
import { Edit3, ExternalLink, Save } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { simpanNilai } from '../../lib/guruApi';
import ApiState from '../ApiState';
import { Btn, Field, ModalShell, useSekali } from './ui';
import Halaman from '../Halaman';

const predikat = (n) => (n === '' ? '-' : n >= 85 ? 'A (Sangat Baik)' : n >= 70 ? 'B (Baik)' : n >= 60 ? 'C (Cukup)' : 'D (Perlu Bimbingan)');

/** Grade the submissions of one assignment. Without a submission there is nothing to grade. */
export default function NilaiModal({ tugas, onClose, onChanged, notify }) {
  const { data, loading, error, reload } = useApi(`/assignments/${tugas.id}/submissions`);
  const [dipilih, setDipilih] = useState(null);
  const [form, setForm] = useState({ nilai: '', feedback: '' });
  const [awal, setAwal] = useState(form);
  const [salah, setSalah] = useState(null);
  const [saving, setSaving] = useState(false);
  const sekali = useSekali();
  const dirty = Boolean(dipilih) && (form.nilai !== awal.nilai || form.feedback !== awal.feedback);

  const pilih = (s) => {
    const isi = { nilai: s.nilai === null ? '' : String(s.nilai), feedback: s.feedback || '' };
    setDipilih(s);
    setForm(isi);
    setAwal(isi);
    setSalah(null);
  };

  const simpan = async () => {
    const n = Number(form.nilai);
    if (form.nilai === '' || Number.isNaN(n) || n < 0 || n > 100) {
      setSalah('Isi nilai 0 sampai 100.');
      return;
    }
    setSaving(true);
    try {
      await simpanNilai(dipilih.submissionId, n, form.feedback.trim());
      notify('success', `Nilai ${dipilih.nama} disimpan.`);
      setDipilih(null);
      await reload();
      onChanged?.();
    } catch (err) {
      setSalah(err.message);
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const siswa = data?.siswa || [];
  return (
    <ModalShell
      title="Beri Nilai Tugas" subtitle={tugas.judul} icon={Edit3} onClose={onClose} busy={saving} dirty={dirty}
      footer={dipilih && <Btn type="submit" form="form-nilai" icon={Save} loading={saving}>Simpan Nilai</Btn>}
    >
      {!data ? <ApiState loading={loading} error={error} reload={reload} /> : (
        <div className="space-y-5">
          <div className="bg-[#6C63FF]/5 border border-[#6C63FF]/20 rounded-2xl p-4">
            <p className="font-bold text-slate-800 break-words">{data.tugas.judul}</p>
            <p className="text-xs text-slate-600 mt-1">{siswa.filter((s) => s.submissionId).length}/{siswa.length} siswa sudah mengumpulkan</p>
          </div>

          {dipilih && (
            <form id="form-nilai" onSubmit={(e) => { e.preventDefault(); sekali(simpan); }} noValidate className="bg-slate-50 rounded-2xl p-5 space-y-4">
              <p className="text-sm font-bold text-slate-800">Nilai untuk {dipilih.nama}</p>
              <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#6C63FF]">
                {dipilih.file && <a href={dipilih.file} target="_blank" rel="noopener noreferrer" className="hover:underline inline-flex items-center gap-1"><ExternalLink className="w-3 h-3" /> Buka file jawaban</a>}
                {/^https?:\/\//i.test(dipilih.link || '') && <a href={dipilih.link} target="_blank" rel="noopener noreferrer" className="hover:underline inline-flex items-center gap-1"><ExternalLink className="w-3 h-3" /> Buka tautan jawaban</a>}
              </div>
              {dipilih.catatan && <p className="text-xs text-slate-600 whitespace-pre-line break-words">Catatan siswa: {dipilih.catatan}</p>}
              <div className="grid grid-cols-2 gap-4">
                <Field label="Nilai (0-100)" required error={salah}>
                  {(p) => <input {...p} type="number" min={0} max={100} autoFocus disabled={saving} value={form.nilai} onChange={(e) => { setForm((f) => ({ ...f, nilai: e.target.value })); setSalah(null); }} />}
                </Field>
                <div>
                  <p className="text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">Predikat</p>
                  <p className="px-4 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800">{predikat(form.nilai)}</p>
                </div>
              </div>
              <Field label="Catatan untuk Siswa (opsional)">
                {(p) => <textarea {...p} rows={3} disabled={saving} value={form.feedback} onChange={(e) => setForm((f) => ({ ...f, feedback: e.target.value }))} placeholder="Tulis masukan untuk siswa…" />}
              </Field>
            </form>
          )}

          <Halaman rows={siswa}>{(tampil) => (
            <ul className="space-y-2">
              {siswa.length === 0 && <li className="text-center text-sm text-slate-500 py-8">Belum ada siswa di kelas ini.</li>}
              {tampil.map((s) => (
                <li key={s.id} className={`flex items-center gap-3 p-3 rounded-xl border ${dipilih?.id === s.id ? 'border-[#6C63FF] bg-indigo-50/40' : 'border-slate-100'}`}>
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">{s.nama.charAt(0)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 text-sm truncate">{s.nama}</p>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${!s.submissionId ? 'bg-slate-100 text-slate-600' : s.nilai !== null ? 'bg-emerald-50 text-emerald-700' : 'bg-orange-50 text-orange-700'}`}>
                      {!s.submissionId ? 'Belum Mengumpulkan' : s.nilai !== null ? 'Sudah Dinilai' : 'Belum Dinilai'}
                    </span>
                  </div>
                  {s.nilai !== null && <p className="text-lg font-bold text-emerald-600">{s.nilai}</p>}
                  {s.submissionId && (
                    <Btn icon={Edit3} variant={s.nilai !== null ? 'secondary' : 'primary'} className="!text-xs !px-3 !py-1.5" disabled={saving || (dirty && dipilih.id !== s.id)} onClick={() => pilih(s)}>
                      {s.nilai !== null ? 'Ubah' : 'Nilai'}
                    </Btn>
                  )}
                </li>
              ))}
            </ul>
          )}</Halaman>
        </div>
      )}
    </ModalShell>
  );
}
