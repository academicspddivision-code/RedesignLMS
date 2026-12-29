import React from 'react';
import { Loader2, AlertTriangle, RefreshCw, Inbox } from 'lucide-react';

/**
 * Wraps a page that depends on useApi():
 *   <ApiState loading={loading} error={error} reload={reload}>…page…</ApiState>
 */
export default function ApiState({ loading, error, reload, empty = false, emptyText = 'Belum ada data.', children }) {
  if (loading) {
    return (
      <div className="w-full flex flex-col items-center justify-center py-24 text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-[#6C63FF]" />
        <p className="mt-3 text-sm font-medium">Memuat data…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="w-full flex flex-col items-center justify-center py-24 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center">
          <AlertTriangle className="w-7 h-7 text-red-500" />
        </div>
        <p className="mt-4 font-bold text-slate-700">Gagal memuat data</p>
        <p className="text-sm text-slate-500 mt-1 max-w-md">{error.message}</p>
        {reload && (
          <button type="button" onClick={reload} className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6C63FF] text-white text-sm font-semibold hover:bg-[#5a52e0]">
            <RefreshCw className="w-4 h-4" /> Coba lagi
          </button>
        )}
      </div>
    );
  }
  if (empty) {
    return (
      <div className="w-full flex flex-col items-center justify-center py-24 text-slate-400">
        <Inbox className="w-10 h-10" />
        <p className="mt-3 text-sm font-medium">{emptyText}</p>
      </div>
    );
  }
  return children;
}
