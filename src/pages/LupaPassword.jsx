import React, { useState } from 'react';
import { Loader2, MailCheck } from 'lucide-react';
import AuthLayout, { Notice, buttonCls, inputCls, labelCls, linkCls, subtitleCls, titleCls } from '../components/AuthLayout';
import { forgotPasswordRequest } from '../lib/api';

const STEPS = ['Isi email akun', 'Buka tautan di email', 'Buat password baru'].map((text, i) => ({ mark: i + 1, text }));

/** /app/lupa-password: asks for a reset link by email. The link opens /app/reset-password. */
export default function LupaPassword({ navigateTo }) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await forgotPasswordRequest(email.trim());
      setSentTo(email.trim());
    } catch (err) {
      setError(err.message || 'Permintaan gagal. Coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Lupa password?"
      description="Kami kirim tautan ke email Anda untuk membuat password baru."
      items={STEPS}
      onHome={() => navigateTo('home')}
    >
      {sentTo ? (
        <div className="text-center max-w-sm mx-auto" role="status">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 flex items-center justify-center">
            <MailCheck className="w-7 h-7 text-emerald-500" />
          </div>
          <h2 className={`${titleCls} mt-3`}>Cek email Anda</h2>
          <p className={`${subtitleCls} mt-1 break-words`}>
            Jika <strong>{sentTo}</strong> terdaftar, tautan untuk membuat password baru sudah dikirim. Periksa juga folder spam.
          </p>
          <button type="button" onClick={() => navigateTo('login')} className={buttonCls}>Kembali ke Login</button>
          <p className="text-sm text-slate-500 mt-4">
            Salah email atau belum menerima?{' '}
            <button type="button" onClick={() => setSentTo('')} className={linkCls}>Kirim ulang</button>
          </p>
        </div>
      ) : (
        <>
          <h2 className={titleCls}>Lupa Password</h2>
          <p className={subtitleCls}>Masukkan email yang dipakai untuk login.</p>

          {error && <Notice tone="error">{error}</Notice>}

          <form onSubmit={submit} className="mt-4">
            <label className="block">
              <span className={labelCls}>Email</span>
              <input
                type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com"
                autoComplete="email" required disabled={submitting} className={inputCls()}
              />
            </label>
            <button type="submit" disabled={submitting} className={buttonCls}>
              {submitting ? <><Loader2 className="w-5 h-5 animate-spin" /><span>Mengirim…</span></> : <span>Kirim Tautan Reset</span>}
            </button>
            <p className="text-center text-sm text-slate-500 mt-4">
              Sudah ingat password?{' '}
              <button type="button" onClick={() => navigateTo('login')} className={linkCls}>Login</button>
            </p>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
