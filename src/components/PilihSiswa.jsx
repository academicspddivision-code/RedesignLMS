import React, { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { EmptyRow, ErrorBox, Pager, SearchInput, Spinner, inputCls, useDebounced } from '../pages/admin/ui';

/**
 * Searchable list of students that are not in the course yet, with checkboxes.
 * endpoint -> { data: [{id, nama, nis, sekolah, kelas}], meta }. The choice survives a new search.
 */
export default function PilihSiswa({ endpoint, dipilih, onUbah, sekolah }) {
  const [qInput, setQInput] = useState('');
  const q = useDebounced(qInput.trim(), 300);
  const [sekolahId, setSekolahId] = useState('');
  const [page, setPage] = useState(1);
  const [res, setRes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ulang, setUlang] = useState(0);
  const awal = useRef(true);

  useEffect(() => { if (awal.current) awal.current = false; else setPage(1); }, [q, sekolahId]);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    api.get(endpoint, { q, sekolah_id: sekolahId, page })
      .then((r) => live && setRes(r)).catch((e) => live && setError(e)).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [endpoint, q, sekolahId, page, ulang]);

  const rows = res?.data || [];
  const semua = rows.length > 0 && rows.every((s) => dipilih.includes(s.id));
  const ubah = (id, on) => onUbah(on ? [...dipilih, id] : dipilih.filter((x) => x !== id));

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-2">
        <SearchInput value={qInput} onChange={setQInput} placeholder="Cari nama atau NIS…" className="flex-1" />
        {sekolah && (
          <select aria-label="Sekolah" value={sekolahId} onChange={(e) => setSekolahId(e.target.value)} className={`${inputCls} sm:!w-56`}>
            <option value="">Semua sekolah</option>
            {sekolah.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
      </div>
      <div className="border border-slate-100 rounded-xl overflow-hidden">
        {error ? <div className="p-3"><ErrorBox error={error} onRetry={() => setUlang((n) => n + 1)} /></div>
          : !res ? <Spinner /> : rows.length === 0 ? <EmptyRow text={q ? 'Tidak ada siswa yang cocok.' : 'Semua siswa sudah terdaftar di kursus ini.'} /> : (
            <>
              <label className="flex items-center gap-2.5 px-4 py-2.5 bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer">
                <input type="checkbox" className="accent-[#6C63FF]" checked={semua} onChange={(e) => onUbah(e.target.checked ? [...new Set([...dipilih, ...rows.map((s) => s.id)])] : dipilih.filter((id) => !rows.some((s) => s.id === id)))} />
                Pilih semua di halaman ini
              </label>
              <ul className={`divide-y divide-slate-100 max-h-[38vh] overflow-y-auto ${loading ? 'opacity-60' : ''}`}>
                {rows.map((s) => (
                  <li key={s.id}>
                    <label className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-slate-50 cursor-pointer">
                      <input type="checkbox" className="accent-[#6C63FF]" checked={dipilih.includes(s.id)} onChange={(e) => ubah(s.id, e.target.checked)} />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-slate-800 truncate">{s.nama}</span>
                        <span className="block text-[11px] text-slate-500 truncate">{[s.nis && `NIS ${s.nis}`, s.sekolah || 'Tanpa sekolah', s.kelas].filter(Boolean).join(' · ')}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
        <Pager meta={res?.meta} onPage={setPage} loading={loading} />
      </div>
    </div>
  );
}

/** "Terisi 12 / 20 Peserta" */
export const teksKapasitas = (k) => (k.kuota === null ? `Terisi ${k.terisi} peserta (tanpa batas)` : `Terisi ${k.terisi} / ${k.kuota} Peserta`);

export function KapasitasBar({ kapasitas: k, tambah = 0 }) {
  const lebih = k.kuota !== null && tambah > k.sisa;
  const persen = k.kuota ? Math.min(100, ((k.terisi + tambah) / k.kuota) * 100) : 0;
  return (
    <div>
      <p className={`text-sm font-semibold ${lebih ? 'text-red-600' : 'text-slate-700'}`}>
        {teksKapasitas(k)}{tambah > 0 && ` · dipilih ${tambah}`}
      </p>
      {k.kuota !== null && <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full rounded-full ${lebih || k.sisa === 0 ? 'bg-red-500' : 'bg-[#6C63FF]'}`} style={{ width: `${persen}%` }} /></div>}
      {lebih && <p className="text-xs text-red-600 mt-1">Melebihi sisa kuota ({k.sisa}).</p>}
    </div>
  );
}
