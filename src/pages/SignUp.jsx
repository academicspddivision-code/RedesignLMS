import React, { useEffect, useMemo, useState } from 'react';
import {
  Eye, EyeOff, Loader2, AlertCircle, CheckCircle2, GraduationCap, Presentation, School, Clock,
} from 'lucide-react';
import logoAnagata from '../logo-anagata-academy.webp';
import logoCodingmu from '../logo-codingmu.webp';
import { api } from '../lib/api';

/*
 * /app/signup: self sign-up for Siswa, Guru/Mentor and Sekolah.
 *   GET  /api/v1/register/options  -> sekolah, jenjang, kelas lists
 *   POST /api/v1/register          -> account created with approval_status = 'pending'
 * The account can log in only after an admin approves it (Admin -> Persetujuan Akun).
 * Compact card in the SPA purple theme (#6C63FF, same accent as the dashboard).
 */

const ROLES = [
  { value: 'siswa', label: 'Siswa', desc: 'Peserta kursus', icon: GraduationCap },
  { value: 'guru', label: 'Guru / Mentor', desc: 'Fasilitator kelas', icon: Presentation },
  { value: 'sekolah', label: 'Sekolah', desc: 'PIC / pengelola sekolah', icon: School },
];

const EMPTY = {
  role: '', name: '', email: '', noWhatsapp: '', password: '', password_confirmation: '',
  sekolahId: '', asalSekolah: '', jenjangId: '', kelasId: '',
  instansi: '', bidangPengajaran: '', namaSekolah: '', jabatan: '', alamatSekolah: '',
};

