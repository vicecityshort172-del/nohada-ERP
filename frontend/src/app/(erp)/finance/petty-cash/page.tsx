'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch, formatEtb } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';

interface PettyRow {
  id: string;
  date: string;
  entryType: string;
  accountSource: string;
  description: string;
  amount: number;
}

export default function PettyCashPage() {
  const [rows, setRows] = useState<PettyRow[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  useEffect(() => {
    apiFetch<PettyRow[]>('/api/petty-cash').then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase().trim();
    const matchQ = !q || (r.description || '').toLowerCase().includes(q) || (r.accountSource || '').toLowerCase().includes(q);
    const matchT = typeFilter === 'ALL' || (r.entryType || '').toUpperCase() === typeFilter;
    return matchQ && matchT;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Office Petty Cash (GEBI &amp; WOCHI)</h1>
        <p className="text-xs text-slate-500 mt-0.5">Abmehut Telebirr &amp; Nohada Office Cash Box ledger</p>
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search description or account..."
        filters={[
          {
            value: typeFilter,
            onChange: setTypeFilter,
            options: [
              { label: 'All (GEBI & WOCHI)', value: 'ALL' },
              { label: 'GEBI (Cash In)', value: 'GEBI' },
              { label: 'WOCHI (Expense)', value: 'WOCHI' }
            ]
          }
        ]}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Account</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="py-3 px-4">{r.date}</td>
                <td className="py-3 px-4 font-bold">{r.entryType}</td>
                <td className="py-3 px-4">{r.accountSource}</td>
                <td className="py-3 px-4">{r.description}</td>
                <td className="py-3 px-4 text-right font-bold tabular-nums">{formatEtb(r.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
