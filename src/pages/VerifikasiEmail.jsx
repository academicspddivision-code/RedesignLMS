import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import AuthLayout, { Notice, buttonCls, linkCls, subtitleCls, titleCls } from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { sendVerificationRequest } from '../lib/api';

const STEPS = ['Kirim email verifikasi', 'Buka tautan di email', 'Masuk ke dashboard'].map((text, i) => ({ mark: i + 1, text }));

/** /app/verifikasi-email: logged in, but the email is not verified yet. */
export default function VerifikasiEmail({ navigateTo }) {
  const { user, initializing, logout, refreshUser } = useAuth();
  const [linkInvalid, setLinkInvalid] = useState(() => new URLSearchParams(window.location.search).get('tautan') === 'tidak-berlaku');
  const [busy, setBusy] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const verified = Boolean(user?.verified);
  useEffect(() => {
    if (verified) navigateTo('dashboard', null, { replace: true });
    else if (!initializing && !user && !linkInvalid) navigateTo('login', null, { replace: true });
  }, [verified, initializing, user, linkInvalid, navigateTo]);

  const send = async () => {
    setError('');
    setSent(false);
    setLinkInvalid(false);
    setBusy('kirim');
    try {
      const res = await sendVerificationRequest();
      if (res?.verified) await refreshUser();
      else setSent(true);
    } catch (err) {
      setError(err.message || 'Email verifikasi gagal dikirim. Coba lagi.');
    } finally {
      setBusy('');
    }
  };

  // When verified, the effect above opens the dashboard.
  const check = async () => {
    setError('');
    setBusy('cek');
    const fresh = await refreshUser();
    if (!fresh?.verified) {
      setSent(false);
      setError('Email belum terverifikasi. Buka tautan di email Anda dulu, lalu coba lagi.');
    }
    setBusy('');
  };

  const keluar = async () => {
    setBusy('keluar');
    await logout();
    navigateTo('login', null, { replace: true });
  };

  return (
    <AuthLayout
      title="Verifikasi email"
      description="Satu langkah lagi sebelum akun Anda bisa dipakai."
      items={STEPS}
      onHome={() => navigateTo('home')}
    >
      <h2 className={titleCls}>Verifikasi Email</h2>
      {user ? (
        <p className={`${subtitleCls} break-words`}>
          Email <strong className="text-slate-700">{user.email}</strong> belum diverifikasi. Kami kirim tautan ke alamat itu, lalu buka tautannya.
        </p>
      ) : (
        <p className={subtitleCls}>{linkInvalid ? 'Login dulu untuk meminta tautan baru.' : 'Memeriksa akun…'}</p>
      )}

      {error ? <Notice tone="error">{error}</Notice>
        : sent ? <Notice tone="success">Email verifikasi sudah dikirim. Tautannya berlaku 60 menit. Periksa juga folder spam.</Notice>
          : linkInvalid ? <Notice tone="error">Tautan verifikasi salah atau sudah kedaluwarsa.</Notice>
            : null}

      {user ? (
        <>
          <button type="button" onClick={send} disabled={Boolean(busy)} className={buttonCls}>
            {busy === 'kirim' ? <><Loader2 className="w-5 h-5 animate-spin" /><span>Mengirim…</span></>
              : <span>{sent ? 'Kirim Ulang Email' : 'Kirim Email Verifikasi'}</span>}
          </button>
          <button
            type="button" onClick={check} disabled={Boolean(busy)}
            className="w-full h-(--field) mt-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-700 text-[15px] font-bold transition-colors flex items-center justify-center gap-2"
          >
            {busy === 'cek' && <Loader2 className="w-5 h-5 animate-spin" />}
            <span>Saya Sudah Verifikasi</span>
          </button>
          <p className="text-center text-sm text-slate-500 mt-4">
            Bukan akun Anda?{' '}
            <button type="button" onClick={keluar} disabled={Boolean(busy)} className={linkCls}>Logout</button>
          </p>
        </>
      ) : linkInvalid && !initializing ? (
        <button type="button" onClick={() => navigateTo('login')} className={buttonCls}>Ke Halaman Login</button>
      ) : null}
    </AuthLayout>
  );
}
