'use client';

import React, { useEffect, useState } from 'react';
import { Calculator } from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

interface EmployeeOption {
  id: string;
  fullName: string;
  employeeCode?: string;
  bankName?: string;
  bankAccount?: string;
  basicSalary?: number;
  taxExempt?: boolean;
  pensionExempt?: boolean;
}

interface PayrollRun {
  id: string;
  month: string;
  employeeCount?: number;
  totalGross?: number;
  totalNetPay?: number;
}

interface IndividualPayout {
  id: string;
  date: string;
  employeeName: string;
  payoutType: string;
  jobRef?: string;
  containerCount?: number;
  amountEtb: number;
}

function calcEthiopianIncomeTax(taxable: number): number {
  if (taxable <= 600) return 0;
  if (taxable <= 1650) return taxable * 0.1 - 60;
  if (taxable <= 3200) return taxable * 0.15 - 142.5;
  if (taxable <= 5250) return taxable * 0.2 - 302.5;
  if (taxable <= 7800) return taxable * 0.25 - 565;
  if (taxable <= 10900) return taxable * 0.3 - 955;
  return taxable * 0.35 - 1500;
}

export default function PayrollPage() {
  const { showToast } = useToast();
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [payouts, setPayouts] = useState<IndividualPayout[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [tab, setTab] = useState<'batch' | 'individual' | 'commission'>('batch');

  const [genOpen, setGenOpen] = useState(false);
  const [payMode, setPayMode] = useState<'batch' | 'individual_office' | 'container'>('batch');
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  // Individual Office Payroll State
  const [selEmpId, setSelEmpId] = useState('');
  const [allowanceEtb, setAllowanceEtb] = useState('0');
  const [deductionEtb, setDeductionEtb] = useState('0');

  // Container Commission State
  const [commEmpName, setCommEmpName] = useState('');
  const [commJobRef, setCommJobRef] = useState('');
  const [commCount, setCommCount] = useState('1');
  const [commRate, setCommRate] = useState('5000');

  const load = () => {
    apiFetch<{ payrollRuns?: PayrollRun[]; individualPayouts?: IndividualPayout[] }>('/api/hr/payroll')
      .then((d) => {
        setRuns(Array.isArray(d.payrollRuns) ? d.payrollRuns : []);
        setPayouts(Array.isArray(d.individualPayouts) ? d.individualPayouts : []);
      })
      .catch(() => {});
    apiFetch<EmployeeOption[]>('/api/hr/employees').then((d) => setEmployees(Array.isArray(d) ? d : [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const selectedEmp = employees.find((e) => e.id === selEmpId);
  const empBase = Number(selectedEmp?.basicSalary || 0);
  const empAllow = Number(allowanceEtb || 0);
  const empDed = Number(deductionEtb || 0);
  const empPen7 = selectedEmp?.pensionExempt ? 0 : empBase * 0.07;
  const empPen11 = selectedEmp?.pensionExempt ? 0 : empBase * 0.11;
  const empTax = selectedEmp?.taxExempt ? 0 : calcEthiopianIncomeTax(empBase);
  const empNet = empBase + empAllow - empPen7 - empTax - empDed;

  const handleGenerate = async () => {
    try {
      if (payMode === 'batch') {
        await apiFetch('/api/hr/payroll/generate', {
          method: 'POST',
          body: JSON.stringify({ month })
        });
        showToast(`Batch Payroll generated for ${month}`, 'success');
      } else if (payMode === 'individual_office' && selectedEmp) {
        await apiFetch('/api/hr/payroll/individual', {
          method: 'POST',
          body: JSON.stringify({
            employeeName: selectedEmp.fullName,
            payoutType: 'INDIVIDUAL_SALARY',
            amountEtb: empNet,
            notes: `Month ${month} | Base ${empBase}, Allow ${empAllow}, Tax ${empTax.toFixed(2)}, Pen7% ${empPen7.toFixed(2)}, Ded ${empDed}`,
            syncToFinance: true
          })
        });
        showToast(`Individual Payroll generated for ${selectedEmp.fullName}`, 'success');
      } else if (payMode === 'container') {
        await apiFetch('/api/hr/payroll/individual', {
          method: 'POST',
          body: JSON.stringify({
            employeeName: commEmpName,
            payoutType: 'COMMISSION',
            jobRef: commJobRef,
            containerCount: Number(commCount || 1),
            ratePerContainer: Number(commRate || 5000),
            syncToFinance: true,
            syncToJobExpenses: true
          })
        });
        showToast('Container commission recorded!', 'success');
      }
      setGenOpen(false);
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Monthly Payroll (Batch &amp; Individual)</h1>
          <p className="text-xs text-slate-500 mt-0.5">Ethiopian Income Tax, 7%/11% Pension, Allowances, Deductions &amp; Container Commissions</p>
        </div>
        <button
          type="button"
          onClick={() => setGenOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white text-xs font-bold cursor-pointer"
        >
          <Calculator className="w-4 h-4" />
          <span>Generate Payroll</span>
        </button>
      </div>

      <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs gap-1">
        {([
          ['batch', 'Monthly Batch Payroll'],
          ['individual', 'Individual Office Payroll'],
          ['commission', 'Container Commissions']
        ] as const).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3.5 py-1.5 rounded-md font-bold cursor-pointer ${tab === k ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'}`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === 'batch' ? (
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
                <tr><td colSpan={4} className="py-8 text-center text-slate-400">No batch payroll runs yet.</td></tr>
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
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">File Ref</th>
                <th className="py-3 px-4 text-right">Amount Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payouts
                .filter((p) => (tab === 'commission' ? p.payoutType === 'COMMISSION' : p.payoutType !== 'COMMISSION'))
                .map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4">{p.date}</td>
                    <td className="py-3 px-4 font-bold">{p.employeeName}</td>
                    <td className="py-3 px-4">{p.payoutType}</td>
                    <td className="py-3 px-4 font-mono">{p.jobRef || '—'}</td>
                    <td className="py-3 px-4 text-right font-bold">{formatEtb(p.amountEtb)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={genOpen} title="Generate Payroll" subtitle="Choose Batch, Individual Office Staff Formula, or Container Commission" onClose={() => setGenOpen(false)} onSubmit={handleGenerate} submitLabel="Confirm & Generate">
        <div className="space-y-3">
          <div className="flex gap-2">
            {([
              ['batch', 'Monthly Batch'],
              ['individual_office', 'Individual Office'],
              ['container', 'Container Commission']
            ] as const).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={() => setPayMode(m)}
                className={`px-3 py-1.5 rounded-lg border font-bold cursor-pointer ${payMode === m ? 'bg-[#c68a00] text-white border-[#c68a00]' : 'border-slate-200 text-slate-600'}`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {payMode === 'batch' && (
            <div>
              <label className="block font-bold mb-1">Payroll Month *</label>
              <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            </div>
          )}

          {payMode === 'individual_office' && (
            <div className="space-y-3">
              <div>
                <label className="block font-bold mb-1">Select Employee *</label>
                <select value={selEmpId} onChange={(e) => setSelEmpId(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                  <option value="">-- Select Employee --</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.fullName} ({e.bankName || 'No Bank'}: {e.bankAccount || '—'})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block font-bold mb-1">Allowance (ETB)</label><input type="number" value={allowanceEtb} onChange={(e) => setAllowanceEtb(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
                <div><label className="block font-bold mb-1">Deduction (ETB)</label><input type="number" value={deductionEtb} onChange={(e) => setDeductionEtb(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              </div>
              {selectedEmp && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                  <div className="flex justify-between"><span>Base Salary:</span><strong>{formatEtb(empBase)}</strong></div>
                  <div className="flex justify-between"><span>Allowance:</span><strong>+{formatEtb(empAllow)}</strong></div>
                  <div className="flex justify-between"><span>Employee Pension (7%):</span><strong>-{formatEtb(empPen7)}</strong></div>
                  <div className="flex justify-between"><span>Employer Pension (11%):</span><strong>{formatEtb(empPen11)}</strong></div>
                  <div className="flex justify-between"><span>Income Tax:</span><strong>-{formatEtb(empTax)}</strong></div>
                  <div className="flex justify-between"><span>Deduction:</span><strong>-{formatEtb(empDed)}</strong></div>
                  <div className="flex justify-between pt-2 border-t font-extrabold text-[#c68a00]">
                    <span>Formula: Base + Allow − Pen(7%) − Tax − Ded = Net Pay</span>
                    <span>{formatEtb(empNet)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {payMode === 'container' && (
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block font-bold mb-1">Employee Name *</label><input value={commEmpName} onChange={(e) => setCommEmpName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">File Ref No. *</label><input value={commJobRef} onChange={(e) => setCommJobRef(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">Containers</label><input type="number" value={commCount} onChange={(e) => setCommCount(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">Rate / Container (ETB)</label><input type="number" value={commRate} onChange={(e) => setCommRate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
