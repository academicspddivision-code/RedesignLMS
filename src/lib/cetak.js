/**
 * Print a simple table (or save it as PDF from the print dialog) without leaving the page.
 * Text goes in with textContent, so names from the database are never read as HTML.
 */
export function cetakTabel({ judul, keterangan, kolom, baris }) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const el = (tag, text, parent) => {
    const node = doc.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = String(text);
    parent.appendChild(node);
    return node;
  };

  doc.title = judul;
  el('style', 'body{font:12px sans-serif;margin:24px}h1{font-size:18px;margin:0 0 4px}p{margin:0 0 16px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:6px 8px;text-align:left}', doc.head);
  el('h1', judul, doc.body);
  if (keterangan) el('p', keterangan, doc.body);
  const table = el('table', undefined, doc.body);
  const head = el('tr', undefined, el('thead', undefined, table));
  kolom.forEach((k) => el('th', k, head));
  const body = el('tbody', undefined, table);
  baris.forEach((row) => {
    const tr = el('tr', undefined, body);
    row.forEach((cell) => el('td', cell, tr));
  });

  frame.contentWindow.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0));
  frame.contentWindow.focus();
  frame.contentWindow.print();
}
