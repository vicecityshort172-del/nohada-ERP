'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Users, FileText, Network, CalendarCheck, Clock, Banknote, UserPlus } from 'lucide-react';
import { api } from '../../../lib/api';

export default function HrOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/hr/data')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const ov = data?.overview || {};
  const cards = [
    { label: 'Total Employees', value: ov.totalEmployees ?? 0, badge: `${ov.activeEmployees ?? 0} Active`, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: Users },
    { label: 'Salaried Staff', value: ov.salariedCount ?? 0, badge: 'Monthly', cls: 'bg-sky-50 text-sky-700 border-sky-200', Icon: Banknote },
    { label: 'Commission Workers', value: ov.commissionCount ?? 0, badge: 'Per Ctr', cls: 'bg-amber-50 text-amber-800 border-amber-200', Icon: Users },
    { label: 'Active Contracts', value: ov.activeContracts ?? 0, badge: `${ov.expiringContractsCount ?? 0} Expiring`, cls: 'bg-amber-50 text-amber-800 border-amber-200', Icon: FileText },
    { label: 'Departments', value: ov.departmentCount ?? 0, badge: 'Units', cls: 'bg-slate-100 text-slate-700 border-slate-200', Icon: Network },
    { label: 'Present Today', value: ov.presentToday ?? 0, badge: `${ov.lateToday ?? 0} Late`, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CalendarCheck },
    { label: 'Pending Leaves', value: ov.pendingLeaves ?? 0, badge: 'Requests', cls: 'bg-rose-50 text-rose-700 border-rose-200', Icon: Clock },
    { label: 'Est. Monthly Payroll', value: `${Number(ov.totalMonthlyPayroll || 0).toLocaleString()}`, unit: 'ETB', badge: 'Gross Base', cls: 'bg-amber-50 text-amber-800 border-amber-200', Icon: Banknote }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">HR &amp; Workforce Overview</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Staff directory, contracts, Ethiopian tax/pension payroll &amp; attendance.</p>
        </div>
        <Link href="/erp/hr/employees" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs font-bold shadow-xs shrink-0">
          <UserPlus className="w-4 h-4" />
          <span>Manage Employees</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.Icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between">
                <span className="text-xs font-semibold text-slate-500">{c.label}</span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-[#c28b00]">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span className="text-2xl font-extrabold text-slate-900 truncate">{loading ? '—' : c.value}</span>
                  {c.unit && <span className="text-[10px] font-bold text-slate-400">{c.unit}</span>}
                </div>
                <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold whitespace-nowrap ${c.cls}`}>{c.badge}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900">Department Headcount</h2>
          <div className="divide-y divide-slate-100">
            {(ov.departmentBreakdown || []).map((d) => (
              <div key={d.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 mr-2">{d.code}</span>
                  <span className="font-bold text-slate-800">{d.name}</span>
                </div>
                <span className="font-extrabold text-[#c28b00]">{d.employeeCount ?? 0} staff</span>
              </div>
            ))}
            {(ov.departmentBreakdown || []).length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400">No departments configured.</div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900">Expiring Contracts (Next 30 Days)</h2>
          <div className="divide-y divide-slate-100">
            {(ov.expiringContracts || []).map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-800">{c.employeeName}</div>
                  <div className="text-[11px] text-slate-500">{c.contractType} • {c.contractNumber}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-mono font-bold text-[10px]">
                  {c.endDate}
                </span>
              </div>
            ))}
            {(ov.expiringContracts || []).length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400">No contracts expiring soon.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
