import React, { useEffect, useRef, useState } from 'react';
import { Eye, Printer } from 'lucide-react';
import { Badge, ErrorBox, Modal, Spinner, btnGhost, btnPrimary, fetchBlob } from './ui';

// Shared by Kelola Rapor, Kelola Sertifikat and Rekap Absensi.

/** Graduation indicator: information only, never blocks publishing. */
export function Kelayakan({ k }) {
  if (!k) return null;
  const ket = k.catatan.join(' · ');
  return <span title={ket || 'Kehadiran dan nilai memenuhi batas minimal'}><Badge tone={k.layak ? 'green' : 'amber'}>{k.layak ? 'Memenuhi' : 'Perlu dicek'}</Badge></span>;
}

/** PDF shown inside the page (fetched with the session, also when the API is on another origin). */
export function PdfPreview({ url, title, onClose }) {
  const [src, setSrc] = useState(null);
  const [error, setError] = useState(null);
  const frame = useRef(null);
  useEffect(() => {
    let href;
    let off = false;
    fetchBlob(url).then(({ blob }) => { if (!off) { href = URL.createObjectURL(blob); setSrc(href); } }).catch((e) => { if (!off) setError(e); });
    return () => { off = true; if (href) URL.revokeObjectURL(href); };
  }, [url]);
  return (
    <Modal open size="xl" title={title} onClose={onClose} footer={src && (
      <>
        <a href={src} target="_blank" rel="noopener noreferrer" className={btnGhost}><Eye className="w-4 h-4" />Buka di tab baru</a>
        <button type="button" className={btnPrimary} onClick={() => frame.current?.contentWindow?.print()}><Printer className="w-4 h-4" />Cetak</button>
      </>
    )}>
      {error ? <ErrorBox error={error} /> : !src ? <Spinner text="Menyiapkan pratinjau…" /> : <iframe ref={frame} src={src} title={title} className="w-full h-[68vh] rounded-lg border border-slate-200" />}
    </Modal>
  );
}
