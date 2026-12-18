import React, { useEffect, useState } from 'react';
import {
  Database, Users, School, BookOpen, Search, ChevronLeft, ChevronRight, Inbox,
  CheckCircle2, Clock, XCircle, ExternalLink, ChevronDown, Info,
} from 'lucide-react';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';

/*
 * Admin: Kelola Data, inside the SPA (no jump to the Blade admin dashboard).
 *   GET /api/v1/admin/kelola-data           -> tab counts + classic modules
 *   GET /api/v1/admin/data/pengguna|sekolah|kursus?q=&page=&role=&status=
 * Lists are read-only here; editing still happens in the classic panel modules
 * listed (collapsed) at the bottom, which open in a new tab.
 */

const TABS = [
  { id: 'pengguna', label: 'Pengguna', icon: Users },
  { id: 'sekolah', label: 'Sekolah', icon: School },
  { id: 'kursus', label: 'Kursus', icon: BookOpen },
];
const ROLE_OPTS = [['all', 'Semua peran'], ['3', 'Peserta'], ['2', 'Mentor'], ['6', 'Sekolah'], ['1', 'Admin'], ['4', 'Karyawan']];

const readTab = () => {
  const t = new URLSearchParams(window.location.search).get('tab');
  return TABS.some((x) => x.id === t) ? t : 'pengguna';
};

