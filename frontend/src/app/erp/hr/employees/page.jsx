'use client';

import { useEffect, useState, useCallback } from 'react';
import { UserPlus, Search, Eye, Trash2, X, QrCode } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';
import Pagination from '../../../../components/ui/Pagination';

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  fullName: '', phone: '', gender: '', dateOfBirth: '', nationalId: '', address: '',
  roleTitle: '', employmentType: 'PERMANENT', payType: 'SALARIED', department: '',
  grade: '', basicSalary: 0, annualLeaveEntitlement: 25,
  hireDate: new Date().toISOString().split('T')[0], status: 'ACTIVE',
  taxExempt: false, pensionExempt: false,
  emergencyContact: '', emergencyPhone: '', tinNumber: '', pensionNumber: '',
  bankName: '', bankAccount: ''
};

function BarcodeSvg({ code }) {
  const str = String(code || 'EMP-001');
  const bars = [];
  let x = 8;
  for (let i = 0; i < str.length; i++) {
    const val = str.charCodeAt(i);
    for (let b = 0; b < 4; b++) {
      const w = ((val >> b) & 1) ? 3 : 1.5;
      bars.push(<rect key={`${i}-${b}`} x={x} y={6} width={w} height={38} fill="#0f172a" />);
      x += w + 2;
    }
  }
  return (
    <div className="inline-flex flex-col items-center bg-white border border-slate-200 rounded-xl px-4 py-3">
      <svg width={Math.max(160, x + 8)} height={50} viewBox={`0 0 ${Math.max(160, x + 8)} 50`}>
        {bars}
      </svg>
      <span className="font-mono text-xs font-extrabold tracking-widest text-slate-800 mt-1">{str}</span>
    </div>
  );
}

