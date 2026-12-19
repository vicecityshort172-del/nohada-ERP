'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch, formatEtb } from '@/lib/api';

interface PayrollRun {
  id: string;
  month: string;
  employeeCount?: number;
  totalGross?: number;
  totalNetPay?: number;
}

export default function PayrollPage() {
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [tab, setTab] = useState<'batch' | 'individual'>('batch');

  useEffect(() => {
    apiFetch<{ payrollRuns?: PayrollRun[] }>('/api/hr/payroll')
      .then((d) => setRuns(Array.isArray(d.payrollRuns) ? d.payrollRuns : []))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Monthly Payroll (Batch &amp; Individual)</h1>
        <p className="text-xs text-slate-500 mt-0.5">Ethiopian Income Tax, 7%/11% Pension, Allowances, Overtime &amp; Container Commissions</p>
      </div>

      <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs gap-1">
        <button type="button" onClick={() => setTab('batch')} className={`px-3.5 py-1.5 rounded-md font-bold cursor-pointer ${tab === 'batch' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'}`}>
          Monthly Batch Payroll
        </button>
        <button type="button" onClick={() => setTab('individual')} className={`px-3.5 py-1.5 rounded-md font-bold cursor-pointer ${tab === 'individual' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'}`}>
          Individual &amp; Container Commissions
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-3 px-4">Month</th>
              <th className="py-3 px-4">Employees</th>
              <th className="py-3 px-4 text-right">Total Gross</th>
              <th className="py-3 px-4 text-right">Total Net Pay</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {runs.length === 0 ? (
              <tr><td colSpan={4} className="py-8 text-center text-slate-400">No payroll runs generated yet.</td></tr>
            ) : (
              runs.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-4 font-bold text-[#c68a00]">{r.month}</td>
                  <td className="py-3 px-4">{r.employeeCount || 0}</td>
                  <td className="py-3 px-4 text-right font-semibold">{formatEtb(r.totalGross)}</td>
                  <td className="py-3 px-4 text-right font-bold">{formatEtb(r.totalNetPay)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
