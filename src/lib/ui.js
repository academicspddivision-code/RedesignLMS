import { useEffect } from 'react';

/** Call onOutside when a mousedown/touch happens outside ref, or Escape is pressed. */
export function useDismiss(ref, onOutside, active = true) {
  useEffect(() => {
    if (!active) return undefined;
    const onPointer = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onOutside();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') onOutside();
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, onOutside, active]);
}

/**
 * "Focus" hand-off between pages: the topbar search stores what was picked
 * (e.g. { type: 'course', id: 12 }) before navigating; the target page reads it once.
 */
const FOCUS_KEY = 'lms.focus';

export function setFocusTarget(target) {
  try {
    sessionStorage.setItem(FOCUS_KEY, JSON.stringify({ ...target, at: Date.now() }));
  } catch {
    /* storage unavailable: navigation still works */
  }
  // The target page may already be open: it then takes the target from this event
  window.dispatchEvent(new Event('lms:focus'));
}

/** Return and clear the stored target if it matches one of the given types (and is fresh). */
export function takeFocusTarget(types) {
  try {
    const raw = sessionStorage.getItem(FOCUS_KEY);
    if (!raw) return null;
    const target = JSON.parse(raw);
    if (!types.includes(target.type) || Date.now() - target.at > 30000) return null;
    sessionStorage.removeItem(FOCUS_KEY);
    return target;
  } catch {
    return null;
  }
}

const rtf = typeof Intl !== 'undefined' && Intl.RelativeTimeFormat
  ? new Intl.RelativeTimeFormat('id', { numeric: 'auto' })
  : null;

/** "5 menit yang lalu", "besok", ... (falls back to a date string). */
export function relativeTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSec);
  if (!rtf) return date.toLocaleString('id-ID');
  if (abs < 60) return 'baru saja';
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
  if (abs < 86400 * 7) return rtf.format(Math.round(diffSec / 86400), 'day');
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}
