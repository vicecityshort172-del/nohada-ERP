'use client';

import { useEffect, useState, useCallback } from 'react';
import { Banknote, Users, UserCheck, Printer } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

function calcTax(taxable) {
  const t = Number(taxable || 0);
  if (t <= 600) return 0;
  if (t <= 1650) return t * 0.10 - 60;
  if (t <= 3200) return t * 0.15 - 142.5;
  if (t <= 5250) return t * 0.20 - 302.5;
  if (t <= 7800) return t * 0.25 - 565;
  if (t <= 10900) return t * 0.30 - 955;
  return t * 0.35 - 1500;
}

export default function PayrollPage() {
  const { showToast } = useToast();
  const [hr, setHr] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [tab, setTab] = useState('batch');

  const [batchForm, setBatchForm] = useState({
    month: new Date().toISOString().slice(0, 7),
    accountSource: 'Company Bank / Telebirr',
    deductionsEtb: 0,
    syncToFinance: true,
    notes: ''
  });
  const [runningBatch, setRunningBatch] = useState(false);

  const [indForm, setIndForm] = useState({
    employeeName: '',
    payoutType: 'COMMISSION',
    jobRef: '',
    containerCount: 1,
    ratePerContainer: 5000,
    amountEtb: '',
    accountSource: 'Abmehut Telebirr',
    syncToFinance: true,
    syncToJobExpenses: true,
    notes: ''
  });
  const [runningInd, setRunningInd] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [hrRes, jobsRes] = await Promise.all([
        api.get('/api/hr/data'),
        api.get('/api/jobs').catch(() => [])
      ]);
      setHr(hrRes);
      setJobs(Array.isArray(jobsRes) ? jobsRes : []);
    } catch {}
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const salariedActive = (hr?.employees || []).filter(
    (e) => (e.status || 'ACTIVE').toUpperCase() === 'ACTIVE' && (e.payType || 'SALARIED').toUpperCase() !== 'COMMISSION'
  );

  const previewItems = salariedActive.map((emp) => {
    const basic = Number(emp.basicSalary || 0);
    const allow = Number(emp.monthlyAllowance || 0);
    const tax = emp.taxExempt ? 0 : Math.round(calcTax(basic) * 100) / 100;
    const pen7 = emp.pensionExempt ? 0 : Math.round(basic * 0.07 * 100) / 100;
    const pen11 = emp.pensionExempt ? 0 : Math.round(basic * 0.11 * 100) / 100;
    const net = Math.max(0, Math.round((basic + allow - tax - pen7) * 100) / 100);
    return { emp, basic, allow, tax, pen7, pen11, net };
  });

  const handleRunBatch = async (e) => {
    e.preventDefault();
    setRunningBatch(true);
    try {
      const res = await api.post('/api/hr/payroll', {
        ...batchForm,
        deductionsEtb: Number(batchForm.deductionsEtb) || 0
      });
      showToast(`Batch Payroll ${res?.payrollRun?.payrollNumber || ''} generated!`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message || 'Batch payroll failed', 'error');
    } finally {
      setRunningBatch(false);
    }
  };

  const handleRunInd = async (e) => {
    e.preventDefault();
    setRunningInd(true);
    try {
      await api.post('/api/hr/payroll/individual', {
        ...indForm,
        containerCount: Number(indForm.containerCount) || 1,
        ratePerContainer: Number(indForm.ratePerContainer) || 0,
        amountEtb: indForm.amountEtb ? Number(indForm.amountEtb) : undefined
      });
      showToast('Individual / Commission payout recorded!', 'success');
      setIndForm({ ...indForm, employeeName: '', notes: '', amountEtb: '' });
      loadAll();
    } catch (err) {
      showToast(err.message || 'Payout failed', 'error');
    } finally {
      setRunningInd(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Banknote className="w-6 h-6 text-[#c28b00]" />
            <span>Payroll (Batch &amp; Individual)</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Monthly salaried payroll with Ethiopian income tax + 7%/11% pension &amp; per-container commissions.</p>
        </div>
        <button type="button" onClick={() => window.print()} className="no-print inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50">
          <Printer className="w-4 h-4" />
          <span>Print</span>
        </button>
      </div>

      {/* Mode Switch */}
      <div className="no-print inline-flex p-1 bg-white border border-slate-200 rounded-xl shadow-xs text-xs font-bold">
        <button
          type="button"
          onClick={() => setTab('batch')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg transition ${tab === 'batch' ? 'bg-[#0F2C59] text-white' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Batch Payroll (Monthly)</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('individual')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg transition ${tab === 'individual' ? 'bg-[#0F2C59] text-white' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>Individual / Commission</span>
        </button>
      </div>

      {tab === 'batch' && (
        <div className="space-y-6">
          <form onSubmit={handleRunBatch} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payroll Month</label>
                <input type="month" value={batchForm.month} onChange={(e) => setBatchForm({ ...batchForm, month: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Account Source</label>
                <input value={batchForm.accountSource} onChange={(e) => setBatchForm({ ...batchForm, accountSource: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Extra Deductions (ETB)</label>
                <input type="number" value={batchForm.deductionsEtb} onChange={(e) => setBatchForm({ ...batchForm, deductionsEtb: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
              </div>
              <div className="flex items-end">
                <button type="submit" disabled={runningBatch} className="w-full h-10 rounded-lg bg-[#c28b00] hover:bg-[#a67600] text-white font-bold">
                  {runningBatch ? 'Generating...' : 'Generate Batch Payroll'}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <label className="inline-flex items-center gap-2 font-bold text-slate-700">
                <input type="checkbox" checked={batchForm.syncToFinance} onChange={(e) => setBatchForm({ ...batchForm, syncToFinance: e.target.checked })} className="w-4 h-4 accent-[#c28b00]" />
                <span>Auto-sync total net pay to Finance Petty Cash (WOCHI)</span>
              </label>
              <span className="text-[11px] font-mono text-slate-500">Formula: Net = (Base + Allowance + OT + Bonus) − (Income Tax + 7% Pension + Advances/Loans)</span>
            </div>
          </form>

          {/* Live Preview */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 font-extrabold text-sm text-slate-900">
              Salaried Staff Preview ({previewItems.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Employee / Bank Acct</th>
                    <th className="px-4 py-3">Base Salary</th>
                    <th className="px-4 py-3">Allowance</th>
                    <th className="px-4 py-3">Income Tax</th>
                    <th className="px-4 py-3">Pension 7% / 11%</th>
                    <th className="px-4 py-3 text-right">Est. Net Pay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewItems.map(({ emp, basic, allow, tax, pen7, pen11, net }) => (
                    <tr key={emp.id}>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800">{emp.fullName}</div>
                        <div className="text-[10px] font-mono text-slate-500">{emp.bankName || 'Bank'} • {emp.bankAccount || '—'}</div>
                      </td>
                      <td className="px-4 py-3 font-mono">{basic.toLocaleString()}</td>
                      <td className="px-4 py-3 font-mono">{allow.toLocaleString()}</td>
                      <td className="px-4 py-3 font-mono text-rose-600">-{tax.toLocaleString()}</td>
                      <td className="px-4 py-3 font-mono text-slate-600">{pen7.toLocaleString()} / {pen11.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right font-mono font-extrabold text-emerald-700">{net.toLocaleString()} ETB</td>
                    </tr>
                  ))}
                  {previewItems.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No active salaried employees found.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          {/* Past Batch Runs */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 font-extrabold text-sm text-slate-900">
              Generated Payroll Runs
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Run #</th>
                    <th className="px-4 py-3">Month</th>
                    <th className="px-4 py-3">Staff</th>
                    <th className="px-4 py-3">Gross</th>
                    <th className="px-4 py-3">Tax / Pen 7%</th>
                    <th className="px-4 py-3 text-right">Total Net Pay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(hr?.payrollRuns || []).map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">{r.payrollNumber}</td>
                      <td className="px-4 py-3 font-mono text-slate-600">{r.month}</td>
                      <td className="px-4 py-3 font-bold">{r.employeeCount}</td>
                      <td className="px-4 py-3 font-mono">{Number(r.totalGross || 0).toLocaleString()}</td>
                      <td className="px-4 py-3 font-mono text-rose-600">{Number(r.totalIncomeTax || 0).toLocaleString()} / {Number(r.totalEmpPension || 0).toLocaleString()}</td>
                      <td className="px-4 py-3 text-right font-mono font-extrabold text-emerald-700">{Number(r.totalNetPay || 0).toLocaleString()} ETB</td>
                    </tr>
                  ))}
                  {(hr?.payrollRuns || []).length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No batch runs generated yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'individual' && (
        <div className="space-y-6">
          <form onSubmit={handleRunInd} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Employee Name *</label>
                <input list="pay-emp-list" required value={indForm.employeeName} onChange={(e) => setIndForm({ ...indForm, employeeName: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
                <datalist id="pay-emp-list">{(hr?.employees || []).map((e) => <option key={e.id} value={e.fullName} />)}</datalist>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payout Type</label>
                <select value={indForm.payoutType} onChange={(e) => setIndForm({ ...indForm, payoutType: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-bold">
                  <option value="COMMISSION">Container Commission</option>
                  <option value="INDIVIDUAL_SALARY">Individual Monthly Salary</option>
                  <option value="ADVANCE">Salary Advance</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Linked File Ref No.</label>
                <input list="pay-job-list" value={indForm.jobRef} onChange={(e) => setIndForm({ ...indForm, jobRef: e.target.value })} placeholder="e.g. ABM00240/26" className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
                <datalist id="pay-job-list">{jobs.map((j) => <option key={j.id} value={j.fileRefNumber} />)}</datalist>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Container Count</label>
                <input type="number" value={indForm.containerCount} onChange={(e) => setIndForm({ ...indForm, containerCount: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Rate per Container (ETB)</label>
                <input type="number" value={indForm.ratePerContainer} onChange={(e) => setIndForm({ ...indForm, ratePerContainer: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Override Total (ETB)</label>
                <input type="number" value={indForm.amountEtb} onChange={(e) => setIndForm({ ...indForm, amountEtb: e.target.value })} placeholder={`Auto: ${Number(indForm.containerCount || 1) * Number(indForm.ratePerContainer || 0)}`} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-1">
              <label className="inline-flex items-center gap-2 font-bold text-slate-700">
                <input type="checkbox" checked={indForm.syncToFinance} onChange={(e) => setIndForm({ ...indForm, syncToFinance: e.target.checked })} className="w-4 h-4 accent-[#c28b00]" />
                <span>Sync to Petty Cash (WOCHI)</span>
              </label>
              <label className="inline-flex items-center gap-2 font-bold text-slate-700">
                <input type="checkbox" checked={indForm.syncToJobExpenses} onChange={(e) => setIndForm({ ...indForm, syncToJobExpenses: e.target.checked })} className="w-4 h-4 accent-[#c28b00]" />
                <span>Sync to Job File Expenses</span>
              </label>
            </div>
            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button type="submit" disabled={runningInd} className="px-6 h-10 rounded-lg bg-[#c28b00] hover:bg-[#a67600] text-white font-bold">
                {runningInd ? 'Recording...' : 'Record Payout'}
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 font-extrabold text-sm text-slate-900">Individual &amp; Commission History</div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Job Ref</th>
                    <th className="px-4 py-3 text-right">Amount (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(hr?.individualPayouts || []).map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-slate-600">{p.date}</td>
                      <td className="px-4 py-3 font-bold text-slate-800">{p.employeeName}</td>
                      <td className="px-4 py-3 text-slate-600">{p.payoutType} ({p.containerCount} ctr)</td>
                      <td className="px-4 py-3 font-mono text-slate-600">{p.jobRef || '—'}</td>
                      <td className="px-4 py-3 text-right font-mono font-extrabold text-emerald-700">{Number(p.amountEtb ?? p.totalPay ?? 0).toLocaleString()} ETB</td>
                    </tr>
                  ))}
                  {(hr?.individualPayouts || []).length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No individual payouts recorded yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
