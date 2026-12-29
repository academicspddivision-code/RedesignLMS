import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3, Search, FileSpreadsheet, FileText, Eye, Users, Calendar,
  Award, TrendingUp, TrendingDown, ClipboardList, Inbox, Loader2, PencilLine, Save, UserPlus, CalendarPlus,
} from 'lucide-react';

import { api, apiDownload } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useToast } from '../components/Toast';
import ApiState from '../components/ApiState';
import BackButton from '../components/BackButton';
import Halaman from '../components/Halaman';

/*
 * Laporan Nilai Fasilitator.
 * - List:   GET /api/v1/mentor/kelas
 * - Detail: GET /api/v1/mentor/kelas/{id}/rekap-nilai   (opened in this page, URL ?kursus={id})
 * - Export: GET /api/v1/mentor/kelas/{id}/rekap-nilai/excel | /pdf   (only the mentor's own courses)
 */

const readKursusParam = () => {
  if (typeof window === 'undefined') return null;
  const v = new URLSearchParams(window.location.search).get('kursus');
  return v && /^\d+$/.test(v) ? Number(v) : null;
};

const fmt = (v) => (v === null || v === undefined ? '–' : Number.isInteger(v) ? v : v.toFixed(1));

function nilaiTone(v) {
  if (v === null || v === undefined) return 'text-slate-300';
  if (v >= 85) return 'text-emerald-700 bg-emerald-50';
  if (v >= 70) return 'text-sky-700 bg-sky-50';
  if (v >= 55) return 'text-amber-700 bg-amber-50';
  return 'text-red-700 bg-red-50';
}

function ExportButtons({ excelUrl, pdfUrl, size = 'sm', notify, disabled = false }) {
  const [busy, setBusy] = useState(null);
  const pad = size === 'sm' ? 'px-3 py-2' : 'px-4 py-2.5';
  const unduh = async (jenis, url, nama) => {
    setBusy(jenis);
    try {
      await apiDownload(url, undefined, nama);
      notify('success', `File ${jenis} diunduh.`);
    } catch (err) { notify('error', err.message); } finally { setBusy(null); }
  };
  return [['Excel', excelUrl, 'rekap-nilai.xlsx', FileSpreadsheet, 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'], ['PDF', pdfUrl, 'rekap-nilai.pdf', FileText, 'text-red-700 bg-red-50 hover:bg-red-100']].map(([jenis, url, nama, Icon, warna]) => (
    <button key={jenis} type="button" disabled={disabled || busy !== null || !url} onClick={() => unduh(jenis, url, nama)} aria-label={`Unduh ${jenis}`} className={`${pad} rounded-xl text-xs font-bold ${warna} flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed`}>
      {busy === jenis ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon className="w-3.5 h-3.5" />} {jenis}
    </button>
  ));
}

