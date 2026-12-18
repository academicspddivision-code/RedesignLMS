import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, Loader2, X, BookOpen, FileText, ClipboardList, Users, UserCircle, CalendarDays, LayoutGrid, CornerDownLeft,
} from 'lucide-react';
import { api } from '../../lib/api';
import { setFocusTarget, useDismiss } from '../../lib/ui';

const TYPE_ICON = {
  page: LayoutGrid,
  course: BookOpen,
  lesson: FileText,
  assignment: ClipboardList,
  activity: CalendarDays,
  student: Users,
  mentor: UserCircle,
};

/**
 * Topbar search: menu pages (matched locally) + GET /api/v1/search?q= (role scoped on the server).
 * Keyboard: Ctrl/Cmd+K to focus, arrows to move, Enter to open, Esc to close.
 */
export default function TopbarSearch({ menuItems, onNavigate, className = '', autoFocus = false, onDone }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [groups, setGroups] = useState([]);
  const [active, setActive] = useState(0);
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const requestId = useRef(0);

  const close = useCallback(() => setOpen(false), []);
  useDismiss(boxRef, close, open);

  // Ctrl/Cmd + K focuses the search
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const term = query.trim();

  // Debounced server search
  useEffect(() => {
    if (term.length < 2) {
      setGroups([]);
      setLoading(false);
      setError('');
      return undefined;
    }
    const id = ++requestId.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await api.get('/search', { q: term });
        if (id !== requestId.current) return;
        setGroups(data?.groups || []);
        setError('');
      } catch (err) {
        if (id !== requestId.current) return;
        setGroups([]);
        setError(err.message);
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [term]);

  const pageMatches = useMemo(() => {
    if (term.length < 1) return [];
    const t = term.toLowerCase();
    return menuItems
      .filter((m) => m.label.toLowerCase().includes(t))
      .slice(0, 4)
      .map((m) => ({ type: 'page', id: m.id, title: m.label, subtitle: 'Halaman', page: m.id }));
  }, [menuItems, term]);

  const allGroups = useMemo(
    () => (pageMatches.length ? [{ key: 'pages', label: 'Halaman', items: pageMatches }, ...groups] : groups),
    [pageMatches, groups]
  );
  const flat = useMemo(() => allGroups.flatMap((g) => g.items), [allGroups]);

  useEffect(() => setActive(0), [flat.length, term]);

  const pick = (item) => {
    if (!item) return;
    if (item.type !== 'page') setFocusTarget({ type: item.type, id: item.id, title: item.title, courseId: item.courseId });
    onNavigate(item.page);
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
    onDone?.();
  };

  const onKeyDown = (e) => {
    if (!open) setOpen(true);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, flat.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pick(flat[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
      onDone?.();
    }
  };

  const showPanel = open && term.length > 0;
  let index = -1;

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 pointer-events-none" />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Search by topic, title, or name"
        aria-label="Cari"
        role="combobox"
        aria-expanded={showPanel}
        aria-autocomplete="list"
        className="w-full pl-11 pr-16 py-2.5 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-600 placeholder:text-slate-300 outline-none focus:border-[#6C63FF]/40 focus:ring-2 focus:ring-[#6C63FF]/10 transition-all"
      />
      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
        {loading && <Loader2 className="w-4 h-4 text-[#6C63FF] animate-spin" />}
        {query ? (
          <button type="button" onClick={() => { setQuery(''); inputRef.current?.focus(); }} className="p-0.5 rounded text-slate-300 hover:text-slate-500" aria-label="Hapus pencarian">
            <X className="w-4 h-4" />
          </button>
        ) : (
          <kbd className="hidden md:inline text-[10px] font-semibold text-slate-300 border border-slate-200 rounded px-1.5 py-0.5">Ctrl K</kbd>
        )}
      </div>

      {showPanel && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-100 shadow-2xl z-50 max-h-[70vh] overflow-y-auto py-2" role="listbox">
          {term.length < 2 && pageMatches.length === 0 && (
            <p className="px-4 py-3 text-xs text-slate-400">Ketik minimal 2 huruf untuk mencari kursus, materi, atau nama.</p>
          )}

          {allGroups.map((group) => (
            <div key={group.key} className="py-1">
              <p className="px-4 pt-2 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">{group.label}</p>
              {group.items.map((item) => {
                index += 1;
                const i = index;
                const Icon = TYPE_ICON[item.type] || Search;
                const isActive = i === active;
                return (
                  <button
                    key={`${item.type}-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => pick(item)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${isActive ? 'bg-[#6C63FF]/10' : 'hover:bg-slate-50'}`}
                  >
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isActive ? 'bg-[#6C63FF] text-white' : 'bg-slate-100 text-slate-500'}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-700 truncate">{item.title}</span>
                      {item.subtitle && <span className="block text-[11px] text-slate-400 truncate">{item.subtitle}</span>}
                    </span>
                    {isActive && <CornerDownLeft className="w-3.5 h-3.5 text-[#6C63FF] shrink-0" />}
                  </button>
                );
              })}
            </div>
          ))}

          {term.length >= 2 && !loading && !error && flat.length === 0 && (
            <div className="px-4 py-6 text-center">
              <Search className="w-6 h-6 text-slate-200 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-600">Tidak ada hasil untuk “{term}”</p>
              <p className="text-[11px] text-slate-400 mt-1">Coba kata kunci lain, misalnya judul kursus atau materi.</p>
            </div>
          )}
          {term.length >= 2 && loading && flat.length === 0 && (
            <p className="px-4 py-3 text-xs text-slate-400 flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Mencari…</p>
          )}
          {error && <p className="px-4 py-3 text-xs text-red-500">{error}</p>}
        </div>
      )}
    </div>
  );
}
