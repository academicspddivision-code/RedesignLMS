import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, ExternalLink, FileText, Loader2, XCircle } from 'lucide-react';
import { apiBlob, apiDownload } from '../../lib/api';
import { formatTanggal } from '../../lib/guruApi';
import { Btn, GalatKotak } from './ui';

const JUDUL = 'text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide';

/** Text with its http(s) addresses as links. */
function TeksTautan({ children }) {
  return String(children).split(/(https?:\/\/[^\s<>"]+)/i).map((t, i) => (i % 2
    ? <a key={i} href={t} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#6C63FF] hover:underline break-all">{t}</a>
    : t));
}

function Berkas({ file }) {
  const [src, setSrc] = useState(null);
  const [galat, setGalat] = useState(null);
  const [unduh, setUnduh] = useState(false);
  const pratinjau = file.ada && file.jenis !== 'lain';

  useEffect(() => {
    if (!pratinjau) return undefined;
    let live = true;
    let href = null;
    setSrc(null);
    setGalat(null);
    apiBlob(file.url).then((b) => {
      if (!live) return;
      href = URL.createObjectURL(b);
      setSrc(href);
    }).catch((e) => live && setGalat(e.message));
    return () => { live = false; if (href) URL.revokeObjectURL(href); };
  }, [file.url, pratinjau]);

  const simpan = async () => {
    setUnduh(true);
    setGalat(null);
    try { await apiDownload(file.url, undefined, file.nama); } catch (e) { setGalat(e.message); } finally { setUnduh(false); }
  };

  return (
    <div>
      <p className={JUDUL}>Berkas</p>
      <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-white border border-slate-200">
        <FileText className="w-5 h-5 text-[#6C63FF] flex-shrink-0" />
        <p className="flex-1 min-w-0 basis-40 text-sm font-semibold text-slate-800 break-all">{file.nama}</p>
        {file.ada && (
          <>
            {src && <a href={src} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 inline-flex items-center gap-1.5"><ExternalLink className="w-3.5 h-3.5" />Buka penuh</a>}
            <Btn variant="secondary" icon={Download} className="!text-xs !px-3 !py-1.5" loading={unduh} onClick={simpan}>Unduh</Btn>
          </>
        )}
      </div>
      {!file.ada && <p className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">Berkas ini sudah tidak ada di server. Minta murid mengunggah ulang jawabannya.</p>}
      {galat && <div className="mt-2"><GalatKotak>{galat}</GalatKotak></div>}
      {pratinjau && !galat && (
        <div className="mt-2">
          {!src ? <p className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" />Memuat berkas…</p>
            : file.jenis === 'pdf' ? <iframe src={src} title={`Jawaban ${file.nama}`} className="w-full h-[28vh] min-h-44 lg:h-[42vh] rounded-xl border border-slate-200 bg-white" />
              : <img src={src} alt={`Jawaban ${file.nama}`} className="max-w-full max-h-[28vh] lg:max-h-[42vh] mx-auto rounded-xl border border-slate-200 bg-white" />}
        </div>
      )}
    </div>
  );
}

function Kuis({ kuis }) {
  return (
    <div>
      <p className={JUDUL}>Jawaban kuis ({kuis.filter((q) => q.dipilih === q.benar).length} dari {kuis.length} benar)</p>
      <ol className="space-y-2">
        {kuis.map((q, i) => {
          const tepat = q.dipilih === q.benar;
          const Icon = tepat ? CheckCircle2 : XCircle;
          return (
            <li key={q.id} className="p-3 rounded-xl bg-white border border-slate-200 text-sm">
              <p className="font-semibold text-slate-800 break-words">{i + 1}. {q.soal}</p>
              <p className={`mt-1 flex items-start gap-1.5 ${tepat ? 'text-emerald-700' : 'text-red-600'}`}><Icon className="w-4 h-4 mt-0.5 flex-shrink-0" /><span className="break-words min-w-0">{q.opsi[q.dipilih] ?? 'Tidak dijawab'}</span></p>
              {!tepat && <p className="mt-1 text-xs text-slate-600 break-words">Jawaban benar: {q.opsi[q.benar]}</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Everything a student handed in. jawaban: PresentsSubmission::presentJawaban() of the API. */
export default function JawabanMurid({ jawaban: j }) {
  const link = /^https?:\/\//i.test(j.link || '') ? j.link : null;
  return (
    <section aria-label="Jawaban murid" className="bg-slate-50 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-slate-800">Jawaban Murid</h4>
        <p className="text-xs text-slate-500">Dikumpulkan {formatTanggal(j.dikumpulkan, true)}{j.terlambat && <span className="ml-2 font-bold text-red-600">Terlambat</span>}</p>
      </div>
      {j.file && <Berkas key={j.file.url} file={j.file} />}
      {j.link && (
        <div>
          <p className={JUDUL}>Tautan</p>
          <p className="p-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 break-all">{link ? <TeksTautan>{link}</TeksTautan> : j.link}</p>
        </div>
      )}
      {j.kuis.length > 0 && <Kuis kuis={j.kuis} />}
      {j.catatan && (
        <div>
          <p className={JUDUL}>Jawaban tertulis / catatan murid</p>
          <p className="p-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 whitespace-pre-line break-words"><TeksTautan>{j.catatan}</TeksTautan></p>
        </div>
      )}
      {!j.file && !j.link && !j.catatan && !j.kuis.length && <p className="text-sm text-slate-500">Murid mengumpulkan tanpa isi.</p>}
    </section>
  );
}
