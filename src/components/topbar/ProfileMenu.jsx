import React, { useCallback, useRef, useState } from 'react';
import { ChevronDown, UserCircle, LayoutDashboard, LogOut, Loader2, School } from 'lucide-react';
import { useDismiss } from '../../lib/ui';

/** Avatar button + dropdown: identity, shortcuts to Biodata/Dashboard, Keluar (POST /api/v1/logout via onLogout). */
export default function ProfileMenu({ profile, sekolah, onNavigate, onLogout }) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const boxRef = useRef(null);

  const close = useCallback(() => setOpen(false), []);
  useDismiss(boxRef, close, open);

  const go = (page) => {
    setOpen(false);
    onNavigate(page);
  };

  const logout = async () => {
    setLeaving(true);
    try {
      await onLogout();
    } finally {
      setLeaving(false);
      setOpen(false);
    }
  };

  const avatar = (size) => (
    <span className={`${size} rounded-full bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold shadow-md overflow-hidden shrink-0`}>
      {profile.foto ? <img src={profile.foto} alt={profile.name} className="w-full h-full object-cover" /> : profile.initial}
    </span>
  );

  return (
    <div ref={boxRef} className="relative ml-2 pl-4 border-l border-slate-100">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-xl p-1 pr-2 hover:bg-slate-50 transition-colors"
      >
        {avatar('w-9 h-9 text-xs')}
        <span className="hidden md:block text-left max-w-[140px]">
          <span className="block text-[13px] font-semibold text-slate-700 truncate">{profile.name}</span>
          <span className="block text-[10px] text-slate-400 truncate">{profile.roleLabel}</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-300 hidden sm:block transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full mt-2 w-72 bg-white rounded-2xl border border-slate-100 shadow-2xl z-50 overflow-hidden">
          <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-[#6C63FF]/10 to-[#8B83FF]/5">
            {avatar('w-11 h-11 text-sm')}
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800 truncate">{profile.name}</p>
              <p className="text-[11px] text-slate-500 truncate">{profile.email}</p>
              <span className="inline-block mt-1 text-[10px] font-bold text-[#6C63FF] bg-white px-2 py-0.5 rounded-md">{profile.roleLabel}</span>
            </div>
          </div>
          {sekolah && (
            <p className="px-4 py-2 text-[11px] text-slate-500 flex items-center gap-1.5 border-b border-slate-100">
              <School className="w-3.5 h-3.5 text-slate-400" /> <span className="truncate">{sekolah}</span>
            </p>
          )}
          <div className="py-1.5">
            <button type="button" role="menuitem" onClick={() => go('biodata')} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50">
              <UserCircle className="w-4 h-4 text-slate-400" /> Biodata / Profil Saya
            </button>
            <button type="button" role="menuitem" onClick={() => go('dashboard')} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50">
              <LayoutDashboard className="w-4 h-4 text-slate-400" /> Dashboard
            </button>
          </div>
          <div className="border-t border-slate-100 py-1.5">
            <button type="button" role="menuitem" onClick={logout} disabled={leaving} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-red-500 hover:bg-red-50 disabled:opacity-60">
              {leaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />} Keluar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
