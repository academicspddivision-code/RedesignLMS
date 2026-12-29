import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Loader2, CheckCircle2, GraduationCap, Presentation, School, Clock,
} from 'lucide-react';
import AuthLayout, { Notice, PasswordInput, buttonCls, inputCls, labelCls, linkCls, subtitleCls, titleCls } from '../components/AuthLayout';
import { fetchRegisterOptions, registerRequest } from '../lib/api';

/*
 * /app/signup: self sign-up for Murid (siswa), Mentor (guru) and PIC Sekolah (sekolah).
 *   GET  /api/v1/register/options  -> sekolah, jenjang, kelas lists
 *   POST /api/v1/register          -> account created with approval_status = 'pending'
 * The account can log in only after an admin approves it (Admin -> Persetujuan Akun).
 * Request/response contract for the backend: docs/api-pendaftaran.md
 * Design shared with Login.jsx: components/AuthLayout.jsx
 */

const ROLES = [
  { value: 'siswa', label: 'Siswa', icon: GraduationCap },
  { value: 'guru', label: 'Guru / Mentor', icon: Presentation },
  { value: 'sekolah', label: 'Sekolah', icon: School },
];

const STEPS = ['Isi formulir', 'Admin memeriksa (ACC)', 'Login & mulai belajar'].map((text, i) => ({ mark: i + 1, text }));

const EMPTY = {
  role: 'siswa', name: '', email: '', noWhatsapp: '', password: '', password_confirmation: '',
  sekolahId: '', asalSekolah: '', jenjangId: '', kelasId: '',
  instansi: '', bidangPengajaran: '', namaSekolah: '', jabatan: '', alamatSekolah: '',
};

const OTHER = 'lainnya';
const WA_RE = /^(\+62|62|0)8[0-9]{7,12}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(f) {
  const e = {};
  if (f.name.trim().length < 3) e.name = 'Nama lengkap minimal 3 karakter.';
  if (!EMAIL_RE.test(f.email.trim())) e.email = 'Format email tidak valid.';
  if (!WA_RE.test(f.noWhatsapp.replace(/[\s\-().]/g, ''))) e.noWhatsapp = 'Nomor WhatsApp tidak valid. Contoh: 081234567890.';
  if (f.password.length < 8) e.password = 'Password minimal 8 karakter.';
  else if (!/[A-Za-z]/.test(f.password) || !/[0-9]/.test(f.password)) e.password = 'Password harus mengandung huruf dan angka.';
  if (f.password_confirmation !== f.password) e.password_confirmation = 'Konfirmasi password tidak sama.';
  if (f.role === 'siswa') {
    if (!f.sekolahId) e.sekolahId = 'Pilih asal sekolah.';
    if (f.sekolahId === OTHER && !f.asalSekolah.trim()) e.asalSekolah = 'Tulis nama asal sekolah.';
    if (!f.jenjangId) e.jenjangId = 'Pilih jenjang.';
  }
  if (f.role === 'guru' && !f.bidangPengajaran.trim()) e.bidangPengajaran = 'Bidang pengajaran wajib diisi.';
  if (f.role === 'sekolah' && !f.namaSekolah.trim()) e.namaSekolah = 'Nama sekolah wajib diisi.';
  if (f.role === 'sekolah' && !f.jenjangId) e.jenjangId = 'Pilih jenjang sekolah.';
  return e;
}

const Star = () => <span className="text-[#6C63FF]">*</span>;

function Field({ label, error, hint, required, full, children }) {
  return (
    <div className={full ? 'sm:col-span-2' : ''}>
      <label className="block">
        <span className={labelCls}>{label} {required && <Star />}</span>
        {children}
      </label>
      {error ? <p className="text-xs text-red-600 mt-1">{error}</p> : hint ? <p className="text-xs text-slate-400 mt-1">{hint}</p> : null}
    </div>
  );
}

