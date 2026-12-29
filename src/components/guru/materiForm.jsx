import React from 'react';
import { Field, Pilihan, PilihFile } from './ui';
import { cekFile } from '../../lib/guruApi';

let nomor = 0;
export const materiKosong = (tipe = 'file') => ({ key: ++nomor, judul: '', tipe, catatan: '', file: null, url: '', teks: '' });

/** Client-side check, same rules as the server. Returns { field: message }. */
export function cekMateri(m) {
  const e = {};
  if (!m.judul.trim()) e.judul = 'Judul materi wajib diisi.';
  if (m.tipe === 'file') { const f = cekFile(m.file, true); if (f) e.file = f; }
  if (m.tipe === 'link' && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(m.url.trim())) e.url = 'Isi tautan lengkap, diawali http:// atau https://';
  if (m.tipe === 'teks' && !m.teks.trim()) e.teks = 'Isi materi wajib diisi.';
  return e;
}

/** Fields of one material (title, type, file/link/text, short note). */
export function MateriFields({ value, errors = {}, disabled, onChange, tipeTetap = false }) {
  const set = (k) => (e) => onChange({ [k]: e.target.value });
  return (
    <div className="space-y-4">
      <Field label="Judul Materi" required error={errors.judul}>
        {(p) => <input {...p} type="text" maxLength={255} disabled={disabled} value={value.judul} onChange={set('judul')} placeholder="Contoh: Modul Pengenalan Python" />}
      </Field>
      {!tipeTetap && (
        <Pilihan label="Tipe" value={value.tipe} disabled={disabled} onChange={(tipe) => onChange({ tipe })} options={[['file', 'File'], ['link', 'Link'], ['teks', 'Teks']]} />
      )}
      {value.tipe === 'file' && (
        <div>
          <PilihFile video file={value.file} error={errors.file} disabled={disabled} onPick={(file) => onChange({ file })} />
          {/\.pptx?$/i.test(value.file?.name || '') && <p className="text-[11px] text-slate-500 mt-1.5">PPT dibuka siswa sebagai slide. Catatan pembicara (speaker notes) ikut terlihat.</p>}
        </div>
      )}
      {value.tipe === 'link' && (
        <Field label="Tautan" required error={errors.url}>
          {(p) => <input {...p} type="url" maxLength={255} disabled={disabled} value={value.url} onChange={set('url')} placeholder="https://youtube.com/…" />}
        </Field>
      )}
      {value.tipe === 'teks' && (
        <Field label="Isi Materi" required error={errors.teks}>
          {(p) => <textarea {...p} rows={4} maxLength={20000} disabled={disabled} value={value.teks} onChange={set('teks')} placeholder="Tulis isi materi…" />}
        </Field>
      )}
      <Field label="Catatan Singkat" error={errors.catatan}>
        {(p) => <input {...p} type="text" maxLength={500} disabled={disabled} value={value.catatan} onChange={set('catatan')} placeholder="Opsional" />}
      </Field>
    </div>
  );
}
