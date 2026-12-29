import React, { useEffect, useState } from 'react';
import {
  Search,
  CheckCircle,
  Clock,
  BookOpen,
  CalendarCheck,
  Camera,
  Loader2,
  X
} from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import ApiState from '../components/ApiState';

// Status values allowed by attendances.status (same as AttendanceController@store)
const STATUS_OPTIONS = [
  { key: 'Hadir', label: 'Hadir', color: '#51C759' },
  { key: 'Izin', label: 'Izin', color: '#FFCA3A' },
  { key: 'Sakit', label: 'Sakit', color: '#3B82F6' },
  { key: 'Tidak Hadir', label: 'Alfa', color: '#EE5D50' },
];

// Phone photos are several MB: shrink to max 1280px JPEG before sending
async function kecilkanFoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('File ini bukan gambar yang bisa dibaca.')); i.src = url; });
    const k = Math.min(1, 1280 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  } finally { URL.revokeObjectURL(url); }
}

function AbsenHariIniView({ apiData, reload }) {
  const [kehadiran, setKehadiran] = useState('Hadir');
  const [catatan, setCatatan] = useState('');
  const [foto, setFoto] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedKey, setSelectedKey] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'ok' | 'error', text }
  const [clock, setClock] = useState(apiData.jam);

  const options = apiData.options || [];
  const keyOf = (o) => `${o.type}-${o.id}-${o.meetingId || 0}`;
  const pending = options.filter((o) => !o.sudahAbsen);
  const selected = options.find((o) => keyOf(o) === selectedKey) || null;
  const visible = options.filter((o) => `${o.nama} ${o.pertemuan || ''}`.toLowerCase().includes(search.toLowerCase()));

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

  const pilihFoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { setFoto(await kecilkanFoto(file)); setMessage(null); } catch (err) { setMessage({ type: 'error', text: err.message }); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected || selected.sudahAbsen) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const body = { status: kehadiran, catatan: catatan.trim() || null, photo_capture: foto };
      if (selected.type === 'course') { body.course_id = selected.id; body.meeting_id = selected.meetingId; }
      else body.activity_id = selected.id;
      const res = await api.post('/peserta/absen', body);
      setMessage({ type: 'ok', text: res.message || 'Absensi berhasil disimpan.' });
      setSelectedKey(null);
      setKehadiran('Hadir');
      setCatatan('');
      setFoto(null);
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
                            <span className="block text-xs text-slate-400">{o.type === 'course' ? (o.pertemuan || 'Kursus') : 'Kegiatan'}{o.waktu ? ` · ${o.waktu}` : ''}</span>
                          </span>
                        </span>
                        {o.sudahAbsen && (
                          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full" title={o.dicatatOleh ? `Dicatat ${o.dicatatOleh}` : undefined}>Tercatat: {o.status === 'Tidak Hadir' ? 'Alfa' : o.status}{o.absenAt ? ` · ${o.absenAt}` : ''}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Opsi Kehadiran */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-4">Pilih Status Kehadiran:</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {STATUS_OPTIONS.map((s) => {
                    const on = kehadiran === s.key;
                    return (
                      <button
                        type="button"
                        key={s.key}
                        aria-pressed={on}
                        onClick={() => setKehadiran(s.key)}
                        className="cursor-pointer rounded-2xl border-2 p-4 flex flex-col items-center gap-2 transition-all"
                        style={on ? { borderColor: s.color, backgroundColor: `${s.color}1A` } : { borderColor: '#e2e8f0' }}
                      >
                        <div className="w-6 h-6 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: on ? s.color : '#e2e8f0' }}>
                          {on && <CheckCircle className="w-4 h-4" />}
                        </div>
                        <span className="font-bold" style={{ color: on ? s.color : '#475569' }}>{s.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Catatan & bukti foto (opsional) */}
              <div className="grid sm:grid-cols-[1fr_auto] gap-4 items-start">
                <div>
                  <label htmlFor="catatan-absen" className="block text-sm font-bold text-slate-700 mb-2">{kehadiran === 'Hadir' ? 'Catatan' : 'Alasan'} (opsional)</label>
                  <textarea id="catatan-absen" rows={3} maxLength={1000} value={catatan} onChange={(e) => setCatatan(e.target.value)}
                    placeholder={kehadiran === 'Hadir' ? 'Tulis bila ada yang perlu diketahui mentor' : 'Contoh: sakit demam, surat dokter terlampir'}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-[#7B61FF]" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-700 mb-2">Bukti foto (opsional)</p>
                  {foto ? (
                    <div className="relative w-36">
                      <img src={foto} alt="Bukti absensi" className="w-36 h-24 object-cover rounded-xl border border-slate-200" />
                      <button type="button" aria-label="Hapus foto" onClick={() => setFoto(null)} className="absolute -top-2 -right-2 p-1 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-red-500"><X className="w-4 h-4" /></button>
                    </div>
                  ) : (
                    <label className="w-36 h-24 rounded-xl border-2 border-dashed border-slate-200 hover:border-[#7B61FF] focus-within:border-[#7B61FF] text-slate-500 text-xs font-semibold flex flex-col items-center justify-center gap-1.5 cursor-pointer">
                      <Camera className="w-5 h-5" />Ambil / pilih foto
                      <input type="file" accept="image/*" className="sr-only" onChange={pilihFoto} />
                    </label>
                  )}
                </div>
              </div>

              {/* Tombol Submit */}
              <button
                type="submit"
                disabled={!selected || selected.sudahAbsen || submitting}
                className="w-full bg-[#7B61FF] hover:bg-[#6C63FF] text-white font-bold py-4 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                {pending.length === 0 ? 'Semua sudah tercatat hari ini' : selected ? `Simpan: ${STATUS_OPTIONS.find((s) => s.key === kehadiran).label}` : 'Pilih kelas atau kegiatan dulu'}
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
