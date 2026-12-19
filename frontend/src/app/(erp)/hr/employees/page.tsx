'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Trash2, Printer } from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

interface Employee {
  id: string;
  employeeCode?: string;
  fullName: string;
  phone: string;
  gender?: string;
  dateOfBirth?: string;
  nationalId?: string;
  address?: string;
  roleTitle?: string;
  employmentType?: string;
  payType?: string;
  department?: string;
  grade?: string;
  basicSalary?: number;
  annualLeaveEntitlement?: number;
  commissionPerContainer?: number;
  hireDate?: string;
  status?: string;
  taxExempt?: boolean;
  pensionExempt?: boolean;
  emergencyContact?: string;
  emergencyPhone?: string;
  tinNumber?: string;
  pensionNumber?: string;
  bankName?: string;
  bankAccount?: string;
}

const DEFAULT_DEPTS = ['Operations & Customs', 'Djibouti Port', 'Inland Transport', 'Finance & Treasury', 'Office Admin'];
const DEFAULT_GRADES = [
  { code: 'G-1', title: 'Director / Manager' },
  { code: 'G-2', title: 'Senior Officer' },
  { code: 'G-3', title: 'Officer' },
  { code: 'G-4', title: 'Field / Commission' }
];

export default function EmployeesPage() {
  const { showToast } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalTab, setModalTab] = useState<'basic' | 'job' | 'bank'>('basic');

  const [profileEmp, setProfileEmp] = useState<Employee | null>(null);
  const [badgeEmp, setBadgeEmp] = useState<Employee | null>(null);

  // Form fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [address, setAddress] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [workerType, setWorkerType] = useState('PERMANENT');
  const [department, setDepartment] = useState('');
  const [grade, setGrade] = useState('');
  const [basicSalary, setBasicSalary] = useState('0');
  const [leaveDays, setLeaveDays] = useState('25');
  const [commRate, setCommRate] = useState('0');
  const [hireDate, setHireDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState('ACTIVE');
  const [taxExempt, setTaxExempt] = useState(false);
  const [pensionExempt, setPensionExempt] = useState(false);
  const [emergencyContact, setEmergencyContact] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [tinNumber, setTinNumber] = useState('');
  const [pensionNumber, setPensionNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccount, setBankAccount] = useState('');

  const load = () => {
    apiFetch<Employee[]>('/api/hr/employees').then((d) => setEmployees(Array.isArray(d) ? d : [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const openModal = (emp?: Employee) => {
    setEditingId(emp?.id || null);
    setModalTab('basic');
    setFullName(emp?.fullName || '');
    setPhone(emp?.phone || '');
    setGender(emp?.gender || '');
    setDateOfBirth(emp?.dateOfBirth || '');
    setNationalId(emp?.nationalId || '');
    setAddress(emp?.address || '');
    setRoleTitle(emp?.roleTitle || '');
    setWorkerType(emp?.payType === 'COMMISSION' ? 'COMMISSION' : emp?.employmentType || 'PERMANENT');
    setDepartment(emp?.department || '');
    setGrade(emp?.grade || '');
    setBasicSalary(String(emp?.basicSalary ?? 0));
    setLeaveDays(String(emp?.annualLeaveEntitlement ?? 25));
    setCommRate(String(emp?.commissionPerContainer ?? 0));
    setHireDate(emp?.hireDate || new Date().toISOString().slice(0, 10));
    setStatus(emp?.status || 'ACTIVE');
    setTaxExempt(Boolean(emp?.taxExempt));
    setPensionExempt(Boolean(emp?.pensionExempt));
    setEmergencyContact(emp?.emergencyContact || '');
    setEmergencyPhone(emp?.emergencyPhone || '');
    setTinNumber(emp?.tinNumber || '');
    setPensionNumber(emp?.pensionNumber || '');
    setBankName(emp?.bankName || '');
    setBankAccount(emp?.bankAccount || '');
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!fullName.trim() || !phone.trim()) {
      showToast('Full Name and Phone are required.', 'warning');
      return;
    }
    const comm = Number(commRate || 0);
    const payType = workerType === 'COMMISSION' ? 'COMMISSION' : comm > 0 ? 'BOTH' : 'SALARIED';
    const payload = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      gender,
      dateOfBirth,
      nationalId: nationalId.trim(),
      address: address.trim(),
      department,
      grade,
      roleTitle: roleTitle.trim(),
      employmentType: workerType === 'COMMISSION' ? 'PERMANENT' : workerType,
      payType,
      hireDate,
      status,
      annualLeaveEntitlement: Number(leaveDays || 25),
      basicSalary: Number(basicSalary || 0),
      commissionPerContainer: comm,
      tinNumber: tinNumber.trim(),
      pensionNumber: pensionNumber.trim(),
      taxExempt,
      pensionExempt,
      bankName: bankName.trim(),
      bankAccount: bankAccount.trim(),
      emergencyContact: emergencyContact.trim(),
      emergencyPhone: emergencyPhone.trim()
    };

    try {
      await apiFetch(editingId ? `/api/hr/employees/${encodeURIComponent(editingId)}` : '/api/hr/employees', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      });
      showToast(editingId ? 'Employee updated!' : 'Employee registered!', 'success');
      setFormOpen(false);
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleDelete = async (emp: Employee) => {
    if (!confirm(`Delete employee ${emp.fullName}?`)) return;
    try {
      await apiFetch(`/api/hr/employees/${encodeURIComponent(emp.id)}`, { method: 'DELETE' });
      showToast(`Deleted ${emp.fullName}`, 'success');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return employees.filter((e) => {
      if (deptFilter !== 'ALL' && (e.department || '') !== deptFilter) return false;
      if (typeFilter !== 'ALL' && (e.employmentType || 'PERMANENT').toUpperCase() !== typeFilter) return false;
      if (statusFilter !== 'ALL' && (e.status || 'ACTIVE').toUpperCase() !== statusFilter) return false;
      if (!q) return true;
      return (
        (e.fullName || '').toLowerCase().includes(q) ||
        (e.employeeCode || '').toLowerCase().includes(q) ||
        (e.phone || '').toLowerCase().includes(q) ||
        (e.roleTitle || '').toLowerCase().includes(q)
      );
    });
  }, [employees, search, deptFilter, typeFilter, statusFilter]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Employees</h1>
        <p className="text-xs text-slate-500 mt-0.5">Workforce directory, Ethiopian Tax/Pension profile &amp; barcode ID badges</p>
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search employee name, code, phone, or job title..."
        filters={[
          {
            value: deptFilter,
            onChange: (v) => {
              setDeptFilter(v);
              setPage(1);
            },
            options: [{ label: 'All Departments', value: 'ALL' }, ...DEFAULT_DEPTS.map((d) => ({ label: d, value: d }))]
          },
          {
            value: typeFilter,
            onChange: (v) => {
              setTypeFilter(v);
              setPage(1);
            },
            options: [
              { label: 'All Worker Types', value: 'ALL' },
              { label: 'Permanent', value: 'PERMANENT' },
              { label: 'Contract', value: 'CONTRACT' },
              { label: 'Daily Worker', value: 'DAILY_WORKER' }
            ]
          },
          {
            value: statusFilter,
            onChange: (v) => {
              setStatusFilter(v);
              setPage(1);
            },
            options: [
              { label: 'All Statuses', value: 'ALL' },
              { label: 'Active', value: 'ACTIVE' },
              { label: 'On Leave', value: 'ON_LEAVE' },
              { label: 'Inactive', value: 'INACTIVE' }
            ]
          }
        ]}
        addLabel="Add Employee"
        onAdd={() => openModal()}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Job Title</th>
                <th className="py-3 px-4">Worker Type</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No employees match the current filter.
                  </td>
                </tr>
              ) : (
                pageItems.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-[#c68a00] font-mono">{e.employeeCode || 'EMP-001'}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{e.fullName}</td>
                    <td className="py-3 px-4 text-slate-600">{e.phone || '—'}</td>
                    <td className="py-3 px-4">{e.roleTitle || '—'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 font-bold text-[10px]">
                        {e.employmentType || 'PERMANENT'}
                      </span>
                    </td>
                    <td className="py-3 px-4">{e.department || '—'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold text-[10px]">
                        {(e.status || 'ACTIVE').toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => setProfileEmp(e)} title="View Profile" className="p-1.5 text-slate-500 hover:text-[#c68a00] rounded cursor-pointer">
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => setBadgeEmp(e)} className="px-2 py-1 border border-slate-200 rounded text-[11px] font-semibold hover:bg-slate-50 cursor-pointer">
                          ID Badge
                        </button>
                        <button type="button" onClick={() => openModal(e)} title="Edit" className="p-1.5 text-slate-500 hover:text-amber-600 rounded cursor-pointer">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleDelete(e)} title="Delete" className="p-1.5 text-slate-500 hover:text-rose-600 rounded cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      {/* 3-Tab Registration / Edit Modal */}
      <Modal
        open={formOpen}
        title={editingId ? `Edit Employee — ${fullName}` : 'Register New Employee'}
        subtitle="3-Step Employee Registration & Ethiopian Tax/Pension Configuration"
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
        submitLabel="Save Employee"
      >
        <div className="flex border-b border-slate-200 gap-1 mb-3">
          {([
            ['basic', '1. Basic Info'],
            ['job', '2. Job & Ethiopian Tax/Pension'],
            ['bank', '3. Emergency & Bank']
          ] as const).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setModalTab(k)}
              className={`px-3 py-2 text-xs font-bold border-b-2 cursor-pointer ${
                modalTab === k ? 'border-[#c68a00] text-[#c68a00]' : 'border-transparent text-slate-500'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {modalTab === 'basic' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block font-bold mb-1">Full Name *</label><input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">Phone *</label><input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-bold mb-1">Gender</label>
                <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                  <option value="">Select...</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div><label className="block font-bold mb-1">Date of Birth</label><input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">National / Kebele ID</label><input value={nationalId} onChange={(e) => setNationalId(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
            </div>
            <div><label className="block font-bold mb-1">Address</label><input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          </div>
        )}

        {modalTab === 'job' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block font-bold mb-1">Job Title *</label><input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div>
                <label className="block font-bold mb-1">Worker Type *</label>
                <select value={workerType} onChange={(e) => setWorkerType(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                  <option value="PERMANENT">Permanent (Salaried + Pension)</option>
                  <option value="COMMISSION">Per-Container Commission</option>
                  <option value="DAILY_WORKER">Daily Worker</option>
                  <option value="CONTRACT">Contract</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Department</label>
                <select value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                  <option value="">-- Select --</option>
                  {DEFAULT_DEPTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Grade &amp; Level</label>
                <select value={grade} onChange={(e) => setGrade(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                  <option value="">-- Select --</option>
                  {DEFAULT_GRADES.map((g) => <option key={g.code} value={g.code}>{g.code} — {g.title}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><label className="block font-bold mb-1">Base Salary (ETB)</label><input type="number" value={basicSalary} onChange={(e) => setBasicSalary(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">Annual Leave (Days)</label><input type="number" value={leaveDays} onChange={(e) => setLeaveDays(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">Comm./Ctr (ETB)</label><input type="number" value={commRate} onChange={(e) => setCommRate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block font-bold mb-1">Hire Date</label><input type="date" value={hireDate} onChange={(e) => setHireDate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div>
                <label className="block font-bold mb-1">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                  <option value="ACTIVE">Active</option>
                  <option value="ON_LEAVE">On Leave</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-5 pt-1">
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" checked={taxExempt} onChange={(e) => setTaxExempt(e.target.checked)} /> Income Tax Exempt
              </label>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" checked={pensionExempt} onChange={(e) => setPensionExempt(e.target.checked)} /> Pension Exempt (No 7%/11%)
              </label>
            </div>
          </div>
        )}

        {modalTab === 'bank' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block font-bold mb-1">Emergency Contact Name</label><input value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">Emergency Phone</label><input value={emergencyPhone} onChange={(e) => setEmergencyPhone(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">TIN Number</label><input value={tinNumber} onChange={(e) => setTinNumber(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">Pension Number</label><input value={pensionNumber} onChange={(e) => setPensionNumber(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">Bank Name</label><input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="e.g. CBE, Awash, Dashen" className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">Bank Account Number</label><input value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
            </div>
          </div>
        )}
      </Modal>

      {/* View Profile Modal */}
      <Modal open={Boolean(profileEmp)} title={`Employee Profile — ${profileEmp?.fullName || ''}`} onClose={() => setProfileEmp(null)}>
        {profileEmp && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-slate-500">Code:</span> <strong>{profileEmp.employeeCode}</strong></div>
            <div><span className="text-slate-500">Phone:</span> <strong>{profileEmp.phone}</strong></div>
            <div><span className="text-slate-500">Job Title:</span> <strong>{profileEmp.roleTitle || '—'}</strong></div>
            <div><span className="text-slate-500">Department:</span> <strong>{profileEmp.department || '—'}</strong></div>
            <div><span className="text-slate-500">Base Salary:</span> <strong>{formatEtb(profileEmp.basicSalary)}</strong></div>
            <div><span className="text-slate-500">TIN / Pension:</span> <strong>{profileEmp.tinNumber || '—'} / {profileEmp.pensionNumber || '—'}</strong></div>
            <div><span className="text-slate-500">Bank:</span> <strong>{profileEmp.bankName || '—'} ({profileEmp.bankAccount || '—'})</strong></div>
            <div><span className="text-slate-500">Emergency:</span> <strong>{profileEmp.emergencyContact || '—'} ({profileEmp.emergencyPhone || '—'})</strong></div>
          </div>
        )}
      </Modal>

      {/* Barcode ID Badge Modal */}
      <Modal open={Boolean(badgeEmp)} title="Employee Barcode ID Badge" onClose={() => setBadgeEmp(null)}>
        {badgeEmp && (
          <div className="border-2 border-[#0F2C59] rounded-xl p-5 text-center space-y-3 bg-white">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#c68a00]">Nohada Trading PLC — Official Staff ID</div>
            <div className="w-16 h-16 rounded-full bg-[#0F2C59] text-white font-black text-xl flex items-center justify-center mx-auto">
              {(badgeEmp.fullName || 'E').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="text-base font-extrabold text-slate-900">{badgeEmp.fullName}</div>
              <div className="text-xs text-slate-600">{badgeEmp.roleTitle || 'Staff Member'} · {badgeEmp.department || 'Operations'}</div>
            </div>
            <div className="py-2 px-4 bg-slate-50 border border-slate-200 rounded-lg inline-block">
              <div className="flex items-center justify-center gap-[2px] h-10">
                {(badgeEmp.employeeCode || 'EMP-001').split('').map((ch, i) => (
                  <span key={i} className="inline-block bg-slate-900 h-full" style={{ width: `${(ch.charCodeAt(0) % 3) + 1}px`, marginRight: '2px' }} />
                ))}
              </div>
              <div className="font-mono font-bold text-xs tracking-widest mt-1">{badgeEmp.employeeCode || 'EMP-001'}</div>
            </div>
            <div>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#c68a00] text-white font-bold text-xs cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> Print ID Badge
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
