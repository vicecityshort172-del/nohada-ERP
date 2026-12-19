'use client';

import React, { useEffect, useState } from 'react';
import { Ship, DollarSign, AlertTriangle, Folder } from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';
import { KpiCard } from '@/components/ui/KpiCard';
import { FilterToolbar } from '@/components/ui/FilterToolbar';

interface DjRow {
  jobId: string;
  fileRefNumber: string;
  division: string;
  consigneeName: string;
  containerNumber: string;
  tillDate?: string;
  daysToTillDate?: number | null;
  totalUsd: number;
  grandTotalEtb: number;
}

export default function DjiboutiCostSheetPage() {
  const [rows, setRows] = useState<DjRow[]>([]);
  const [search, setSearch] = useState('');
  const [divFilter, setDivFilter] = useState('ALL');

  useEffect(() => {
    apiFetch<DjRow[]>('/api/dj-sheet').then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase().trim();
    const matchQ =
      !q ||
      (r.fileRefNumber || '').toLowerCase().includes(q) ||
      (r.consigneeName || '').toLowerCase().includes(q) ||
      (r.containerNumber || '').toLowerCase().includes(q);
    const matchDiv = divFilter === 'ALL' || r.division === divFilter;
    return matchQ && matchDiv;
  });

  const totalUsd = filtered.reduce((s, r) => s + Number(r.totalUsd || 0), 0);
  const totalEtb = filtered.reduce((s, r) => s + Number(r.grandTotalEtb || 0), 0);
  const urgent = filtered.filter((r) => r.daysToTillDate !== null && r.daysToTillDate !== undefined && r.daysToTillDate <= 3).length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Djibouti Port &amp; Loading Cost Sheet (ONLY DJ)</h1>
        <p className="text-xs text-slate-500 mt-0.5">Container-level Djibouti USD disbursements, Demurrage Till Date &amp; ETB conversion</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Active DJ Files" value={filtered.length} icon={Folder} badgeText="ABM & HALAL" badgeTone="slate" />
        <KpiCard label="Total Djibouti USD" value={`$${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`} icon={DollarSign} badgeText="USD" badgeTone="sky" />
        <KpiCard label="Total Converted ETB" value={formatEtb(totalEtb)} icon={Ship} badgeText="ETB + Transport" badgeTone="amber" />
        <KpiCard label="Demurrage Alerts (≤ 3d)" value={urgent} icon={AlertTriangle} badgeText="Urgent" badgeTone="rose" />
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search File Ref No., Consignee, Container..."
        filters={[
          {
            value: divFilter,
            onChange: setDivFilter,
            options: [
              { label: 'All Divisions', value: 'ALL' },
              { label: 'ABM Operations', value: 'ABM' },
              { label: 'HALAL Follow-up', value: 'HALAL' }
            ]
          }
        ]}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">File Ref No.</th>
                <th className="py-3 px-4">Consignee</th>
                <th className="py-3 px-4">Container</th>
                <th className="py-3 px-4">Till Date</th>
                <th className="py-3 px-4 text-right">Total USD</th>
                <th className="py-3 px-4 text-right">Grand Total (ETB)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No Djibouti cost records found.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.jobId} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-[#c68a00]">{r.fileRefNumber}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{r.consigneeName}</td>
                    <td className="py-3 px-4 font-mono">{r.containerNumber || 'PENDING'}</td>
                    <td className="py-3 px-4">{r.tillDate || '—'}</td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums">${Number(r.totalUsd || 0).toFixed(2)}</td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums">{formatEtb(r.grandTotalEtb)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
