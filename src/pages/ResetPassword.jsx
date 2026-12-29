import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import AuthLayout, { Notice, PasswordInput, buttonCls, inputCls, labelCls, linkCls, subtitleCls, titleCls } from '../components/AuthLayout';
import { resetPasswordRequest } from '../lib/api';

const STEPS = ['Isi email akun', 'Buka tautan di email', 'Buat password baru'].map((text, i) => ({ mark: i + 1, text }));

/** /app/reset-password?token=...&email=...: opened from the link in the reset email. */
export default function ResetPassword({ navigateTo }) {
  const [{ token, email }] = useState(() => {
    const q = new URLSearchParams(window.location.search);
    return { token: q.get('token') || '', email: q.get('email') || '' };
  });
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(token && email ? '' : 'Tautan reset tidak lengkap. Minta tautan baru.');
  const [linkInvalid, setLinkInvalid] = useState(!token || !email);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setError('Password minimal 8 karakter dan harus mengandung huruf dan angka.');
      return;
    }
    if (password !== confirmation) {
      setError('Konfirmasi password tidak sama.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await resetPasswordRequest({ token, email, password, password_confirmation: confirmation });
      navigateTo('login', null, { replace: true, query: '?reset=ok' });
    } catch (err) {
      setLinkInvalid(Boolean(err.errors?.token));
      setError(err.errors?.token?.[0] || err.message || 'Password gagal diubah. Coba lagi.');
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Buat password baru"
      description="Satu langkah lagi untuk masuk kembali ke akun Anda."
      items={STEPS}
      onHome={() => navigateTo('home')}
    >
      <h2 className={titleCls}>Password Baru</h2>
      <p className={subtitleCls}>Min. 8 karakter, huruf & angka.</p>

      {error && <Notice tone="error">{error}</Notice>}

      {linkInvalid ? (
        <button type="button" onClick={() => navigateTo('lupa-password')} className={buttonCls}>Minta Tautan Baru</button>
      ) : (
        <form onSubmit={submit} className="mt-4">
          <label className="block">
            <span className={labelCls}>Email</span>
            <input type="email" name="email" value={email} readOnly autoComplete="username" className={`${inputCls()} bg-slate-50! text-slate-500!`} />
          </label>
          <label className="block mt-3">
            <span className={labelCls}>Password Baru</span>
            <PasswordInput
              name="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Buat password"
              autoComplete="new-password" required disabled={submitting}
            />
          </label>
          <label className="block mt-3">
            <span className={labelCls}>Konfirmasi Password</span>
            <PasswordInput
              name="password_confirmation" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} placeholder="Ulangi password"
              autoComplete="new-password" required disabled={submitting}
            />
          </label>
          <button type="submit" disabled={submitting} className={buttonCls}>
            {submitting ? <><Loader2 className="w-5 h-5 animate-spin" /><span>Menyimpan…</span></> : <span>Simpan Password</span>}
          </button>
        </form>
      )}
      <p className="text-center text-sm text-slate-500 mt-4">
        <button type="button" onClick={() => navigateTo('login')} className={linkCls}>Kembali ke Login</button>
      </p>
    </AuthLayout>
  );
}
