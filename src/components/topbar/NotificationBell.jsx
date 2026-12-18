import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell, CalendarDays, ClipboardList, Award, FileText, Users, MessageCircle, Star, CheckCheck, Loader2, BellOff,
} from 'lucide-react';
import { api } from '../../lib/api';
import { relativeTime, useDismiss } from '../../lib/ui';

const TYPE_STYLE = {
  jadwal: { Icon: CalendarDays, cls: 'bg-blue-50 text-blue-500' },
  tugas: { Icon: ClipboardList, cls: 'bg-orange-50 text-orange-500' },
  nilai: { Icon: Star, cls: 'bg-amber-50 text-amber-500' },
  sertifikat: { Icon: Award, cls: 'bg-emerald-50 text-emerald-500' },
  eraport: { Icon: FileText, cls: 'bg-indigo-50 text-indigo-500' },
  laporan: { Icon: FileText, cls: 'bg-slate-100 text-slate-500' },
  peserta: { Icon: Users, cls: 'bg-pink-50 text-pink-500' },
  helpdesk: { Icon: MessageCircle, cls: 'bg-teal-50 text-teal-500' },
};

const POLL_MS = 60000;

/**
 * Bell + panel. GET /api/v1/notifications (polled every minute while the tab is visible),
 * POST /api/v1/notifications/read  { ids } | { all: true }.
 */
export default function NotificationBell({ onNavigate }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [marking, setMarking] = useState(false);
  const boxRef = useRef(null);

  const close = useCallback(() => setOpen(false), []);
  useDismiss(boxRef, close, open);

  const apply = (data) => {
    setItems(data?.items || []);
    setUnread(data?.unread || 0);
    setError('');
  };

  const load = useCallback(async () => {
    try {
      apply(await api.get('/notifications'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) load();
  };

  const markRead = async (payload) => {
    try {
      apply(await api.post('/notifications/read', payload));
    } catch (err) {
      setError(err.message);
    }
  };

  const openItem = (item) => {
    if (!item.read) {
      // optimistic
      setItems((list) => list.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
      setUnread((n) => Math.max(0, n - 1));
      markRead({ ids: [item.id] });
    }
    setOpen(false);
    if (item.page) onNavigate(item.page);
  };

  const markAll = async () => {
    setMarking(true);
    await markRead({ all: true });
    setMarking(false);
  };

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'}
        aria-expanded={open}
        className={`p-2.5 rounded-xl transition-colors relative ${open ? 'bg-[#6C63FF]/10 text-[#6C63FF]' : 'hover:bg-slate-100 text-slate-400'}`}
      >
        <Bell className="w-[18px] h-[18px]" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[9px] font-bold rounded-full ring-2 ring-white flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-full sm:mt-2 sm:w-96 bg-white rounded-2xl border border-slate-100 shadow-2xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <div>
              <p className="text-sm font-bold text-slate-800">Notifikasi</p>
              <p className="text-[11px] text-slate-400">{unread ? `${unread} belum dibaca` : 'Semua sudah dibaca'}</p>
            </div>
            {unread > 0 && (
              <button type="button" onClick={markAll} disabled={marking} className="text-[11px] font-bold text-[#6C63FF] hover:underline flex items-center gap-1 disabled:opacity-50">
                {marking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCheck className="w-3.5 h-3.5" />}
                Tandai semua dibaca
              </button>
            )}
          </div>

          <div className="max-h-[60vh] overflow-y-auto">
            {loading && items.length === 0 && (
              <p className="px-4 py-6 text-xs text-slate-400 flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Memuat notifikasi…</p>
            )}
            {!loading && items.length === 0 && !error && (
              <div className="px-4 py-8 text-center">
                <BellOff className="w-7 h-7 text-slate-200 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-600">Belum ada notifikasi</p>
                <p className="text-[11px] text-slate-400 mt-1">Jadwal, deadline, nilai, dan pengumuman akan muncul di sini.</p>
              </div>
            )}
            {error && <p className="px-4 py-3 text-xs text-red-500">{error}</p>}

            {items.map((item) => {
              const style = TYPE_STYLE[item.type] || { Icon: Bell, cls: 'bg-slate-100 text-slate-500' };
              const { Icon } = style;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openItem(item)}
                  className={`w-full flex items-start gap-3 px-4 py-3 text-left border-b border-slate-50 last:border-0 transition-colors ${item.read ? 'hover:bg-slate-50' : 'bg-[#6C63FF]/[0.04] hover:bg-[#6C63FF]/10'}`}
                >
                  <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${style.cls}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[13px] leading-snug ${item.read ? 'text-slate-600' : 'text-slate-800 font-bold'}`}>{item.title}</span>
                    {item.body && <span className="block text-[11px] text-slate-400 mt-0.5 line-clamp-2">{item.body}</span>}
                    <span className="block text-[10px] text-slate-400 mt-1">{relativeTime(item.time)}</span>
                  </span>
                  {!item.read && <span className="w-2 h-2 rounded-full bg-[#6C63FF] mt-1.5 shrink-0" aria-label="Belum dibaca" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
