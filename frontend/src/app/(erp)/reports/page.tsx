'use client';

import React, { useEffect, useState } from 'react';
import { Wallet, Receipt, TrendingUp, Scale, FileDown, FileSpreadsheet } from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';
import { KpiCard } from '@/components/ui/KpiCard';

interface ReportsData {
  totalServiceRevenue?: number;
  pettyWochi?: number;
  estimatedNetProfit?: number;
  totalClientOutstanding?: number;
  freightBalanceDue?: number;
  totalClientDeposits?: number;
  totalJobExpenses?: number;
  totalCpoHeld?: number;
  pettyGebi?: number;
  totalHrPayrollPaid?: number;
}

interface ClientRow {
  clientName: string;
  jobCount: number;
  totalOperatingCash: number;
  totalExpenses: number;
  netBalance: number;
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportsData>({});
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [tab, setTab] = useState<'charts' | 'payments' | 'clients'>('charts');

  useEffect(() => {
    apiFetch<ReportsData>('/api/admin/reports').then(setData).catch(() => {});
    apiFetch<ClientRow[]>('/api/clients/summary').then((c) => setClients(Array.isArray(c) ? c : [])).catch(() => {});
  }, []);

  const dep = Number(data.totalClientDeposits || 0);
  const exp = Number(data.totalJobExpenses || 0);
  const cpo = Number(data.totalCpoHeld || 0);
  const rev = Number(data.totalServiceRevenue || 0);
  const sum = dep + exp + cpo + rev || 1;
  const segments = [
    { label: 'Client Deposits', value: dep, color: '#c68a00' },
    { label: 'Disbursed Expenses', value: exp, color: '#0f172a' },
    { label: 'Held CPOs', value: cpo, color: '#f59e0b' },
    { label: 'Agency Revenue', value: rev, color: '#10b981' }
  ];

  let offset = 0;
  const r = 60;
  const circ = 2 * Math.PI * r;
  const topClients = [...clients].sort((a, b) => Number(b.totalOperatingCash || 0) - Number(a.totalOperatingCash || 0)).slice(0, 6);
  const maxClientVal = Math.max(1, ...topClients.map((c) => Number(c.totalOperatingCash || 0)));

  const exportCsv = () => {
    const header = 'Client,Files,Operating Cash,Expenses,Net Balance\n';
    const body = clients.map((c) => `"${c.clientName}",${c.jobCount},${c.totalOperatingCash},${c.totalExpenses},${c.netBalance}`).join('\n');
    const blob = new Blob([header + body], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Nohada_Analytics_Report.csv';
    a.click();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Reports &amp; Analytics</h1>
          <p className="text-[11px] text-slate-500">Executive revenue, cashflow donut chart, top clients &amp; exports</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer">
            <FileSpreadsheet className="w-3.5 h-3.5" /> Export XLS
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white text-xs font-bold cursor-pointer">
            <FileDown className="w-3.5 h-3.5" /> Export PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Revenue (ETB)" value={formatEtb(data.totalServiceRevenue)} icon={Wallet} />
        <KpiCard label="Office Overhead (WOCHI)" value={formatEtb(data.pettyWochi)} icon={Receipt} />
        <KpiCard label="Est. Net Operating Profit" value={formatEtb(data.estimatedNetProfit)} icon={TrendingUp} />
        <KpiCard label="Client + Freight Exposure" value={formatEtb(Number(data.totalClientOutstanding || 0) + Number(data.freightBalanceDue || 0))} icon={Scale} />
      </div>

      <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs gap-1">
        {([
          ['charts', 'Analytics Charts'],
          ['payments', 'Payment Breakdown'],
          ['clients', 'Top Clients']
        ] as const).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3.5 py-1.5 rounded-md font-bold cursor-pointer ${tab === k ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'}`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === 'charts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Revenue &amp; Cashflow Breakdown</h3>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
              <svg width="160" height="160" viewBox="0 0 160 160">
                {segments.map((s) => {
                  const dash = (s.value / sum) * circ;
                  const segOffset = offset;
                  offset += dash;
                  return (
                    <circle
                      key={s.label}
                      cx="80"
                      cy="80"
                      r={r}
                      fill="transparent"
                      stroke={s.color}
                      strokeWidth="24"
                      strokeDasharray={`${dash} ${circ - dash}`}
                      strokeDashoffset={-segOffset}
                      transform="rotate(-90 80 80)"
                    />
                  );
                })}
              </svg>
              <div className="space-y-2 text-xs">
                {segments.map((s) => (
                  <div key={s.label} className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-2 font-semibold">
                      <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: s.color }} />
                      {s.label}
                    </span>
                    <strong>{formatEtb(s.value)}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Top Clients Volume (ETB)</h3>
            {topClients.length === 0 ? (
              <div className="text-xs text-slate-400 py-8 text-center">No client volume recorded yet.</div>
            ) : (
              topClients.map((c) => {
                const pct = Math.max(6, Math.round((Number(c.totalOperatingCash || 0) / maxClientVal) * 100));
                return (
                  <div key={c.clientName} className="space-y-1 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>{c.clientName}</span>
                      <span>{formatEtb(c.totalOperatingCash)}</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#c68a00] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                <th className="py-3 px-4">Stream / Account</th>
                <th className="py-3 px-4 text-right">Amount (ETB)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr><td className="py-3 px-4 font-semibold">Client Operational Deposits</td><td className="py-3 px-4 text-right font-bold">{formatEtb(dep)}</td></tr>
              <tr><td className="py-3 px-4 font-semibold">Disbursed Job Expenses</td><td className="py-3 px-4 text-right font-bold">{formatEtb(exp)}</td></tr>
              <tr><td className="py-3 px-4 font-semibold">Held CPO Guarantees</td><td className="py-3 px-4 text-right font-bold">{formatEtb(cpo)}</td></tr>
              <tr><td className="py-3 px-4 font-semibold">Petty Cash In (GEBI)</td><td className="py-3 px-4 text-right font-bold">{formatEtb(data.pettyGebi)}</td></tr>
              <tr><td className="py-3 px-4 font-semibold">HR Payroll Disbursed</td><td className="py-3 px-4 text-right font-bold">{formatEtb(data.totalHrPayrollPaid)}</td></tr>
            </tbody>
          </table>
        </div>
      )}

      {tab === 'clients' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                <th className="py-3 px-4">Client / Consignee</th>
                <th className="py-3 px-4 text-center">Files</th>
                <th className="py-3 px-4 text-right">Total Advances</th>
                <th className="py-3 px-4 text-right">Total Expenses</th>
                <th className="py-3 px-4 text-right">Net Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clients.map((c) => (
                <tr key={c.clientName}>
                  <td className="py-3 px-4 font-bold">{c.clientName}</td>
                  <td className="py-3 px-4 text-center">{c.jobCount}</td>
                  <td className="py-3 px-4 text-right">{formatEtb(c.totalOperatingCash)}</td>
                  <td className="py-3 px-4 text-right">{formatEtb(c.totalExpenses)}</td>
                  <td className="py-3 px-4 text-right font-bold">{formatEtb(c.netBalance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
