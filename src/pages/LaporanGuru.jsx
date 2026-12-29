import React, { useEffect, useMemo, useState } from 'react';
import {
  Award, Calendar, CheckCircle2, ChevronLeft, ChevronRight, Clock, FileDown, FileSpreadsheet, FileText, RotateCcw, Users,
} from 'lucide-react';

import { useApi } from '../lib/useApi';
import { eksporLaporan, formatTanggal, hariLalu, isoLokal } from '../lib/guruApi';
import ApiState from '../components/ApiState';
import { useToast } from '../components/Toast';
import { Btn, inputClass } from '../components/guru/ui';
import GrafikLaporan from '../components/guru/GrafikLaporan';
import BackButton from '../components/BackButton';
import { PER_HALAMAN } from '../components/Halaman';

/*
 * Laporan Lengkap Fasilitator (/dashboard/guru/laporan).
 * - GET /api/v1/reports/facilitator          one row per meeting + summary
 * - GET /api/v1/reports/facilitator/export   same filters, csv | xlsx | pdf
 */

const KOSONG = { course_id: '', from: '', to: '', status: '' };
const STATUS = {
  selesai: { label: 'Selesai', cls: 'bg-emerald-50 text-emerald-700' },
  belum: { label: 'Belum diabsen', cls: 'bg-orange-50 text-orange-700' },
  terjadwal: { label: 'Terjadwal', cls: 'bg-blue-50 text-blue-700' },
};
const PERIODE = [['7', '7 hari'], ['30', '30 hari'], ['90', '90 hari']];
const angka = (v, satuan = '') => (v === null || v === undefined ? '–' : `${v.toLocaleString('id-ID')}${satuan}`);

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${tone}`}><Icon className="w-5 h-5" /></div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">{label}</p>
        <p className="text-lg font-bold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

export default function LaporanGuru({ onNavigate }) {
  const [filter, setFilter] = useState(KOSONG);
  const [halaman, setHalaman] = useState(1);
  const [ekspor, setEkspor] = useState(null); // format being prepared
  const [toast, notify] = useToast();
  const terbalik = Boolean(filter.from && filter.to && filter.to < filter.from);

  // While the dates are reversed the last valid report stays on screen.
  const [dikirim, setDikirim] = useState(KOSONG);
  useEffect(() => { if (!terbalik) setDikirim(filter); }, [filter, terbalik]);
  const { data, loading, error, reload } = useApi('/reports/facilitator', dikirim);

  const rows = useMemo(() => data?.rows || [], [data]);
  useEffect(() => { setHalaman(1); }, [rows]);
  const totalHalaman = Math.max(1, Math.ceil(rows.length / PER_HALAMAN));
  const hal = Math.min(halaman, totalHalaman);
  const tampil = rows.slice((hal - 1) * PER_HALAMAN, hal * PER_HALAMAN);
  const set = (k) => (e) => setFilter((f) => ({ ...f, [k]: e.target.value }));
  const adaFilter = Object.values(filter).some(Boolean);

  const unduh = async (format) => {
    setEkspor(format);
    try {
      const nama = await eksporLaporan(format, dikirim);
      notify('success', `${nama} diunduh.`);
    } catch (err) {
      notify('error', err.message);
    } finally {
      setEkspor(null);
    }
  };

  const th = 'px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wide whitespace-nowrap';
  const control = inputClass(false).replace('py-3', 'py-2.5');

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <BackButton onClick={() => onNavigate('dashboard')} label="Kembali ke Dashboard" className="mt-0.5" />
          <div className="min-w-0">
            <h1 className="text-xl md:text-2xl font-bold text-slate-800 leading-snug">Laporan Lengkap</h1>
            <p className="text-xs text-slate-500 mt-0.5">Kehadiran, nilai, dan tugas dari setiap pertemuan kelas Anda.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {[['csv', 'CSV', FileDown], ['xlsx', 'Excel', FileSpreadsheet], ['pdf', 'PDF', FileText]].map(([f, label, icon]) => (
            <Btn key={f} variant="secondary" icon={icon} loading={ekspor === f} disabled={ekspor !== null || terbalik || !rows.length} onClick={() => unduh(f)} aria-label={`Ekspor ${label}`}>{label}</Btn>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {[['from', 'Dari Tanggal'], ['to', 'Sampai Tanggal']].map(([k, label]) => (
            <label key={k} className="block">
              <span className="block text-xs font-semibold text-slate-600 mb-1.5">{label}</span>
              <input type="date" value={filter[k]} onChange={set(k)} aria-invalid={terbalik || undefined} className={control} />
            </label>
          ))}
          <label className="block min-w-0">
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">Kelas</span>
            <select value={filter.course_id} onChange={set('course_id')} className={control}>
              <option value="">Semua kelas</option>
              {data?.kelas.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">Status</span>
            <select value={filter.status} onChange={set('status')} className={control}>
              <option value="">Semua status</option>
              {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {PERIODE.map(([n, label]) => {
            const from = hariLalu(Number(n) - 1);
            const on = filter.from === from && filter.to === isoLokal();
            return (
              <button key={n} type="button" aria-pressed={on} onClick={() => setFilter((f) => ({ ...f, from, to: isoLokal() }))} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${on ? 'bg-indigo-50 text-[#6C63FF]' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>
                {label} terakhir
              </button>
            );
          })}
          {adaFilter && (
            <button type="button" onClick={() => setFilter(KOSONG)} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 flex items-center gap-1.5">
              <RotateCcw className="w-3 h-3" /> Hapus filter
            </button>
          )}
          {terbalik && <p role="alert" className="text-xs text-red-600">Sampai Tanggal tidak boleh sebelum Dari Tanggal.</p>}
        </div>
      </div>

      {!data || error ? <ApiState loading={loading} error={error} reload={reload} /> : (
        <div className={`space-y-5 transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <Stat icon={Calendar} label="Pertemuan" value={angka(data.ringkasan.pertemuan)} tone="bg-indigo-50 text-[#6C63FF]" />
            <Stat icon={CheckCircle2} label="Sudah selesai" value={angka(data.ringkasan.selesai)} tone="bg-emerald-50 text-emerald-600" />
            <Stat icon={Users} label="Rata-rata kehadiran" value={angka(data.ringkasan.kehadiran, '%')} tone="bg-blue-50 text-blue-600" />
            <Stat icon={Award} label="Rata-rata nilai" value={angka(data.ringkasan.rataNilai)} tone="bg-orange-50 text-orange-600" />
          </div>

          <GrafikLaporan rows={rows} />

          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            {rows.length === 0 ? <ApiState empty emptyText="Tidak ada pertemuan yang cocok dengan filter ini." /> : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                        <th className={`${th} text-left`}>Tanggal</th>
                        <th className={`${th} text-left`}>Kelas & Pertemuan</th>
                        <th className={`${th} text-left`}>Status</th>
                        <th className={`${th} text-right`}>Hadir</th>
                        <th className={`${th} text-right`}>Izin</th>
                        <th className={`${th} text-right`}>Alpha</th>
                        <th className={`${th} text-right`}>Kehadiran</th>
                        <th className={`${th} text-right`}>Rata Nilai</th>
                        <th className={`${th} text-right`}>Tugas Masuk</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {tampil.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="font-semibold text-slate-800">{formatTanggal(r.tanggal)}</p>
                            <p className="text-[11px] text-slate-500 flex items-center gap-1"><Clock className="w-3 h-3" /> {r.jam}</p>
                          </td>
                          <td className="px-4 py-3 min-w-[240px]">
                            <p className="font-semibold text-slate-800">{r.kelas}</p>
                            <p className="text-xs text-slate-500">P{r.pertemuan} • {r.judul}</p>
                          </td>
                          <td className="px-4 py-3"><span className={`text-[11px] font-bold px-2 py-1 rounded-md whitespace-nowrap ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span></td>
                          {[r.hadir, r.izin, r.alpha].map((v, i) => <td key={i} className="px-4 py-3 text-right tabular-nums">{r.status === 'selesai' ? v : '–'}</td>)}
                          <td className="px-4 py-3 text-right tabular-nums font-semibold">{angka(r.kehadiran, '%')}</td>
                          <td className="px-4 py-3 text-right tabular-nums font-semibold">{angka(r.rataNilai)}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{r.tugas ? r.terkumpul : '–'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 py-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">{(hal - 1) * PER_HALAMAN + 1}–{Math.min(hal * PER_HALAMAN, rows.length)} dari {rows.length} pertemuan</p>
                  <div className="flex items-center gap-2">
                    <Btn variant="secondary" icon={ChevronLeft} disabled={hal <= 1} onClick={() => setHalaman(hal - 1)} aria-label="Halaman sebelumnya" className="!px-2.5" />
                    <span className="text-xs font-semibold text-slate-600">{hal} / {totalHalaman}</span>
                    <Btn variant="secondary" icon={ChevronRight} disabled={hal >= totalHalaman} onClick={() => setHalaman(hal + 1)} aria-label="Halaman berikutnya" className="!px-2.5" />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {toast}
    </div>
  );
}
