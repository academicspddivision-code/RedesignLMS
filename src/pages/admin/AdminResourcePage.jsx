import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, RotateCcw, Archive, Loader2, RefreshCw, Search } from 'lucide-react';
import { api } from '../../lib/api';
import {
  PageHeader, Card, Pager, EmptyRow, Spinner, ErrorBox, Modal, ConfirmDialog, useToast, Toasts,
  Field, SearchInput, useDebounced, inputCls, btnPrimary, btnGhost, iconBtn, th, td, Badge, statusTone,
} from './ui';

/*
 * Generic admin table page for /api/v1/admin/r/{resource}:
 * search, filters, pagination, add/edit modal, delete + restore (trash), toasts.
 * Everything module-specific comes from a config object (see resources.jsx).
 */

const optionList = (opt, options) => (typeof opt === 'string' ? options?.[opt] || [] : opt || []);

/** Async picker over /admin/lookup/users (single or multiple). */
function UserPicker({ role, value, multiple = false, initial = [], onChange, placeholder }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState([]);
  const [chosen, setChosen] = useState(initial);
  const [open, setOpen] = useState(false);
  const term = useDebounced(q, 300);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    api.get('/admin/lookup/users', { role, q: term }).then((r) => live && setHits(r || [])).catch(() => live && setHits([]));
    return () => { live = false; };
  }, [term, role, open]);

  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const pick = (h) => {
    if (multiple) {
      if (chosen.some((c) => c.value === h.value)) return;
      const next = [...chosen, h];
      setChosen(next);
      onChange(next.map((c) => c.value));
    } else {
      setChosen([h]);
      onChange(h.value);
      setOpen(false);
    }
    setQ('');
  };
  const remove = (v) => {
    const next = chosen.filter((c) => c.value !== v);
    setChosen(next);
    onChange(multiple ? next.map((c) => c.value) : null);
  };

  const selected = multiple ? chosen : chosen.filter((c) => c.value === value);

  return (
    <div ref={box} className="relative">
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {selected.map((c) => (
            <span key={c.value} className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-lg bg-[#6C63FF]/10 text-[#6C63FF] text-xs font-semibold">
              {c.label}
              <button type="button" aria-label={`Hapus ${c.label}`} onClick={() => remove(c.value)} className="px-1 rounded hover:bg-[#6C63FF]/20">×</button>
            </span>
          ))}
        </div>
      )}
      {(multiple || selected.length === 0) && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} placeholder={placeholder || 'Ketik nama untuk mencari…'} className={`${inputCls} pl-9`} />
        </div>
      )}
      {open && (multiple || selected.length === 0) && (
        <div className="absolute z-10 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg">
          {hits.length === 0 ? <p className="px-3 py-2.5 text-xs text-slate-400">Tidak ada hasil.</p> : hits.map((h) => (
            <button key={h.value} type="button" onClick={() => pick(h)} className="w-full text-left px-3 py-2 hover:bg-slate-50">
              <span className="block text-sm text-slate-800">{h.label}</span>
              {h.hint && <span className="block text-[11px] text-slate-400">{h.hint}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function FormInput({ f, value, values, setValue, options, row }) {
  const opts = optionList(f.options, options).filter((o) => (f.filter ? f.filter(o, values) : true));
  const common = { id: `f-${f.key}`, disabled: f.disabled?.(values, row), placeholder: f.placeholder };
  switch (f.type) {
    case 'textarea':
      return <textarea {...common} rows={f.rows || 4} value={value ?? ''} onChange={(e) => setValue(e.target.value)} className={inputCls} />;
    case 'select':
      return (
        <select {...common} value={value ?? ''} onChange={(e) => setValue(e.target.value)} className={inputCls}>
          <option value="">{f.empty || '— Pilih —'}</option>
          {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    case 'checkbox':
      return (
        <span className="flex items-center gap-2.5 py-2">
          <input {...common} type="checkbox" checked={Boolean(value)} onChange={(e) => setValue(e.target.checked)} className="w-4 h-4 accent-[#6C63FF]" />
          <span className="text-sm text-slate-600">{f.checkboxLabel || 'Ya'}</span>
        </span>
      );
    case 'multiselect': {
      const cur = (value || []).map(String);
      return (
        <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1">
          {opts.length === 0 && <p className="text-xs text-slate-400 px-1">Tidak ada pilihan.</p>}
          {opts.map((o) => (
            <label key={o.value} className="flex items-center gap-2 px-1.5 py-1 rounded-lg hover:bg-slate-50 text-sm text-slate-700">
              <input type="checkbox" className="accent-[#6C63FF]" checked={cur.includes(String(o.value))} onChange={(e) => setValue(e.target.checked ? [...cur, String(o.value)] : cur.filter((x) => x !== String(o.value)))} />
              {o.label}{o.hint && <span className="text-xs text-slate-400">· {o.hint}</span>}
            </label>
          ))}
        </div>
      );
    }
    case 'user':
      return <UserPicker role={f.role} value={value} initial={f.initial?.(row) || []} onChange={setValue} />;
    default:
      return <input {...common} type={f.type || 'text'} value={value ?? ''} onChange={(e) => setValue(e.target.value)} className={inputCls} min={f.min} max={f.max} step={f.step} />;
  }
}

function FormModal({ config, row, options, onClose, onSaved, toast }) {
  const editing = Boolean(row);
  const fields = config.form.filter((f) => (editing ? !f.createOnly : !f.editOnly));
  const [values, setValues] = useState(() => {
    if (editing) {
      const base = config.toForm ? config.toForm(row) : row;
      return Object.fromEntries(fields.map((f) => [f.key, base[f.key] === null || base[f.key] === undefined ? (f.type === 'checkbox' ? false : '') : (f.type === 'multiselect' ? base[f.key].map(String) : base[f.key])]));
    }
    return { ...Object.fromEntries(fields.map((f) => [f.key, f.type === 'checkbox' ? false : f.type === 'multiselect' ? [] : ''])), ...(config.defaults || {}) };
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (v) => {
    setValues((s) => {
      const next = { ...s, [key]: v };
      fields.forEach((f) => { if (f.resetOn?.includes(key)) next[f.key] = ''; });
      return next;
    });
    setErrors((e) => ({ ...e, [key]: null }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const body = {};
    fields.forEach((f) => {
      if (f.showIf && !f.showIf(values)) return;
      const v = values[f.key];
      if (f.type === 'password' && editing && !v) return;
      body[f.key] = v === '' ? null : v;
    });
    try {
      const res = editing ? await api.put(`/admin/r/${config.resource}/${row.id}`, body) : await api.post(`/admin/r/${config.resource}`, body);
      toast.ok(res?.message || 'Tersimpan.');
      onSaved();
    } catch (err) {
      if (err.errors) setErrors(Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k.split('.')[0], v[0]])));
      toast.err(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open title={`${editing ? 'Ubah' : 'Tambah'} ${config.singular}`} subtitle={editing ? config.titleOf?.(row) : undefined} onClose={onClose} busy={busy} size={config.formSize || 'md'} footer={(
      <>
        <button type="button" className={btnGhost} onClick={onClose} disabled={busy}>Batal</button>
        <button type="submit" form="admin-form" className={btnPrimary} disabled={busy}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Simpan</button>
      </>
    )}>
      <form id="admin-form" onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-4" noValidate>
        {fields.filter((f) => !f.showIf || f.showIf(values)).map((f) => (
          <Field key={f.key} label={f.label} required={typeof f.required === 'function' ? f.required(editing) : f.required} error={errors[f.key]} help={typeof f.help === 'function' ? f.help(editing) : f.help} span={f.span || (['textarea', 'multiselect', 'user'].includes(f.type) ? 2 : 1)}>
            <FormInput f={f} value={values[f.key]} values={values} setValue={set(f.key)} options={options} row={row} />
          </Field>
        ))}
      </form>
    </Modal>
  );
}

export default function AdminResourcePage({ config }) {
  const [qInput, setQInput] = useState('');
  const q = useDebounced(qInput.trim());
  const [filters, setFilters] = useState(config.initialFilters || {});
  const [page, setPage] = useState(1);
  const [trashed, setTrashed] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [meta, setMeta] = useState(null); // { options, capabilities }
  const [editing, setEditing] = useState(null); // null | 'new' | row
  const [confirm, setConfirm] = useState(null);
  const [panel, setPanel] = useState(null); // { type, row }
  const toast = useToast();
  const reqId = useRef(0);

  const query = useMemo(() => ({ q, page, ...filters, ...(trashed ? { trashed: 1 } : {}) }), [q, page, filters, trashed]);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/admin/r/${config.resource}`, { ...query, ...(meta ? {} : { meta: 1 }) });
      if (id !== reqId.current) return;
      setData(res);
      if (res.options) setMeta({ options: res.options, capabilities: res.capabilities });
    } catch (err) {
      if (id === reqId.current) setError(err);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
    // meta is only needed once; leaving it out of deps avoids a second request after it loads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.resource, query]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [q, filters, trashed]);

  const options = meta?.options || {};
  const caps = meta?.capabilities || {};
  const adaAksi = trashed || Boolean(config.rowActions || caps.edit || caps.delete);
  const rows = data?.data || [];
  const ctx = { options, caps, reload: load, toast, setPanel, query, trashed };

  const doDelete = (row) => setConfirm({
    title: `Hapus ${config.singular}?`,
    message: config.deleteText?.(row) || `"${config.titleOf?.(row) ?? row.id}" akan dihapus${caps.trash ? ' dan dapat dipulihkan dari Tempat Sampah' : ' permanen'}.`,
    danger: true,
    confirmLabel: 'Hapus',
    run: async () => {
      try {
        const r = await api.delete(`/admin/r/${config.resource}/${row.id}`);
        toast.ok(r?.message || 'Data dihapus.');
        setConfirm(null);
        load();
      } catch (err) { toast.err(err); }
    },
  });
  const doRestore = async (row) => {
    try {
      const r = await api.post(`/admin/r/${config.resource}/${row.id}/restore`);
      toast.ok(r?.message || 'Data dipulihkan.');
      load();
    } catch (err) { toast.err(err); }
  };

  const summary = config.summary ? config.summary(data?.summary, data) : (data?.summary ? Object.entries(data.summary).map(([label, value]) => ({ label, value })) : []);
  const Panel = panel && config.panels?.[panel.type];

  return (
    <div className="space-y-5 pb-10">
      <PageHeader icon={config.icon} title={config.title} subtitle={config.subtitle}>
        {config.headerActions?.(ctx)}
        {caps.trash && (
          <button type="button" className={trashed ? btnPrimary : btnGhost} onClick={() => setTrashed((v) => !v)}>
            <Archive className="w-4 h-4" />{trashed ? 'Kembali ke data aktif' : 'Tempat Sampah'}
          </button>
        )}
        {caps.create && !trashed && (
          <button type="button" className={btnPrimary} onClick={() => setEditing('new')}><Plus className="w-4 h-4" />Tambah {config.singular}</button>
        )}
      </PageHeader>

      {config.notice && <div>{config.notice}</div>}

      {summary.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {summary.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-100 shadow-sm text-xs">
              <Badge tone={s.tone || statusTone(s.label)}>{s.display || s.label}</Badge>
              <span className="font-bold text-slate-700 tabular-nums">{Number(s.value).toLocaleString('id-ID')}</span>
            </span>
          ))}
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="p-4 flex flex-col lg:flex-row gap-3 border-b border-slate-100">
          <SearchInput value={qInput} onChange={setQInput} placeholder={config.searchPlaceholder} className="flex-1 min-w-[200px]" />
          <div className="flex flex-wrap gap-2">
            {(config.filters || []).map((f) => (f.type === 'date' ? (
              <label key={f.key} className="flex items-center gap-1.5 text-xs text-slate-500">
                {f.label}
                <input type="date" value={filters[f.key] || ''} onChange={(e) => setFilters((s) => ({ ...s, [f.key]: e.target.value }))} className={`${inputCls} !w-auto !py-2`} />
              </label>
            ) : (
              <select key={f.key} aria-label={f.label} value={filters[f.key] || ''} onChange={(e) => setFilters((s) => ({ ...s, [f.key]: e.target.value }))} className={`${inputCls} !w-auto max-w-[220px]`}>
                <option value="">{f.label}</option>
                {optionList(f.options, options).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            )))}
            <button type="button" aria-label="Muat ulang" title="Muat ulang" className={btnGhost} onClick={load} disabled={loading}><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /></button>
          </div>
        </div>

        {trashed && <div className="px-4 py-2.5 bg-amber-50 text-xs text-amber-800 border-b border-amber-100">Menampilkan data di Tempat Sampah. Klik <b>Pulihkan</b> untuk mengembalikan.</div>}

        {!data && loading ? <Spinner /> : error && !data ? (
          <div className="p-4"><ErrorBox error={error} onRetry={load} /></div>
        ) : rows.length === 0 ? (
          <EmptyRow text={q || Object.values(filters).some(Boolean) ? 'Tidak ada data yang cocok dengan pencarian/filter.' : trashed ? 'Tempat Sampah kosong.' : 'Belum ada data.'} />
        ) : (
          <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
            {error && <div className="p-3"><ErrorBox error={error} onRetry={load} /></div>}
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  {config.columns.map((c) => <th key={c.key} className={`${th} ${c.align === 'right' ? 'text-right' : ''}`}>{c.label}</th>)}
                  {adaAksi && <th className={`${th} text-right`}>Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr
                    key={row.id} className={`hover:bg-slate-50/60 ${config.onRowClick && !trashed ? 'cursor-pointer' : ''}`}
                    onClick={config.onRowClick && !trashed ? (e) => { if (!e.target.closest('button, a, input')) config.onRowClick(row, ctx); } : undefined}
                  >
                    {config.columns.map((c) => (
                      <td key={c.key} className={`${td} ${c.align === 'right' ? 'text-right tabular-nums' : ''} ${c.className || ''}`}>
                        {c.render ? c.render(row, ctx) : (row[c.key] ?? <span className="text-slate-300">—</span>)}
                      </td>
                    ))}
                    {adaAksi && <td className={`${td} text-right whitespace-nowrap`}>
                      <div className="inline-flex items-center gap-0.5">
                        {!trashed && config.rowActions?.(row, ctx).map((a) => (
                          <button key={a.label} type="button" title={a.label} aria-label={a.label} className={iconBtn} onClick={a.onClick}><a.icon className="w-4 h-4" /></button>
                        ))}
                        {trashed ? (
                          <button type="button" className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#6C63FF] hover:bg-[#6C63FF]/10" onClick={() => doRestore(row)}><RotateCcw className="w-3.5 h-3.5" />Pulihkan</button>
                        ) : (
                          <>
                            {caps.edit && <button type="button" title="Ubah" aria-label="Ubah" className={iconBtn} onClick={() => setEditing(row)}><Pencil className="w-4 h-4" /></button>}
                            {caps.delete && <button type="button" title="Hapus" aria-label="Hapus" className={`${iconBtn} hover:!text-red-600 hover:!bg-red-50`} onClick={() => doDelete(row)}><Trash2 className="w-4 h-4" /></button>}
                          </>
                        )}
                      </div>
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager meta={data?.meta} onPage={setPage} loading={loading} />
      </Card>

      {editing && (
        <FormModal config={config} row={editing === 'new' ? null : editing} options={options} toast={toast}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
      )}
      {confirm && <ConfirmDialog open title={confirm.title} message={confirm.message} danger={confirm.danger} confirmLabel={confirm.confirmLabel} onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
      {Panel && <Panel row={panel.row} ctx={ctx} onClose={() => setPanel(null)} />}
      <Toasts {...toast} />
    </div>
  );
}
