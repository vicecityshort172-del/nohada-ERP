'use client';

import React, { useEffect, useState } from 'react';
import { Printer, Plus, ShieldCheck, Receipt } from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

interface JobFinance {
  id: string;
  fileRefNumber: string;
  consignee?: { name?: string; tin?: string; phone?: string };
  blNumber?: string;
  operationPort?: string;
  deposits?: Array<{ id: string; date?: string; bank?: string; category?: string; type?: string; amount: number; status?: string }>;
  expenses?: Array<{ id: string; date?: string; category?: string; description?: string; amount: number }>;
  billing?: { serviceChargeEtb?: number; officeChargeEtb?: number };
}

export default function FinanceDeskPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<JobFinance[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [activeJob, setActiveJob] = useState<JobFinance | null>(null);

  const [depositModal, setDepositModal] = useState(false);
  const [depCategory, setDepCategory] = useState('OPERATIONAL_CASH');
  const [depBank, setDepBank] = useState('Bank of Abyssinia (BOA)');
  const [depAmount, setDepAmount] = useState('');
  const [depPurpose, setDepPurpose] = useState('');

  const [expenseModal, setExpenseModal] = useState(false);
  const [expCategory, setExpCategory] = useState('Delivery Order (DO)');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');

  const [billingModal, setBillingModal] = useState(false);
  const [svcCharge, setSvcCharge] = useState('0');
  const [offCharge, setOffCharge] = useState('0');

  const [receiptOpen, setReceiptOpen] = useState(false);

  const loadJobs = (keepId?: string) => {
    apiFetch<JobFinance[]>('/api/jobs')
      .then((d) => {
        const list = Array.isArray(d) ? d : [];
        setJobs(list);
        const targetId = keepId || selectedId || list[0]?.id;
        if (targetId) {
          setSelectedId(targetId);
          setActiveJob(list.find((j) => j.id === targetId) || list[0] || null);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    const found = jobs.find((j) => j.id === id) || null;
    setActiveJob(found);
  };

  const handleAddDeposit = async () => {
    if (!activeJob || !depAmount) return;
    try {
      await apiFetch(`/api/jobs/${encodeURIComponent(activeJob.id)}/deposits`, {
        method: 'POST',
        body: JSON.stringify({
          category: depCategory,
          bank: depBank,
          type: depCategory === 'GUARANTEE_CPO' ? 'CPO Guarantee' : 'Bank Transfer',
          amount: Number(depAmount),
          purpose: depPurpose
        })
      });
      setDepositModal(false);
      setDepAmount('');
      setDepPurpose('');
      showToast('Deposit / CPO recorded!', 'success');
      loadJobs(activeJob.id);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleAddExpense = async () => {
    if (!activeJob || !expAmount) return;
    try {
      await apiFetch(`/api/jobs/${encodeURIComponent(activeJob.id)}/expenses`, {
        method: 'POST',
        body: JSON.stringify({
          category: expCategory,
          description: expDesc,
          amount: Number(expAmount),
          currency: 'ETB',
          exchangeRate: 1
        })
      });
      setExpenseModal(false);
      setExpDesc('');
      setExpAmount('');
      showToast('Job Expense recorded!', 'success');
      loadJobs(activeJob.id);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleSaveBilling = async () => {
    if (!activeJob) return;
    try {
      await apiFetch(`/api/jobs/${encodeURIComponent(activeJob.id)}/billing`, {
        method: 'PUT',
        body: JSON.stringify({
          serviceChargeEtb: Number(svcCharge || 0),
          officeChargeEtb: Number(offCharge || 0)
        })
      });
      setBillingModal(false);
      showToast('Service Charge & Office Fee saved!', 'success');
      loadJobs(activeJob.id);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const cashIn = (activeJob?.deposits || [])
    .filter((d) => d.category !== 'GUARANTEE_CPO')
    .reduce((s, d) => s + Number(d.amount || 0), 0);
  const heldCpo = (activeJob?.deposits || [])
    .filter((d) => d.category === 'GUARANTEE_CPO' && d.status === 'HELD')
    .reduce((s, d) => s + Number(d.amount || 0), 0);
  const serviceFees = Number(activeJob?.billing?.serviceChargeEtb || 0) + Number(activeJob?.billing?.officeChargeEtb || 0);
  const expensesSum = (activeJob?.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalExp = expensesSum + serviceFees;
  const netBalance = cashIn - totalExp;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">File Ref No. Finance Desk</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Active File: <strong>{activeJob?.fileRefNumber || '—'}</strong> · Consignee: <strong>{activeJob?.consignee?.name || '—'}</strong> · B/L: {activeJob?.blNumber || 'PENDING'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setSvcCharge(String(activeJob?.billing?.serviceChargeEtb || 0));
              setOffCharge(String(activeJob?.billing?.officeChargeEtb || 0));
              setBillingModal(true);
            }}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-bold text-slate-700 cursor-pointer"
          >
            Invoice / S. Charge
          </button>
          <button
            type="button"
            onClick={() => setReceiptOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Official Receipt</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3 text-xs">
        <label className="font-bold text-slate-700">Select File Ref No.:</label>
        <select value={selectedId} onChange={(e) => handleSelect(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 bg-white font-bold min-w-[280px]">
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

      {/* Top: Deposits & CPO Guarantees */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#c68a00]" />
            File Deposits &amp; CPO Guarantees
          </span>
          <button type="button" onClick={() => setDepositModal(true)} className="px-3 py-1.5 rounded-lg bg-[#c68a00] text-white font-bold inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add Deposit / CPO
          </button>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b text-[11px] text-slate-500">
              <th className="py-2.5 px-4">Date / Bank</th>
              <th className="py-2.5 px-4">Category</th>
              <th className="py-2.5 px-4 text-right">Amount</th>
              <th className="py-2.5 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(activeJob?.deposits || []).length === 0 ? (
              <tr><td colSpan={4} className="p-4 text-slate-400">No deposits or CPOs recorded for this file.</td></tr>
            ) : (
              (activeJob?.deposits || []).map((d) => (
                <tr key={d.id}>
                  <td className="p-3 px-4 font-semibold">{d.date || '—'} · {d.bank}</td>
                  <td className="p-3 px-4">{d.category}</td>
                  <td className="p-3 px-4 text-right font-bold">{formatEtb(d.amount)}</td>
                  <td className="p-3 px-4">{d.status || 'ACTIVE'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Bottom: Disbursed Expenses */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Receipt className="w-4 h-4 text-rose-600" />
            File Disbursed Expenses &amp; Service Fees
          </span>
          <button type="button" onClick={() => setExpenseModal(true)} className="px-3 py-1.5 rounded-lg bg-[#c68a00] text-white font-bold inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add Job Expense
          </button>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b text-[11px] text-slate-500">
              <th className="py-2.5 px-4">Date / Category</th>
              <th className="py-2.5 px-4">Description</th>
              <th className="py-2.5 px-4 text-right">Amount (ETB)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(activeJob?.expenses || []).length === 0 && serviceFees === 0 ? (
              <tr><td colSpan={3} className="p-4 text-slate-400">No expenses recorded for this file.</td></tr>
            ) : (
              <>
                {(activeJob?.expenses || []).map((e) => (
                  <tr key={e.id}>
                    <td className="p-3 px-4 font-semibold">{e.category} · {e.date || ''}</td>
                    <td className="p-3 px-4">{e.description}</td>
                    <td className="p-3 px-4 text-right font-bold">{formatEtb(e.amount)}</td>
                  </tr>
                ))}
                {serviceFees > 0 && (
                  <tr className="bg-amber-50/50">
                    <td className="p-3 px-4 font-bold text-[#c68a00]">Agency Service Charge + Office Fee</td>
                    <td className="p-3 px-4">Billed Agency Fee</td>
                    <td className="p-3 px-4 text-right font-bold text-[#c68a00]">{formatEtb(serviceFees)}</td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Deposit Modal */}
      <Modal open={depositModal} title="Add Deposit / CPO" onClose={() => setDepositModal(false)} onSubmit={handleAddDeposit}>
        <div className="space-y-3">
          <div>
            <label className="block font-bold mb-1">Category</label>
            <select value={depCategory} onChange={(e) => setDepCategory(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="OPERATIONAL_CASH">Operational Cash Advance</option>
              <option value="GUARANTEE_CPO">Security CPO Guarantee</option>
            </select>
          </div>
          <div><label className="block font-bold mb-1">Bank</label><input value={depBank} onChange={(e) => setDepBank(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Amount (ETB)</label><input type="number" value={depAmount} onChange={(e) => setDepAmount(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Purpose / Remarks</label><input value={depPurpose} onChange={(e) => setDepPurpose(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
        </div>
      </Modal>

      {/* Add Expense Modal */}
      <Modal open={expenseModal} title="Record Job Expense" onClose={() => setExpenseModal(false)} onSubmit={handleAddExpense}>
        <div className="space-y-3">
          <div>
            <label className="block font-bold mb-1">Category</label>
            <select value={expCategory} onChange={(e) => setExpCategory(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="Delivery Order (DO)">Delivery Order (DO)</option>
              <option value="Unstuffing / Labour">Unstuffing / Labour</option>
              <option value="Import / Customs Expense">Import / Customs Expense</option>
              <option value="Service Charge Expense">Service Charge Expense</option>
              <option value="Transport">Transport</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div><label className="block font-bold mb-1">Description</label><input value={expDesc} onChange={(e) => setExpDesc(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Amount (ETB)</label><input type="number" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
        </div>
      </Modal>

      {/* Service Charge Modal */}
      <Modal open={billingModal} title="Agency Service Charge & Office Fee" onClose={() => setBillingModal(false)} onSubmit={handleSaveBilling}>
        <div className="space-y-3">
          <div><label className="block font-bold mb-1">Service Charge (ETB)</label><input type="number" value={svcCharge} onChange={(e) => setSvcCharge(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Office / Doc&apos;t Fee (ETB)</label><input type="number" value={offCharge} onChange={(e) => setOffCharge(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
        </div>
      </Modal>

      {/* Official Nohada Printable Receipt Modal */}
      <Modal open={receiptOpen} title="Official Nohada Settlement Receipt" onClose={() => setReceiptOpen(false)}>
        {activeJob && (
          <div id="printableStatement" className="border border-slate-300 rounded-lg p-5 space-y-4 bg-white text-xs">
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <div className="text-base font-extrabold text-[#0F2C59]">NOHADA TRADING PLC</div>
                <div className="text-[11px] text-slate-500">Mercato Ras Sosa #304, Addis Ababa · Tel: +251 911 52 53 17</div>
              </div>
              <div className="text-right">
                <div className="font-extrabold text-[#c68a00]">OFFICIAL RECEIPT</div>
                <div className="font-mono text-[11px]">{activeJob.fileRefNumber}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><strong>Consignee:</strong> {activeJob.consignee?.name || '—'}</div>
              <div><strong>TIN:</strong> {activeJob.consignee?.tin || '—'}</div>
              <div><strong>B/L Number:</strong> {activeJob.blNumber || '—'}</div>
              <div><strong>Port:</strong> {activeJob.operationPort || 'MOJ'}</div>
            </div>
            <div className="border-t border-b py-2 space-y-1">
              <div className="flex justify-between"><span>Operational Cash Received:</span><strong>{formatEtb(cashIn)}</strong></div>
              <div className="flex justify-between"><span>Total Disbursed Expenses + Service Fees:</span><strong>{formatEtb(totalExp)}</strong></div>
              <div className="flex justify-between text-sm font-extrabold pt-1 border-t"><span>Net Settlement Balance:</span><span>{formatEtb(netBalance)}</span></div>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-lg bg-[#c68a00] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> Print Receipt
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
