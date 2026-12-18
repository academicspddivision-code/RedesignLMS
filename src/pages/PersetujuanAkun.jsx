import React, { useEffect, useState } from 'react';
import {
  UserCheck, Search, Check, X, Loader2, Clock, CheckCircle2, XCircle, Mail, Phone, School,
  GraduationCap, Presentation, ChevronLeft, ChevronRight, Inbox, AlertCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';

/*
 * Admin: review of self-registered accounts (ACC).
 *   GET  /api/v1/admin/pendaftar?status=&role=&q=&page=
 *   POST /api/v1/admin/pendaftar/{id}/approve  { sekolahId?, buatSekolah? }
 *   POST /api/v1/admin/pendaftar/{id}/reject   { alasan? }
 */

const STATUS_TABS = [
  { value: 'pending', label: 'Menunggu', icon: Clock, tone: 'text-amber-700 bg-amber-50 border-amber-200' },
  { value: 'approved', label: 'Disetujui', icon: CheckCircle2, tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { value: 'rejected', label: 'Ditolak', icon: XCircle, tone: 'text-red-700 bg-red-50 border-red-200' },
];
const ROLE_FILTERS = [
  { value: 'all', label: 'Semua peran' },
  { value: 'siswa', label: 'Siswa' },
  { value: 'guru', label: 'Guru / Mentor' },
  { value: 'sekolah', label: 'Sekolah' },
];
const ROLE_ICON = { siswa: GraduationCap, guru: Presentation, sekolah: School };

function StatusBadge({ status }) {
  const t = STATUS_TABS.find((s) => s.value === status) || STATUS_TABS[1];
  const Icon = t.icon;
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${t.tone}`}><Icon className="w-3 h-3" />{t.label}</span>;
}

function Info({ label, children }) {
  if (!children) return null;
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="text-sm text-slate-700 break-words">{children}</p>
    </div>
  );
}

// Approve / reject dialog.
function ReviewDialog({ item, action, sekolahOptions, onClose, onDone }) {
  const needsSchool = action === 'approve' && (item.role === 'siswa' || item.role === 'sekolah');
  const [sekolahId, setSekolahId] = useState(
    item.sekolahTerhubung?.id ? String(item.sekolahTerhubung.id) : item.sekolahDiminta?.id ? String(item.sekolahDiminta.id) : ''
  );
  const [buatSekolah, setBuatSekolah] = useState(false);
  const [alasan, setAlasan] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const submit = async () => {
    setBusy(true); setErr('');
    try {
      const res = action === 'approve'
        ? await api.post(`/admin/pendaftar/${item.id}/approve`, {
          sekolahId: !buatSekolah && sekolahId ? Number(sekolahId) : null,
          buatSekolah: item.role === 'sekolah' && buatSekolah,
        })
        : await api.post(`/admin/pendaftar/${item.id}/reject`, { alasan: alasan.trim() || null });
      onDone(res.message);
    } catch (e) {
      setErr(e.message || 'Gagal memproses.');
      setBusy(false);
    }
  };

  const approve = action === 'approve';
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="review-title">
      <div className="absolute inset-0 bg-slate-900/40" onClick={() => !busy && onClose()} />
      <div className="relative w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
        <h2 id="review-title" className="text-lg font-bold text-slate-800">{approve ? 'Setujui (ACC) akun?' : 'Tolak pendaftaran?'}</h2>
        <p className="text-sm text-slate-500 mt-1"><strong className="text-slate-700">{item.nama}</strong> · {item.roleLabel} · {item.email}</p>

        {approve && (
          <p className="mt-4 text-sm text-slate-600">Setelah disetujui, akun langsung bisa login (sekaligus dianggap terverifikasi).</p>
        )}

        {needsSchool && (
          <div className="mt-4 space-y-3">
            <label className="block text-xs font-bold text-slate-700">
              Tautkan ke sekolah {item.role === 'siswa' ? '(opsional)' : ''}
            </label>
            {item.role === 'sekolah' && item.namaSekolahBaru && (
              <p className="text-xs text-slate-500">
                Sekolah yang diisi pendaftar: <strong className="text-slate-700">{item.namaSekolahBaru}</strong>
                {item.jenjangSekolahBaru && <> · {item.jenjangSekolahBaru}</>}
                {item.alamatSekolahBaru && <> · {item.alamatSekolahBaru}</>}
              </p>
            )}
            {item.role === 'siswa' && !item.sekolahDiminta && item.instansi && (
              <p className="text-xs text-slate-500">Asal sekolah yang ditulis pendaftar: <strong className="text-slate-700">{item.instansi}</strong></p>
            )}
            <select
              value={sekolahId} onChange={(e) => setSekolahId(e.target.value)} disabled={busy || buatSekolah}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 bg-white focus:border-[#6C63FF] outline-none disabled:bg-slate-50"
            >
              <option value="">— Belum ditautkan —</option>
              {sekolahOptions.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
            </select>
            {item.role === 'sekolah' && (
              <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
                <input type="checkbox" checked={buatSekolah} onChange={(e) => setBuatSekolah(e.target.checked)} disabled={busy} className="mt-0.5 rounded border-slate-300" />
                <span>Buat data sekolah baru dari nama yang diisi pendaftar (bila belum ada di daftar).</span>
              </label>
            )}
            {item.role === 'sekolah' && !sekolahId && !buatSekolah && (
              <p className="text-[11px] text-amber-700">Akun sekolah tanpa tautan bisa login, tetapi datanya kosong sampai ditautkan.</p>
            )}
          </div>
        )}

        {!approve && (
          <div className="mt-4">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Alasan penolakan (opsional, ditampilkan saat pendaftar mencoba login)</label>
            <textarea
              value={alasan} onChange={(e) => setAlasan(e.target.value)} rows={3} maxLength={500} disabled={busy}
              placeholder="Contoh: data sekolah tidak dapat diverifikasi."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] outline-none resize-none"
            />
          </div>
        )}

        {err && <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex gap-2"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{err}</div>}

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50">Batal</button>
          <button
            type="button" onClick={submit} disabled={busy}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold text-white inline-flex items-center justify-center gap-2 disabled:opacity-60 ${approve ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'}`}
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : approve ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
            {approve ? 'Setujui' : 'Tolak'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PersetujuanAkun() {
  const [status, setStatus] = useState('pending');
  const [role, setRole] = useState('all');
  const [qInput, setQInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { item, action }
  const [flash, setFlash] = useState('');

  // Debounce the search box.
  useEffect(() => {
    const t = setTimeout(() => { setQ(qInput.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [qInput]);

  const { data, loading, error, reload } = useApi('/admin/pendaftar', { status, role, q, page });

  const pick = (setter) => (v) => { setter(v); setPage(1); };

  const done = (message) => {
    setDialog(null);
    setFlash(message);
    reload();
    setTimeout(() => setFlash(''), 5000);
  };

  const counts = data?.counts || { pending: 0, approved: 0, rejected: 0 };
  const items = data?.data || [];
  const meta = data?.meta;

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center shadow-lg shadow-[#6C63FF]/20">
            <UserCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Persetujuan Akun</h1>
            <p className="text-sm text-slate-500">Periksa pendaftar baru, lalu setujui (ACC) atau tolak.</p>
          </div>
        </div>
      </div>

      {/* Status tabs with counts */}
      <div className="grid grid-cols-3 gap-3">
        {STATUS_TABS.map(({ value, label, icon: Icon }) => {
          const active = status === value;
          return (
            <button
              key={value} type="button" onClick={() => pick(setStatus)(value)} aria-pressed={active}
              className={`p-4 rounded-2xl border text-left transition-all ${active ? 'bg-white border-[#6C63FF] ring-1 ring-[#6C63FF] shadow-sm' : 'bg-white border-slate-100 hover:border-slate-200'}`}
            >
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500"><Icon className="w-4 h-4" />{label}</div>
              <p className="text-2xl font-bold text-slate-800 mt-1">{counts[value]}</p>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Cari nama, email, atau instansi…"
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] outline-none"
          />
        </div>
        <select
          value={role} onChange={(e) => pick(setRole)(e.target.value)} aria-label="Filter peran"
          className="sm:w-52 px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 bg-white focus:border-[#6C63FF] outline-none"
        >
          {ROLE_FILTERS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>

      {flash && (
        <div role="status" className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {flash}
        </div>
      )}

      {!data && (loading || error) ? (
        <ApiState loading={loading} error={error} reload={reload} />
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 py-16 flex flex-col items-center text-slate-400">
          <Inbox className="w-10 h-10" />
          <p className="mt-3 text-sm font-medium">
            {status === 'pending' ? 'Tidak ada pendaftar yang menunggu persetujuan.' : 'Tidak ada akun dengan filter ini.'}
          </p>
        </div>
      ) : (
        <div className={`space-y-3 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {items.map((it) => {
            const RoleIcon = ROLE_ICON[it.role] || UserCheck;
            return (
              <div key={it.id} className="bg-white rounded-2xl border border-slate-100 p-5">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] flex items-center justify-center shrink-0"><RoleIcon className="w-5 h-5" /></div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-800">{it.nama}</h3>
                        <StatusBadge status={it.status} />
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">{it.roleLabel}</span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mt-1">
                        <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{it.email}</span>
                        {it.noWhatsapp && <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{it.noWhatsapp}</span>}
                        <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />Daftar {it.tanggalDaftar}</span>
                      </div>
                    </div>
                  </div>
                  {(it.status === 'pending' || it.status === 'rejected') && (
                    <div className="flex gap-2 shrink-0">
                      <button type="button" onClick={() => setDialog({ item: it, action: 'approve' })} className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
                        <Check className="w-4 h-4" /> ACC
                      </button>
                      {it.status === 'pending' && (
                        <button type="button" onClick={() => setDialog({ item: it, action: 'reject' })} className="px-3.5 py-2 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-bold inline-flex items-center gap-1.5">
                          <X className="w-4 h-4" /> Tolak
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100">
                  <Info label="Sekolah dipilih">{it.sekolahDiminta?.nama}</Info>
                  <Info label={it.role === 'sekolah' ? 'Nama sekolah' : 'Instansi / asal sekolah'}>{it.namaSekolahBaru || it.instansi}</Info>
                  <Info label="Tertaut ke sekolah">{it.sekolahTerhubung?.nama}</Info>
                  <Info label="Jenjang / Kelas">{[it.jenjang, it.kelas].filter(Boolean).join(' · ')}</Info>
                  <Info label="Bidang pengajaran">{it.bidangPengajaran}</Info>
                  <Info label="Jabatan">{it.jabatan}</Info>
                  <Info label="Jenjang / alamat sekolah">{[it.jenjangSekolahBaru, it.alamatSekolahBaru].filter(Boolean).join(' · ')}</Info>
                  <Info label="Sumber">{it.sumber}</Info>
                  <Info label={it.status === 'rejected' ? 'Ditolak oleh' : 'Diproses oleh'}>
                    {it.diprosesOleh ? `${it.diprosesOleh}${it.diprosesPada ? ` · ${it.diprosesPada}` : ''}` : null}
                  </Info>
                  {it.catatan && <div className="col-span-2 md:col-span-4"><Info label="Alasan penolakan">{it.catatan}</Info></div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {meta && meta.lastPage > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>Halaman {meta.page} dari {meta.lastPage} · {meta.total} akun</span>
          <div className="flex gap-2">
            <button type="button" disabled={meta.page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white disabled:opacity-40 inline-flex items-center gap-1"><ChevronLeft className="w-4 h-4" />Sebelumnya</button>
            <button type="button" disabled={meta.page >= meta.lastPage || loading} onClick={() => setPage((p) => p + 1)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white disabled:opacity-40 inline-flex items-center gap-1">Berikutnya<ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      {dialog && (
        <ReviewDialog
          item={dialog.item} action={dialog.action} sekolahOptions={data?.sekolahOptions || []}
          onClose={() => setDialog(null)} onDone={done}
        />
      )}
    </div>
  );
}