export default function SignUp({ navigateTo }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [done, setDone] = useState(null);
  const [options, setOptions] = useState({ sekolah: [], jenjang: [], kelas: [] });
  const [optionsError, setOptionsError] = useState('');

  const loadOptions = useCallback(async () => {
    setOptionsError('');
    try {
      const d = await fetchRegisterOptions();
      setOptions({ sekolah: d?.sekolah || [], jenjang: d?.jenjang || [], kelas: d?.kelas || [] });
    } catch (err) {
      setOptionsError(err.message || 'Daftar sekolah gagal dimuat.');
    }
  }, []);

  useEffect(() => { loadOptions(); }, [loadOptions]);

  const kelasOptions = useMemo(
    () => options.kelas.filter((k) => String(k.jenjangId) === String(form.jenjangId)),
    [options.kelas, form.jenjangId],
  );

  const set = (name, value) => {
    const next = { ...form, [name]: value };
    if (name === 'jenjangId') next.kelasId = '';
    if (name === 'sekolahId' && value !== OTHER) {
      next.asalSekolah = '';
      // Pre-select the school's jenjang when it is known.
      const s = options.sekolah.find((x) => String(x.id) === String(value));
      if (s?.jenjangId && !form.jenjangId) { next.jenjangId = String(s.jenjangId); next.kelasId = ''; }
    }
    setForm(next);
    if (touched) setErrors(validate(next));
  };
  const onChange = (e) => set(e.target.name, e.target.value);

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    setServerError('');
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    const body = {
      role: form.role,
      name: form.name.trim(),
      email: form.email.trim(),
      noWhatsapp: form.noWhatsapp.replace(/[\s\-().]/g, ''),
      password: form.password,
      password_confirmation: form.password_confirmation,
    };
    if (form.role === 'siswa') {
      if (form.sekolahId === OTHER) body.asalSekolah = form.asalSekolah.trim();
      else body.sekolahId = Number(form.sekolahId);
      body.jenjangId = Number(form.jenjangId);
      if (form.kelasId) body.kelasId = Number(form.kelasId);
    } else if (form.role === 'guru') {
      body.bidangPengajaran = form.bidangPengajaran.trim();
      if (form.instansi.trim()) body.instansi = form.instansi.trim();
    } else {
      body.namaSekolah = form.namaSekolah.trim();
      body.jenjangId = Number(form.jenjangId);
      if (form.jabatan.trim()) body.jabatan = form.jabatan.trim();
      if (form.alamatSekolah.trim()) body.alamatSekolah = form.alamatSekolah.trim();
    }

    setSubmitting(true);
    try {
      const res = await registerRequest(body);
      setDone(res);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err.errors) {
        const mapped = {};
        Object.entries(err.errors).forEach(([k, msgs]) => { mapped[k === 'asalSekolah' ? 'sekolahId' : k] = msgs[0]; });
        setErrors(mapped);
      }
      setServerError(err.message || 'Pendaftaran gagal. Coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const roleLabel = ROLES.find((r) => r.value === done?.user?.role)?.label;

  // Role-specific fields (rendered inside the same 2-column grid as the account fields).
  const roleFields = [];
  if (form.role === 'siswa') {
    roleFields.push(
      <Field key="sekolah" label="Asal Sekolah" required full error={errors.sekolahId}>
        <select name="sekolahId" value={form.sekolahId} onChange={onChange} disabled={submitting} className={inputCls(errors.sekolahId)}>
          <option value="">Pilih sekolah…</option>
          {options.sekolah.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
          <option value={OTHER}>Sekolah saya tidak ada di daftar</option>
        </select>
      </Field>,
    );
    if (form.sekolahId === OTHER) {
      roleFields.push(
        <Field key="asal" label="Nama Asal Sekolah" required full error={errors.asalSekolah}>
          <input name="asalSekolah" value={form.asalSekolah} onChange={onChange} placeholder="Contoh: SD Negeri 1 Contoh" disabled={submitting} className={inputCls(errors.asalSekolah)} />
        </Field>,
      );
    }
    roleFields.push(
      <Field key="jenjang" label="Jenjang" required error={errors.jenjangId}>
        <select name="jenjangId" value={form.jenjangId} onChange={onChange} disabled={submitting} className={inputCls(errors.jenjangId)}>
          <option value="">Pilih jenjang…</option>
          {options.jenjang.map((j) => <option key={j.id} value={j.id}>{j.nama}</option>)}
        </select>
      </Field>,
      <Field key="kelas" label="Kelas" error={errors.kelasId}>
        <select name="kelasId" value={form.kelasId} onChange={onChange} disabled={submitting || !form.jenjangId} className={inputCls(errors.kelasId)}>
          <option value="">{!form.jenjangId ? 'Pilih jenjang dulu' : kelasOptions.length ? 'Opsional' : 'Tidak ada pilihan'}</option>
          {kelasOptions.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
        </select>
      </Field>,
    );
  } else if (form.role === 'guru') {
    roleFields.push(
      <Field key="bidang" label="Bidang Pengajaran" required error={errors.bidangPengajaran}>
        <input name="bidangPengajaran" value={form.bidangPengajaran} onChange={onChange} placeholder="Contoh: Coding & AI" disabled={submitting} className={inputCls(errors.bidangPengajaran)} />
      </Field>,
      <Field key="instansi" label="Instansi / Tempat Mengajar" error={errors.instansi}>
        <input name="instansi" value={form.instansi} onChange={onChange} placeholder="Opsional" disabled={submitting} className={inputCls(errors.instansi)} />
      </Field>,
    );
  } else if (form.role === 'sekolah') {
    roleFields.push(
      <Field key="nama" label="Nama Sekolah" required full error={errors.namaSekolah}>
        <input name="namaSekolah" value={form.namaSekolah} onChange={onChange} placeholder="Contoh: SD Muhammadiyah 1" disabled={submitting} className={inputCls(errors.namaSekolah)} />
      </Field>,
      <Field key="jenjang" label="Jenjang Sekolah" required error={errors.jenjangId}>
        <select name="jenjangId" value={form.jenjangId} onChange={onChange} disabled={submitting} className={inputCls(errors.jenjangId)}>
          <option value="">Pilih jenjang…</option>
          {options.jenjang.map((j) => <option key={j.id} value={j.id}>{j.nama}</option>)}
        </select>
      </Field>,
      <Field key="jabatan" label="Jabatan PIC" error={errors.jabatan}>
        <input name="jabatan" value={form.jabatan} onChange={onChange} placeholder="Opsional, mis. Kepala Sekolah" disabled={submitting} className={inputCls(errors.jabatan)} />
      </Field>,
      <Field key="alamat" label="Alamat Sekolah" full error={errors.alamatSekolah}>
        <input name="alamatSekolah" value={form.alamatSekolah} onChange={onChange} placeholder="Opsional, kota / alamat singkat" disabled={submitting} className={inputCls(errors.alamatSekolah)} />
      </Field>,
    );
  }
  return (
    <AuthLayout
      wideForm
      title="Daftar akun baru"
      description="Pilih peran, lengkapi data, lalu tunggu persetujuan Admin."
      items={STEPS}
      onHome={() => navigateTo('home')}
    >
      {done ? (
        <div className="text-center py-6 max-w-md mx-auto">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9 text-emerald-500" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mt-4">Pendaftaran berhasil!</h2>
          <p className="text-sm text-slate-600 mt-2 break-words">
            Akun <strong>{done.user?.email}</strong>{roleLabel ? <> sebagai <strong>{roleLabel}</strong></> : null} sudah tercatat.
          </p>
          <div className="mt-5 p-4 rounded-2xl bg-[#6C63FF]/5 border border-[#6C63FF]/20 text-slate-700 text-sm text-left flex gap-3">
            <Clock className="w-5 h-5 mt-0.5 shrink-0 text-[#6C63FF]" />
            <span>Akun Anda <strong>menunggu persetujuan (ACC) Admin</strong> dan belum bisa dipakai login sampai disetujui.</span>
          </div>
          <button
            type="button" onClick={() => navigateTo('login')}
            className={buttonCls}
          >
            Ke Halaman Login
          </button>
        </div>
      ) : (
        <>
          <h2 className={titleCls}>Buat Akun Baru</h2>
          <p className={subtitleCls}>Kolom bertanda <span className="text-[#6C63FF] font-bold">*</span> wajib diisi.</p>

          {serverError && (
            <Notice tone="error">{serverError}</Notice>
          )}

          {optionsError && form.role !== 'guru' && (
            <Notice tone="warning">
              Pilihan sekolah dan jenjang belum bisa dimuat. {optionsError}{' '}
              <button type="button" onClick={loadOptions} className="font-bold underline">Coba lagi</button>
            </Notice>
          )}

          <form onSubmit={submit} noValidate className="mt-4">
            <p className="text-sm leading-5 font-semibold text-slate-700 mb-1">Daftar sebagai <Star /></p>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F1F4F9]" role="group" aria-label="Daftar sebagai">
              {ROLES.map(({ value, label, icon: Icon }) => {
                const active = form.role === value;
                return (
                  <button
                    key={value} type="button" aria-pressed={active} disabled={submitting}
                    onClick={() => set('role', value)}
                    className={`min-h-9 px-1.5 py-1.5 lg:py-0 rounded-lg flex flex-col lg:flex-row items-center justify-center gap-1 lg:gap-2 text-[13px] sm:text-sm font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6C63FF] focus-visible:ring-offset-2 ${active ? 'bg-[#6C63FF] text-white shadow-md shadow-[#6C63FF]/30' : 'text-slate-600 hover:text-[#6C63FF]'}`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
            {errors.role && <p className="text-xs text-red-600 mt-1">{errors.role}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 mt-3">
              <Field label="Nama Lengkap" required full error={errors.name}>
                <input name="name" value={form.name} onChange={onChange} placeholder="Nama sesuai identitas" autoComplete="name" disabled={submitting} className={inputCls(errors.name)} />
              </Field>
              <Field label="Email" required error={errors.email}>
                <input type="email" name="email" value={form.email} onChange={onChange} placeholder="nama@email.com" autoComplete="email" disabled={submitting} className={inputCls(errors.email)} />
              </Field>
              <Field label="No. WhatsApp" required error={errors.noWhatsapp}>
                <input type="tel" name="noWhatsapp" value={form.noWhatsapp} onChange={onChange} placeholder="08xxxxxxxxxx" autoComplete="tel" inputMode="tel" disabled={submitting} className={inputCls(errors.noWhatsapp)} />
              </Field>

              {roleFields}

              <Field label="Password" required error={errors.password} hint="Min. 8 karakter, huruf & angka">
                <PasswordInput autoComplete="new-password" name="password" value={form.password} onChange={onChange} placeholder="Buat password" error={errors.password} disabled={submitting} />
              </Field>
              <Field label="Konfirmasi Password" required error={errors.password_confirmation}>
                <PasswordInput autoComplete="new-password" name="password_confirmation" value={form.password_confirmation} onChange={onChange} placeholder="Ulangi password" error={errors.password_confirmation} disabled={submitting} />
              </Field>
            </div>

            <button
              type="submit" disabled={submitting}
              className={buttonCls}
            >
              {submitting ? <><Loader2 className="w-5 h-5 animate-spin" /><span>Mendaftarkan…</span></> : <span>Daftar</span>}
            </button>

            <p className="text-center text-sm text-slate-500 mt-4">
              Sudah punya akun?{' '}
              <button type="button" onClick={() => navigateTo('login')} className={linkCls}>Login</button>
            </p>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
