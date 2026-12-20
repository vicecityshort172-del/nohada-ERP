'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Wallet, ShieldCheck, ArrowDownLeft, ArrowUpRight, Receipt, Users, Truck, Banknote, FolderKanban } from 'lucide-react';
import { api } from '../../../lib/api';

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function FinanceOverviewPage() {
  const [ov, setOv] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/finance/overview')
      .then((res) => setOv(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Client Operating Deposits', value: fmt(ov?.totalOperatingCash), badge: 'Cash In', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: ArrowDownLeft },
    { label: 'Total Job Expenses', value: fmt(ov?.totalJobExpenses), badge: 'Disbursed', cls: 'bg-rose-50 text-rose-700 border-rose-200', Icon: ArrowUpRight },
    { label: 'Held CPO Guarantees', value: fmt(ov?.totalCpoHeld), badge: `${ov?.cpoHeldCount ?? 0} Held`, cls: 'bg-amber-50 text-amber-800 border-amber-300', Icon: ShieldCheck },
    { label: 'Petty Cash Balance', value: fmt(ov?.pettyCashBalance), badge: 'GEBI/WOCHI', cls: 'bg-sky-50 text-sky-700 border-sky-200', Icon: Wallet },
    { label: 'Service Revenue (Invoices)', value: fmt(ov?.totalServiceRevenue), badge: 'Revenue', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: Receipt },
    { label: 'Client Receivables (Due)', value: fmt(ov?.totalClientReceivables), badge: 'Owed to Us', cls: 'bg-rose-50 text-rose-700 border-rose-200', Icon: Users },
    { label: 'Freight Balance Due', value: fmt(ov?.freightBalanceDue), badge: 'Transport', cls: 'bg-amber-50 text-amber-800 border-amber-200', Icon: Truck },
    { label: 'Total HR Payroll Paid', value: fmt(ov?.totalHrPayrollPaid), badge: 'Payroll', cls: 'bg-slate-100 text-slate-700 border-slate-200', Icon: Banknote }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Finance &amp; Treasury Overview</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Real-time ETB cash flow, CPO guarantees, receivables &amp; payroll summary.</p>
        </div>
        <Link
          href="/erp/finance/desk"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs font-bold shadow-xs shrink-0"
        >
          <FolderKanban className="w-4 h-4" />
          <span>Open File Ref Finance Desk</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.Icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-[#c28b00]/60 transition flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">{c.label}</span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-[#c28b00] shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span className="text-xl font-extrabold text-slate-900 font-mono truncate">{loading ? '—' : c.value}</span>
                  <span className="text-[10px] font-bold text-slate-400">ETB</span>
                </div>
                <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold whitespace-nowrap ${c.cls}`}>{c.badge}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Navigation Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { href: '/erp/finance/desk', label: 'File Ref Finance Desk' },
          { href: '/erp/hr/payroll', label: 'Payroll (Batch / Ind.)' },
          { href: '/erp/finance/petty-cash', label: 'Petty Cash' },
          { href: '/erp/finance/cpo', label: 'CPO Guarantees' },
          { href: '/erp/finance/invoices', label: 'Client Invoices' }
        ].map((q) => (
          <Link key={q.href} href={q.href} className="bg-white rounded-xl border border-slate-200 hover:border-[#c28b00] p-4 text-center text-xs font-extrabold text-slate-800 shadow-xs transition">
            {q.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
