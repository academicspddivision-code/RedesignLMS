import React from 'react';
import { Copy, ExternalLink } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import Rahasia, { salin } from '../Rahasia';

/** The Scratch account the school gave to this student. Hidden until it is loaded. */
export default function AkunScratchCard({ notify }) {
  const { data, error } = useApi('/peserta/scratch');
  if (error || !data) return null;
  if (!data.username) return <p className="mb-5 text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3">Akun Scratch kelas kamu belum diisi. Minta mentor atau admin untuk menambahkannya.</p>;
  const salinUsername = async () => (await salin(data.username) ? notify('success', 'Username disalin.') : notify('error', 'Username tidak bisa disalin otomatis.'));
  return (
    <section aria-label="Akun Scratch Kelas" className="mb-5 bg-white rounded-2xl border border-slate-100 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
      <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-600 font-bold text-lg flex items-center justify-center shrink-0" aria-hidden="true">S</div>
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-bold text-slate-800">Akun Scratch Kelas</h3>
        <div className="mt-1.5 flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">Username <b className="text-slate-800 ml-1 break-all">{data.username}</b>
            <button type="button" onClick={salinUsername} aria-label="Salin username" title="Salin" className="p-1.5 rounded-lg text-slate-400 hover:text-[#7B61FF] hover:bg-indigo-50"><Copy className="w-3.5 h-3.5" /></button>
          </span>
          {data.password && <span className="inline-flex items-center gap-1">Password <span className="ml-1"><Rahasia ambil={() => data.password} onInfo={notify} /></span></span>}
        </div>
      </div>
      <a href={data.profil} target="_blank" rel="noopener noreferrer" className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#7B61FF] bg-indigo-50 hover:bg-indigo-100 inline-flex items-center justify-center gap-1.5"><ExternalLink className="w-3.5 h-3.5" /> Profil Scratch</a>
    </section>
  );
}
