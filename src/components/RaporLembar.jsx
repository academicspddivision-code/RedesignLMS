import React from 'react';
import logoCodingmu from '../assets/rapor/codingmu.png';
import logoAnagata from '../assets/rapor/anagata.png';

const garis = 'border-slate-900';
const baris = `grid border-t ${garis}`;
const sel = 'px-3 sm:px-4 py-2.5 flex items-center min-w-0 text-[13px]';
const label = `${sel} font-bold uppercase text-slate-900`;
const kotak = `border ${garis} bg-white`;
const angka = (v) => (typeof v === 'number' ? v.toLocaleString('id-ID', { maximumFractionDigits: 2 }) : v);

/**
 * The rapor sheet, same layout as the PDF. nilai: { nama, kelas_label, semester, sekolah_label, program_label,
 * hadir_count…, platform, category, avg_project_score, logic_predicate, creativity_predicate, mentor_note }.
 * isian(field): returns an input for that field, which turns the sheet into the admin's form.
 */
export default function RaporLembar({ nilai, qr, isian, ketQr = 'QR muncul setelah terbit' }) {
  const isi = (k, cls = '') => isian?.(k) ?? <span className={`uppercase break-words min-w-0 ${cls}`}>{angka(nilai[k]) ?? '-'}</span>;
  return (
    <div className="grid gap-4 sm:grid-cols-[120px_minmax(0,1fr)] max-w-3xl mx-auto text-slate-900">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:flex sm:flex-col gap-4">
        <div className={`${kotak} col-span-2 flex items-center justify-center py-3 sm:py-0 sm:flex-1 sm:min-h-[320px]`}>
          <p className="text-2xl sm:text-[44px] leading-none font-extrabold tracking-wider whitespace-nowrap sm:[writing-mode:vertical-rl] sm:rotate-180">RAPOR SISWA</p>
        </div>
        <div className={`${kotak} flex items-center justify-center p-3 sm:h-[104px]`}>
          {qr ? <img src={qr} alt="Kode QR verifikasi rapor" className="w-20 h-20" /> : <p className="text-[11px] text-center text-slate-400">{ketQr}</p>}
        </div>
        <div className={`${kotak} p-3 text-center text-[10px] font-bold tracking-wider flex flex-col items-center justify-center gap-1.5`}>
          <span>REPORT BY:</span>
          <img src={logoCodingmu} alt="Academy CodingMu" className="w-20 sm:w-full" />
          <span className="mt-1">MEMBER OF :</span>
          <img src={logoAnagata} alt="Anagata Academy" className="w-20 sm:w-full" />
        </div>
      </div>

      <div className="space-y-4 min-w-0">
        <section className={kotak}>
          <h3 className="text-center font-bold text-[13px] py-3">DATA SISWA</h3>
          <div className={`${baris} grid-cols-[34%_66%]`}><p className={label}>Nama</p><div className={`${sel} border-l ${garis} font-bold`}>{isi('nama')}</div></div>
          <div className={`${baris} grid-cols-[34%_33%_33%]`}>
            <p className={label}>Kelas</p><div className={`${sel} border-l ${garis} justify-center text-center`}>{isi('kelas_label')}</div><div className={`${sel} border-l ${garis} justify-center text-center`}>{isi('semester')}</div>
          </div>
          <div className={`${baris} grid-cols-[34%_66%]`}><p className={label}>Sekolah</p><div className={`${sel} border-l ${garis}`}>{isi('sekolah_label')}</div></div>
          <div className={`${baris} grid-cols-[34%_66%]`}><p className={label}>Program</p><div className={`${sel} border-l ${garis}`}>{isi('program_label')}</div></div>
        </section>

        <section className={`${kotak} grid grid-cols-4 text-center`}>
          {[['hadir_count', 'Hadir'], ['sakit_count', 'Sakit'], ['izin_count', 'Izin'], ['alpha_count', 'Alpha']].map(([k, l], i) => (
            <div key={k} className={i ? `border-l ${garis}` : ''}>
              <p className="font-bold uppercase text-[13px] py-3">{l}</p>
              <div className={`border-t ${garis} font-bold px-1.5 sm:px-3 py-3`}>{isi(k)}</div>
            </div>
          ))}
        </section>

        <section className={kotak}>
          <h3 className="text-center font-bold text-[13px] py-3">DETAIL PEMBELAJARAN</h3>
          {[['platform', 'Platform'], ['category', 'Kategori'], ['avg_project_score', 'Nilai rata-rata proyek digital'],
            ['logic_predicate', 'Pemahaman logika algoritma dan computational thinking'], ['creativity_predicate', 'Kreativitas']].map(([k, l]) => (
              <div key={k} className={`${baris} grid-cols-[52%_48%] sm:grid-cols-[60%_40%] min-h-[52px]`}><p className={label}>{l}</p><div className={`${sel} border-l ${garis}`}>{isi(k)}</div></div>
          ))}
        </section>

        <section className="relative pt-4">
          <h3 className={`${kotak} absolute left-4 top-0 px-5 py-1 text-center text-[11px] font-bold leading-tight z-10`}>CATATAN<br />MENTOR</h3>
          <div className="border border-slate-400 bg-white px-4 pb-4 pt-8 text-[13px] text-[#0b4f4a]">{isi('mentor_note', 'whitespace-pre-line')}</div>
        </section>
      </div>
    </div>
  );
}
