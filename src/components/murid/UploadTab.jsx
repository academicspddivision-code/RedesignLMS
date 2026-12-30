import React, { useState } from 'react';
import { CheckCircle2, Check, ExternalLink, FileText, Info, Send, UploadCloud, X } from 'lucide-react';
import { TUGAS_ACCEPT, berkas, cekFileTugas, kirimTugas } from '../../lib/muridApi';
import { GalatKotak, Progres, galatServer, useSekali } from '../guru/ui';
import { statusTugas, waktu } from './jenis';

const INPUT = 'w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 font-medium focus:outline-none focus:border-[#7B61FF] focus:bg-white focus:ring-2 focus:ring-[#7B61FF]/20 transition-all';

function Terkirim({ a, onUlang }) {
  const s = a.submission;
  return (
    <div className="space-y-4">
      <div role="status" className="p-4 md:p-5 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-start gap-3 md:gap-4">
        <div className="w-12 h-12 bg-emerald-500 text-white rounded-2xl flex items-center justify-center shrink-0"><Check className="w-6 h-6" /></div>
        <div className="flex-1 min-w-0 text-xs text-emerald-800 space-y-1.5">
          <h4 className="font-bold text-sm md:text-base">Tugas sudah dikirim</h4>
          <p>Dikirim {waktu(s.submitted_at)}. {s.score === null ? 'Menunggu penilaian mentor.' : ''}</p>
          {s.file_name && <p className="break-all">File: {s.file_name}</p>}
          <p className="flex flex-wrap gap-x-4 gap-y-1 font-bold">
            {s.file_url && <a href={berkas(s.file_url)} target="_blank" rel="noopener noreferrer" className="underline">Lihat file</a>}
            {/^https?:\/\//i.test(s.link || '') && <a href={s.link} target="_blank" rel="noopener noreferrer" className="underline break-all">{s.link}</a>}
          </p>
          {s.notes && <p className="whitespace-pre-line break-words">{s.notes}</p>}
        </div>
        {s.score !== null && <span className="text-3xl font-bold text-emerald-700">{s.score}</span>}
      </div>
      {s.feedback && <p className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-sm text-slate-700 whitespace-pre-line"><b>Komentar mentor:</b> {s.feedback}</p>}
      <div className="flex justify-end">
        <button type="button" onClick={onUlang} className="text-xs font-bold text-slate-500 hover:text-[#7B61FF] underline transition-colors">Unggah Ulang Berkas</button>
      </div>
    </div>
  );
}

function FormTugas({ courseId, a, onTerkirim, onBatal, notify }) {
  const [file, setFile] = useState(null);
  const [link, setLink] = useState('');
  const [notes, setNotes] = useState('');
  const [over, setOver] = useState(false);
  const [galat, setGalat] = useState(null);
  const [progres, setProgres] = useState(null);
  const sending = progres !== null;
  const sekali = useSekali();
  const kuis = a.type === 'kuis';
  const kosong = !file && !link.trim() && !(kuis && notes.trim());

  const pilih = (f) => {
    if (!f) return;
    const masalah = cekFileTugas(f);
    setGalat(masalah && `${f.name}: ${masalah}`);
    setFile(masalah ? null : f);
  };

  const kirim = () => sekali(async () => {
    const url = link.trim();
    if (url && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(url)) { setGalat('Link harus lengkap, diawali http:// atau https://.'); return; }
    setGalat(null);
    setProgres(0);
    try {
      const res = await kirimTugas(courseId, a.id, { file, link: url, notes: notes.trim() }, setProgres);
      notify('success', res.message);
      onTerkirim(res.data);
    } catch (err) {
      setGalat(Object.values(galatServer(err))[0] || err.message);
      setProgres(null);
    }
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!kosong) kirim(); }} noValidate className="space-y-5">
      {a.submission && <p className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">Mengirim lagi akan mengganti jawaban sebelumnya.</p>}
      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (!sending) pilih(e.dataTransfer.files[0]); }}
        className={`border-2 border-dashed rounded-2xl md:rounded-3xl p-6 sm:p-10 flex flex-col items-center justify-center text-center transition-all cursor-pointer group focus-within:border-[#7B61FF] ${file || over ? 'border-[#7B61FF] bg-indigo-50/40' : 'border-slate-200 hover:border-[#7B61FF] hover:bg-slate-50'}`}>
        <span className={`w-14 h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center mb-4 ${file ? 'bg-[#7B61FF]' : 'bg-slate-100 group-hover:bg-indigo-50'}`}>
          {file ? <CheckCircle2 className="w-7 h-7 text-white" /> : <UploadCloud className="w-7 h-7 text-slate-400 group-hover:text-[#7B61FF]" />}
        </span>
        <span className="text-sm md:text-base font-bold text-slate-800 mb-1 break-all">{file ? file.name : 'Klik atau seret file ke sini'}</span>
        <span className="text-[11px] md:text-xs text-slate-500">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB • File siap dikirim` : 'Maksimal 10 MB (SB3, ZIP, PDF, Office, PNG, JPG)'}</span>
        <input type="file" className="sr-only" accept={TUGAS_ACCEPT} disabled={sending} onChange={(e) => { pilih(e.target.files[0]); e.target.value = ''; }} />
      </label>

      <div>
        <label htmlFor="tugas-link" className="block text-xs font-bold text-slate-700 mb-2">Atau Link Publik (Scratch / Drive)</label>
        <input id="tugas-link" type="url" maxLength={255} value={link} disabled={sending} onChange={(e) => { setLink(e.target.value); setGalat(null); }} placeholder="https://scratch.mit.edu/projects/..." className={INPUT} />
      </div>
      <div>
        <label htmlFor="tugas-catatan" className="block text-xs font-bold text-slate-700 mb-2">{kuis ? 'Tulis Jawaban' : 'Catatan untuk Mentor (opsional)'}</label>
        <textarea id="tugas-catatan" rows={kuis ? 6 : 2} maxLength={5000} value={notes} disabled={sending} onChange={(e) => setNotes(e.target.value)} className={INPUT} />
      </div>

      {!kuis && (
        <div className="flex items-start gap-3 p-3 md:p-4 bg-amber-50 border border-amber-100 rounded-2xl">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-amber-800">Perhatian Sebelum Submit</p>
            <p className="text-[11px] text-amber-700 mt-1">Jika mengirim link Scratch, pastikan project-nya sudah di-share supaya mentor bisa membukanya.</p>
          </div>
        </div>
      )}
      {file && <Progres value={progres} />}
      <GalatKotak>{galat}</GalatKotak>

      <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 sm:justify-end">
        {a.submission && <button type="button" disabled={sending} onClick={onBatal} className="px-6 py-3 text-slate-500 hover:text-slate-700 rounded-xl text-xs font-bold disabled:opacity-50">Batal</button>}
        <button type="button" disabled={sending || (!file && !link && !notes)} onClick={() => { setFile(null); setLink(''); setNotes(''); setGalat(null); }} className="px-6 py-3 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 rounded-xl text-xs font-bold transition-colors">Bersihkan</button>
        <button type="submit" disabled={kosong || sending} aria-busy={sending} className="px-6 sm:px-8 py-3 bg-[#7B61FF] hover:bg-[#684be3] disabled:bg-slate-200 disabled:cursor-not-allowed text-white disabled:text-slate-500 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2">
          <Send className="w-4 h-4" /> {sending ? 'Mengirim…' : 'Kirim Tugas'}
        </button>
      </div>
    </form>
  );
}

/**
 * tugas: everything answered with a file, link or text. filter = { id, label } limits the list to one
 * meeting. The choice (pilihan) lives in the page, so other tabs can open a task here.
 */
export default function UploadTab({ courseId, tugas, filter, onHapusFilter, pilihan, onPilih, onTerkirim, notify }) {
  const [ulang, setUlang] = useState(null); // id of the task that is being answered again
  const daftar = filter ? tugas.filter((a) => a.meeting_id === filter.id) : tugas;
  const a = daftar.find((x) => x.id === pilihan) || daftar.find((x) => !x.submission) || daftar[0];

  return (
    <div className="animate-in fade-in bg-white rounded-2xl md:rounded-3xl border border-slate-100 shadow-sm p-5 sm:p-6 md:p-10">
      <div className="flex items-start gap-3 md:gap-4 mb-6 md:mb-8">
        <div className="w-10 h-10 md:w-12 md:h-12 bg-indigo-50 rounded-2xl flex items-center justify-center shrink-0"><FileText className="w-5 h-5 md:w-6 md:h-6 text-[#7B61FF]" /></div>
        <div className="flex-1 min-w-0">
          <h2 className="text-base md:text-xl font-bold text-slate-800">Upload Tugas</h2>
          <p className="text-[11px] md:text-sm text-slate-500 mt-1">Unggah file project Scratch (<span className="font-bold text-slate-700">.sb3</span>), laporan PDF, atau link.</p>
        </div>
      </div>

      {filter && (
        <button type="button" onClick={onHapusFilter} className="mb-4 inline-flex items-center gap-2 text-xs font-bold text-[#7B61FF] bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg">
          {filter.label} <X aria-label="Tampilkan semua pertemuan" className="w-3.5 h-3.5" />
        </button>
      )}

      {!a ? (
        <p className="p-8 text-center text-sm text-slate-500 bg-slate-50 rounded-2xl border border-slate-100">Belum ada tugas dari mentor{filter ? ' untuk pertemuan ini' : ' untuk kursus ini'}.</p>
      ) : (
        <>
          <div className="mb-6">
            <label htmlFor="tugas-pilih" className="block text-xs font-bold text-slate-700 mb-2">Pilih Tugas</label>
            <select id="tugas-pilih" value={a.id} onChange={(e) => { onPilih(daftar.find((x) => String(x.id) === e.target.value).id); setUlang(null); }} className={INPUT}>
              {daftar.map((x) => <option key={x.id} value={x.id}>{x.meeting_number ? `P${x.meeting_number} • ` : ''}{x.title} ({statusTugas(x).label})</option>)}
            </select>
            <div className="mt-4 text-xs text-slate-600 space-y-2">
              <p className="flex flex-wrap items-center gap-2">
                <span className={`text-[10px] font-bold px-2 py-1 rounded ${statusTugas(a).color}`}>{statusTugas(a).label}</span>
                {a.deadline && <span>Deadline: <b className="text-slate-700">{waktu(a.deadline)}</b></span>}
              </p>
              {a.description && <p className="whitespace-pre-line leading-relaxed break-words">{a.description.replace(/<[^>]+>/g, '')}</p>}
              {a.file_url && <a href={berkas(a.file_url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#7B61FF] font-bold underline"><ExternalLink className="w-3 h-3" /> Lampiran tugas</a>}
            </div>
          </div>
          {a.submission && ulang !== a.id
            ? <Terkirim a={a} onUlang={() => setUlang(a.id)} />
            : <FormTugas key={a.id} courseId={courseId} a={a} notify={notify} onBatal={() => setUlang(null)} onTerkirim={(baru) => { setUlang(null); onPilih(baru.id); onTerkirim(baru); }} />}
        </>
      )}
    </div>
  );
}
