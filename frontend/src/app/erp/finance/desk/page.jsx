'use client';

import { Suspense, useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus, Printer, X, FolderKanban } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function FinanceDeskInner() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get('id') || '';
  const { showToast } = useToast();

  const [jobs, setJobs] = useState([]);
  const [selectedId, setSelectedId] = useState(initialId);
  const [job, setJob] = useState(null);

  const [modal, setModal] = useState(null); // 'deposit' | 'expense' | 'billing'
  const [depForm, setDepForm] = useState({ amount: '', bank: 'Bank of Abyssinia (BOA)', type: 'Bank Deposit', category: 'OPERATIONAL_CASH', purpose: '' });
  const [expForm, setExpForm] = useState({ category: 'Delivery Order (DO)', description: '', amount: '', paidTo: '', receiptNo: '', date: new Date().toISOString().split('T')[0] });
  const [billForm, setBillForm] = useState({ serviceChargeEtb: 0, officeChargeEtb: 0, paymentStatus: 'UNPAID', notes: '' });

  const loadJobs = useCallback(async () => {
    try {
      const list = await api.get('/api/jobs');
      if (Array.isArray(list)) {
        setJobs(list);
        if (!selectedId && list.length > 0) setSelectedId(list[0].id);
      }
    } catch {}
  }, [selectedId]);

  const loadJob = useCallback(async (id) => {
    if (!id) return;
    try {
      const res = await api.get(`/api/jobs/${encodeURIComponent(id)}`);
      setJob(res);
      setBillForm({
        serviceChargeEtb: Number(res?.billing?.serviceChargeEtb || 0),
        officeChargeEtb: Number(res?.billing?.officeChargeEtb || 0),
        paymentStatus: res?.billing?.paymentStatus || 'UNPAID',
        notes: res?.billing?.notes || ''
      });
    } catch {}
  }, []);

  useEffect(() => { loadJobs(); }, [loadJobs]);
  useEffect(() => { if (selectedId) loadJob(selectedId); }, [selectedId, loadJob]);

  const handleAddDeposit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/cpo/deposit', { ...depForm, jobId: job.id, amount: Number(depForm.amount) || 0 });
      showToast('Deposit / CPO added', 'success');
      setModal(null);
      setDepForm({ amount: '', bank: 'Bank of Abyssinia (BOA)', type: 'Bank Deposit', category: 'OPERATIONAL_CASH', purpose: '' });
      loadJob(job.id);
    } catch (err) {
      showToast(err.message || 'Failed to add deposit', 'error');
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/expenses', { ...expForm, jobId: job.id, amount: Number(expForm.amount) || 0 });
      showToast('Job expense recorded', 'success');
      setModal(null);
      setExpForm({ category: 'Delivery Order (DO)', description: '', amount: '', paidTo: '', receiptNo: '', date: new Date().toISOString().split('T')[0] });
      loadJob(job.id);
    } catch (err) {
      showToast(err.message || 'Failed to add expense', 'error');
    }
  };

  const handleSaveBilling = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/api/jobs/${encodeURIComponent(job.id)}/billing`, {
        ...billForm,
        serviceChargeEtb: Number(billForm.serviceChargeEtb) || 0,
        officeChargeEtb: Number(billForm.officeChargeEtb) || 0
      });
      showToast('Service charge / invoice updated', 'success');
      setModal(null);
      loadJob(job.id);
    } catch (err) {
      showToast(err.message || 'Failed to update billing', 'error');
    }
  };

  const fin = job?.financialSummary || {};

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <FolderKanban className="w-6 h-6 text-[#c28b00]" />
            <span>File Ref No. Finance Desk</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Deposits, CPO Guarantees, Job Expenses, Service Charges &amp; Official Nohada Receipt.</p>
        </div>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F2C59] hover:bg-[#1e3a5f] text-white text-xs font-bold shadow-xs shrink-0">
          <Printer className="w-4 h-4 text-[#e5a93c]" />
          <span>Print Official Receipt</span>
        </button>
      </div>

      {/* File Selector + Action Buttons */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col lg:flex-row lg:items-end justify-between gap-4 text-xs">
        <div className="flex-1 max-w-md">
          <label className="block font-bold text-slate-600 mb-1">Active File Ref No.</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-300 font-mono font-bold text-slate-800 outline-none focus:border-[#c28b00]"
          >
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>{j.fileRefNumber} — {j.consignee?.name || 'Client'}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setModal('deposit')} className="inline-flex items-center gap-1 px-3.5 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
            <Plus className="w-4 h-4" />
            <span>Deposit / CPO</span>
          </button>
          <button type="button" onClick={() => setModal('expense')} className="inline-flex items-center gap-1 px-3.5 h-10 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white font-bold">
            <Plus className="w-4 h-4" />
            <span>Job Expense</span>
          </button>
          <button type="button" onClick={() => setModal('billing')} className="inline-flex items-center gap-1 px-3.5 h-10 rounded-xl bg-[#1e3a5f] hover:bg-[#0F2C59] text-white font-bold">
            <span>Invoice / Service Fee</span>
          </button>
        </div>
      </div>

      {/* Printable Official Nohada Receipt Header */}
      {job && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="border-b-2 border-[#0F2C59] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#0F2C59] p-1.5 border-2 border-[#c28b00] flex items-center justify-center shrink-0">
                <img src="/assets/logo.png" alt="Nohada Logo" className="w-full h-full object-contain bg-white rounded-md" />
              </div>
              <div>
                <h2 className="text-lg font-black text-[#0F2C59] leading-none">NOHADA TRADING PLC</h2>
                <p className="text-[11px] font-bold text-[#c28b00] mt-1">Customs Clearing &amp; Freight Settlement Statement</p>
                <p className="text-[10px] text-slate-500">Merkato Ras Sosa #304, Addis Ababa • Tel: 011 273 0000 / 0919 30 40 40</p>
              </div>
            </div>
            <div className="text-left sm:text-right text-xs space-y-0.5">
              <div className="font-mono font-extrabold text-[#0F2C59]">File Ref: {job.fileRefNumber}</div>
              <div className="font-bold text-slate-800">{job.consignee?.name || job.customerName}</div>
              <div className="text-[11px] font-mono text-slate-500">B/L: {job.blNumber || 'PENDING'} • Port: {job.operationPort}</div>
            </div>
          </div>

          {/* 4 Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
              <div className="text-[10px] font-bold text-emerald-700 uppercase">Selected File Cash In</div>
              <div className="text-lg font-extrabold font-mono text-emerald-800 mt-1">{fmt(fin.totalOperatingCash)} ETB</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Selected File Expenses</div>
              <div className="text-lg font-extrabold font-mono text-slate-900 mt-1">{fmt(fin.totalBilled || fin.totalExpenses)} ETB</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Selected File Net Balance</div>
              <div className={`text-lg font-extrabold font-mono mt-1 ${Number(fin.netBalance) < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>{fmt(fin.netBalance)} ETB</div>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
              <div className="text-[10px] font-bold text-amber-800 uppercase">Held CPOs on File</div>
              <div className="text-lg font-extrabold font-mono text-amber-900 mt-1">{fmt(fin.totalGuaranteeCpo)} ETB</div>
            </div>
          </div>

          {/* Deposits Table (Top) */}
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">File Deposits &amp; CPO Guarantees</h3>
            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5">Date / Bank</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5 text-right">Amount (ETB)</th>
                    <th className="px-4 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(job.deposits || []).map((d) => (
                    <tr key={d.id}>
                      <td className="px-4 py-2.5"><span className="font-mono">{d.date}</span> • {d.bank}</td>
                      <td className="px-4 py-2.5 font-semibold text-slate-700">{d.category}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-700">{fmt(d.amount)}</td>
                      <td className="px-4 py-2.5 text-right"><span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold">{d.status}</span></td>
                    </tr>
                  ))}
                  {(job.deposits || []).length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">No deposits or CPOs recorded for this file.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Expenses Table (Bottom) */}
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">File Disbursed Expenses</h3>
            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5">Date / Category</th>
                    <th className="px-4 py-2.5">Description</th>
                    <th className="px-4 py-2.5 text-right">Amount (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(job.expenses || []).map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-2.5"><div className="font-bold text-slate-800">{e.category}</div><div className="text-[10px] font-mono text-slate-500">{e.date}</div></td>
                      <td className="px-4 py-2.5 text-slate-700">{e.description}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900">{fmt(e.amount)} ETB</td>
                    </tr>
                  ))}
                  {(job.expenses || []).length === 0 && (
                    <tr><td colSpan={3} className="px-4 py-6 text-center text-slate-400">No expenses recorded for this file.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Print Signature Footer */}
          <div className="hidden print:grid grid-cols-2 gap-8 pt-10 text-xs text-slate-600">
            <div className="border-t border-slate-400 pt-2">Prepared By (Finance Officer) &amp; Stamp</div>
            <div className="border-t border-slate-400 pt-2 text-right">Received / Approved By (Client / Manager)</div>
          </div>
        </div>
      )}

      {/* Modals */}
      {modal && (
        <div className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                {modal === 'deposit' ? 'Add Deposit / CPO' : modal === 'expense' ? 'Add Job Expense' : 'Invoice / Service Fee'}
              </h3>
              <button type="button" onClick={() => setModal(null)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>

            {modal === 'deposit' && (
              <form onSubmit={handleAddDeposit} className="p-5 space-y-3 text-xs">
                <input type="number" step="0.01" required value={depForm.amount} onChange={(e) => setDepForm({ ...depForm, amount: e.target.value })} placeholder="Amount (ETB)" className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold" />
                <select value={depForm.category} onChange={(e) => setDepForm({ ...depForm, category: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-bold">
                  <option value="OPERATIONAL_CASH">Operational Cash Deposit</option>
                  <option value="GUARANTEE_CPO">CPO Guarantee (Held)</option>
                </select>
                <input value={depForm.bank} onChange={(e) => setDepForm({ ...depForm, bank: e.target.value })} placeholder="Bank Name" className="w-full h-10 px-3 rounded-lg border border-slate-300" />
                <input value={depForm.purpose} onChange={(e) => setDepForm({ ...depForm, purpose: e.target.value })} placeholder="Purpose / Remarks" className="w-full h-10 px-3 rounded-lg border border-slate-300" />
                <button type="submit" className="w-full h-10 rounded-lg bg-emerald-600 text-white font-bold">Save Deposit</button>
              </form>
            )}

            {modal === 'expense' && (
              <form onSubmit={handleAddExpense} className="p-5 space-y-3 text-xs">
                <input value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} placeholder="Category (e.g. Delivery Order, Labour)" className="w-full h-10 px-3 rounded-lg border border-slate-300" />
                <input required value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} placeholder="Description" className="w-full h-10 px-3 rounded-lg border border-slate-300" />
                <input type="number" step="0.01" required value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} placeholder="Amount (ETB)" className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold" />
                <input type="date" value={expForm.date} onChange={(e) => setExpForm({ ...expForm, date: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300" />
                <button type="submit" className="w-full h-10 rounded-lg bg-[#c28b00] text-white font-bold">Save Expense</button>
              </form>
            )}

            {modal === 'billing' && (
              <form onSubmit={handleSaveBilling} className="p-5 space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Agency Service Charge (ETB)</label>
                  <input type="number" step="0.01" value={billForm.serviceChargeEtb} onChange={(e) => setBillForm({ ...billForm, serviceChargeEtb: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Office Charge (ETB)</label>
                  <input type="number" step="0.01" value={billForm.officeChargeEtb} onChange={(e) => setBillForm({ ...billForm, officeChargeEtb: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold" />
                </div>
                <select value={billForm.paymentStatus} onChange={(e) => setBillForm({ ...billForm, paymentStatus: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-bold">
                  <option value="UNPAID">UNPAID</option>
                  <option value="PARTIAL">PARTIAL</option>
                  <option value="PAID">PAID</option>
                </select>
                <button type="submit" className="w-full h-10 rounded-lg bg-[#1e3a5f] text-white font-bold">Save Invoice / Fee</button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function FinanceDeskPage() {
  return (
    <Suspense fallback={<div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">Loading Finance Desk...</div>}>
      <FinanceDeskInner />
    </Suspense>
  );
}
