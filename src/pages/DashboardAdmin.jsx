import React from 'react';
import {
  Users, GraduationCap, School, BookOpen, Award, CalendarCheck,
  LifeBuoy, UserPlus, Activity, Briefcase, MailWarning, UserCheck, ArrowRight,
} from 'lucide-react';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';

// Admin dashboard (role 1). Data: GET /api/v1/admin/dashboard.
// Read-only summary; every link stays inside the SPA (Kelola Data, Persetujuan Akun).
export default function DashboardAdmin({ onNavigate }) {
  const { data, loading, error, reload } = useApi('/admin/dashboard');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;

  const k = data.kpi;
  const persenHadir = k.absenHariIni ? Math.round((k.hadirHariIni / k.absenHariIni) * 100) : null;

  const kpis = [
    { label: 'Peserta', value: k.peserta, sub: `${k.pesertaBelumVerifikasi} belum verifikasi email`, icon: Users, color: 'from-[#6C63FF] to-[#8B83FF]' },
    { label: 'Fasilitator / Mentor', value: k.mentor, icon: GraduationCap, color: 'from-[#38BDF8] to-[#0284C7]' },
    { label: 'Akun Sekolah', value: k.sekolah, icon: School, color: 'from-[#34D399] to-[#059669]' },
    { label: 'Karyawan', value: k.karyawan, icon: Briefcase, color: 'from-[#FBBF24] to-[#D97706]' },
  ];
  const ops = [
    { label: 'Kursus aktif', value: `${k.kursusAktif} / ${k.kursusTotal}`, icon: BookOpen },
    { label: 'Pendaftaran kursus', value: k.enrollment, icon: UserPlus },
    { label: 'Kegiatan aktif', value: k.kegiatanAktif, icon: Activity },
    { label: 'Sertifikat terbit', value: k.sertifikatTerbit, icon: Award },
    { label: 'Absensi hari ini', value: k.absenHariIni ? `${k.hadirHariIni} hadir dari ${k.absenHariIni}${persenHadir !== null ? ` (${persenHadir}%)` : ''}` : 'Belum ada', icon: CalendarCheck },
    { label: 'Tiket helpdesk terbuka', value: k.helpdeskOpen, icon: LifeBuoy },
  ];
  const maxDaftar = Math.max(1, ...data.pendaftaran.map((p) => p.jumlah));

  return (
    <div className="w-full pb-10 animate-in fade-in duration-300 font-sans space-y-8">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#7B61FF] to-[#937BFF] rounded-3xl p-8 text-white relative overflow-hidden shadow-md">
        <div className="absolute -right-10 -top-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">Dashboard Admin</h1>
            <p className="text-white/90 text-sm max-w-xl">
              Ringkasan seluruh LMS: pengguna, kursus, kegiatan, dan pendaftar baru.
            </p>
          </div>
          <button type="button" onClick={() => onNavigate?.('admin-pengguna')} className="inline-flex items-center gap-2 bg-white text-[#7B61FF] px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 self-start md:self-auto">
            Data Pengguna <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Self sign-ups waiting for ACC */}
      {k.pendaftarPending > 0 && (
        <button
          type="button" onClick={() => onNavigate?.('persetujuan-akun')}
          className="w-full text-left bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-center gap-4 hover:bg-amber-100/60 transition-colors"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0"><UserCheck className="w-6 h-6" /></div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-amber-900">{k.pendaftarPending} pendaftar menunggu persetujuan</p>
            <p className="text-sm text-amber-800">Periksa dan setujui (ACC) atau tolak akun baru.</p>
          </div>
          <ArrowRight className="w-5 h-5 text-amber-700 flex-shrink-0" />
        </button>
      )}

      {/* User KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpis.map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center text-white flex-shrink-0`}>
              <Icon className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-400">{label}</p>
              <p className="text-2xl font-bold text-slate-800">{value.toLocaleString('id-ID')}</p>
              {sub && <p className="text-[11px] text-slate-400 truncate flex items-center gap-1"><MailWarning className="w-3 h-3" />{sub}</p>}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Operations */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <h2 className="font-bold text-slate-800 mb-4">Aktivitas</h2>
          <ul className="space-y-3">
            {ops.map(({ label, value, icon: Icon }) => (
              <li key={label} className="flex items-center gap-3 text-sm">
                <Icon className="w-4 h-4 text-[#6C63FF] flex-shrink-0" />
                <span className="text-slate-500 flex-1">{label}</span>
                <span className="font-bold text-slate-800 text-right">{typeof value === 'number' ? value.toLocaleString('id-ID') : value}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Sign-ups per month */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <h2 className="font-bold text-slate-800 mb-1">Akun baru per bulan</h2>
          <p className="text-xs text-slate-400 mb-4">6 bulan terakhir</p>
          {data.pendaftaran.every((p) => p.jumlah === 0) ? (
            <p className="text-sm text-slate-400 py-10 text-center">Belum ada akun baru dalam 6 bulan terakhir.</p>
          ) : (
            <div className="h-[180px] flex items-end gap-3 pt-6">
              {data.pendaftaran.map((p) => (
                <div key={p.bulan} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-600">{p.jumlah}</span>
                  <div className="w-full rounded-t-lg bg-gradient-to-t from-[#6C63FF] to-[#A39DFF]" style={{ height: `${Math.max(4, (p.jumlah / maxDaftar) * 100)}%` }} />
                  <span className="text-[11px] text-slate-400">{p.bulan}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Latest accounts */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <h2 className="font-bold text-slate-800 mb-4">Akun terbaru</h2>
          {data.penggunaTerbaru.length === 0 ? (
            <p className="text-sm text-slate-400 py-10 text-center">Belum ada pengguna.</p>
          ) : (
            <ul className="space-y-3">
              {data.penggunaTerbaru.map((u) => (
                <li key={u.id} className="text-sm">
                  <p className="font-semibold text-slate-700 truncate">{u.nama}</p>
                  <p className="text-xs text-slate-400 truncate">{u.role}{u.sekolah ? ` · ${u.sekolah}` : ''} · {u.tanggal}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Quick links (inside the SPA) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { page: 'persetujuan-akun', label: 'Persetujuan Akun', sub: `${k.pendaftarPending ?? 0} menunggu ACC`, icon: UserCheck },
          { page: 'admin-pengguna', label: 'Data Pengguna', sub: `${(k.peserta + k.mentor + k.sekolah + k.karyawan).toLocaleString('id-ID')} akun`, icon: Users },
          { page: 'admin-sekolah', label: 'Data Sekolah', sub: 'Sekolah, PIC & peserta', icon: School },
          { page: 'admin-kursus', label: 'Data Kursus', sub: `${k.kursusAktif} kursus aktif`, icon: BookOpen },
        ].map(({ page, label, sub, icon: Icon }) => (
          <button
            key={label} type="button"
            onClick={() => onNavigate?.(page)}
            className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center gap-4 text-left hover:border-[#6C63FF]/40 hover:shadow-md transition-all"
          >
            <div className="w-11 h-11 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] flex items-center justify-center flex-shrink-0"><Icon className="w-5 h-5" /></div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-slate-800">{label}</p>
              <p className="text-xs text-slate-500 truncate">{sub}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300" />
          </button>
        ))}
      </div>
    </div>
  );
}
