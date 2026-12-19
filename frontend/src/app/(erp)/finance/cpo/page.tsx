'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch, formatEtb } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';

interface CpoRow {
  id: string;
  fileRefNumber: string;
  consigneeName: string;
  bank: string;
  type: string;
  amount: number;
  status: string;
}

export default function CpoPage() {
  const [rows, setRows] = useState<CpoRow[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');

  useEffect(() => {
    apiFetch<CpoRow[]>('/api/cpo').then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase().trim();
    const matchQ = !q || (r.fileRefNumber || '').toLowerCase().includes(q) || (r.consigneeName || '').toLowerCase().includes(q) || (r.bank || '').toLowerCase().includes(q);
    const matchS = status === 'ALL' || r.status === status;
    return matchQ && matchS;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Multi-Bank CPO Guarantees Registry</h1>
        <p className="text-xs text-slate-500 mt-0.5">Track Held &amp; Returned container CPO guarantees across BOA, CBE, Awash &amp; Abukii</p>
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search File Ref, Consignee or Bank..."
        filters={[
          {
            value: status,
            onChange: setStatus,
            options: [
              { label: 'All Statuses', value: 'ALL' },
              { label: 'Held at Bank', value: 'HELD' },
              { label: 'Returned', value: 'RETURNED' }
            ]
          }
        ]}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-3 px-4">File Ref</th>
              <th className="py-3 px-4">Consignee</th>
              <th className="py-3 px-4">Bank</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="py-3 px-4 font-bold text-[#c68a00]">{r.fileRefNumber}</td>
                <td className="py-3 px-4 font-semibold">{r.consigneeName}</td>
                <td className="py-3 px-4">{r.bank}</td>
                <td className="py-3 px-4">{r.type}</td>
                <td className="py-3 px-4 text-right font-bold tabular-nums">{formatEtb(r.amount)}</td>
                <td className="py-3 px-4 font-bold">{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
