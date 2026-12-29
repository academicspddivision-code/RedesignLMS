import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { formatTanggal } from '../../lib/guruApi';

const DAY = 86400000;
const MIN_RANGE = 6 * DAY;
const H = 260;
const M = { top: 14, right: 16, bottom: 28, left: 40 };

const METRIK = {
  kehadiran: { label: 'Kehadiran', satuan: '%', nilai: (r) => r.kehadiran, bobot: (r) => r.hadir + r.izin + r.alpha },
  rataNilai: { label: 'Nilai', satuan: '', nilai: (r) => r.rataNilai, bobot: () => 1 },
};

/** One point per date; several meetings on a date are averaged (attendance weighted by students). */
function titikPerTanggal(rows, m) {
  const map = new Map();
  rows.forEach((r) => {
    const v = m.nilai(r);
    if (!r.tanggal || v === null || v === undefined) return;
    const p = map.get(r.tanggal) || { tanggal: r.tanggal, sum: 0, w: 0, n: 0 };
    const w = m.bobot(r) || 1;
    p.sum += v * w; p.w += w; p.n += 1;
    map.set(r.tanggal, p);
  });
  return [...map.values()].sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1))
    .map((p) => ({ tanggal: p.tanggal, t: new Date(`${p.tanggal}T00:00`).getTime(), v: Math.round((p.sum / p.w) * 10) / 10, n: p.n }));
}

