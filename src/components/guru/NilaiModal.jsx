import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Edit3, Eye, Save } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { simpanNilai } from '../../lib/guruApi';
import ApiState from '../ApiState';
import { Btn, Field, ModalShell, useSekali } from './ui';
import Halaman from '../Halaman';
import JawabanMurid from './JawabanMurid';

const predikat = (n) => (n === '' ? '-' : n >= 85 ? 'A (Sangat Baik)' : n >= 70 ? 'B (Baik)' : n >= 60 ? 'C (Cukup)' : 'D (Perlu Bimbingan)');
const KOMENTAR_CEPAT = ['Sangat baik, pertahankan!', 'Bagus, tingkatkan lagi.', 'Perlu perbaikan pada beberapa bagian.', 'Kurang lengkap, silakan revisi.'];
const KOSONG = { nilai: '', feedback: '' };
const FILTER = [['semua', 'Semua'], ['belum', 'Perlu dinilai'], ['sudah', 'Sudah dinilai'], ['tanpa', 'Belum mengumpulkan']];
const keadaan = (s) => (!s.submissionId ? 'tanpa' : s.nilai === null ? 'belum' : 'sudah');
const BADGE = { belum: ['Perlu Dinilai', 'bg-orange-50 text-orange-700'], sudah: ['Sudah Dinilai', 'bg-emerald-50 text-emerald-700'], tanpa: ['Belum Mengumpulkan', 'bg-slate-100 text-slate-600'] };

/**
 * Grade one assignment. Two steps in one window: the list of students, then the answer of one
 * student with the grade and the comment. siswaAwal: user id whose answer opens right away.
 */
