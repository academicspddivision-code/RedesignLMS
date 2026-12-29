import React from 'react';
import AdminResourcePage from './AdminResourcePage';
import { RESOURCE_CONFIGS } from './resources';

/** Admin table module of a page id (Data Pengguna, Data Sekolah, ...). */
export default function AdminModul({ page }) {
  if (!RESOURCE_CONFIGS[page]) return <div className="p-8">Halaman tidak ditemukan.</div>;
  return <AdminResourcePage config={RESOURCE_CONFIGS[page]} />;
}
