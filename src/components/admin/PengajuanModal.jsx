import React, { useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { EmptyRow, ErrorBox, Field, Modal, Pager, Spinner, StatusBadge, btnDanger, btnGhost, btnPrimary, inputCls } from '../../pages/admin/ui';
import { teksKapasitas } from '../PilihSiswa';

const LABEL = { PENDING: 'Menunggu', APPROVED: 'Disetujui', REJECTED: 'Ditolak' };

/** Students proposed by a school PIC. courseId limits the list to one course. */
export default function PengajuanModal({ courseId, onClose, onSelesai, toast }) {
  const [status, setStatus] = useState('PENDING');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi('/admin/pengajuan-peserta', { status, course_id: courseId, page });
  const [pilih, setPilih] = useState([]);
  const [tolak, setTolak] = useState(false);
  const [alasan, setAlasan] = useState('');
  const [busy, setBusy] = useState(null);
  const rows = data?.data || [];
  const bisa = status === 'PENDING';

  const proses = async (aksi) => {
    setBusy(aksi);
    try {
      const r = await api.post('/admin/pengajuan-peserta/proses', { ids: pilih, aksi, alasan: aksi === 'tolak' ? alasan.trim() : null });
      toast.ok(r.message);
      setPilih([]);
      setTolak(false);
      setAlasan('');
      onSelesai?.();
    } catch (err) { toast.err(err); } finally { setBusy(null); reload(); }
  };

  return (
    <Modal open size="lg" title="Pengajuan Peserta dari PIC Sekolah" onClose={onClose} busy={busy !== null} footer={bisa && (tolak ? (
      <>
        <button type="button" className={btnGhost} disabled={busy !== null} onClick={() => setTolak(false)}>Kembali</button>
        <button type="button" className={btnDanger} disabled={busy !== null || !alasan.trim()} onClick={() => proses('tolak')}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Tolak {pilih.length} pengajuan</button>
      </>
    ) : (
      <>
        <button type="button" className={btnGhost} disabled={!pilih.length || busy !== null} onClick={() => setTolak(true)}><X className="w-4 h-4" />Tolak</button>
        <button type="button" className={btnPrimary} disabled={!pilih.length || busy !== null} onClick={() => proses('setujui')}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}Setujui {pilih.length || ''}</button>
      </>
    ))}>
      {tolak ? <Field label="Alasan penolakan" required help="Alasan terlihat oleh PIC Sekolah."><textarea rows={3} maxLength={500} autoFocus value={alasan} onChange={(e) => setAlasan(e.target.value)} className={inputCls} /></Field> : (
        <div className="space-y-3">
          <select aria-label="Status pengajuan" value={status} onChange={(e) => { setStatus(e.target.value); setPilih([]); setPage(1); }} className={`${inputCls} sm:!w-48`}>
            {Object.entries(LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          {error ? <ErrorBox error={error} onRetry={reload} /> : !data ? <Spinner /> : rows.length === 0 ? <EmptyRow text={bisa ? 'Tidak ada pengajuan yang menunggu.' : 'Belum ada data.'} /> : (
            <div className={`border border-slate-100 rounded-xl overflow-hidden ${loading ? 'opacity-60' : ''}`}>
              {bisa && <label className="flex items-center gap-2.5 px-4 py-2.5 bg-slate-50 text-xs font-bold text-slate-600"><input type="checkbox" className="accent-[#6C63FF]" checked={rows.every((r) => pilih.includes(r.id))} onChange={(e) => setPilih([...pilih.filter((id) => !rows.some((r) => r.id === id)), ...(e.target.checked ? rows.map((r) => r.id) : [])])} />Pilih semua di halaman ini</label>}
              <ul className="divide-y divide-slate-100 max-h-[48vh] overflow-y-auto">
                {rows.map((r) => (
                  <li key={r.id}>
                    <label className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50">
                      {bisa && <input type="checkbox" className="accent-[#6C63FF] mt-1" checked={pilih.includes(r.id)} onChange={(e) => setPilih(e.target.checked ? [...pilih, r.id] : pilih.filter((x) => x !== r.id))} />}
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">{r.nama}{!bisa && <StatusBadge value={r.status === 'REJECTED' ? 'rejected' : 'approved'} label={LABEL[r.status]} />}</span>
                        <span className="block text-xs text-slate-500">{r.sekolah} · diajukan {r.pengaju || 'PIC'} {r.tanggal}</span>
                        <span className="block text-xs text-slate-500">{r.kursus}{r.kapasitas && ` · ${teksKapasitas(r.kapasitas)}`}</span>
                        {r.catatan && <span className="block text-xs text-slate-600 mt-1">Catatan: {r.catatan}</span>}
                        {r.alasan && <span className="block text-xs text-red-600 mt-1">Alasan: {r.alasan}</span>}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <Pager meta={data.meta} onPage={setPage} loading={loading} />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
