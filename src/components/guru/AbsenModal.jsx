import React, { useState } from 'react';
import { Clock, MapPin, Save, User, UserCheck, Users } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { simpanAbsensi } from '../../lib/guruApi';
import ApiState from '../ApiState';
import { Btn, ModalShell, useSekali } from './ui';
import Halaman from '../Halaman';

const STATUS = [
  { id: 'hadir', label: 'Hadir', on: 'bg-emerald-500', semua: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' },
  { id: 'izin', label: 'Izin', on: 'bg-yellow-500', semua: 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100' },
  { id: 'sakit', label: 'Sakit', on: 'bg-blue-500', semua: 'bg-blue-50 text-blue-700 hover:bg-blue-100' },
  { id: 'alpha', label: 'Alpha', on: 'bg-red-500', semua: 'bg-red-50 text-red-700 hover:bg-red-100' },
];

/** Attendance of today's meeting. Starts from what is already saved, otherwise "hadir". */
export default function AbsenModal({ jadwal, onClose, onSaved, notify }) {
  const { data, loading, error, reload } = useApi(`/mentor/kelas/${jadwal.courseId}`);
  const [ubah, setUbah] = useState({});
  const [saving, setSaving] = useState(false);

  const sekali = useSekali();

  const siswa = data?.siswa || [];
  const tersimpan = data?.absensi?.[jadwal.id] || {};
  const status = Object.fromEntries(siswa.map((s) => [s.id, ubah[s.id] || tersimpan[s.id] || 'hadir']));

  const simpan = async () => {
    setSaving(true);
    try {
      const res = await simpanAbsensi(jadwal.courseId, jadwal.id, status);
      notify('success', res.message || 'Absensi tersimpan.');
      onSaved();
      onClose();
    } catch (err) {
      notify('error', err.message);
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="Absensi Kelas" subtitle={Object.keys(tersimpan).length ? 'Sudah pernah diabsen, Anda sedang mengubahnya' : 'Belum diabsen'} icon={UserCheck}
      onClose={onClose} busy={saving} dirty={Object.keys(ubah).length > 0}
      footer={<Btn icon={Save} loading={saving} disabled={!siswa.length} onClick={() => sekali(simpan)}>Simpan Absensi</Btn>}
    >
      {!data ? <ApiState loading={loading} error={error} reload={reload} /> : (
        <div className="space-y-5">
          <div className="bg-[#6C63FF]/5 border border-[#6C63FF]/20 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold text-slate-800">{jadwal.judul}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-600">
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {jadwal.lokasi}</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {jadwal.waktu} WIB</span>
                <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {siswa.length} siswa</span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-[10px] text-slate-500 uppercase font-bold">Hadir</p>
              <p className="text-lg font-bold text-[#6C63FF]">{Object.values(status).filter((s) => s === 'hadir').length}/{siswa.length}</p>
            </div>
          </div>

          {siswa.length === 0 ? (
            <div className="text-center py-8">
              <User className="w-10 h-10 text-slate-200 mx-auto mb-2" />
              <p className="text-sm text-slate-500">Belum ada siswa di kelas ini.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {STATUS.map((st) => (
                  <button key={st.id} type="button" disabled={saving} onClick={() => setUbah(Object.fromEntries(siswa.map((s) => [s.id, st.id])))} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors disabled:opacity-60 ${st.semua}`}>
                    {st.label} Semua
                  </button>
                ))}
              </div>
              <Halaman rows={siswa}>{(tampil) => (
                <div className="space-y-2">
                  {tampil.map((s) => (
                    <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100">
                      <div className="hidden sm:flex w-10 h-10 rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] items-center justify-center text-white font-bold text-sm flex-shrink-0">{s.nama.charAt(0)}</div>
                      <p className="flex-1 min-w-0 font-semibold text-slate-800 text-sm truncate">{s.nama}</p>
                      <div role="radiogroup" aria-label={`Status ${s.nama}`} className="flex items-center gap-1.5 flex-shrink-0">
                        {STATUS.map((st) => (
                          <button
                            key={st.id} type="button" role="radio" aria-checked={status[s.id] === st.id} aria-label={st.label} title={st.label} disabled={saving}
                            onClick={() => setUbah((u) => ({ ...u, [s.id]: st.id }))}
                            className={`w-8 h-8 rounded-lg font-bold text-xs transition-colors ${status[s.id] === st.id ? `${st.on} text-white shadow-md` : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                          >
                            {st.label[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}</Halaman>
            </>
          )}
        </div>
      )}
    </ModalShell>
  );
}
