import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const STYLE = {
  success: { icon: CheckCircle2, bg: 'bg-emerald-600' },
  info: { icon: Info, bg: 'bg-blue-600' },
  error: { icon: AlertCircle, bg: 'bg-red-600' },
};

/**
 *   const [toast, notify] = useToast();
 *   notify('success', 'Kelas dibuat.');   …and render {toast} once in the page.
 */
export function useToast() {
  const [item, setItem] = useState(null);
  const notify = useCallback((type, message) => setItem({ type, message, key: Date.now() }), []);

  useEffect(() => {
    if (!item) return undefined;
    const t = setTimeout(() => setItem(null), item.type === 'error' ? 6000 : 3500);
    return () => clearTimeout(t);
  }, [item]);

  const s = item && STYLE[item.type];
  const node = item && createPortal(
    <div className="fixed bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-[600] flex justify-end font-sans" role={item.type === 'error' ? 'alert' : 'status'}>
      <div className={`flex items-center gap-3 pl-5 pr-3 py-3 rounded-2xl shadow-2xl text-white max-w-md ${s.bg}`}>
        <s.icon className="w-5 h-5 flex-shrink-0" />
        <span className="text-sm font-semibold break-words min-w-0">{item.message}</span>
        <button type="button" onClick={() => setItem(null)} aria-label="Tutup pesan" className="p-1.5 rounded-lg hover:bg-white/20 flex-shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>,
    document.body
  );
  return [node, notify];
}