function Pager({ meta, page, setPage, loading }) {
  if (!meta || meta.lastPage <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
      <span>Halaman {meta.page} dari {meta.lastPage} · {meta.total.toLocaleString('id-ID')} data</span>
      <div className="flex gap-2">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 inline-flex items-center"><ChevronLeft className="w-4 h-4" /></button>
        <button type="button" disabled={page >= meta.lastPage || loading} onClick={() => setPage(page + 1)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 inline-flex items-center"><ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

function StatusChip({ status, verified }) {
  if (status === 'pending') return <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md"><Clock className="w-3 h-3" />Menunggu ACC</span>;
  if (status === 'rejected') return <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-md"><XCircle className="w-3 h-3" />Ditolak</span>;
  return verified
    ? <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md"><CheckCircle2 className="w-3 h-3" />Aktif</span>
    : <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">Belum verifikasi</span>;
}

const th = 'px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500 whitespace-nowrap';
const td = 'px-4 py-3 text-sm text-slate-700 align-top';
const dash = <span className="text-slate-300">—</span>;

function DataTable({ tab }) {
  const [qInput, setQInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [role, setRole] = useState('all');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    const t = setTimeout(() => { setQ(qInput.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [qInput]);

  const query = { q, page, ...(tab === 'pengguna' ? { role } : {}), ...(tab === 'kursus' ? { status } : {}) };
  const { data, loading, error, reload } = useApi(`/admin/data/${tab}`, query);
  const rows = data?.data || [];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="p-4 flex flex-col sm:flex-row gap-3 border-b border-slate-100">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={qInput} onChange={(e) => setQInput(e.target.value)}
            placeholder={tab === 'pengguna' ? 'Cari nama atau email…' : tab === 'sekolah' ? 'Cari nama sekolah…' : 'Cari nama kursus…'}
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] focus:ring-4 focus:ring-[#6C63FF]/10 outline-none"
          />
        </div>
        {tab === 'pengguna' && (
          <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filter peran" className="sm:w-48 px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 bg-white focus:border-[#6C63FF] outline-none">
            {ROLE_OPTS.map(([v, l]) => <option key={v} value={v}>{l}{data?.roleCounts?.[v] !== undefined ? ` (${data.roleCounts[v]})` : ''}</option>)}
          </select>
        )}
        {tab === 'kursus' && (
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter status" className="sm:w-48 px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 bg-white focus:border-[#6C63FF] outline-none">
            <option value="all">Semua status</option>
            {(data?.statuses || []).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
      </div>

      {!data && (loading || error) ? (
        <ApiState loading={loading} error={error} reload={reload} />
      ) : rows.length === 0 ? (
        <div className="py-14 flex flex-col items-center text-slate-400"><Inbox className="w-9 h-9" /><p className="mt-2 text-sm">Tidak ada data yang cocok.</p></div>
      ) : (
        <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              {tab === 'pengguna' && <tr><th className={th}>Nama</th><th className={th}>Peran</th><th className={th}>Sekolah</th><th className={th}>Status</th><th className={th}>Terdaftar</th></tr>}
              {tab === 'sekolah' && <tr><th className={th}>Sekolah</th><th className={th}>Jenjang</th><th className={th}>PIC</th><th className={`${th} text-right`}>Peserta</th><th className={`${th} text-right`}>Kursus</th><th className={`${th} text-right`}>Dokumen</th></tr>}
              {tab === 'kursus' && <tr><th className={th}>Kursus</th><th className={th}>Mentor</th><th className={th}>Sekolah</th><th className={`${th} text-right`}>Siswa</th><th className={`${th} text-right`}>Pertemuan</th><th className={th}>Mulai</th><th className={th}>Status</th></tr>}
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tab === 'pengguna' && rows.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/60">
                  <td className={td}><p className="font-semibold text-slate-800">{u.nama}</p><p className="text-xs text-slate-400">{u.email || 'Tanpa email'}</p></td>
                  <td className={td}><span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#6C63FF]/10 text-[#6C63FF]">{u.role}</span></td>
                  <td className={td}>{u.sekolah || dash}</td>
                  <td className={td}><StatusChip status={u.status} verified={u.terverifikasi} /></td>
                  <td className={`${td} whitespace-nowrap text-slate-500`}>{u.tanggal || dash}</td>
                </tr>
              ))}
              {tab === 'sekolah' && rows.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60">
                  <td className={td}><p className="font-semibold text-slate-800">{s.nama}</p>{s.alamat && <p className="text-xs text-slate-400">{s.alamat}</p>}</td>
                  <td className={td}>{s.jenjang || dash}</td>
                  <td className={td}>{s.pic.length ? s.pic.join(', ') : <span className="text-xs text-amber-600">Belum ada PIC</span>}</td>
                  <td className={`${td} text-right tabular-nums`}>{s.peserta}</td>
                  <td className={`${td} text-right tabular-nums`}>{s.kursus}</td>
                  <td className={`${td} text-right tabular-nums`}>{s.dokumen}</td>
                </tr>
              ))}
              {tab === 'kursus' && rows.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/60">
                  <td className={td}><p className="font-semibold text-slate-800">{c.nama}</p>{c.jenjang && <p className="text-xs text-slate-400">{c.jenjang}</p>}</td>
                  <td className={td}>{c.mentor || dash}</td>
                  <td className={td}>{c.sekolah || dash}</td>
                  <td className={`${td} text-right tabular-nums`}>{c.siswa}</td>
                  <td className={`${td} text-right tabular-nums`}>{c.pertemuan}</td>
                  <td className={`${td} whitespace-nowrap text-slate-500`}>{c.mulai || dash}</td>
                  <td className={td}><span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${c.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{c.status || '—'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager meta={data?.meta} page={page} setPage={setPage} loading={loading} />
    </div>
  );
}

export default function KelolaData() {
  const [tab, setTab] = useState(readTab);
  const [showKlasik, setShowKlasik] = useState(false);
  const { data } = useApi('/admin/kelola-data');

  const pick = (id) => {
    setTab(id);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?tab=${id}`);
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center shadow-lg shadow-[#6C63FF]/20">
          <Database className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Kelola Data</h1>
          <p className="text-sm text-slate-500">Telusuri data pengguna, sekolah, dan kursus.</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id} type="button" role="tab" aria-selected={active} onClick={() => pick(id)}
              className={`p-4 rounded-2xl border text-left transition-all ${active ? 'bg-white border-[#6C63FF] ring-1 ring-[#6C63FF] shadow-sm' : 'bg-white border-slate-100 hover:border-slate-200'}`}
            >
              <div className={`flex items-center gap-2 text-xs font-bold ${active ? 'text-[#6C63FF]' : 'text-slate-500'}`}><Icon className="w-4 h-4" />{label}</div>
              <p className="text-2xl font-bold text-slate-800 mt-1">{data?.counts?.[id]?.toLocaleString('id-ID') ?? '…'}</p>
            </button>
          );
        })}
      </div>

      <DataTable key={tab} tab={tab} />

      {/* Classic panel modules: kept for editing until they exist in the SPA; collapsed and clearly labelled. */}
      {data?.modules?.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
          <button type="button" onClick={() => setShowKlasik((v) => !v)} aria-expanded={showKlasik} className="w-full flex items-center justify-between gap-3 p-4 text-left">
            <span className="flex items-center gap-2.5">
              <Info className="w-4 h-4 text-slate-400" />
              <span>
                <span className="block text-sm font-bold text-slate-700">Tambah / ubah data</span>
                <span className="block text-xs text-slate-500">Formulir tambah & ubah data belum tersedia di tampilan baru; dibuka di panel klasik (tab baru).</span>
              </span>
            </span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showKlasik ? 'rotate-180' : ''}`} />
          </button>
          {showKlasik && (
            <div className="px-4 pb-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-5 border-t border-slate-100 pt-4">
              {data.modules.map((g) => (
                <div key={g.grup}>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">{g.grup}</p>
                  <ul className="space-y-1.5">
                    {g.items.map((m) => (
                      <li key={m.url}>
                        <a href={m.url} target="_blank" rel="noopener" className="text-sm text-slate-600 hover:text-[#6C63FF] inline-flex items-center gap-1.5">
                          {m.label} <ExternalLink className="w-3 h-3 opacity-50" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
