'use client';

import React, { useEffect, useState } from 'react';
import { Trash2, Check, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

export interface ColumnDef {
  key: string;
  label: string;
}

export interface FormFieldDef {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'select';
  options?: string[];
  required?: boolean;
  defaultValue?: string;
}

interface HrCollectionPageProps {
  title: string;
  subtitle: string;
  endpoint: string;
  columns: ColumnDef[];
  addLabel?: string;
  fields?: FormFieldDef[];
  enableLeaveActions?: boolean;
}

export function HrCollectionPage({
  title,
  subtitle,
  endpoint,
  columns,
  addLabel = 'Add Record',
  fields = [],
  enableLeaveActions = false
}: HrCollectionPageProps) {
  const { showToast } = useToast();
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [formState, setFormState] = useState<Record<string, string>>({});

  const load = () => {
    apiFetch<Array<Record<string, unknown>>>(endpoint)
      .then((d) => setRows(Array.isArray(d) ? d : []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  const openAdd = () => {
    const init: Record<string, string> = {};
    fields.forEach((f) => {
      init[f.key] = f.defaultValue || (f.options?.[0] ?? '');
    });
    setFormState(init);
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const payload: Record<string, unknown> = {};
      fields.forEach((f) => {
        const val = formState[f.key] ?? '';
        payload[f.key] = f.type === 'number' ? Number(val || 0) : val;
      });
      await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(payload) });
      showToast(`${title} record saved!`, 'success');
      setModalOpen(false);
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this record?')) return;
    try {
      await apiFetch(`${endpoint}/${encodeURIComponent(id)}`, { method: 'DELETE' });
      showToast('Record deleted', 'success');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleLeaveStatus = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await apiFetch(`${endpoint}/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
      showToast(`Leave ${status}`, 'success');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return JSON.stringify(r).toLowerCase().includes(q);
  });

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder={`Search ${title.toLowerCase()}...`}
        addLabel={fields.length > 0 ? addLabel : undefined}
        onAdd={fields.length > 0 ? openAdd : undefined}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                {columns.map((c) => (
                  <th key={c.key} className="py-3 px-4">
                    {c.label}
                  </th>
                ))}
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 1} className="py-8 text-center text-slate-400">
                    No records found.
                  </td>
                </tr>
              ) : (
                pageItems.map((r, idx) => {
                  const id = String(r.id || idx);
                  return (
                    <tr key={id} className="hover:bg-slate-50">
                      {columns.map((c) => (
                        <td key={c.key} className="py-3 px-4">
                          {String(r[c.key] ?? '—')}
                        </td>
                      ))}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {enableLeaveActions && (
                            <>
                              <button type="button" onClick={() => handleLeaveStatus(id, 'APPROVED')} title="Approve" className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer">
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button type="button" onClick={() => handleLeaveStatus(id, 'REJECTED')} title="Reject" className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button type="button" onClick={() => handleDelete(id)} title="Delete" className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <Modal open={modalOpen} title={addLabel} subtitle={`Add a new ${title.toLowerCase()} record.`} onClose={() => setModalOpen(false)} onSubmit={handleSave}>
        <div className="space-y-3">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="block font-bold text-slate-700 mb-1">
                {f.label} {f.required ? '*' : ''}
              </label>
              {f.type === 'select' && f.options ? (
                <select
                  value={formState[f.key] ?? ''}
                  onChange={(e) => setFormState({ ...formState, [f.key]: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                >
                  {f.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={f.type || 'text'}
                  value={formState[f.key] ?? ''}
                  onChange={(e) => setFormState({ ...formState, [f.key]: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              )}
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
