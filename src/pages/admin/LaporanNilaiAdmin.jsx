import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, ChevronRight } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { useParamUrl } from '../../lib/useParamUrl';
import { RekapDetail } from '../LaporanNilaiGuru';
import {
  PageHeader, Card, Pager, EmptyRow, Spinner, ErrorBox, SearchInput, useDebounced, inputCls, th, td,
  StatusBadge,
} from './ui';

/*
 * Admin: Data Laporan Nilai. Course list (all courses) -> recap per course (same view as the
 * mentor recap, with Excel/PDF), where scores are corrected in the table.
 *   GET /api/v1/admin/laporan-nilai, GET /admin/laporan-nilai/{id}, PUT /admin/laporan-nilai/{id}/nilai-massal
 */

export default function LaporanNilaiAdmin({ onNavigate }) {
  const [kursus, setKursus] = useParamUrl('kursus');
  const [judul, setJudul] = useState('');
  const [qInput, setQInput] = useState('');
  const q = useDebounced(qInput.trim());
  const [sekolah, setSekolah] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [opts, setOpts] = useState(null);

  useEffect(() => { setPage(1); }, [q, sekolah, status]);
  const query = useMemo(() => ({ q, sekolah_id: sekolah, status, page, ...(opts ? {} : { meta: 1 }) }), [q, sekolah, status, page, opts]);
  const { data, loading, error, reload } = useApi(kursus ? null : '/admin/laporan-nilai', query);
  useEffect(() => { if (data?.options && !opts) setOpts(data.options); }, [data, opts]);

  const open = (c) => { setJudul(c?.nama || ''); setKursus(c?.id || ''); };

  if (kursus) {
    return (
      <div className="pb-10">
        <RekapDetail key={kursus} kursusId={kursus} fallbackJudul={judul} endpoint={`/admin/laporan-nilai/${kursus}`} simpanUrl={`/admin/laporan-nilai/${kursus}/nilai-massal`}
          onKelola={(id) => onNavigate('admin-kursus', null, { query: `?kursus=${id}` })} onBack={() => open(null)} />
      </div>
    );
  }

  const rows = data?.data || [];
  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={BarChart3} title="Data Laporan Nilai" subtitle="Rekap nilai semua kursus. Pilih kursus untuk melihat nilai per pertemuan, ekspor Excel/PDF, atau mengoreksi nilai." />
      <Card className="overflow-hidden">
        <div className="p-4 flex flex-col md:flex-row gap-3 border-b border-slate-100">
          <SearchInput value={qInput} onChange={setQInput} placeholder="Cari kursus atau sekolah…" className="flex-1" />
          <select aria-label="Sekolah" value={sekolah} onChange={(e) => setSekolah(e.target.value)} className={`${inputCls} md:!w-56`}>
            <option value="">Semua sekolah</option>
            {(opts?.sekolah || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} md:!w-40`}>
            <option value="">Semua status</option><option value="Aktif">Aktif</option><option value="Nonaktif">Nonaktif</option>
          </select>
        </div>
        {!data && loading ? <Spinner /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : rows.length === 0 ? <EmptyRow /> : (
          <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50"><tr>
                <th className={th}>Kursus</th><th className={th}>Sekolah</th><th className={th}>Mentor</th>
                <th className={`${th} text-right`}>Siswa</th><th className={`${th} text-right`}>Pertemuan</th><th className={`${th} text-right`}>Nilai masuk</th>
                <th className={th}>Status</th><th className={th} />
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60 cursor-pointer" onClick={() => open(c)}>
                    <td className={td}><p className="font-semibold text-slate-800">{c.nama}</p>{c.kategori && <p className="text-xs text-slate-400">{c.kategori}</p>}</td>
                    <td className={td}>{c.sekolah || <span className="text-slate-300">—</span>}</td>
                    <td className={td}>{c.mentor || <span className="text-slate-300">—</span>}</td>
                    <td className={`${td} text-right tabular-nums`}>{c.siswa}</td>
                    <td className={`${td} text-right tabular-nums`}>{c.pertemuan}</td>
                    <td className={`${td} text-right tabular-nums`}>{c.nilai}</td>
                    <td className={td}><StatusBadge value={c.status} /></td>
                    <td className={`${td} text-right`}><span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C63FF]">Lihat rekap<ChevronRight className="w-4 h-4" /></span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager meta={data?.meta} onPage={setPage} loading={loading} />
      </Card>
    </div>
  );
}
