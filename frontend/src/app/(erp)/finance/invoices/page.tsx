'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch, formatEtb } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';

interface InvoiceJob {
  id: string;
  fileRefNumber: string;
  consignee?: { name?: string };
  billing?: { serviceChargeEtb?: number; officeChargeEtb?: number; paymentStatus?: string };
  financialSummary?: { totalExpenses?: number; totalBilled?: number; netBalance?: number };
}

export default function InvoicesPage() {
  const [jobs, setJobs] = useState<InvoiceJob[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiFetch<InvoiceJob[]>('/api/jobs').then((d) => setJobs(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const filtered = jobs.filter((j) => {
    const q = search.toLowerCase().trim();
    return !q || (j.fileRefNumber || '').toLowerCase().includes(q) || (j.consignee?.name || '').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Client Invoices &amp; Service Charge</h1>
        <p className="text-xs text-slate-500 mt-0.5">Agency Service Charge, Office Fees &amp; Settlement Status per File Ref No.</p>
      </div>

      <FilterToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search File Ref or Client Name..." />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-3 px-4">File Ref</th>
              <th className="py-3 px-4">Client</th>
              <th className="py-3 px-4 text-right">Service + Office Fee</th>
              <th className="py-3 px-4 text-right">Total Billed</th>
              <th className="py-3 px-4 text-right">Net Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((j) => {
              const svc = Number(j.billing?.serviceChargeEtb || 0) + Number(j.billing?.officeChargeEtb || 0);
              return (
                <tr key={j.id}>
                  <td className="py-3 px-4 font-bold text-[#c68a00]">{j.fileRefNumber}</td>
                  <td className="py-3 px-4 font-semibold">{j.consignee?.name || 'N/A'}</td>
                  <td className="py-3 px-4 text-right">{formatEtb(svc)}</td>
                  <td className="py-3 px-4 text-right font-semibold">{formatEtb(j.financialSummary?.totalBilled)}</td>
                  <td className="py-3 px-4 text-right font-bold">{formatEtb(j.financialSummary?.netBalance)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
