'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch, formatEtb } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { ArrowRight, Plus, Upload, Calculator } from 'lucide-react';

interface JobDetail {
  id: string;
  fileRefNumber: string;
  status: string;
  statusStep?: number;
  consignee?: { name?: string; tin?: string; phone?: string };
  assignedStaff?: string;
  operationPort?: string;
  blNumber?: string;
  containerNumber?: string;
  containerType?: string;
  returnDate?: string;
  tillDate?: string;
  freeDaysRemaining?: number;
  actualDemurragePaidUsd?: number;
  exchangeRate?: number;
  declaration?: { decNumber?: string; customsTaxTotal?: number };
  djCosts?: {
    demurrage?: number;
    actualDemurrageUsd?: number;
    totalUsd?: number;
    agentTariff?: string;
  };
  demurrageVariance?: {
    estimated?: number;
    actual?: number;
    variance?: number;
    status?: 'REFUND_DUE' | 'SHORTFALL_PAYABLE' | 'SETTLED';
    label?: string;
    message?: string;
  };
  deposits?: Array<{ id: string; date?: string; bank?: string; category?: string; type?: string; amount: number; status?: string; purpose?: string }>;
  expenses?: Array<{ id: string; date?: string; category?: string; description?: string; amount: number; paidTo?: string }>;
  documents?: Array<{ code: string; name: string; status?: string; fileName?: string; fileUrl?: string }>;
  containers?: Array<{ id: string; containerNumber: string; containerType?: string; sealNumber?: string; returnDate?: string; tillDate?: string }>;
  billing?: { serviceChargeEtb?: number; officeChargeEtb?: number };
  financialSummary?: { totalOperatingCash?: number; totalBilled?: number; netBalance?: number };
}

const STAGES = [
  '1. Opened',
  '2. In Transit',
  '3. At Djibouti',
  '4. Customs Check',
  '5. Duty Paid',
  '6. Inland Truck',
  '7. Cleared'
];