const OTHER = 'lainnya';
const WA_RE = /^(\+62|62|0)8[0-9]{7,12}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(f) {
  const e = {};
  if (!f.role) e.role = 'Pilih daftar sebagai Siswa, Guru/Mentor, atau Sekolah.';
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

const inputCls = (err) =>
  `w-full px-3.5 py-2.5 rounded-xl border ${err ? 'border-red-300 focus:border-red-400 focus:ring-red-200' : 'border-slate-200 focus:border-[#6C63FF] focus:ring-[#6C63FF]/20'} text-slate-900 text-sm focus:outline-none focus:ring-4 transition-all bg-white placeholder-slate-400 disabled:bg-slate-50`;

function Field({ label, error, hint, required, className = '', children }) {
  return (
    <div className={className}>
      <label className="block text-xs font-semibold text-slate-700 mb-1">
        {label} {required && <span className="text-[#6C63FF]">*</span>}
      </label>
      {children}
      {error ? <p className="text-[11px] text-red-600 mt-1">{error}</p> : hint ? <p className="text-[11px] text-slate-400 mt-1">{hint}</p> : null}
    </div>
  );
}

function PasswordInput({ value, onChange, name, placeholder, error, disabled, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'} name={name} value={value} onChange={onChange} placeholder={placeholder}
        autoComplete={autoComplete} disabled={disabled} className={`${inputCls(error)} pr-10`}
      />
      <button
        type="button" onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#6C63FF]"
        aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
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

  useEffect(() => {
    let cancelled = false;
    api.get('/register/options')
      .then((d) => { if (!cancelled) setOptions({ sekolah: d.sekolah || [], jenjang: d.jenjang || [], kelas: d.kelas || [] }); })
      .catch((err) => { if (!cancelled) setOptionsError(err.message || 'Daftar sekolah gagal dimuat.'); });
    return () => { cancelled = true; };
  }, []);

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
      const res = await api.post('/register', body);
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
      <Field key="sekolah" label="Asal Sekolah" required error={errors.sekolahId || optionsError} className={form.sekolahId === OTHER ? '' : 'sm:col-span-2'}>
        <select name="sekolahId" value={form.sekolahId} onChange={onChange} disabled={submitting} className={inputCls(errors.sekolahId)}>
          <option value="">Pilih sekolah…</option>
          {options.sekolah.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
          <option value={OTHER}>Sekolah saya tidak ada di daftar</option>
        </select>
      </Field>,
    );
    if (form.sekolahId === OTHER) {
      roleFields.push(
        <Field key="asal" label="Nama Asal Sekolah" required error={errors.asalSekolah}>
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
      <Field key="nama" label="Nama Sekolah" required error={errors.namaSekolah}>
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
      <Field key="alamat" label="Alamat Sekolah" error={errors.alamatSekolah}>
        <input name="alamatSekolah" value={form.alamatSekolah} onChange={onChange} placeholder="Opsional, kota / alamat singkat" disabled={submitting} className={inputCls(errors.alamatSekolah)} />
      </Field>,
    );
  }
  // Keep the password pair on its own row: when the fields above are an odd count, the name spans both columns.
  const cellsBefore = 3 + roleFields.reduce((n, f) => n + (String(f.props.className || '').includes('col-span-2') ? 2 : 1), 0);
  const nameWide = cellsBefore % 2 === 1;

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#f0f2f8] font-sans">
      <header className="w-full flex items-center justify-between px-5 md:px-10 pt-5 md:pt-6">
        <button type="button" onClick={() => navigateTo('home')} className="flex items-center space-x-4 md:space-x-6" aria-label="Ke beranda">
          <img src={logoAnagata} alt="Logo Anagata" className="h-12 md:h-14 w-auto object-contain scale-125 ml-2" />
          <img src={logoCodingmu} alt="Logo Codingmu" className="h-7 md:h-8 w-auto object-contain" />
        </button>
        <button
          type="button" onClick={() => navigateTo('home')}
          className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 py-2 rounded-xl text-xs md:text-sm font-semibold shadow-sm transition-colors"
        >
          Kembali ke Home
        </button>
      </header>

      <main className="flex-1 w-full flex items-center justify-center px-4 py-6 md:py-8">
        <div className="w-full max-w-4xl bg-white rounded-3xl shadow-xl shadow-[#6C63FF]/10 border border-slate-100 overflow-hidden grid md:grid-cols-[280px_1fr]">
          {/* Side panel (SPA purple) */}
          <aside className="hidden md:flex flex-col justify-between bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] p-8 text-white relative overflow-hidden">
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/10" />
            <div className="absolute -bottom-20 -left-10 w-56 h-56 rounded-full bg-white/10" />
            <div className="relative">
              <span className="inline-block bg-white/20 text-[11px] font-bold px-2.5 py-1 rounded-md tracking-wide">RUANG ANAGATA</span>
              <h1 className="text-2xl font-bold leading-snug mt-5">Daftar akun baru</h1>
              <p className="text-white/80 text-sm leading-relaxed mt-2">Pilih peran, lengkapi data, lalu tunggu persetujuan Admin.</p>
            </div>
            <ol className="relative space-y-3 text-sm">
              {['Isi formulir', 'Admin memeriksa (ACC)', 'Login & mulai belajar'].map((t, i) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-white text-[#6C63FF] flex items-center justify-center text-[11px] font-bold shrink-0">{i + 1}</span>
                  <span className="text-white/90">{t}</span>
                </li>
              ))}
            </ol>
          </aside>

          <section className="p-6 sm:p-8">
            {done ? (
              <div className="text-center py-6 max-w-sm mx-auto">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                </div>
                <h2 className="text-xl font-bold text-slate-800 mt-4">Pendaftaran berhasil!</h2>
                <p className="text-sm text-slate-600 mt-2">
                  Akun <strong>{done.user?.email}</strong>{roleLabel ? <> sebagai <strong>{roleLabel}</strong></> : null} sudah tercatat.
                </p>
                <div className="mt-4 p-3.5 rounded-xl bg-[#6C63FF]/5 border border-[#6C63FF]/20 text-slate-700 text-sm text-left flex gap-2.5">
                  <Clock className="w-5 h-5 shrink-0 text-[#6C63FF]" />
                  <span>Akun Anda <strong>menunggu persetujuan (ACC) Admin</strong> dan belum bisa dipakai login sampai disetujui.</span>
                </div>
                <button
                  type="button" onClick={() => navigateTo('login')}
                  className="w-full mt-5 bg-[#6C63FF] hover:bg-[#5a52d5] text-white py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-[#6C63FF]/25 transition-colors"
                >
                  Ke Halaman Login
                </button>
              </div>
            ) : (
              <>
                <div className="mb-5">
                  <h2 className="text-xl md:text-2xl font-bold text-slate-800">Buat Akun Baru</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Kolom bertanda <span className="text-[#6C63FF] font-bold">*</span> wajib diisi.</p>
                </div>

                {serverError && (
                  <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2" role="alert">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{serverError}</span>
                  </div>
                )}

                <form onSubmit={submit} noValidate className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-700 mb-1.5">Daftar sebagai <span className="text-[#6C63FF]">*</span></p>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100" role="radiogroup" aria-label="Daftar sebagai">
                      {ROLES.map(({ value, label, icon: Icon }) => {
                        const active = form.role === value;
                        return (
                          <button
                            key={value} type="button" role="radio" aria-checked={active} disabled={submitting}
                            onClick={() => set('role', value)}
                            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all ${active ? 'bg-[#6C63FF] text-white shadow-md shadow-[#6C63FF]/30' : 'text-slate-600 hover:text-[#6C63FF] hover:bg-white'}`}
                          >
                            <Icon className="w-4 h-4" /> <span className="truncate">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {errors.role && <p className="text-[11px] text-red-600 mt-1">{errors.role}</p>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                    <Field label="Nama Lengkap" required error={errors.name} className={nameWide ? 'sm:col-span-2' : ''}>
                      <input name="name" value={form.name} onChange={onChange} placeholder="Nama sesuai identitas" autoComplete="name" disabled={submitting} className={inputCls(errors.name)} />
                    </Field>
                    <Field label="Email" required error={errors.email}>
                      <input type="email" name="email" value={form.email} onChange={onChange} placeholder="nama@email.com" autoComplete="email" disabled={submitting} className={inputCls(errors.email)} />
                    </Field>
                    <Field label="No. WhatsApp" required error={errors.noWhatsapp}>
                      <input type="tel" name="noWhatsapp" value={form.noWhatsapp} onChange={onChange} placeholder="08xxxxxxxxxx" autoComplete="tel" inputMode="tel" disabled={submitting} className={inputCls(errors.noWhatsapp)} />
                    </Field>

                    {roleFields}

                    <Field label="Password" required error={errors.password} hint={errors.password ? null : 'Min. 8 karakter, huruf & angka'}>
                      <PasswordInput name="password" value={form.password} onChange={onChange} placeholder="Buat password" autoComplete="new-password" error={errors.password} disabled={submitting} />
                    </Field>
                    <Field label="Konfirmasi Password" required error={errors.password_confirmation}>
                      <PasswordInput name="password_confirmation" value={form.password_confirmation} onChange={onChange} placeholder="Ulangi password" autoComplete="new-password" error={errors.password_confirmation} disabled={submitting} />
                    </Field>
                  </div>

                  <button
                    type="submit" disabled={submitting}
                    className="w-full bg-[#6C63FF] hover:bg-[#5a52d5] disabled:opacity-60 disabled:cursor-not-allowed text-white py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-[#6C63FF]/25 transition-colors flex items-center justify-center gap-2"
                  >
                    {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /><span>Mendaftarkan…</span></> : <span>Daftar</span>}
                  </button>

                  <p className="text-center text-xs text-slate-500">
                    Sudah punya akun?{' '}
                    <button type="button" onClick={() => navigateTo('login')} className="text-[#6C63FF] font-bold hover:underline">Login</button>
                  </p>
                </form>
              </>
            )}
          </section>
        </div>
      </main>
      <p className="text-center text-[10px] text-slate-400 pb-4">Copyright Ruang Anagata © 2026. All rights reserved</p>
    </div>
  );
}
