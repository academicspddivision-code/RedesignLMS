import React, { useState } from 'react';
import { Download, FileDown, FileSpreadsheet, FileText } from 'lucide-react';
import { eksporLaporan, hariLalu, isoLokal } from '../../lib/guruApi';
import { Btn, Field, GalatKotak, ModalShell, useSekali } from './ui';

const FORMAT = [
  { id: 'pdf', label: 'PDF', icon: FileText, desc: 'Dokumen cetak' },
  { id: 'xlsx', label: 'Excel', icon: FileSpreadsheet, desc: 'Tabel .xlsx' },
  { id: 'csv', label: 'CSV', icon: FileDown, desc: 'Data mentah' },
];
const DATA = [
  ['laporan', 'Laporan per Pertemuan'],
  ['aktivitas', 'Aktivitas Mengajar'],
  ['kehadiran', 'Kehadiran Siswa'],
  ['nilai', 'Nilai'],
  ['pendaftaran', 'Pendaftaran'],
];

export default function EksporModal({ onClose, notify, bagian }) {
  const [format, setFormat] = useState('xlsx');
  const [from, setFrom] = useState(() => hariLalu(30));
  const [to, setTo] = useState(() => isoLokal());
  const [pilih, setPilih] = useState(() => bagian || DATA.map(([id]) => id));
  const [saving, setSaving] = useState(false);
  const [galat, setGalat] = useState(null);
  const sekali = useSekali();
  const terbalik = Boolean(from && to && to < from);

  const ekspor = async () => {
    setSaving(true);
    setGalat(null);
    try {
      const nama = await eksporLaporan(format, { from, to }, pilih);
      notify('success', `${nama} diunduh.`);
      onClose();
    } catch (err) {
      setGalat(err.message);
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="Ekspor Data" subtitle="File diunduh ke perangkat Anda" icon={Download} onClose={onClose} busy={saving}
      footer={<Btn icon={Download} loading={saving} disabled={terbalik || !pilih.length} onClick={() => sekali(ekspor)}>{saving ? 'Menyiapkan…' : 'Mulai Ekspor'}</Btn>}
    >
      <div className="space-y-5">
        <div>
          <p className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">Format File</p>
          <div className="grid grid-cols-3 gap-3">
            {FORMAT.map(({ id, label, icon: Icon, desc }) => (
              <label key={id} className="cursor-pointer">
                <input type="radio" name="format-ekspor" value={id} checked={format === id} disabled={saving} onChange={() => { setFormat(id); setGalat(null); }} className="sr-only peer" />
                <span className="block border-2 border-slate-200 peer-checked:border-[#6C63FF] peer-checked:bg-indigo-50 peer-focus-visible:ring-2 peer-focus-visible:ring-[#6C63FF]/40 rounded-xl p-4 text-center transition-colors hover:border-slate-300">
                  <Icon className="w-6 h-6 text-slate-600 mx-auto mb-2" />
                  <span className="block text-xs font-bold text-slate-700">{label}</span>
                  <span className="block text-[11px] text-slate-500 mt-0.5">{desc}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Tanggal Mulai">
            {(p) => <input {...p} type="date" disabled={saving} value={from} onChange={(e) => setFrom(e.target.value)} />}
          </Field>
          <Field label="Tanggal Akhir" error={terbalik && 'Tidak boleh sebelum tanggal mulai.'}>
            {(p) => <input {...p} type="date" disabled={saving} value={to} onChange={(e) => setTo(e.target.value)} />}
          </Field>
        </div>
        <fieldset>
          <legend className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">Data yang Diekspor</legend>
          {DATA.map(([id, label]) => (
            <label key={id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 cursor-pointer">
              <input type="checkbox" disabled={saving} checked={pilih.includes(id)} onChange={(e) => setPilih((l) => (e.target.checked ? [...l, id] : l.filter((x) => x !== id)))} className="w-4 h-4 accent-[#6C63FF]" />
              <span className="text-sm text-slate-700">{label}</span>
            </label>
          ))}
          {!pilih.length && <p className="text-xs text-red-600 mt-1">Pilih minimal satu jenis data.</p>}
        </fieldset>
        <GalatKotak>{galat}</GalatKotak>
      </div>
    </ModalShell>
  );
}
