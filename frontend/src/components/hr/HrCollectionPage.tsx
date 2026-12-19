'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Pagination } from '@/components/ui/Pagination';

interface ColumnDef {
  key: string;
  label: string;
}

interface HrCollectionPageProps {
  title: string;
  subtitle: string;
  endpoint: string;
  columns: ColumnDef[];
}

export function HrCollectionPage({ title, subtitle, endpoint, columns }: HrCollectionPageProps) {
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    apiFetch<Array<Record<string, unknown>>>(endpoint)
      .then((d) => setRows(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, [endpoint]);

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
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="py-8 text-center text-slate-400">
                    No records found.
                  </td>
                </tr>
              ) : (
                pageItems.map((r, idx) => (
                  <tr key={String(r.id || idx)} className="hover:bg-slate-50">
                    {columns.map((c) => (
                      <td key={c.key} className="py-3 px-4">
                        {String(r[c.key] ?? '—')}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </div>
  );
}