export default function EmployeesPage() {
  const { showToast } = useToast();
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [grades, setGrades] = useState([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [viewEmp, setViewEmp] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const res = await api.get('/api/hr/data');
      setEmployees(Array.isArray(res?.employees) ? res.employees : []);
      setDepartments(Array.isArray(res?.departments) ? res.departments : []);
      setGrades(Array.isArray(res?.grades) ? res.grades : []);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const filtered = employees.filter((e) => {
    const q = search.toLowerCase();
    const matchQ = !q ||
      (e.fullName || '').toLowerCase().includes(q) ||
      (e.employeeCode || '').toLowerCase().includes(q) ||
      (e.phone || '').toLowerCase().includes(q) ||
      (e.roleTitle || '').toLowerCase().includes(q);
    const matchDept = deptFilter === 'ALL' || (e.department || '') === deptFilter;
    return matchQ && matchDept;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) {
      setStep(1);
      return showToast('Full Name and Phone are required', 'error');
    }
    setSaving(true);
    try {
      await api.post('/api/hr/employees', {
        ...form,
        basicSalary: Number(form.basicSalary) || 0,
        annualLeaveEntitlement: Number(form.annualLeaveEntitlement) || 25
      });
      showToast('Employee registered successfully', 'success');
      setAddOpen(false);
      setStep(1);
      setForm(EMPTY_FORM);
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to add employee', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (emp) => {
    if (!confirm(`Delete employee "${emp.fullName}"?`)) return;
    try {
      await api.del(`/api/hr/employees/${encodeURIComponent(emp.id)}`);
      showToast('Employee removed', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Employees</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Staff profiles, Ethiopian tax/pension setup &amp; printable barcode ID badges.</p>
        </div>
        <button
          type="button"
          onClick={() => { setForm(EMPTY_FORM); setStep(1); setAddOpen(true); }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs font-bold shadow-xs shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Employee</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search name, code, job title, phone..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#c28b00] outline-none text-xs"
          />
        </div>
        <select value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }} className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 sm:w-52">
          <option value="ALL">All Departments</option>
          {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Department / Grade</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Base Salary</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">{e.employeeCode}</td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-800">{e.fullName}</div>
                    <div className="text-[11px] text-slate-500">{e.roleTitle} • {e.phone || '—'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-700">{e.department}</div>
                    <div className="text-[10px] text-slate-400">{e.grade}</div>
                  </td>
                  <td className="px-4 py-3 text-[11px] font-bold text-slate-600">{e.employmentType} / {e.payType}</td>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">{Number(e.basicSalary || 0).toLocaleString()} ETB</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      (e.status || 'ACTIVE') === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>{e.status || 'ACTIVE'}</span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                    <button type="button" onClick={() => setViewEmp(e)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1e3a5f] text-white text-[10px] font-bold">
                      <Eye className="w-3 h-3" />
                      <span>View Profile</span>
                    </button>
                    <button type="button" onClick={() => handleDelete(e)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">No employees registered yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={totalPages} totalItems={filtered.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </div>

      {/* 3-Step Register New Employee Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setAddOpen(false)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="text-base font-extrabold text-slate-900">Register New Employee</h2>
              <button type="button" onClick={() => setAddOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"><X className="w-4 h-4" /></button>
            </div>

            <div className="px-6 pt-4 flex items-center gap-2 text-xs">
              {[
                { n: 1, label: '1. Basic Info' },
                { n: 2, label: '2. Job & Ethiopian Tax/Pension' },
                { n: 3, label: '3. Emergency & Bank' }
              ].map((s) => (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => setStep(s.n)}
                  className={`flex-1 py-2 px-2 rounded-lg font-bold border transition ${
                    step === s.n ? 'bg-[#c28b00] text-white border-[#c28b00]' : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              {step === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                    <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none focus:border-[#c28b00]" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Phone *</label>
                    <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono outline-none focus:border-[#c28b00]" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Gender</label>
                    <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none">
                      <option value="">Select...</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Date of Birth</label>
                    <input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">National ID / Kebele ID</label>
                    <input value={form.nationalId} onChange={(e) => setForm({ ...form, nationalId: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Address</label>
                    <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Job Title *</label>
                    <input required value={form.roleTitle} onChange={(e) => setForm({ ...form, roleTitle: e.target.value })} placeholder="e.g. Clearing Officer, Accountant" className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none focus:border-[#c28b00]" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Worker Type *</label>
                    <select value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none">
                      <option value="PERMANENT">Permanent (Salaried + Pension)</option>
                      <option value="CONTRACT">Contract</option>
                      <option value="PART_TIME">Part-Time</option>
                      <option value="FIELD_COMMISSION">Field / Commission</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Pay Type</label>
                    <select value={form.payType} onChange={(e) => setForm({ ...form, payType: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none">
                      <option value="SALARIED">Salaried (Monthly)</option>
                      <option value="COMMISSION">Commission (Per Container)</option>
                      <option value="BOTH">Both (Salary + Commission)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Department</label>
                    <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none">
                      <option value="">-- Select --</option>
                      {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Grade &amp; Level</label>
                    <select value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none">
                      <option value="">-- Select --</option>
                      {grades.map((g) => <option key={g.id} value={g.code}>{g.code} — {g.title}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Base Salary (ETB)</label>
                    <input type="number" value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Annual Leave (Days/Yr)</label>
                    <input type="number" value={form.annualLeaveEntitlement} onChange={(e) => setForm({ ...form, annualLeaveEntitlement: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Hire Date</label>
                    <input type="date" value={form.hireDate} onChange={(e) => setForm({ ...form, hireDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Status</label>
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none">
                      <option value="ACTIVE">Active</option>
                      <option value="ON_LEAVE">On Leave</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2 flex flex-wrap gap-6 pt-1">
                    <label className="inline-flex items-center gap-2 font-bold text-slate-700">
                      <input type="checkbox" checked={form.taxExempt} onChange={(e) => setForm({ ...form, taxExempt: e.target.checked })} className="w-4 h-4 accent-[#c28b00]" />
                      <span>Income Tax Exempt</span>
                    </label>
                    <label className="inline-flex items-center gap-2 font-bold text-slate-700">
                      <input type="checkbox" checked={form.pensionExempt} onChange={(e) => setForm({ ...form, pensionExempt: e.target.checked })} className="w-4 h-4 accent-[#c28b00]" />
                      <span>Pension Exempt (No 7%/11%)</span>
                    </label>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Emergency Contact Name</label>
                    <input value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Emergency Phone</label>
                    <input value={form.emergencyPhone} onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">TIN Number</label>
                    <input value={form.tinNumber} onChange={(e) => setForm({ ...form, tinNumber: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Pension Number</label>
                    <input value={form.pensionNumber} onChange={(e) => setForm({ ...form, pensionNumber: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Bank Name</label>
                    <input value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} placeholder="e.g. CBE, Awash, Dashen" className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Bank Account Number</label>
                    <input value={form.bankAccount} onChange={(e) => setForm({ ...form, bankAccount: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button type="button" onClick={() => (step > 1 ? setStep(step - 1) : setAddOpen(false))} className="px-4 h-10 rounded-lg border border-slate-200 font-bold text-slate-600">
                  {step > 1 ? '‹ Back' : 'Cancel'}
                </button>
                {step < 3 ? (
                  <button type="button" onClick={() => setStep(step + 1)} className="px-5 h-10 rounded-lg bg-[#1e3a5f] text-white font-bold">
                    Next Step ›
                  </button>
                ) : (
                  <button type="submit" disabled={saving} className="px-6 h-10 rounded-lg bg-[#c28b00] hover:bg-[#a67600] text-white font-bold">
                    {saving ? 'Saving...' : 'Save Employee'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Profile & Barcode Modal */}
      {viewEmp && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setViewEmp(null)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="bg-[#0F2C59] text-white px-6 py-5 flex items-center justify-between border-b-4 border-[#c28b00]">
              <div>
                <h2 className="text-lg font-extrabold">{viewEmp.fullName}</h2>
                <p className="text-xs text-[#e5a93c] font-bold">{viewEmp.roleTitle} • {viewEmp.department}</p>
              </div>
              <button type="button" onClick={() => setViewEmp(null)} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-slate-400 block">Employee Code</span><strong className="font-mono">{viewEmp.employeeCode}</strong></div>
                <div><span className="text-slate-400 block">Phone</span><strong className="font-mono">{viewEmp.phone || '—'}</strong></div>
                <div><span className="text-slate-400 block">Grade</span><strong>{viewEmp.grade || '—'}</strong></div>
                <div><span className="text-slate-400 block">Base Salary</span><strong className="font-mono">{Number(viewEmp.basicSalary || 0).toLocaleString()} ETB</strong></div>
                <div><span className="text-slate-400 block">TIN / Pension</span><strong className="font-mono">{viewEmp.tinNumber || '—'} / {viewEmp.pensionNumber || '—'}</strong></div>
                <div><span className="text-slate-400 block">Bank</span><strong>{viewEmp.bankName || '—'} {viewEmp.bankAccount ? `(${viewEmp.bankAccount})` : ''}</strong></div>
                <div><span className="text-slate-400 block">Emergency Contact</span><strong>{viewEmp.emergencyContact || '—'} {viewEmp.emergencyPhone || ''}</strong></div>
                <div><span className="text-slate-400 block">Hire Date</span><strong>{viewEmp.hireDate || '—'}</strong></div>
              </div>
              <div className="pt-3 border-t border-slate-100 text-center space-y-2">
                <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center justify-center gap-1">
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Attendance Scanner Barcode ID</span>
                </div>
                <BarcodeSvg code={viewEmp.employeeCode} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
