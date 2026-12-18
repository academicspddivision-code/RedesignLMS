/**
 * Download rows as a CSV file (opens in Excel). Built in the browser from data the
 * page already received from the API, so nothing extra is sent anywhere.
 *   downloadCsv('peserta.csv', [['Nama', 'Kelas'], ['Ana', '6A']])
 */
export function downloadCsv(filename, rows) {
  const cell = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    // Quote when needed; neutralise formula injection in spreadsheet apps.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",;\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const csv = rows.map((r) => r.map(cell).join(',')).join('\r\n');
  // BOM so Excel reads UTF-8 names correctly
  const blob = new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.replace(/[\\/:*?"<>|]+/g, '-');
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
