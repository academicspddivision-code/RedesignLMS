import React, { useLayoutEffect, useRef, useState } from 'react';
import { QrCode } from 'lucide-react';
import { API_ORIGIN } from '../../lib/api';

export const latarUrl = (t) => (t.latarLokal || (t.backgroundUrl ? `${API_ORIGIN}${t.backgroundUrl}` : null));
export const isiTeks = (teks, nilai) => (teks || '').replace(/\{\{\w+\}\}/g, (m) => nilai[m] ?? m);

/** Does the template print this value, e.g. pakai(t, 'predikat')? */
export const pakai = (t, k) => Boolean(t?.fields.some((f) => (f.teks || '').includes(`{{${k}}}`)));

// Line height and shift (em) per font, so a letter stands where the PDF puts it (SertifikatService::TINGGI_BARIS)
const HURUF = { Montserrat: [1.609, 0.124], Poppins: [1.2, 0.01], Parisienne: [1.2, 0.126] };

/** Example values used in the editor, before a real student is chosen. */
export const CONTOH = {
  '{{nama_siswa}}': 'Nama Siswa', '{{kode_sertifikat}}': 'ASN/2026/0001', '{{kursus}}': 'Nama Kursus', '{{tanggal}}': '29 Desember 2026',
  '{{periode}}': '1 Juli 2026 - 29 Desember 2026', '{{sekolah}}': 'Nama Sekolah', '{{penandatangan}}': 'Nama Penandatangan', '{{jabatan}}': 'Jabatan',
  '{{level}}': 'NOVICE PROGRAMMER', '{{predikat}}': 'EXCELLENT', '{{tahun_ajaran}}': '2026/2027',
};

/** One line that gets smaller when it does not fit, like in the PDF. */
function Muat({ isi, rata }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const ukur = () => {
      el.style.transform = '';
      const r = el.parentElement.clientWidth / el.offsetWidth;
      if (r < 1) el.style.transform = `scale(${r * 0.98})`;
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el.parentElement);
    document.fonts?.ready.then(() => ref.current && ukur());
    return () => ro.disconnect();
  });
  // Placed from its own side, so a line longer than the box hangs over correctly before it is scaled
  const geser = { center: ['50%', '-50% 0'], right: ['100%', '-100% 0'] }[rata];
  return <span className="block text-left"><span ref={ref} className="inline-block" style={geser ? { marginLeft: geser[0], translate: geser[1], transformOrigin: rata } : { transformOrigin: 'left' }}>{isi}</span></span>;
}

/**
 * The template drawn in HTML. Positions are percentages of the page and letter sizes follow the
 * width of the box (cqw), so it looks the same at every size. With onGeser the elements can be dragged.
 */
export default function PratinjauSertifikat({ template: t, nilai = CONTOH, aktif, onPilih, onGeser }) {
  const box = useRef(null);
  const drag = useRef(null);
  const lebarPt = t.orientasi === 'portrait' ? 595.28 : 841.89;
  const cqw = (pt) => `${(pt / lebarPt) * 100}cqw`;
  const latar = latarUrl(t);
  const [gagal, setGagal] = useState(null); // address of a picture that did not load

  const mulai = (e, f) => {
    if (!onGeser) return;
    e.preventDefault();
    onPilih(f.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, fx: f.x, fy: f.y };
  };
  const geser = (e, f) => {
    const d = drag.current;
    if (!d) return;
    const r = box.current.getBoundingClientRect();
    const jepit = (v, maks) => Math.round(Math.max(0, Math.min(maks, v)) * 10) / 10;
    onGeser(f.id, { x: jepit(d.fx + ((e.clientX - d.x) / r.width) * 100, 100 - Math.min(f.w, 98)), y: jepit(d.fy + ((e.clientY - d.y) / r.height) * 100, 98) });
  };

  return (
    <div ref={box} className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm select-none" style={{ aspectRatio: t.orientasi === 'portrait' ? '210 / 297' : '297 / 210', containerType: 'inline-size' }}>
      {latar && gagal !== latar ? <img src={latar} alt="" draggable={false} onError={() => setGagal(latar)} className="absolute inset-0 w-full h-full" />
        : <p className="absolute inset-x-0 top-0 p-3 text-center text-xs font-semibold text-amber-700 bg-amber-50">{latar ? 'Gambar latar tidak bisa dimuat. Ubah template, lalu unggah ulang gambarnya.' : 'Belum ada gambar latar'}</p>}
      {t.fields.map((f) => {
        const isi = f.jenis === 'qr' ? null : isiTeks(f.teks, nilai);
        const huruf = HURUF[f.huruf] ? f.huruf : 'Montserrat';
        const [tinggi, turun] = f.jenis === 'qr' ? [1.2, 0] : HURUF[huruf];
        return (
          <div
            key={f.id} onPointerDown={(e) => mulai(e, f)} onPointerMove={(e) => geser(e, f)} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
            className={`absolute ${onGeser ? 'cursor-move touch-none hover:outline-dashed hover:outline-1 hover:outline-[#6C63FF]' : ''} ${aktif === f.id ? 'outline outline-2 outline-[#6C63FF]' : ''}`}
            style={{
              left: `${f.x}%`, top: `calc(${f.y}% + ${turun}em)`, width: `${f.w}%`, fontFamily: `${huruf}, Inter, sans-serif`, fontStyle: f.miring ? 'italic' : 'normal', fontSize: cqw(f.ukuran), color: f.warna, textAlign: f.rata, lineHeight: tinggi,
              fontWeight: f.tebal ? 700 : 400, letterSpacing: cqw(f.spasi), whiteSpace: f.sebaris ? 'nowrap' : 'pre-wrap', overflow: f.sebaris ? 'hidden' : undefined,
              ...(f.jenis === 'qr' ? { aspectRatio: '1' } : {}),
            }}
          >
            {f.jenis === 'qr' ? <QrCode className="w-full h-full text-slate-800 bg-white" /> : (isi && f.sebaris ? <Muat rata={f.rata} isi={isi} /> : isi) || <span className="opacity-40">(kosong)</span>}
          </div>
        );
      })}
    </div>
  );
}
