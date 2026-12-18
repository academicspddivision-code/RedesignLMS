import React, { useEffect, useState } from 'react';
import { NotebookPen, ArrowLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { PageHeader, Card, Pager, EmptyRow, Spinner, ErrorBox, SearchInput, useDebounced, Badge, StatusBadge } from './ui';

/*
 * Admin: Mentor Notes (jurnal mentor), read-only.
 *   GET /api/v1/admin/mentor-notes?q=&page=      courses that have notes
 *   GET /api/v1/admin/mentor-notes/{course}      meetings with their note
 */

const readKursus = () => Number(new URLSearchParams(window.location.search).get('kursus')) || null;

function Detail({ id, onBack }) {
  const { data, loading, error, reload } = useApi(`/admin/mentor-notes/${id}`);
  const [open, setOpen] = useState({});
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const k = data.kursus;
  const filled = data.pertemuan.filter((p) => p.catatan);
  return (
    <div className="space-y-5 pb-10">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#6C63FF]"><ArrowLeft className="w-4 h-4" />Kembali ke daftar kursus</button>
      <PageHeader icon={NotebookPen} title={k.nama} subtitle={[k.mentor && `Mentor: ${k.mentor}`, k.sekolah, k.jenjang, k.kategori].filter(Boolean).join(' · ')} />
      <p className="text-sm text-slate-500">{filled.length} dari {data.pertemuan.length} pertemuan memiliki catatan.</p>
      <div className="space-y-3">
        {data.pertemuan.map((p) => {
          const isOpen = open[p.id] ?? Boolean(p.catatan);
          return (
            <Card key={p.id}>
              <button type="button" disabled={!p.catatan} onClick={() => setOpen((s) => ({ ...s, [p.id]: !isOpen }))} className="w-full flex items-center justify-between gap-3 p-4 text-left disabled:cursor-default">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 shrink-0 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] font-bold text-sm flex items-center justify-center">P{p.pertemuan}</span>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{p.judul || `Pertemuan ${p.pertemuan}`}</p>
                    <p className="text-xs text-slate-400">{p.tanggal || 'Tanggal belum diatur'}{p.diperbarui ? ` · diperbarui ${p.diperbarui}` : ''}</p>
                  </div>
                </div>
                {p.catatan ? <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} /> : <Badge tone="slate">Belum ada catatan</Badge>}
              </button>
              {p.catatan && isOpen && (
                <dl className="px-4 pb-4 grid sm:grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                  {p.catatan.length === 0 && <p className="text-sm text-slate-400">Catatan kosong.</p>}
                  {p.catatan.map((c) => (
                    <div key={c.label} className="rounded-xl bg-slate-50 p-3">
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{c.label}</dt>
                      <dd className="text-sm text-slate-700 mt-1 whitespace-pre-wrap break-words">{c.isi}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default function MentorNotes() {
  const [kursus, setKursus] = useState(readKursus);
  const [qInput, setQInput] = useState('');
  const q = useDebounced(qInput.trim());
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [q]);
  const { data, loading, error, reload } = useApi(kursus ? null : '/admin/mentor-notes', { q, page });

  const go = (id) => {
    setKursus(id);
    window.history.pushState(window.history.state, '', id ? `${window.location.pathname}?kursus=${id}` : window.location.pathname);
  };
  useEffect(() => {
    const onPop = () => setKursus(readKursus());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (kursus) return <Detail id={kursus} onBack={() => go(null)} />;

  const rows = data?.data || [];
  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={NotebookPen} title="Mentor Notes" subtitle="Catatan/jurnal mentor per pertemuan (materi, sikap siswa, hambatan, solusi). Hanya baca." />
      <SearchInput value={qInput} onChange={setQInput} placeholder="Cari kursus atau nama mentor…" />
      {!data && loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : rows.length === 0 ? <Card><EmptyRow text={q ? 'Tidak ada kursus yang cocok.' : 'Belum ada catatan mentor.'} /></Card> : (
        <>
          <div className={`grid sm:grid-cols-2 xl:grid-cols-3 gap-4 ${loading ? 'opacity-60' : ''}`}>
            {rows.map((c) => (
              <button key={c.id} type="button" onClick={() => go(c.id)} className="text-left bg-white rounded-2xl border border-slate-100 shadow-sm p-4 hover:border-[#6C63FF]/40 hover:shadow-md transition-all">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-slate-800 line-clamp-2">{c.nama}</p>
                  <StatusBadge value={c.status} />
                </div>
                <p className="text-xs text-slate-500 mt-1">{c.mentor || 'Mentor belum diatur'}{c.sekolah ? ` · ${c.sekolah}` : ''}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-slate-500"><b className="text-[#6C63FF] text-base">{c.catatan}</b> / {c.pertemuan} pertemuan bercatatan</span>
                  <ChevronRight className="w-4 h-4 text-slate-300" />
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-[#6C63FF]" style={{ width: `${c.pertemuan ? Math.round((c.catatan / c.pertemuan) * 100) : 0}%` }} /></div>
              </button>
            ))}
          </div>
          <Card><Pager meta={data.meta} onPage={setPage} loading={loading} /></Card>
        </>
      )}
    </div>
  );
}
