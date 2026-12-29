import React, { useEffect, useState } from 'react';
import { Pager } from '../pages/admin/ui';

/** Rows per table page, everywhere. The API uses the same number: App\Support\Tabel::PER_HALAMAN. */
export const PER_HALAMAN = 8;

/**
 * Pages a list that is already in the browser:
 *   <Halaman rows={siswa}>{(tampil, mulai) => <table>…{tampil.map((s, i) => … mulai + i + 1)}</table>}</Halaman>
 * mulai: index of the first visible row. awal: value that sends the reader back to page 1 when it changes (a filter).
 * tuju: { index } – pass a new object to open the page of that row. Only the view is cut: forms keep all their values.
 */
export default function Halaman({ rows, awal, tuju, children }) {
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [awal]);
  useEffect(() => { if (tuju?.index >= 0) setPage(Math.floor(tuju.index / PER_HALAMAN) + 1); }, [tuju]);
  const lastPage = Math.max(1, Math.ceil(rows.length / PER_HALAMAN));
  const kini = Math.min(page, lastPage); // the list may have become shorter
  const mulai = (kini - 1) * PER_HALAMAN;
  return (
    <>
      {children(rows.slice(mulai, mulai + PER_HALAMAN), mulai)}
      {lastPage > 1 && <Pager meta={{ page: kini, lastPage, total: rows.length }} onPage={setPage} />}
    </>
  );
}
