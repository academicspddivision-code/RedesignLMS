import React from 'react';
import { Badge } from './ui';

/** Graduation indicator, shared by Kelola Rapor and Rekap Absensi: information only, never blocks publishing. */
export function Kelayakan({ k }) {
  if (!k) return null;
  const ket = k.catatan.join(' · ');
  return <span title={ket || 'Kehadiran dan nilai memenuhi batas minimal'}><Badge tone={k.layak ? 'green' : 'amber'}>{k.layak ? 'Memenuhi' : 'Perlu dicek'}</Badge></span>;
}
