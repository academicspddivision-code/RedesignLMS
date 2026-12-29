import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';

const GAP = 8;      // distance to the icon
const MARGIN = 8;   // smallest distance to the edge of the screen

/**
 * Info icon with a tooltip. The bubble is drawn in <body> with fixed coordinates, so no parent
 * can clip it; it goes below the icon when there is no room above and never leaves the screen.
 */
export default function InfoTooltip({ text, label = 'Info' }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const buttonRef = useRef(null);
  const bubbleRef = useRef(null);
  const id = useId();
  const close = useCallback(() => { setOpen(false); setPos(null); }, []);

  const place = useCallback(() => {
    if (!buttonRef.current || !bubbleRef.current) return;
    const icon = buttonRef.current.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = bubbleRef.current;
    const center = icon.left + icon.width / 2;
    const above = icon.top - GAP - h >= MARGIN;
    const left = Math.max(MARGIN, Math.min(center - w / 2, document.documentElement.clientWidth - w - MARGIN));
    setPos({
      above,
      left,
      top: above ? icon.top - GAP - h : icon.bottom + GAP,
      arrow: Math.max(10, Math.min(center - left, w - 10)),
    });
  }, []);

  useLayoutEffect(() => { if (open) place(); }, [open, text, place]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    // Follow the icon while anything scrolls (focusing it with Tab may scroll the page).
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close, place]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={close}
        onFocus={() => setOpen(true)}
        onBlur={close}
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        className="p-1 rounded-full text-slate-400 hover:text-[#6C63FF] hover:bg-slate-100 transition-colors"
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      {open && createPortal(
        <div
          ref={bubbleRef}
          id={id}
          role="tooltip"
          style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden', maxWidth: `min(20rem, calc(100vw - ${2 * MARGIN}px))` }}
          className="fixed z-[500] w-max whitespace-normal break-words pointer-events-none bg-slate-800 text-white font-sans text-[11px] leading-snug rounded-lg p-2.5 shadow-xl"
        >
          {text}
          <span
            style={{ left: pos?.arrow ?? 0 }}
            className={`absolute -translate-x-1/2 w-2 h-2 bg-slate-800 rotate-45 ${pos?.above ? '-bottom-1' : '-top-1'}`}
          />
        </div>,
        document.body
      )}
    </>
  );
}
