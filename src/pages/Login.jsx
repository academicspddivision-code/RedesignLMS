import React, { useState } from 'react';
import { GraduationCap, Loader2, Presentation, School } from 'lucide-react';
import AuthLayout, { Notice, PasswordInput, buttonCls, inputCls, labelCls, linkCls, subtitleCls, titleCls } from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  { mark: <GraduationCap className="w-4 h-4" />, text: 'Siswa mengikuti kursus' },
  { mark: <Presentation className="w-4 h-4" />, text: 'Mentor mengelola kelas' },
  { mark: <School className="w-4 h-4" />, text: 'Sekolah memantau siswa' },
];

export default function Login({ navigateTo, onLoginSuccess }) {
  const { login, logout, user, sessionEnded } = useAuth();
  // Session that belongs to a Blade-only role (Admin/Karyawan) or an unverified account.
  const otherSession = user && (!user.role || !user.verified) ? user : null;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  // ?daftar=pending: arrived from the old Blade /register form.
  // ?reset=ok: password just changed on /app/reset-password.
  const query = new URLSearchParams(window.location.search);
  const pendingNotice = query.get('daftar') === 'pending';
  const resetNotice = query.get('reset') === 'ok';
  // ?verifikasi=ok: verification link opened without being logged in.
  const verifiedNotice = query.get('verifikasi') === 'ok';

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSubmitting(true);

    try {
      const result = await login({ email: email.trim(), password, remember });
      if (result.redirected) {
        return;
      }
      if (onLoginSuccess) {
        onLoginSuccess(result.user);
      } else {
        navigateTo('dashboard');
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal masuk. Periksa kembali email dan password Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Selamat datang kembali"
      description="Masuk untuk melanjutkan kegiatan di Ruang Anagata."
      items={ROLES}
      onHome={() => navigateTo('home')}
    >
      <h2 className={titleCls}>Login</h2>
      <p className={subtitleCls}>Masukkan email dan password akun Anda.</p>

      {otherSession && (
        <Notice tone="warning">
          <p className="break-words">
            Anda masih login sebagai <strong>{otherSession.email}</strong> ({otherSession.role_label}).
            Login di bawah akan mengganti sesi tersebut.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 font-bold">
            {otherSession.verified && otherSession.home && (
              <a href={otherSession.home} className="text-[#6C63FF] hover:underline">Buka dashboard {otherSession.role_label}</a>
            )}
            {!otherSession.verified && (
              <button type="button" onClick={() => navigateTo('verifikasi-email')} className={linkCls}>Verifikasi email</button>
            )}
            <button type="button" onClick={logout} className="text-red-600 hover:underline">Logout</button>
          </div>
        </Notice>
      )}

      {errorMessage ? <Notice tone="error">{errorMessage}</Notice>
        : resetNotice ? <Notice tone="success">Password berhasil diubah. Silakan login dengan password baru.</Notice>
          : verifiedNotice ? <Notice tone="success">Email berhasil diverifikasi. Silakan login.</Notice>
          : sessionEnded ? <Notice tone="warning">Sesi Anda berakhir. Silakan login lagi untuk melanjutkan.</Notice>
          : pendingNotice ? <Notice tone="warning">Pendaftaran berhasil. Akun Anda menunggu persetujuan Admin sebelum bisa dipakai login.</Notice>
            : null}

      <form onSubmit={handleLogin} className="mt-4">
        <label className="block">
          <span className={labelCls}>Email</span>
          <input
            type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com"
            autoComplete="email" required disabled={submitting} className={inputCls()}
          />
        </label>

        <label className="block mt-3">
          <span className={labelCls}>Password</span>
          <PasswordInput
            name="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Masukkan password"
            autoComplete="current-password" required disabled={submitting}
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mt-3 text-sm">
          <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} disabled={submitting}
              className="w-4 h-4 accent-[#6C63FF]"
            />
            <span>Ingat saya</span>
          </label>
          <button type="button" onClick={() => navigateTo('lupa-password')} className={linkCls}>Lupa password?</button>
        </div>

        <button type="submit" disabled={submitting} className={buttonCls}>
          {submitting ? <><Loader2 className="w-5 h-5 animate-spin" /><span>Memproses…</span></> : <span>Login</span>}
        </button>

        <p className="text-center text-sm text-slate-500 mt-4">
          Belum punya akun?{' '}
          <button type="button" onClick={() => navigateTo('signup')} className={linkCls}>Daftar</button>
        </p>
      </form>
    </AuthLayout>
  );
}