export default function GrafikLaporan({ rows }) {
  const [metrik, setMetrik] = useState('kehadiran');
  const [width, setWidth] = useState(0);
  const [view, setView] = useState(null); // [start, end] in ms; null = everything
  const [aktif, setAktif] = useState(null); // date of the highlighted point
  const boxRef = useRef(null);
  const geser = useRef(null);
  const m = METRIK[metrik];

  const titik = useMemo(() => titikPerTanggal(rows, m), [rows, m]);
  const rangeKey = titik.length ? `${titik[0].t}-${titik[titik.length - 1].t}` : '';

  useEffect(() => { setView(null); setAktif(null); }, [rangeKey]);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, []);

  const penuh = useMemo(() => {
    if (!titik.length) return [0, DAY];
    const a = titik[0].t;
    const b = titik[titik.length - 1].t;
    const extra = Math.max(0, MIN_RANGE - (b - a)) / 2;
    return [a - extra, b + extra];
  }, [titik]);
  const [t0, t1] = view || penuh;
  const total = penuh[1] - penuh[0];
  const span = t1 - t0;

  const atur = (start, baru) => {
    const s = Math.min(Math.max(baru, Math.min(MIN_RANGE, total)), total);
    const a = Math.min(Math.max(start, penuh[0]), penuh[1] - s);
    setView(s >= total ? null : [a, a + s]);
  };
  const zoom = (f) => atur(t0 + (span - span * f) / 2, span * f);
  const pan = (f) => atur(t0 + span * f, span);

  const w = Math.max(0, width - M.left - M.right);
  const h = H - M.top - M.bottom;
  const x = (t) => M.left + ((t - t0) / span) * w;
  const y = (v) => M.top + h - (v / 100) * h;
  const tampil = titik.filter((p) => p.t >= t0 && p.t <= t1);
  const dipilih = tampil.find((p) => p.tanggal === aktif) || null;
  const path = titik.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join('');

  const jumlahTick = Math.max(2, Math.min(7, Math.floor(w / 90)));
  const hari = Math.max(1, Math.ceil(span / DAY / jumlahTick));
  const ticks = [];
  for (const d = new Date(t0); d.getTime() <= t1; d.setDate(d.getDate() + hari)) {
    d.setHours(0, 0, 0, 0);
    if (d.getTime() >= t0) ticks.push(d.getTime());
  }

  const terdekat = (clientX) => {
    if (!tampil.length) return;
    const t = t0 + ((clientX - boxRef.current.getBoundingClientRect().left - M.left) / w) * span;
    setAktif(tampil.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a)).tanggal);
  };
  const onMove = (e) => {
    if (geser.current) {
      atur(geser.current.t0 - ((e.clientX - geser.current.x) / w) * span, span);
      return;
    }
    terdekat(e.clientX);
  };
  const onKey = (e) => {
    const i = tampil.findIndex((p) => p.tanggal === aktif);
    if (e.key === 'ArrowRight' && tampil.length) setAktif(tampil[Math.min(i + 1, tampil.length - 1)].tanggal);
    else if (e.key === 'ArrowLeft' && tampil.length) setAktif(tampil[i < 0 ? tampil.length - 1 : Math.max(i - 1, 0)].tanggal);
    else if (e.key === '+' || e.key === '=') zoom(0.5);
    else if (e.key === '-') zoom(2);
    else return;
    e.preventDefault();
  };

  const kontrol = 'w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed';
  const minimal = span <= Math.min(MIN_RANGE, total) + 1;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h2 className="font-bold text-slate-800">{m.label} rata-rata per tanggal{m.satuan && ` (${m.satuan})`}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{titik.length ? `${formatTanggal(new Date(t0).toISOString())} – ${formatTanggal(new Date(t1).toISOString())}. ${view ? 'Geser grafik untuk berpindah tanggal.' : 'Perbesar untuk melihat rentang yang lebih pendek.'}` : 'Belum ada data untuk digambar.'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Data grafik" className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
            {Object.entries(METRIK).map(([k, v]) => (
              <button key={k} type="button" role="radio" aria-checked={metrik === k} onClick={() => setMetrik(k)} className={`px-3 py-1.5 rounded-lg transition-colors ${metrik === k ? 'bg-white text-[#6C63FF] shadow-sm' : 'text-slate-600 hover:text-slate-800'}`}>{v.label}</button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Geser ke tanggal sebelumnya" disabled={t0 <= penuh[0]} onClick={() => pan(-0.5)} className={kontrol}><ChevronLeft className="w-4 h-4" /></button>
            <button type="button" aria-label="Geser ke tanggal berikutnya" disabled={t1 >= penuh[1]} onClick={() => pan(0.5)} className={kontrol}><ChevronRight className="w-4 h-4" /></button>
            <button type="button" aria-label="Perbesar" disabled={!titik.length || minimal} onClick={() => zoom(0.5)} className={kontrol}><ZoomIn className="w-4 h-4" /></button>
            <button type="button" aria-label="Perkecil" disabled={!view} onClick={() => zoom(2)} className={kontrol}><ZoomOut className="w-4 h-4" /></button>
            <button type="button" aria-label="Tampilkan semua tanggal" disabled={!view} onClick={() => setView(null)} className={kontrol}><RotateCcw className="w-4 h-4" /></button>
          </div>
        </div>
      </div>

      <div ref={boxRef} className="relative" style={{ height: H }}>
        {titik.length === 0 ? (
          <p className="h-full flex items-center justify-center text-sm text-slate-500">Belum ada data {m.label.toLowerCase()} pada filter ini.</p>
        ) : width > 0 && (
          <>
            <svg
              width={width} height={H} tabIndex={0} role="img"
              aria-label={`Grafik garis ${m.label.toLowerCase()} per tanggal. Panah kiri dan kanan untuk membaca nilai; tabel di bawah memuat semua angka.`}
              className={`block outline-none focus-visible:ring-2 focus-visible:ring-[#6C63FF]/40 rounded-lg select-none ${view ? 'cursor-grab active:cursor-grabbing' : ''}`}
              style={{ touchAction: 'pan-y' }}
              onPointerDown={(e) => { if (view) { geser.current = { x: e.clientX, t0 }; e.currentTarget.setPointerCapture(e.pointerId); } else terdekat(e.clientX); }}
              onPointerMove={onMove}
              onPointerUp={() => { geser.current = null; }}
              onPointerCancel={() => { geser.current = null; }}
              onPointerLeave={() => { if (!geser.current) setAktif(null); }}
              onKeyDown={onKey}
              onBlur={() => setAktif(null)}
            >
              <defs><clipPath id="grafik-laporan"><rect x={M.left - 6} y={0} width={w + 12} height={H} /></clipPath></defs>
              {[0, 25, 50, 75, 100].map((v) => (
                <g key={v}>
                  <line x1={M.left} x2={M.left + w} y1={y(v)} y2={y(v)} stroke={v ? '#EEF1F6' : '#CBD5E1'} />
                  <text x={M.left - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#64748B" style={{ fontVariantNumeric: 'tabular-nums' }}>{v}</text>
                </g>
              ))}
              {ticks.map((t) => (
                <text key={t} x={x(t)} y={H - 8} textAnchor={x(t) < M.left + 20 ? 'start' : x(t) > M.left + w - 20 ? 'end' : 'middle'} fontSize="11" fill="#64748B">
                  {new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                </text>
              ))}
              <g clipPath="url(#grafik-laporan)">
                {dipilih && <line x1={x(dipilih.t)} x2={x(dipilih.t)} y1={M.top} y2={M.top + h} stroke="#94A3B8" />}
                <path d={path} fill="none" stroke="#6C63FF" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                {(tampil.length <= 40 ? tampil : dipilih ? [dipilih] : []).map((p) => (
                  <circle key={p.tanggal} cx={x(p.t)} cy={y(p.v)} r={p === dipilih ? 6 : 4} fill="#6C63FF" stroke="#fff" strokeWidth="2" />
                ))}
              </g>
            </svg>
            {dipilih && (
              <div
                className="absolute pointer-events-none bg-slate-800 text-white rounded-lg px-3 py-2 shadow-xl whitespace-nowrap"
                style={{ top: 4, ...(x(dipilih.t) > width / 2 ? { right: width - x(dipilih.t) + 12 } : { left: x(dipilih.t) + 12 }) }}
              >
                <p className="text-sm font-bold">{dipilih.v.toLocaleString('id-ID')}{m.satuan}</p>
                <p className="text-[11px] text-slate-300">{formatTanggal(dipilih.tanggal)} • {dipilih.n} pertemuan</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