const SKOR = [['creativity', 'Creativity', 'creativity_score'], ['design', 'Design', 'design_score'], ['program', 'Programming', 'program_score']];
const angka = (v) => (v === '' || v === null || v === undefined ? null : Number(String(v).replace(',', '.')));
const salahSkor = (v) => { const n = angka(v); return n !== null && !(n >= 0 && n <= 100); };
/** Average of the filled scores: the same rule as the server. */
const rata = (list) => { const v = list.filter((x) => x !== null && x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const satuDesimal = (v) => (v === null ? null : Math.round(v * 10) / 10);

function StatCard({ icon: Icon, label, value, tone = 'text-[#6C63FF] bg-[#6C63FF]/10' }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tone}`}><Icon className="w-5 h-5" /></div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">{label}</p>
        <p className="text-lg font-bold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ detail

/**
 * Recap of one course; endpoint defaults to the mentor API (admin passes its own).
 * simpanUrl switches on editing in the table; onKelola(kursusId) opens participants and meetings.
 */
export function RekapDetail({ kursusId, fallbackJudul, onBack, endpoint, simpanUrl, onKelola }) {
  const { data, loading, error, reload } = useApi(endpoint || `/mentor/kelas/${kursusId}/rekap-nilai`);
  const [mode, setMode] = useState('ringkas'); // ringkas | detail
  const [cari, setCari] = useState('');
  const [ubah, setUbah] = useState(null); // null = reading, else { "siswa|pertemuan|skor": typed text }
  const [menyimpan, setMenyimpan] = useState(false);
  const [toast, notify] = useToast();

  const nilaiSel = (s, p) => {
    const n = s.nilai[p.id];
    const skor = SKOR.map(([k]) => { const kunci = `${s.id}|${p.id}|${k}`; return ubah && kunci in ubah ? angka(ubah[kunci]) : n?.[k] ?? null; });
    return { skor, rata: satuDesimal(rata(skor)) };
  };
  const berubah = ubah ? Object.keys(ubah).length : 0;
  const adaSalah = ubah ? Object.values(ubah).some(salahSkor) : false;
  const namaSalah = adaSalah ? [...new Set(Object.keys(ubah).filter((k) => salahSkor(ubah[k])).map((k) => data.siswa.find((s) => String(s.id) === k.split('|')[0])?.nama))] : []; // may be on another table page
  const ketik = (s, p, k, v) => setUbah((u) => {
    const kunci = `${s.id}|${p.id}|${k}`;
    const next = { ...u, [kunci]: v };
    if (angka(v) === (s.nilai[p.id]?.[k] ?? null)) delete next[kunci]; // back to the stored value
    return next;
  });
  const batal = () => { if (!berubah || window.confirm('Buang perubahan nilai yang belum disimpan?')) setUbah(null); };
  const simpan = async () => {
    setMenyimpan(true);
    const sel = [...new Set(Object.keys(ubah).map((k) => k.split('|').slice(0, 2).join('|')))];
    try {
      const res = await api.put(simpanUrl, { nilai: sel.map((k) => {
        const [sid, pid] = k.split('|').map(Number);
        const { skor } = nilaiSel(data.siswa.find((s) => s.id === sid), { id: pid });
        return { peserta_id: sid, meeting_id: pid, ...Object.fromEntries(SKOR.map(([, , f], i) => [f, skor[i]])) };
      }) });
      notify('success', res.message);
      await reload();
      setUbah(null);
    } catch (err) { notify('error', err.message); } finally { setMenyimpan(false); }
  };
  useEffect(() => {
    if (!berubah) return undefined;
    const tahan = (e) => { e.preventDefault(); };
    window.addEventListener('beforeunload', tahan);
    return () => window.removeEventListener('beforeunload', tahan);
  }, [berubah]);
  const kembali = () => { if (!berubah || window.confirm('Nilai yang diubah belum disimpan. Tetap keluar?')) onBack(); };

  const siswa = useMemo(() => {
    const list = data?.siswa || [];
    const q = cari.trim().toLowerCase();
    return q ? list.filter((s) => String(s.nama ?? '').toLowerCase().includes(q)) : list;
  }, [data, cari]);

  const header = (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="flex items-start gap-3 min-w-0">
        <BackButton onClick={kembali} label="Kembali ke daftar kursus" />
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#6C63FF]">Rekap Nilai</p>
          <h1 className="text-xl md:text-2xl font-bold text-slate-800 leading-snug">{data?.kursus?.judul || fallbackJudul || 'Kursus'}</h1>
          <p className="text-xs text-slate-500 mt-0.5">Nilai Creativity, Design dan Programming per pertemuan; rata-rata dari ketiganya.</p>
        </div>
      </div>
      {data && (
        <div className="flex flex-wrap gap-2 lg:justify-end">
          {simpanUrl && data.siswa.length > 0 && data.pertemuan.length > 0 && (ubah ? (
            <>
              <button type="button" onClick={batal} disabled={menyimpan} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50">Batal</button>
              <button type="button" onClick={simpan} disabled={menyimpan || !berubah || adaSalah} className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed">
                {menyimpan ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Simpan{berubah > 0 && ` (${berubah})`}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => { setMode('detail'); setUbah({}); }} className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-1.5"><PencilLine className="w-3.5 h-3.5" /> Ubah / koreksi nilai</button>
          ))}
          <ExportButtons excelUrl={data.exportExcelUrl} pdfUrl={data.exportPdfUrl} size="md" notify={notify} disabled={ubah !== null} />
        </div>
      )}
    </div>
  );

  if (!data && (loading || error)) {
    return <div className="space-y-5">{header}<ApiState loading={loading} error={error} reload={reload} /></div>;
  }

  const { pertemuan, ringkasan } = data;
  const belumAdaNilai = ringkasan.pertemuanDinilai === 0;

  return (
    <div className="space-y-5">
      {header}
      {toast}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={Users} label="Siswa" value={ringkasan.totalSiswa} />
        <StatCard icon={Calendar} label="Pertemuan dinilai" value={`${ringkasan.pertemuanDinilai} / ${ringkasan.totalPertemuan}`} tone="text-sky-700 bg-sky-50" />
        <StatCard icon={Award} label="Rata-rata kelas" value={fmt(ringkasan.rataKelas)} tone="text-emerald-700 bg-emerald-50" />
        <StatCard
          icon={ringkasan.nilaiTertinggi !== null ? TrendingUp : TrendingDown}
          label="Tertinggi / terendah"
          value={`${fmt(ringkasan.nilaiTertinggi)} / ${fmt(ringkasan.nilaiTerendah)}`}
          tone="text-amber-700 bg-amber-50"
        />
      </div>

      {ringkasan.totalSiswa === 0 || pertemuan.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100">
          <div className="py-16 px-4 flex flex-col items-center text-center">
            <Inbox className="w-10 h-10 text-slate-300" />
            <p className="mt-3 font-semibold text-slate-700">{ringkasan.totalSiswa === 0 ? 'Belum ada siswa terdaftar di kursus ini.' : 'Kursus ini belum punya pertemuan.'}</p>
            <p className="mt-1 text-sm text-slate-500 max-w-md">{onKelola ? 'Nilai bisa diisi setelah ada peserta dan pertemuan.' : 'Hubungi Admin untuk mendaftarkan siswa atau membuat pertemuan.'}</p>
            {onKelola && (
              <button type="button" onClick={() => onKelola(kursusId)} className="mt-5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-2">
                {ringkasan.totalSiswa === 0 ? <><UserPlus className="w-4 h-4" /> Kelola peserta kursus</> : <><CalendarPlus className="w-4 h-4" /> Kelola pertemuan kursus</>}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari siswa..."
                className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] outline-none"
              />
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold self-start sm:self-auto" role="tablist">
              {[['ringkas', 'Rata-rata'], ['detail', 'Detail C / D / P']].map(([k, label]) => (
                <button
                  key={k} type="button" role="tab" aria-selected={mode === k} disabled={ubah !== null} onClick={() => setMode(k)}
                  className={`px-3 py-1.5 rounded-lg transition-colors disabled:cursor-not-allowed ${mode === k ? 'bg-white text-[#6C63FF] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {ubah && <p className="mx-4 mt-4 p-3 rounded-xl bg-[#6C63FF]/5 border border-[#6C63FF]/10 text-slate-600 text-xs">Ketik nilai 0–100 langsung di tabel. Rata-rata dihitung dari nilai yang terisi; sel kosong berarti belum dinilai. Isian tidak hilang saat berpindah halaman.</p>}
          {adaSalah && <p role="alert" className="mx-4 my-2 text-xs text-red-600">Ada nilai di luar 0–100: {namaSalah.join(', ')}.</p>}
          {belumAdaNilai && !ubah && (
            <div className="mx-4 mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              Belum ada nilai yang diinput untuk kursus ini. {simpanUrl ? <>Klik <strong>Ubah / koreksi nilai</strong> untuk mengisinya.</> : <>Input nilai lewat menu <strong>Kursus Saya</strong> → tab Nilai.</>}
            </div>
          )}

          {siswa.length === 0 ? (
            <div className="py-14 flex flex-col items-center text-slate-400">
              <Inbox className="w-8 h-8" />
              <p className="mt-2 text-sm">Tidak ada siswa yang cocok dengan “{cari}”.</p>
            </div>
          ) : (
            <Halaman rows={siswa} awal={cari}>{(tampil) => (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600">
                      <th rowSpan={mode === 'detail' ? 2 : 1} className="sticky left-0 z-10 bg-slate-50 text-left font-bold px-4 py-3 min-w-[200px] border-r border-slate-100">Nama Siswa</th>
                      {pertemuan.map((p) => (
                        <th key={p.id} colSpan={mode === 'detail' ? 4 : 1} className="px-3 py-2 font-bold text-center whitespace-nowrap border-l border-slate-100" title={[p.judul, p.tanggal].filter(Boolean).join(' · ')}>
                          P{p.pertemuan}
                          {p.tanggal && <span className="block text-[10px] font-medium text-slate-400">{p.tanggal}</span>}
                        </th>
                      ))}
                      <th rowSpan={mode === 'detail' ? 2 : 1} className="px-4 py-3 font-bold text-center whitespace-nowrap border-l border-slate-200 bg-[#6C63FF]/5 text-[#6C63FF]">Rata-rata</th>
                    </tr>
                    {mode === 'detail' && (
                      <tr className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                        {pertemuan.map((p) => (
                          <React.Fragment key={p.id}>
                            <th className="px-2 py-1.5 font-semibold border-l border-slate-100" title="Creativity">C</th>
                            <th className="px-2 py-1.5 font-semibold" title="Design">D</th>
                            <th className="px-2 py-1.5 font-semibold" title="Programming">P</th>
                            <th className="px-2 py-1.5 font-semibold text-slate-700">Rata</th>
                          </React.Fragment>
                        ))}
                      </tr>
                    )}
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tampil.map((s) => {
                      const rataSiswa = ubah ? satuDesimal(rata(pertemuan.map((p) => nilaiSel(s, p).rata))) : s.rataRata;
                      return (
                      <tr key={s.id} className="hover:bg-slate-50/60">
                        <td className="sticky left-0 z-10 bg-white px-4 py-2.5 border-r border-slate-100">
                          <p className="font-semibold text-slate-800">{s.nama}</p>
                          <p className="text-[11px] text-slate-400">{s.dinilai} dari {pertemuan.length} pertemuan dinilai</p>
                        </td>
                        {pertemuan.map((p) => {
                          const n = s.nilai[p.id];
                          if (mode === 'detail') {
                            const sel = ubah && nilaiSel(s, p);
                            return ubah ? (
                              <React.Fragment key={p.id}>
                                {SKOR.map(([k, label], i) => {
                                  const kunci = `${s.id}|${p.id}|${k}`;
                                  const v = kunci in ubah ? ubah[kunci] : n?.[k] ?? '';
                                  return (
                                    <td key={k} className={`px-1 py-1.5 ${i === 0 ? 'border-l border-slate-100 pl-2' : ''}`}>
                                      <input
                                        type="text" inputMode="decimal" value={v} disabled={menyimpan} aria-label={`${label} ${s.nama} pertemuan ${p.pertemuan}`} aria-invalid={salahSkor(v) || undefined}
                                        onChange={(e) => ketik(s, p, k, e.target.value)} onFocus={(e) => e.target.select()}
                                        className={`w-14 px-1.5 py-1.5 rounded-lg border text-center text-sm text-slate-800 outline-none focus:ring-2 ${salahSkor(v) ? 'border-red-400 bg-red-50 focus:ring-red-100' : kunci in ubah ? 'border-[#6C63FF] bg-[#6C63FF]/5 focus:ring-[#6C63FF]/20' : 'border-slate-200 bg-white focus:border-[#6C63FF] focus:ring-[#6C63FF]/10'}`}
                                      />
                                    </td>
                                  );
                                })}
                                <td className="px-2 py-2.5 text-center font-bold text-slate-800">{fmt(sel.rata)}</td>
                              </React.Fragment>
                            ) : (
                              <React.Fragment key={p.id}>
                                <td className="px-2 py-2.5 text-center text-slate-600 border-l border-slate-100">{fmt(n?.creativity)}</td>
                                <td className="px-2 py-2.5 text-center text-slate-600">{fmt(n?.design)}</td>
                                <td className="px-2 py-2.5 text-center text-slate-600">{fmt(n?.program)}</td>
                                <td className="px-2 py-2.5 text-center font-bold text-slate-800">{fmt(n?.rata)}</td>
                              </React.Fragment>
                            );
                          }
                          return (
                            <td key={p.id} className="px-2 py-2 text-center border-l border-slate-100">
                              <span className={`inline-block min-w-[44px] px-2 py-1 rounded-lg text-xs font-bold ${nilaiTone(n?.rata)}`}>{fmt(n?.rata)}</span>
                            </td>
                          );
                        })}
                        <td className="px-4 py-2.5 text-center border-l border-slate-200 bg-[#6C63FF]/5">
                          <span className={`inline-block min-w-[48px] px-2 py-1 rounded-lg text-sm font-bold ${nilaiTone(rataSiswa)}`}>{fmt(rataSiswa)}</span>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 text-slate-700 font-bold">
                      <td className="sticky left-0 z-10 bg-slate-50 px-4 py-3 border-r border-slate-100">Rata-rata kelas</td>
                      {pertemuan.map((p) => (
                        <td key={p.id} colSpan={mode === 'detail' ? 4 : 1} className="px-2 py-3 text-center border-l border-slate-100">{fmt(p.rataKelas)}</td>
                      ))}
                      <td className="px-4 py-3 text-center border-l border-slate-200 text-[#6C63FF]">{fmt(ringkasan.rataKelas)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}</Halaman>
          )}
          <p className="px-4 py-3 text-[11px] text-slate-400 border-t border-slate-100">
            Warna: hijau ≥ 85 · biru ≥ 70 · kuning ≥ 55 · merah &lt; 55. “–” berarti belum dinilai.
          </p>
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------------- list

function DaftarKursus({ apiData, onOpen }) {
  const [toast, notify] = useToast();
  const [search, setSearch] = useState('');
  const kelas = apiData.filter((k) => String(k.judul ?? '').toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-5">
      {toast}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center shadow-lg shadow-[#6C63FF]/20">
            <BarChart3 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Laporan Nilai Fasilitator</h1>
            <p className="text-sm text-slate-500">Rekap nilai per kursus, dengan ekspor Excel dan PDF.</p>
          </div>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kursus..."
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] outline-none"
          />
        </div>
      </div>

      {kelas.length === 0 ? (
        <ApiState empty emptyText={apiData.length === 0 ? 'Anda belum mengampu kursus.' : 'Tidak ada kursus yang cocok.'} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {kelas.map((k) => (
            <div key={k.id} className="bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#6C63FF]">{k.tipe} · {k.kategori}</p>
                  <h3 className="font-bold text-slate-800 leading-snug mt-1">{k.judul}</h3>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-slate-100 text-slate-600 flex-shrink-0">{k.statusUpper}</span>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-500 mt-3">
                <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {k.totalSiswa} siswa</span>
                <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {k.totalPertemuan} pertemuan</span>
              </div>
              <div className="flex flex-wrap gap-2 mt-4">
                <button
                  type="button" onClick={() => onOpen(k)}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-white bg-[#6C63FF] hover:bg-[#5a52d5] flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" /> Lihat Rekap
                </button>
                <ExportButtons
                  excelUrl={`/api/v1/mentor/kelas/${k.id}/rekap-nilai/excel`}
                  pdfUrl={`/api/v1/mentor/kelas/${k.id}/rekap-nilai/pdf`} notify={notify}
                />
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="text-[11px] text-slate-400 flex items-center gap-1.5"><ClipboardList className="w-3.5 h-3.5" /> Nilai diinput lewat menu Kursus Saya → tab Nilai.</p>
    </div>
  );
}

// Loads /mentor/kelas; the recap of one course opens in the same page (URL ?kursus={id}).
export default function LaporanNilaiGuru() {
  const { data, loading, error, reload } = useApi('/mentor/kelas');
  const [kursusId, setKursusId] = useState(readKursusParam);

  // Browser back/forward between the list and a recap.
  useEffect(() => {
    const onPop = () => setKursusId(readKursusParam());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const open = useCallback((k) => {
    const url = `${window.location.pathname}?kursus=${k.id}`;
    window.history.pushState({ page: 'laporan-nilai-guru', kursus: k.id }, '', url);
    setKursusId(k.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const back = useCallback(() => {
    if (window.history.state?.kursus) {
      window.history.back(); // returns to the list entry pushed by open()
    } else {
      window.history.replaceState({ page: 'laporan-nilai-guru' }, '', window.location.pathname);
      setKursusId(null);
    }
  }, []);

  if (kursusId) {
    const judul = data?.find((k) => k.id === kursusId)?.judul;
    return <RekapDetail key={kursusId} kursusId={kursusId} fallbackJudul={judul} onBack={back} />;
  }

  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <DaftarKursus apiData={data} onOpen={open} />;
}
