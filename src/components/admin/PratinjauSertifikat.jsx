import React, { useRef } from 'react';
import { QrCode } from 'lucide-react';
import { API_ORIGIN } from '../../lib/api';

export const latarUrl = (t) => (t.latarLokal || (t.backgroundUrl ? `${API_ORIGIN}${t.backgroundUrl}` : null));
export const isiTeks = (teks, nilai) => (teks || '').replace(/\{\{\w+\}\}/g, (m) => nilai[m] ?? m);

/** Example values used in the editor, before a real student is chosen. */
export const CONTOH = {
  '{{nama_siswa}}': 'Nama Siswa', '{{kode_sertifikat}}': 'ASN/2026/0001', '{{kursus}}': 'Nama Kursus', '{{tanggal}}': '29 Desember 2026',
  '{{periode}}': '1 Juli 2026 - 29 Desember 2026', '{{sekolah}}': 'Nama Sekolah', '{{penandatangan}}': 'Nama Penandatangan', '{{jabatan}}': 'Jabatan',
};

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
      {latar ? <img src={latar} alt="" draggable={false} className="absolute inset-0 w-full h-full" /> : <p className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">Belum ada gambar latar</p>}
      {t.fields.map((f) => {
        const isi = f.jenis === 'qr' ? null : isiTeks(f.teks, nilai);
        return (
          <div
            key={f.id} onPointerDown={(e) => mulai(e, f)} onPointerMove={(e) => geser(e, f)} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
            className={`absolute ${onGeser ? 'cursor-move touch-none hover:outline-dashed hover:outline-1 hover:outline-[#6C63FF]' : ''} ${aktif === f.id ? 'outline outline-2 outline-[#6C63FF]' : ''}`}
            style={{
              left: `${f.x}%`, top: `${f.y}%`, width: `${f.w}%`, fontFamily: 'Montserrat, Inter, sans-serif', fontSize: cqw(f.ukuran), color: f.warna, textAlign: f.rata, lineHeight: 1.2,
              fontWeight: f.tebal ? 700 : 400, letterSpacing: cqw(f.spasi), whiteSpace: f.sebaris ? 'nowrap' : 'pre-wrap', overflow: f.sebaris ? 'hidden' : undefined,
              ...(f.jenis === 'qr' ? { aspectRatio: '1' } : {}),
            }}
          >
            {f.jenis === 'qr' ? <QrCode className="w-full h-full text-slate-800 bg-white" /> : isi || <span className="opacity-40">(kosong)</span>}
          </div>
        );
      })}
    </div>
  );
}
