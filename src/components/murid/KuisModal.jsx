import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, Send, XCircle } from 'lucide-react';
import { kirimKuis } from '../../lib/muridApi';
import { Btn, GalatKotak, ModalShell, useSekali } from '../guru/ui';

/** Multiple-choice quiz. The answer key only arrives with the result, after sending. */
export default function KuisModal({ courseId, kuis, onSelesai, onClose, notify }) {
  const [jawab, setJawab] = useState({});
  const [galat, setGalat] = useState(null);
  const [kirim, setKirim] = useState(false);
  const sekali = useSekali();
  const s = kuis.submission;
  const hasil = Object.fromEntries((s?.answers || []).map((a) => [a.question_id, a]));
  const terisi = Object.keys(jawab).length;

  const kirimkan = () => sekali(async () => {
    if (terisi < kuis.questions.length) {
      setGalat(`Masih ada ${kuis.questions.length - terisi} soal yang belum dijawab.`);
      return;
    }
    setGalat(null);
    setKirim(true);
    try {
      const res = await kirimKuis(courseId, kuis.id, jawab);
      onSelesai(res.data);
      notify('success', res.message);
    } catch (err) {
      setGalat(err.message);
    } finally {
      setKirim(false);
    }
  });

  return (
    <ModalShell
      title={kuis.title} subtitle={`${kuis.questions.length} soal pilihan ganda`} icon={HelpCircle} size="max-w-2xl"
      onClose={onClose} busy={kirim} dirty={!s && terisi > 0}
      footer={!s && <Btn icon={Send} loading={kirim} onClick={kirimkan}>Kirim Jawaban</Btn>}
    >
      <div data-atas-viewer className="space-y-6">
        {s ? (
          <div role="status" className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-indigo-50 border border-indigo-100">
            <div>
              <p className="font-bold text-slate-800">Kuis selesai</p>
              <p className="text-xs text-slate-600 mt-0.5">{s.answers ? `${s.answers.filter((a) => a.answer === a.correct).length} dari ${s.answers.length} jawaban benar` : 'Jawaban tersimpan'}</p>
            </div>
            <span className="text-3xl font-bold text-[#7B61FF]">{s.score ?? '-'}</span>
          </div>
        ) : kuis.description && <p className="text-sm text-slate-600 whitespace-pre-line">{kuis.description}</p>}

        {kuis.questions.map((q, no) => {
          const h = hasil[q.id];
          return (
            <fieldset key={q.id} disabled={Boolean(s) || kirim}>
              <legend className="font-bold text-sm text-slate-800 mb-3">{no + 1}. {q.text}</legend>
              <div className="space-y-2">
                {q.options.map((teks, i) => {
                  const dipilih = h ? h.answer === i : jawab[q.id] === i;
                  const benar = h && h.correct === i;
                  return (
                    <label key={i} className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-sm transition-colors ${s ? '' : 'cursor-pointer hover:border-[#7B61FF]/50'} ${
                      benar ? 'border-emerald-400 bg-emerald-50' : h && dipilih ? 'border-red-300 bg-red-50' : dipilih ? 'border-[#7B61FF] bg-indigo-50' : 'border-slate-200'}`}>
                      <input type="radio" name={`q-${kuis.id}-${q.id}`} checked={dipilih} onChange={() => { setJawab((j) => ({ ...j, [q.id]: i })); setGalat(null); }} className="w-4 h-4 accent-[#7B61FF] shrink-0" />
                      <span className="flex-1 min-w-0 break-words">{teks}</span>
                      {benar && <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700"><CheckCircle2 className="w-4 h-4" /> Benar</span>}
                      {h && dipilih && !benar && <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600"><XCircle className="w-4 h-4" /> Jawabanmu</span>}
                    </label>
                  );
                })}
              </div>
              {h?.explanation && <p className="mt-2 text-xs text-slate-600">{h.explanation}</p>}
            </fieldset>
          );
        })}
        <GalatKotak>{galat}</GalatKotak>
      </div>
    </ModalShell>
  );
}
