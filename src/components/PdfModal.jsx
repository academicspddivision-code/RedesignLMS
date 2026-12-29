import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { apiBlob } from '../lib/api';
import { ErrorBox, Modal, Spinner, btnGhost } from '../pages/admin/ui';

/** Shows a PDF of the API inside a dialog. A server message (e.g. "file hilang") is shown instead of a broken viewer. */
export default function PdfModal({ url, query, title, fileName = 'dokumen.pdf', onClose }) {
  const [src, setSrc] = useState(null);
  const [error, setError] = useState(null);
  const [ulang, setUlang] = useState(0);
  const key = JSON.stringify(query || {});

  useEffect(() => {
    let live = true;
    let href = null;
    setError(null);
    setSrc(null);
    apiBlob(url, JSON.parse(key)).then((b) => {
      if (!live) return;
      href = URL.createObjectURL(b);
      setSrc(href);
    }).catch((e) => live && setError(e));
    return () => { live = false; if (href) URL.revokeObjectURL(href); };
  }, [url, key, ulang]);

  return (
    <Modal open size="lg" title={title} onClose={onClose} footer={src && <a href={src} download={fileName} className={btnGhost}><Download className="w-4 h-4" />Unduh PDF</a>}>
      {error ? <ErrorBox error={error} onRetry={() => setUlang((n) => n + 1)} /> : !src ? <Spinner text="Membuat PDF…" /> : <iframe src={src} title={title} className="w-full h-[65vh] rounded-xl border border-slate-200 bg-white" />}
    </Modal>
  );
}
