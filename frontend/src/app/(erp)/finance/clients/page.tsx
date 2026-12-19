'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch, formatEtb } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';

interface ClientRow {
  clientName: string;
  tin?: string;
  jobCount: number;
  totalOperatingCash: number;
  totalExpenses: number;
  netBalance: number;
}

export default function ClientsPage() {
  const [rows, setRows] = useState<ClientRow[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiFetch<ClientRow[]>('/api/clients/summary').then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const filtered = rows.filter((c) => {
    const q = search.toLowerCase().trim();
    return !q || (c.clientName || '').toLowerCase().includes(q) || (c.tin || '').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Client Account Balances</h1>
        <p className="text-xs text-slate-500 mt-0.5">Aggregated operational cash, disbursed expenses &amp; net balance per client</p>
      </div>

      <FilterToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search client name or TIN..." />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-3 px-4">Consignee / Client</th>
              <th className="py-3 px-4">TIN</th>
              <th className="py-3 px-4 text-center">Files</th>
              <th className="py-3 px-4 text-right">Operating Cash</th>
              <th className="py-3 px-4 text-right">Disbursed</th>
              <th className="py-3 px-4 text-right">Net Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((c) => (
              <tr key={c.clientName}>
                <td className="py-3 px-4 font-bold text-slate-900">{c.clientName}</td>
                <td className="py-3 px-4 font-mono">{c.tin || '—'}</td>
                <td className="py-3 px-4 text-center">{c.jobCount}</td>
                <td className="py-3 px-4 text-right">{formatEtb(c.totalOperatingCash)}</td>
                <td className="py-3 px-4 text-right">{formatEtb(c.totalExpenses)}</td>
                <td className="py-3 px-4 text-right font-bold">{formatEtb(c.netBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
