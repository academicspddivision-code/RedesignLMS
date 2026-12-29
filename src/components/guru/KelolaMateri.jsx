import React, { useEffect, useState } from 'react';
import { ExternalLink, FileText, Link as LinkIcon, Plus, Save, Type } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { unggahMateri } from '../../lib/guruApi';
import ApiState from '../ApiState';
import { Btn, Field, GalatKotak, ModalShell, Progres, galatServer, useSekali } from './ui';
import { MateriFields, cekMateri, materiKosong } from './materiForm';

const IKON = { file: FileText, link: LinkIcon, teks: Type };

const SLIDE = {
  processing: ['Slide sedang diproses', 'bg-amber-50 text-amber-700'],
  ready: ['Slide siap', 'bg-emerald-50 text-emerald-700'],
  text: ['Slide tampil sebagai teks', 'bg-slate-100 text-slate-600'],
  failed: ['Slide tidak bisa ditampilkan, siswa mengunduh file', 'bg-red-50 text-red-600'],
};

function MateriModal({ courseId, meetingId, pertemuan, jenis, onClose, onSaved, notify }) {
  const [awal] = useState(() => materiKosong(jenis || 'file'));
  const [m, setM] = useState(awal);
  const [pilihan, setPilihan] = useState(''); // meeting, when the list is not limited to one
  const [errors, setErrors] = useState({});
  const [galat, setGalat] = useState(null);
  const [progres, setProgres] = useState(null);
  const saving = progres !== null;
  const sekali = useSekali();

  const simpan = async () => {
    const e = cekMateri(m);
    setErrors(e);
    setGalat(null);
    if (Object.keys(e).length) return;
    setProgres(0);
    try {
      const res = await unggahMateri(courseId, m, meetingId || pilihan, setProgres);
      notify('success', res.message);
      onSaved();
      onClose();
    } catch (err) {
      setErrors(galatServer(err));
      setGalat(err.message);
      setProgres(null);
      notify('error', err.message);
    }
  };

  return (
    <ModalShell
      title={jenis === 'link' ? 'Tambah Video / Tautan' : 'Unggah Materi'} subtitle="Siswa kelas ini langsung bisa melihatnya" icon={Plus} size="max-w-xl"
      onClose={onClose} busy={saving} dirty={pilihan !== '' || Object.keys(awal).some((k) => m[k] !== awal[k])}
      footer={<Btn type="submit" form="form-materi" icon={Save} loading={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</Btn>}
    >
      <form id="form-materi" onSubmit={(e) => { e.preventDefault(); sekali(simpan); }} noValidate className="space-y-4">
        {!meetingId && pertemuan.length > 0 && (
          <Field label="Pertemuan" error={errors.meeting_id}>
            {(p) => (
              <select {...p} disabled={saving} value={pilihan} onChange={(e) => setPilihan(e.target.value)}>
                <option value="">Materi umum (semua pertemuan)</option>
                {pertemuan.map((x) => <option key={x.id} value={x.id}>Pertemuan {x.nomor} – {x.judul}</option>)}
              </select>
            )}
          </Field>
        )}
        <MateriFields
          value={m} errors={errors} disabled={saving} tipeTetap={Boolean(jenis)}
          onChange={(patch) => { setM((old) => ({ ...old, ...patch })); setErrors({}); }}
        />
        <Progres value={m.tipe === 'file' ? progres : null} />
        <GalatKotak>{galat}</GalatKotak>
      </form>
    </ModalShell>
  );
}

/**
 * Materials of a class: list + "Unggah Materi".
 * meetingId limits it to one meeting; jenis ('file' | 'link') to one kind of material.
 */
export default function KelolaMateri({ courseId, meetingId = null, jenis = null, notify, onChanged }) {
  const { data, loading, error, reload } = useApi(`/classes/${courseId}/materials`);
  const [buka, setBuka] = useState(false);

  const diproses = (data?.data || []).some((m) => m.slides?.status === 'processing');
  useEffect(() => {
    if (!diproses) return undefined;
    const t = setInterval(reload, 4000);
    return () => clearInterval(t);
  }, [diproses, reload]);

  const items = (data?.data || [])
    .filter((m) => meetingId === null || m.meetingId === meetingId)
    .filter((m) => jenis === null || (jenis === 'file' ? m.files.length : m.links.length));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">{data ? `${items.length} materi` : 'Materi'}</p>
        <Btn icon={Plus} disabled={!data} onClick={() => setBuka(true)} className="!text-xs">{jenis === 'link' ? 'Tambah Tautan' : 'Unggah Materi'}</Btn>
      </div>

      {!data ? <ApiState loading={loading} error={error} reload={reload} /> : items.length === 0 ? (
        <div className="text-center py-8">
          <FileText className="w-10 h-10 text-slate-200 mx-auto mb-2" />
          <p className="text-sm text-slate-500">Belum ada materi.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((m) => {
            const Icon = IKON[m.tipe];
            return (
              <li key={m.id} className="flex items-start gap-3 p-3 rounded-xl border border-slate-100">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0"><Icon className="w-5 h-5 text-[#6C63FF]" /></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 break-words">{m.judul}</p>
                  <p className="text-[11px] text-slate-500">{m.pertemuan ? `Pertemuan ${m.pertemuan}` : 'Untuk semua pertemuan'}{m.dibuat ? ` • ${m.dibuat}` : ''}</p>
                  {m.slides && <span className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${SLIDE[m.slides.status][1]}`}>{SLIDE[m.slides.status][0]}{m.slides.status === 'ready' && m.slides.jumlah ? ` (${m.slides.jumlah})` : ''}</span>}
                  {m.catatan && <p className="text-xs text-slate-600 mt-1 whitespace-pre-line break-words">{m.catatan}</p>}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5">
                    {[...m.files.map((f) => [f.nama, f.url]), ...m.links.map((u) => [u, u])].map(([nama, url]) => (
                      <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[#6C63FF] hover:underline inline-flex items-center gap-1 max-w-full">
                        <ExternalLink className="w-3 h-3 flex-shrink-0" /> <span className="truncate">{nama}</span>
                      </a>
                    ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {buka && (
        <MateriModal
          courseId={courseId} meetingId={meetingId} pertemuan={data?.pertemuan || []} jenis={jenis} notify={notify}
          onClose={() => setBuka(false)} onSaved={() => { reload(); onChanged?.(); }}
        />
      )}
    </div>
  );
}
