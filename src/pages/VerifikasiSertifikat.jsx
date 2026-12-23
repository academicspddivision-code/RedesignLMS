import React from 'react';
import { BadgeCheck, Ban, Loader2, SearchX } from 'lucide-react';
import { useApi } from '../lib/useApi';

/** Public page behind the QR code of a certificate: /app/verifikasi-sertifikat?token=... */
export default function VerifikasiSertifikat() {
  const token = (new URLSearchParams(window.location.search).get('token') || '').trim();
  const cocok = /^[A-Za-z0-9]{20,64}$/.test(token);
  const { data, loading, error, reload } = useApi(cocok ? `/sertifikat/verify/${token}` : null);
  const tgl = (v) => new Date(`${v}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  if (cocok && loading) return <p className="flex items-center justify-center gap-2 py-24 text-slate-500"><Loader2 className="w-5 h-5 animate-spin" />Memeriksa sertifikat…</p>;
  if (!data) {
    const gangguan = error && error.status !== 404;
    return (
      <main className="max-w-xl mx-auto px-6 py-16 text-center">
        <SearchX className="w-12 h-12 mx-auto text-slate-400" />
        <h1 className="mt-4 text-2xl font-bold text-slate-800">{gangguan ? 'Pemeriksaan belum berhasil' : 'Sertifikat tidak ditemukan'}</h1>
        <p className="mt-2 text-slate-600">{gangguan ? error.message : 'Pastikan alamat dari QR pada sertifikat terbuka lengkap.'}</p>
        {gangguan && <button type="button" onClick={reload} className="mt-5 px-5 py-2.5 rounded-xl bg-[#6C63FF] text-white text-sm font-semibold">Coba lagi</button>}
      </main>
    );
  }
  const Icon = data.valid ? BadgeCheck : Ban;
  const rows = [['Nama', data.nama], [data.tipe, data.judul], ['Nomor', data.nomor], ['Tanggal terbit', data.tanggal && tgl(data.tanggal)], ['Penandatangan', [data.penandatangan, data.jabatan].filter(Boolean).join(', ')], ['Penerbit', data.lembaga]];
  return (
    <main className="max-w-xl mx-auto px-4 pb-16">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className={`px-6 py-7 flex items-start gap-4 ${data.valid ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
          <Icon className="w-9 h-9 shrink-0" />
          <div>
            <h1 className="text-xl font-bold">{data.valid ? 'Sertifikat asli dan berlaku' : data.dicabut ? 'Sertifikat ini sudah dicabut' : 'Sertifikat belum berlaku'}</h1>
            {data.dicabut && <p className="mt-1 text-sm">Dicabut pada {tgl(data.dicabut)}.{data.diganti ? ' Pemiliknya sudah menerima sertifikat pengganti.' : ''}</p>}
          </div>
        </div>
        <dl className="px-6 py-5 divide-y divide-slate-100">
          {rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="py-3 grid sm:grid-cols-[150px_1fr] gap-1"><dt className="text-sm text-slate-500">{k}</dt><dd className="font-semibold text-slate-800 break-words">{v}</dd></div>)}
        </dl>
      </div>
    </main>
  );
}