export default function NilaiModal({ tugas, siswaAwal = null, onClose, onChanged, notify }) {
  const { data, loading, error, reload } = useApi(`/assignments/${tugas.id}/submissions`);
  const [dipilih, setDipilih] = useState(null);
  const [form, setForm] = useState(KOSONG);
  const [awal, setAwal] = useState(KOSONG);
  const [salah, setSalah] = useState(null);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('semua');
  const atas = useRef(null);
  const sekali = useSekali();
  const dirty = Boolean(dipilih) && (form.nilai !== awal.nilai || form.feedback !== awal.feedback);

  const pilih = (s) => {
    const isi = s ? { nilai: s.nilai === null ? '' : String(s.nilai), feedback: s.feedback || '' } : KOSONG;
    setDipilih(s);
    setForm(isi);
    setAwal(isi);
    setSalah(null);
  };

  // Answers that wait for a grade come first; the API sends the names in order
  const siswa = useMemo(() => {
    const urut = { belum: 0, sudah: 1, tanpa: 2 };
    return [...(data?.siswa || [])].sort((a, b) => urut[keadaan(a)] - urut[keadaan(b)]);
  }, [data]);
  const jumlah = useMemo(() => siswa.reduce((n, s) => ({ ...n, [keadaan(s)]: n[keadaan(s)] + 1 }), { belum: 0, sudah: 0, tanpa: 0, semua: siswa.length }), [siswa]);
  const rows = filter === 'semua' ? siswa : siswa.filter((s) => keadaan(s) === filter);

  const sudahBuka = useRef(false);
  useEffect(() => {
    if (!data || sudahBuka.current) return;
    sudahBuka.current = true;
    const s = siswaAwal && data.siswa.find((x) => x.id === siswaAwal && x.submissionId);
    if (s) pilih(s);
  }, [data, siswaAwal]);

  // The window scrolls, not the page: start every step at its top
  useEffect(() => { atas.current?.scrollIntoView({ block: 'start' }); }, [dipilih?.id]);

  const simpan = async () => {
    const n = Number(form.nilai);
    if (form.nilai === '' || !Number.isInteger(n) || n < 0 || n > 100) {
      setSalah('Isi nilai 0 sampai 100 (angka bulat).');
      return;
    }
    setSaving(true);
    try {
      await simpanNilai(dipilih.submissionId, n, form.feedback.trim());
      notify('success', `Nilai dan komentar untuk ${dipilih.nama} disimpan.`);
      onChanged?.();
      await reload();
      if (siswaAwal) onClose();
      else pilih(null);
    } catch (err) {
      setSalah(err.message);
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={dipilih ? `Nilai ${dipilih.nama}` : 'Beri Nilai Tugas'} subtitle={tugas.judul} icon={Edit3} onClose={onClose} busy={saving} dirty={dirty} size={dipilih ? 'max-w-5xl' : undefined}
      footer={dipilih && <Btn type="submit" form="form-nilai" icon={Save} loading={saving}>Simpan Nilai & Komentar</Btn>}
    >
      <span ref={atas} className="block" />
      {!data ? <ApiState loading={loading} error={error} reload={reload} /> : dipilih ? (
        <div className="space-y-5">
          {!siswaAwal && <Btn variant="ghost" icon={ArrowLeft} className="!text-xs !px-2 !py-1" disabled={saving} onClick={() => pilih(null)}>{dirty ? 'Batalkan isian, kembali ke daftar' : 'Kembali ke daftar murid'}</Btn>}
          {/* Side by side on wide screens: the comment box stays in view next to a long answer. */}
          <div className="grid gap-5 items-start lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <JawabanMurid key={dipilih.submissionId} jawaban={dipilih.jawaban} />
          <form id="form-nilai" onSubmit={(e) => { e.preventDefault(); sekali(simpan); }} noValidate className="space-y-4 min-w-0 lg:sticky lg:top-0">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Nilai (0-100)" required error={salah}>
                {(p) => <input {...p} type="number" inputMode="numeric" min={0} max={100} disabled={saving} value={form.nilai} onChange={(e) => { const v = e.target.value; setForm((f) => ({ ...f, nilai: v })); setSalah(null); }} />}
              </Field>
              <div>
                <p className="text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">Predikat</p>
                <p className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800">{predikat(form.nilai)}</p>
              </div>
            </div>
            <Field label="Komentar untuk Murid" hint="Murid melihat komentar ini bersama nilainya.">
              {(p) => <textarea {...p} rows={4} maxLength={2000} disabled={saving} value={form.feedback} onChange={(e) => { const v = e.target.value; setForm((f) => ({ ...f, feedback: v })); }} placeholder="Tulis masukan untuk murid…" />}
            </Field>
            <div className="flex flex-wrap gap-2">
              {KOMENTAR_CEPAT.map((t) => (
                <button key={t} type="button" disabled={saving} onClick={() => setForm((f) => ({ ...f, feedback: f.feedback.trim() ? `${f.feedback.trim()} ${t}` : t }))}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-[#6C63FF]/10 hover:text-[#6C63FF] text-xs font-semibold text-slate-600 transition-colors">{t}</button>
              ))}
            </div>
          </form>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-[#6C63FF]/5 border border-[#6C63FF]/20 rounded-2xl p-4">
            <p className="font-bold text-slate-800 break-words">{data.tugas.judul}</p>
            <p className="text-xs text-slate-600 mt-1">{jumlah.belum + jumlah.sudah}/{jumlah.semua} murid sudah mengumpulkan</p>
          </div>
          <div role="group" aria-label="Saring murid" className="flex flex-wrap gap-2">
            {FILTER.map(([k, l]) => (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${filter === k ? 'bg-[#6C63FF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{l} ({jumlah[k]})</button>
            ))}
          </div>
          <Halaman rows={rows} awal={filter}>{(tampil) => (
            <ul className="space-y-2">
              {rows.length === 0 && <li className="text-center text-sm text-slate-500 py-8">{siswa.length ? 'Tidak ada murid di pilihan ini.' : 'Belum ada murid di kelas ini.'}</li>}
              {tampil.map((s) => {
                const k = keadaan(s);
                return (
                  <li key={s.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">{s.nama.charAt(0)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 text-sm truncate">{s.nama}</p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${BADGE[k][1]}`}>{BADGE[k][0]}</span>
                      {s.keluar && <span className="ml-1.5 text-[10px] text-slate-500">Sudah keluar dari kelas</span>}
                      {s.feedback && <p className="text-xs text-slate-500 mt-1 truncate">Komentar: {s.feedback}</p>}
                    </div>
                    {s.nilai !== null && <p className="text-lg font-bold text-emerald-600">{s.nilai}</p>}
                    {s.submissionId && (
                      <Btn icon={k === 'sudah' ? Edit3 : Eye} variant={k === 'sudah' ? 'secondary' : 'primary'} className="!text-xs !px-3 !py-1.5 flex-shrink-0" aria-label={`Lihat jawaban dan nilai ${s.nama}`} onClick={() => pilih(s)}>
                        {k === 'sudah' ? 'Lihat / Ubah' : 'Lihat & Nilai'}
                      </Btn>
                    )}
                  </li>
                );
              })}
            </ul>
          )}</Halaman>
        </div>
      )}
    </ModalShell>
  );
}