export default function CockpitPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<JobDetail[]>([]);
  const [job, setJob] = useState<JobDetail | null>(null);
  const [tab, setTab] = useState<'ledger' | 'documents' | 'assessment' | 'containers'>('ledger');

  const [depositModal, setDepositModal] = useState(false);
  const [depCategory, setDepCategory] = useState('OPERATIONAL_CASH');
  const [depBank, setDepBank] = useState('Bank of Abyssinia (BOA)');
  const [depAmount, setDepAmount] = useState('');
  const [depPurpose, setDepPurpose] = useState('');

  const [expenseModal, setExpenseModal] = useState(false);
  const [expCategory, setExpCategory] = useState('Delivery Order (DO)');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');

  // Tiered Demurrage Rates
  const [tier1Rate, setTier1Rate] = useState(25);
  const [tier2Rate, setTier2Rate] = useState(50);

  const loadJob = async (id: string) => {
    try {
      const detail = await apiFetch<JobDetail>(`/api/jobs/${encodeURIComponent(id)}`);
      setJob(detail);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const requestedId = params?.get('id');
    apiFetch<JobDetail[]>('/api/jobs')
      .then((list) => {
        const arr = Array.isArray(list) ? list : [];
        setJobs(arr);
        const target = requestedId || arr[0]?.id;
        if (target) loadJob(target);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateStage = async (stepIndex: number) => {
    if (!job) return;
    try {
      await apiFetch(`/api/jobs/${encodeURIComponent(job.id)}/status`, {
        method: 'PUT',
        body: JSON.stringify({ statusStep: stepIndex + 1, status: STAGES[stepIndex].replace(/^\d+\.\s*/, '') })
      });
      showToast(`Stage updated to ${STAGES[stepIndex]}`, 'success');
      await loadJob(job.id);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleAddDeposit = async () => {
    if (!job || !depAmount) return;
    try {
      await apiFetch(`/api/jobs/${encodeURIComponent(job.id)}/deposits`, {
        method: 'POST',
        body: JSON.stringify({ category: depCategory, bank: depBank, type: depCategory === 'GUARANTEE_CPO' ? 'CPO Guarantee' : 'Bank Transfer', amount: Number(depAmount), purpose: depPurpose })
      });
      setDepositModal(false);
      setDepAmount('');
      setDepPurpose('');
      showToast('Deposit recorded!', 'success');
      await loadJob(job.id);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleAddExpense = async () => {
    if (!job || !expAmount) return;
    try {
      await apiFetch(`/api/jobs/${encodeURIComponent(job.id)}/expenses`, {
        method: 'POST',
        body: JSON.stringify({ category: expCategory, description: expDesc, amount: Number(expAmount), currency: 'ETB', exchangeRate: 1 })
      });
      setExpenseModal(false);
      setExpDesc('');
      setExpAmount('');
      showToast('Expense recorded!', 'success');
      await loadJob(job.id);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleReturnCpo = async (depositId: string) => {
    if (!job) return;
    const returnedTo = prompt('Returned To (Person / Agent):');
    if (!returnedTo) return;
    try {
      await apiFetch(`/api/jobs/${encodeURIComponent(job.id)}/deposits/${encodeURIComponent(depositId)}/return`, {
        method: 'PUT',
        body: JSON.stringify({ returnedTo, returnDate: new Date().toISOString().split('T')[0] })
      });
      showToast('CPO marked as Returned!', 'success');
      await loadJob(job.id);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleUploadDoc = (docCode: string, file?: File) => {
    if (!job || !file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        await apiFetch(`/api/jobs/${encodeURIComponent(job.id)}/documents`, {
          method: 'PUT',
          body: JSON.stringify({ docCode, fileName: file.name, fileUrl: String(e.target?.result || ''), status: 'UPLOADED' })
        });
        showToast(`Uploaded ${file.name}`, 'success');
        await loadJob(job.id);
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  const opCash = Number(job?.financialSummary?.totalOperatingCash ?? 0);
  const totalBilled = Number(job?.financialSummary?.totalBilled ?? 0);
  const netBal = Number(job?.financialSummary?.netBalance ?? opCash - totalBilled);
  const currentStep = Math.max(1, Number(job?.statusStep || 1));

  // Demurrage Variance calculation
  const estDemurrageUsd = Number(job?.djCosts?.demurrage || 0);
  const actDemurrageUsd = Number(job?.actualDemurragePaidUsd || job?.djCosts?.actualDemurrageUsd || estDemurrageUsd);
  const rate = Number(job?.exchangeRate || 161.81);
  const estDemurrageEtb = estDemurrageUsd * rate;
  const actDemurrageEtb = actDemurrageUsd * rate;
  const demurrageDiffUsd = estDemurrageUsd - actDemurrageUsd;
  const demurrageDiffEtb = estDemurrageEtb - actDemurrageEtb;

  // Overdue Tiered Demurrage calculation
  const retDateStr = job?.returnDate || job?.tillDate;
  let overdueDays = 0;
  if (retDateStr) {
    const today = new Date();
    today.setHours(0,0,0,0);
    const rDate = new Date(retDateStr);
    if (!isNaN(rDate.getTime())) {
      rDate.setHours(0,0,0,0);
      overdueDays = Math.max(0, Math.ceil((today.getTime() - rDate.getTime()) / (1000 * 60 * 60 * 24)));
    }
  }
  const ctrCount = job?.containers?.length || 1;
  const tier1Days = Math.min(overdueDays, 7);
  const tier2Days = Math.max(0, overdueDays - 7);
  const totalTierUsd = (tier1Days * tier1Rate + tier2Days * tier2Rate) * ctrCount;
  const totalTierEtb = totalTierUsd * rate;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Master Job Cockpit {job ? `— ${job.fileRefNumber}` : ''}</h1>
          <p className="text-xs text-slate-500 mt-0.5">Live Clearance Progress, Financial Ledger, 10-Point Vault &amp; Containers</p>
        </div>
        <select
          value={job?.id || ''}
          onChange={(e) => e.target.value && loadJob(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold bg-white min-w-[240px]"
        >
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.fileRefNumber} — {j.consignee?.name || 'N/A'}
            </option>
          ))}
        </select>
      </div>

      {job && (
        <>
          {/* Blue Jacket Header */}
          <div className="bg-[#0F2C59] text-white rounded-xl p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div><div className="text-slate-300 text-[10px]">CONSIGNEE</div><div className="font-bold">{job.consignee?.name || '—'}</div></div>
            <div><div className="text-slate-300 text-[10px]">TIN / PHONE</div><div className="font-bold">{job.consignee?.tin || '—'} · {job.consignee?.phone || ''}</div></div>
            <div><div className="text-slate-300 text-[10px]">B/L &amp; PORT</div><div className="font-bold">{job.blNumber || 'PENDING'} · {job.operationPort || 'MOJ'}</div></div>
            <div><div className="text-slate-300 text-[10px]">CONTAINER &amp; RETURN DATE</div><div className="font-bold">{job.containerNumber || 'PENDING'} · {job.returnDate || job.tillDate || `${job.freeDaysRemaining || 14}d`}</div></div>
          </div>

          {/* 7-Stage Pipeline Stepper */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-700">Live Shipment &amp; Clearance Progress</span>
              <button
                type="button"
                onClick={() => currentStep < STAGES.length && updateStage(currentStep)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white font-bold cursor-pointer"
              >
                <span>Advance Stage</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-[11px]">
              {STAGES.map((st, idx) => {
                const done = idx + 1 <= currentStep;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateStage(idx)}
                    className={`p-2 rounded-lg border font-bold text-left cursor-pointer ${
                      done ? 'bg-[#fef9ec] border-[#c68a00] text-[#c68a00]' : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 border-b border-slate-200 text-xs overflow-x-auto">
            {([
              ['ledger', 'CPO & Financial Settlement'],
              ['documents', '10-Point Document Vault'],
              ['assessment', 'Customs Assessment'],
              ['containers', 'Containers & Return Date']
            ] as const).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`px-4 py-2 font-bold rounded-t-lg cursor-pointer ${
                  tab === k ? 'bg-[#0284c7] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'ledger' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4"><div className="text-slate-500">Deposit</div><div className="text-xl font-bold mt-1">{formatEtb(opCash)}</div></div>
                <div className="bg-white border border-slate-200 rounded-xl p-4"><div className="text-slate-500">Total Disbursed + Fees</div><div className="text-xl font-bold text-rose-600 mt-1">{formatEtb(totalBilled)}</div></div>
                <div className="bg-white border border-slate-200 rounded-xl p-4"><div className="text-slate-500">Net Balance</div><div className="text-xl font-bold mt-1">{formatEtb(netBal)}</div></div>
              </div>

              {/* DEMURRAGE VARIANCE & SETTLEMENT CARD (REFUND VS SHORTFALL) */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-[#0284c7]" />
                    <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Demurrage Variance &amp; Settlement (ተመላሽ / የሚከፈል)</h4>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    demurrageDiffUsd > 0 ? 'bg-emerald-100 text-emerald-800' : demurrageDiffUsd < 0 ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {demurrageDiffUsd > 0 ? 'Refund Due (ተመላሽ)' : demurrageDiffUsd < 0 ? 'Shortfall Due (ሚከፈል)' : 'Settled'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-500 block">Estimated Demurrage ($ / ETB)</span>
                    <span className="font-bold text-slate-900 text-sm block mt-0.5">${estDemurrageUsd.toLocaleString()} ({Math.round(estDemurrageEtb).toLocaleString()} ETB)</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-500 block">Actual Demurrage Paid ($ / ETB)</span>
                    <span className="font-bold text-indigo-700 text-sm block mt-0.5">${actDemurrageUsd.toLocaleString()} ({Math.round(actDemurrageEtb).toLocaleString()} ETB)</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-500 block">Variance Status (ተመላሽ Refund / የሚከፈል)</span>
                    <span className={`font-bold text-xs block mt-0.5 ${
                      demurrageDiffUsd > 0 ? 'text-emerald-700' : demurrageDiffUsd < 0 ? 'text-rose-700' : 'text-slate-700'
                    }`}>
                      {demurrageDiffUsd > 0
                        ? `💚 Refund Due to Client: $${demurrageDiffUsd.toLocaleString()} (${Math.round(demurrageDiffEtb).toLocaleString()} ETB ተመላሽ)`
                        : demurrageDiffUsd < 0
                        ? `🔴 Additional Payment Due: $${Math.abs(demurrageDiffUsd).toLocaleString()} (${Math.round(Math.abs(demurrageDiffEtb)).toLocaleString()} ETB የሚከፈል)`
                        : '✅ Fully Settled ($0 Difference)'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b flex items-center justify-between">
                  <span className="font-bold">1. Client Deposits &amp; CPO Guarantees</span>
                  <button type="button" onClick={() => setDepositModal(true)} className="px-3 py-1 rounded bg-[#c68a00] text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> Add Deposit / CPO
                  </button>
                </div>
                <table className="w-full text-left border-collapse">
                  <tbody className="divide-y divide-slate-100">
                    {(job.deposits || []).map((d) => (
                      <tr key={d.id}>
                        <td className="p-3 font-bold">{d.bank}</td>
                        <td className="p-3">{d.category}</td>
                        <td className="p-3 font-bold">{formatEtb(d.amount)}</td>
                        <td className="p-3">{d.status}</td>
                        <td className="p-3 text-right">
                          {d.category === 'GUARANTEE_CPO' && d.status === 'HELD' && (
                            <button type="button" onClick={() => handleReturnCpo(d.id)} className="px-2.5 py-1 rounded bg-amber-600 text-white font-bold cursor-pointer">
                              Return CPO
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b flex items-center justify-between">
                  <span className="font-bold">2. Disbursed Job Expenses</span>
                  <button type="button" onClick={() => setExpenseModal(true)} className="px-3 py-1 rounded bg-[#c68a00] text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> Add Expense
                  </button>
                </div>
                <table className="w-full text-left border-collapse">
                  <tbody className="divide-y divide-slate-100">
                    {(job.expenses || []).map((e) => (
                      <tr key={e.id}>
                        <td className="p-3 font-bold">{e.category}</td>
                        <td className="p-3">{e.description}</td>
                        <td className="p-3 text-right font-bold">{formatEtb(e.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'documents' && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {(job.documents || []).map((d) => (
                <label key={d.code} className="flex items-center justify-between p-3 rounded-lg border border-slate-200 cursor-pointer hover:border-[#c68a00]">
                  <div>
                    <div className="font-bold">{d.name}</div>
                    <div className="text-[10px] text-slate-500">{d.fileName || d.status || 'Pending'}</div>
                  </div>
                  <Upload className="w-4 h-4 text-[#c68a00]" />
                  <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => handleUploadDoc(d.code, e.target.files?.[0])} />
                </label>
              ))}
            </div>
          )}

          {tab === 'assessment' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 text-xs space-y-2">
              <div className="font-bold text-sm">Customs Declaration #: {job.declaration?.decNumber || 'Pending'}</div>
              <div>Total Customs Tax: <strong>{formatEtb(job.declaration?.customsTaxTotal || 0)}</strong></div>
            </div>
          )}

          {tab === 'containers' && (
            <div className="space-y-4 text-xs">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                <div className="font-bold text-sm">Primary Container: {job.containerNumber || 'PENDING'} ({job.containerType || ''})</div>
                <div>Return Date: <strong>{job.returnDate || job.tillDate || 'Not Set'}</strong></div>
              </div>

              {/* TWO-TIER OVERDUE DEMURRAGE CALCULATOR */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-amber-700" />
                    <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Two-Tier Overdue Demurrage Calculator (ከ Return Date በሁዋላ ያለ ከላስቲክ ስሌት)</h4>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    overdueDays > 0 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {overdueDays > 0 ? `Overdue by ${overdueDays} Days!` : 'On Time (0 Days Overdue)'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Tier 1 Daily Rate ($ / Day / Ctr)</label>
                    <input
                      type="number"
                      value={tier1Rate}
                      onChange={(e) => setTier1Rate(Number(e.target.value) || 0)}
                      className="w-full border border-slate-300 rounded px-2.5 py-1 font-mono font-bold bg-white"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">First 7 overdue days (Days 1 to 7)</span>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Tier 2 Daily Rate ($ / Day / Ctr)</label>
                    <input
                      type="number"
                      value={tier2Rate}
                      onChange={(e) => setTier2Rate(Number(e.target.value) || 0)}
                      className="w-full border border-slate-300 rounded px-2.5 py-1 font-mono font-bold bg-white"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">After 7 overdue days (Day 8+)</span>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Total Overdue Demurrage ($)</label>
                    <span className="font-extrabold text-amber-900 text-sm block pt-1">${totalTierUsd.toFixed(2)} USD</span>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Total Overdue Demurrage (ETB)</label>
                    <span className="font-extrabold text-emerald-800 text-sm block pt-1">{formatEtb(totalTierEtb)}</span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-600 bg-white p-2.5 rounded border border-slate-200 font-mono">
                  Formula: Tier 1 ({tier1Days} days × ${tier1Rate}) + Tier 2 ({tier2Days} days × ${tier2Rate}) × {ctrCount} Container(s) = ${totalTierUsd.toFixed(2)} USD ({Math.round(totalTierEtb).toLocaleString()} ETB)
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <Modal open={depositModal} title="Add Deposit / CPO" onClose={() => setDepositModal(false)} onSubmit={handleAddDeposit}>
        <div className="space-y-3">
          <div>
            <label className="block font-bold mb-1">Category</label>
            <select value={depCategory} onChange={(e) => setDepCategory(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="OPERATIONAL_CASH">Operational Cash Advance</option>
              <option value="GUARANTEE_CPO">Security CPO Guarantee</option>
            </select>
          </div>
          <div>
            <label className="block font-bold mb-1">Bank</label>
            <input value={depBank} onChange={(e) => setDepBank(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold mb-1">Amount (ETB)</label>
            <input type="number" value={depAmount} onChange={(e) => setDepAmount(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold mb-1">Purpose / Remarks</label>
            <input value={depPurpose} onChange={(e) => setDepPurpose(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
        </div>
      </Modal>

      <Modal open={expenseModal} title="Record Job Expense" onClose={() => setExpenseModal(false)} onSubmit={handleAddExpense}>
        <div className="space-y-3">
          <div>
            <label className="block font-bold mb-1">Category</label>
            <input value={expCategory} onChange={(e) => setExpCategory(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold mb-1">Description</label>
            <input value={expDesc} onChange={(e) => setExpDesc(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold mb-1">Amount (ETB)</label>
            <input type="number" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
