import React, { useEffect, useState } from 'react';
import {
  Search,
  CheckCircle,
  Clock,
  BookOpen,
  CalendarCheck,
  Loader2
} from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';

// Status values allowed by attendances.status (same as AttendanceController@store)
const STATUS_OPTIONS = [
  { key: 'Hadir', label: 'Hadir', color: '#51C759' },
  { key: 'Izin', label: 'Izin', color: '#FFCA3A' },
  { key: 'Sakit', label: 'Sakit', color: '#EE5D50' },
];

function AbsenHariIniView({ apiData, reload }) {
  const [kehadiran, setKehadiran] = useState('Hadir');
  const [search, setSearch] = useState('');
  const [selectedKey, setSelectedKey] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'ok' | 'error', text }
  const [clock, setClock] = useState(apiData.jam);

  const options = apiData.options || [];
  const keyOf = (o) => `${o.type}-${o.id}`;
  const pending = options.filter((o) => !o.sudahAbsen);
  const selected = options.find((o) => keyOf(o) === selectedKey) || null;
  const visible = options.filter((o) => String(o.nama ?? '').toLowerCase().includes(search.toLowerCase()));

  // Pick the first class/activity not yet attended by default
  useEffect(() => {
    if (!selectedKey && pending[0]) setSelectedKey(keyOf(pending[0]));
  }, [selectedKey, pending]);

  // Live clock (local time of the device)
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClock(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    };
    tick();
    const t = setInterval(tick, 15000);
    return () => clearInterval(t);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected || selected.sudahAbsen) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const body = { status: kehadiran };
      if (selected.type === 'course') body.course_id = selected.id;
      else body.activity_id = selected.id;
      const res = await api.post('/peserta/absen', body);
      setMessage({ type: 'ok', text: res.message || 'Absensi berhasil disimpan.' });
      setSelectedKey(null);
      reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-white pb-20">
      <div className="w-full px-6 sm:px-10 lg:px-12 font-sans pt-8">

        {/* --- HEADER & PENCARIAN --- */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Absen Hari Ini</h1>
            <p className="text-slate-500 font-medium">{apiData.tanggal}</p>
          </div>

          <div className="relative w-full md:w-64">
            <input
              type="text"
              placeholder="Cari kelas / kegiatan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-[#7B61FF] transition-colors"
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>
        </div>

        {/* --- FORM ABSEN HARI INI --- */}
        <div className="max-w-3xl mx-auto">
          <div className="bg-white rounded-3xl p-8 md:p-10 border border-slate-200 shadow-sm">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Presensi Kehadiran</h2>
              <p className="text-slate-500">{apiData.tanggal}</p>

              <div className="flex justify-center items-center gap-2 mt-6">
                <div className="bg-blue-50 text-blue-600 px-6 py-3 rounded-2xl flex items-center gap-3 font-mono text-3xl font-bold tracking-wider">
                  <Clock className="w-6 h-6" />
                  {clock} WIB
                </div>
              </div>
            </div>

            {message && (
              <div className={`mb-6 px-4 py-3 rounded-xl text-sm font-bold ${message.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
                {message.text}
              </div>
            )}

            {options.length === 0 ? (
              <div className="text-center py-10 text-slate-400">
                <CalendarCheck className="w-10 h-10 mx-auto mb-3" />
                <p className="font-bold">Tidak ada kelas atau kegiatan aktif untuk diabsen.</p>
              </div>
            ) : (
            <form className="space-y-8" onSubmit={handleSubmit}>

              {/* Pilih Kelas / Kegiatan */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-4">Pilih Kelas / Kegiatan:</label>
                <div className="space-y-3">
                  {visible.length === 0 && <p className="text-sm text-slate-400">Tidak ada yang cocok dengan pencarian.</p>}
                  {visible.map((o) => {
                    const active = keyOf(o) === selectedKey;
                    return (
                      <button
                        type="button"
                        key={keyOf(o)}
                        disabled={o.sudahAbsen}
                        onClick={() => setSelectedKey(keyOf(o))}
                        className={`w-full text-left rounded-2xl border-2 px-4 py-3 flex items-center justify-between gap-3 transition-all ${
                          o.sudahAbsen ? 'border-slate-100 bg-slate-50 cursor-not-allowed' :
                          active ? 'border-[#7B61FF] bg-[#7B61FF]/5' : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          {o.type === 'course' ? <BookOpen className="w-5 h-5 text-[#7B61FF]" /> : <CalendarCheck className="w-5 h-5 text-orange-400" />}
                          <span>
                            <span className={`block font-bold ${o.sudahAbsen ? 'text-slate-400' : 'text-slate-700'}`}>{o.nama}</span>
                            <span className="block text-xs text-slate-400">{o.type === 'course' ? 'Kursus' : 'Kegiatan'}</span>
                          </span>
                        </span>
                        {o.sudahAbsen && (
                          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">Sudah absen: {o.status}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Opsi Kehadiran */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-4">Pilih Status Kehadiran:</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {STATUS_OPTIONS.map((s) => {
                    const on = kehadiran === s.key;
                    return (
                      <div
                        key={s.key}
                        onClick={() => setKehadiran(s.key)}
                        className="cursor-pointer rounded-2xl border-2 p-4 flex flex-col items-center gap-2 transition-all"
                        style={on ? { borderColor: s.color, backgroundColor: `${s.color}1A` } : { borderColor: '#e2e8f0' }}
                      >
                        <div className="w-6 h-6 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: on ? s.color : '#e2e8f0' }}>
                          {on && <CheckCircle className="w-4 h-4" />}
                        </div>
                        <span className="font-bold" style={{ color: on ? s.color : '#475569' }}>{s.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tombol Submit */}
              <button
                type="submit"
                disabled={!selected || selected.sudahAbsen || submitting}
                className="w-full bg-[#7B61FF] hover:bg-[#6C63FF] text-white font-bold py-4 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                {pending.length === 0 ? 'Semua sudah diabsen hari ini' : 'Simpan Kehadiran Hari Ini'}
              </button>
            </form>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

// Loads /peserta/absen-hari-ini (Laravel API) and hands it to the page as `apiData`.
export default function AbsenHariIni(props) {
  const { data, loading, error, reload } = useApi('/peserta/absen-hari-ini');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <AbsenHariIniView {...props} apiData={data} reload={reload} />;
}
