'use client';

import React, { useEffect, useState } from 'react';
import { Printer, Plus } from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';

interface JobFinance {
  id: string;
  fileRefNumber: string;
  consignee?: { name?: string };
  blNumber?: string;
  deposits?: Array<{ id: string; date?: string; bank?: string; category?: string; amount: number; status?: string }>;
  expenses?: Array<{ id: string; date?: string; category?: string; description?: string; amount: number }>;
  billing?: { serviceChargeEtb?: number; officeChargeEtb?: number };
}

export default function FinanceDeskPage() {
  const [jobs, setJobs] = useState<JobFinance[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [activeJob, setActiveJob] = useState<JobFinance | null>(null);

  useEffect(() => {
    apiFetch<JobFinance[]>('/api/jobs').then((d) => {
      const list = Array.isArray(d) ? d : [];
      setJobs(list);
      if (list.length > 0) {
        setSelectedId(list[0].id);
        setActiveJob(list[0]);
      }
    }).catch(() => {});
  }, []);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setActiveJob(jobs.find((j) => j.id === id) || null);
  };

  const cashIn = (activeJob?.deposits || [])
    .filter((d) => d.category !== 'GUARANTEE_CPO')
    .reduce((s, d) => s + Number(d.amount || 0), 0);
  const heldCpo = (activeJob?.deposits || [])
    .filter((d) => d.category === 'GUARANTEE_CPO' && d.status === 'HELD')
    .reduce((s, d) => s + Number(d.amount || 0), 0);
  const totalExp = (activeJob?.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0) +
    Number(activeJob?.billing?.serviceChargeEtb || 0) +
    Number(activeJob?.billing?.officeChargeEtb || 0);
  const netBalance = cashIn - totalExp;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">File Ref No. Finance Desk</h1>
          <p className="text-xs text-slate-500 mt-0.5">Deposits, CPO Guarantees, Job Expenses, Service Charges &amp; Official Receipt</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white text-xs font-bold cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print Official Receipt</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3 text-xs">
        <label className="font-bold text-slate-700">Active File Ref No.:</label>
        <select value={selectedId} onChange={(e) => handleSelect(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 bg-white font-bold min-w-[260px]">
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.fileRefNumber} — {j.consignee?.name || 'N/A'}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-slate-500 font-semibold">Selected File Cash In</div>
          <div className="text-xl font-bold text-emerald-700 mt-1">{formatEtb(cashIn)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-slate-500 font-semibold">Selected File Expenses + Fees</div>
          <div className="text-xl font-bold text-rose-700 mt-1">{formatEtb(totalExp)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-slate-500 font-semibold">Selected File Net Balance</div>
          <div className="text-xl font-bold text-slate-900 mt-1">{formatEtb(netBalance)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-slate-500 font-semibold">Held CPOs on File</div>
          <div className="text-xl font-bold text-[#c68a00] mt-1">{formatEtb(heldCpo)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold flex items-center justify-between">
            <span>File Deposits &amp; CPO Guarantees</span>
            <Plus className="w-4 h-4 text-[#c68a00]" />
          </div>
          <table className="w-full text-left border-collapse">
            <tbody className="divide-y divide-slate-100">
              {(activeJob?.deposits || []).length === 0 ? (
                <tr><td className="p-4 text-slate-400">No deposits recorded for this file.</td></tr>
              ) : (
                (activeJob?.deposits || []).map((d) => (
                  <tr key={d.id}>
                    <td className="p-3">{d.bank || 'Bank'} ({d.category})</td>
                    <td className="p-3 text-right font-bold">{formatEtb(d.amount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold">File Disbursed Expenses</div>
          <table className="w-full text-left border-collapse">
            <tbody className="divide-y divide-slate-100">
              {(activeJob?.expenses || []).length === 0 ? (
                <tr><td className="p-4 text-slate-400">No expenses recorded for this file.</td></tr>
              ) : (
                (activeJob?.expenses || []).map((e) => (
                  <tr key={e.id}>
                    <td className="p-3">{e.category}: {e.description}</td>
                    <td className="p-3 text-right font-bold">{formatEtb(e.amount)}</td>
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
