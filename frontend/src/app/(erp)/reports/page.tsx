'use client';

import React, { useEffect, useState } from 'react';
import { Wallet, Receipt, TrendingUp, Scale, FileDown } from 'lucide-react';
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
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportsData>({});
  const [tab, setTab] = useState<'charts' | 'payments'>('charts');

  useEffect(() => {
    apiFetch<ReportsData>('/api/admin/reports').then(setData).catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Reports &amp; Analytics</h1>
          <p className="text-[11px] text-slate-500">Executive revenue, overhead &amp; client exposure overview</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white text-xs font-bold cursor-pointer"
        >
          <FileDown className="w-3.5 h-3.5" />
          <span>Export PDF</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Revenue (ETB)" value={formatEtb(data.totalServiceRevenue)} icon={Wallet} />
        <KpiCard label="Office Overhead (WOCHI)" value={formatEtb(data.pettyWochi)} icon={Receipt} />
        <KpiCard label="Est. Net Operating Profit" value={formatEtb(data.estimatedNetProfit)} icon={TrendingUp} />
        <KpiCard
          label="Client + Freight Exposure"
          value={formatEtb(Number(data.totalClientOutstanding || 0) + Number(data.freightBalanceDue || 0))}
          icon={Scale}
        />
      </div>

      <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs gap-1">
        <button
          type="button"
          onClick={() => setTab('charts')}
          className={`px-3.5 py-1.5 rounded-md font-bold cursor-pointer ${
            tab === 'charts' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
          }`}
        >
          Analytics Summary
        </button>
        <button
          type="button"
          onClick={() => setTab('payments')}
          className={`px-3.5 py-1.5 rounded-md font-bold cursor-pointer ${
            tab === 'payments' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
          }`}
        >
          Payment Breakdown
        </button>
      </div>

      {tab === 'charts' ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-lg bg-[#fef9ec] border border-amber-200">
            <div className="text-slate-500 font-semibold">Client Operational Deposits</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{formatEtb(data.totalClientDeposits)}</div>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-slate-500 font-semibold">Disbursed Job Expenses</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{formatEtb(data.totalJobExpenses)}</div>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-slate-500 font-semibold">Held CPO Vault</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{formatEtb(data.totalCpoHeld)}</div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                <th className="py-3 px-4">Stream / Account</th>
                <th className="py-3 px-4 text-right">Amount (ETB)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 px-4 font-semibold">Client Operational Deposits</td>
                <td className="py-3 px-4 text-right font-bold tabular-nums">{formatEtb(data.totalClientDeposits)}</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold">Disbursed Job Expenses</td>
                <td className="py-3 px-4 text-right font-bold tabular-nums">{formatEtb(data.totalJobExpenses)}</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold">Held CPO Guarantees</td>
                <td className="py-3 px-4 text-right font-bold tabular-nums">{formatEtb(data.totalCpoHeld)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
