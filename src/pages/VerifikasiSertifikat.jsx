import React from 'react';
import { AlertTriangle, BadgeCheck, XCircle } from 'lucide-react';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';

const KEADAAN = {
  sah: [BadgeCheck, 'Sertifikat asli', 'Sertifikat ini terdaftar dan masih berlaku.', 'bg-emerald-50 text-emerald-700'],
  diganti: [AlertTriangle, 'Sertifikat sudah diganti', 'Ada versi yang lebih baru dari sertifikat ini.', 'bg-amber-50 text-amber-700'],
  dicabut: [XCircle, 'Sertifikat dicabut', 'Sertifikat ini tidak berlaku lagi.', 'bg-red-50 text-red-700'],
  tidakAda: [XCircle, 'Sertifikat tidak ditemukan', 'Periksa kembali kode QR atau link pada sertifikat.', 'bg-red-50 text-red-700'],
};

/** Public page behind the QR code: /app/verifikasi-sertifikat?token=... (GET /api/v1/sertifikat/verify/{token}) */
export default function VerifikasiSertifikat() {
  const token = (new URLSearchParams(window.location.search).get('token') || '').trim();
  const { data, loading, error, reload } = useApi(token ? `/sertifikat/verify/${encodeURIComponent(token)}` : null);
  const hilang = !token || error?.status === 404;
  if (!data && !hilang) return <div className="max-w-xl mx-auto px-4 py-16"><ApiState loading={loading || !error} error={error} reload={reload} /></div>;

  const [Icon, judul, teks, warna] = KEADAAN[hilang ? 'tidakAda' : data.valid ? 'sah' : data.diganti ? 'diganti' : 'dicabut'];
  const rincian = data && !hilang ? [['Nama penerima', data.nama], ['Program', data.judul], ['Jenis', data.tipe], ['Nomor sertifikat', data.nomor], ['Tanggal terbit', data.tanggal], ['Ditandatangani oleh', [data.penandatangan, data.jabatan].filter(Boolean).join(', ')], ['Lembaga', data.lembaga]].filter(([, v]) => v) : [];
  return (
    <div className="max-w-xl mx-auto px-4 py-10 md:py-16 font-sans">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div role="status" className={`p-6 sm:p-8 text-center ${warna}`}>
          <Icon className="w-14 h-14 mx-auto" />
          <h1 className="text-xl sm:text-2xl font-bold mt-3">{judul}</h1>
          <p className="text-sm mt-1">{teks}</p>
        </div>
        {rincian.length > 0 && (
          <dl className="p-6 sm:p-8 space-y-4">
            {rincian.map(([l, v]) => <div key={l}><dt className="text-xs font-semibold text-slate-500">{l}</dt><dd className="text-sm sm:text-base font-bold text-slate-800 break-words">{v}</dd></div>)}
          </dl>
        )}
      </div>
    </div>
  );
}
