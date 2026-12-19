'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Wallet, Receipt, ShieldCheck, Banknote, TrendingUp, Users, Truck, FolderKanban } from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';
import { KpiCard } from '@/components/ui/KpiCard';

interface ReportsOverview {
  totalServiceRevenue?: number;
  totalClientDeposits?: number;
  totalJobExpenses?: number;
  totalClientOutstanding?: number;
  totalCpoHeld?: number;
  pettyBalance?: number;
  totalHrPayrollPaid?: number;
  freightBalanceDue?: number;
}

export default function FinanceOverviewPage() {
  const [data, setData] = useState<ReportsOverview>({});

  useEffect(() => {
    apiFetch<ReportsOverview>('/api/admin/reports').then(setData).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Finance &amp; Treasury Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">Pure Birr ledger across client deposits, job expenses, CPOs &amp; payroll</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/finance/desk" className="px-4 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white text-xs font-bold">
            Open File Ref Finance Desk
          </Link>
          <Link href="/finance/payroll" className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold">
            Monthly Payroll
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Client Operational Cash" value={formatEtb(data.totalClientDeposits)} icon={Wallet} badgeText="Deposits" badgeTone="emerald" />
        <KpiCard label="Total Job Expenses" value={formatEtb(data.totalJobExpenses)} icon={Receipt} badgeText="Disbursed" badgeTone="rose" />
        <KpiCard label="Agency Service Revenue" value={formatEtb(data.totalServiceRevenue)} icon={TrendingUp} badgeText="S. Charge" badgeTone="emerald" />
        <KpiCard label="Client Receivables" value={formatEtb(data.totalClientOutstanding)} icon={Users} badgeText="Owes Nohada" badgeTone="amber" />
        <KpiCard label="Held CPO Guarantees" value={formatEtb(data.totalCpoHeld)} icon={ShieldCheck} badgeText="Vault" badgeTone="amber" />
        <KpiCard label="Petty Cash Net Balance" value={formatEtb(data.pettyBalance)} icon={FolderKanban} badgeText="GEBI/WOCHI" badgeTone="sky" />
        <KpiCard label="Monthly Payroll Paid" value={formatEtb(data.totalHrPayrollPaid)} icon={Banknote} badgeText="Batch + Ind." badgeTone="slate" />
        <KpiCard label="Freight Balance Due" value={formatEtb(data.freightBalanceDue)} icon={Truck} badgeText="Inland Fleet" badgeTone="rose" />
      </div>
    </div>
  );
}
