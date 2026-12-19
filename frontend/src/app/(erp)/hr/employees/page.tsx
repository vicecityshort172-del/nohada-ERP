'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { apiFetch, formatEtb } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { Modal } from '@/components/ui/Modal';

interface Employee {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  jobTitle: string;
  department: string;
  workerType: string;
  baseSalary: number;
  status: string;
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [department, setDepartment] = useState('Operations');
  const [baseSalary, setBaseSalary] = useState('0');

  const load = () => {
    apiFetch<Employee[]>('/api/hr/employees').then((d) => setEmployees(Array.isArray(d) ? d : [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return employees.filter((e) => {
      const matchQ =
        !q ||
        (e.fullName || '').toLowerCase().includes(q) ||
        (e.code || '').toLowerCase().includes(q) ||
        (e.jobTitle || '').toLowerCase().includes(q);
      const matchStatus = statusFilter === 'ALL' || (e.status || 'Active') === statusFilter;
      return matchQ && matchStatus;
    });
  }, [employees, search, statusFilter]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleSave = async () => {
    if (!fullName.trim() || !phone.trim()) return;
    try {
      await apiFetch('/api/hr/employees', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          phone,
          jobTitle,
          department,
          baseSalary: Number(baseSalary || 0),
          status: 'Active'
        })
      });
      setModalOpen(false);
      setFullName('');
      setPhone('');
      setJobTitle('');
      setBaseSalary('0');
      load();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Employees</h1>
        <p className="text-xs text-slate-500 mt-0.5">Workforce directory, Ethiopian Tax/Pension profile &amp; barcode IDs</p>
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search employee name, code, or job title..."
        filters={[
          {
            value: statusFilter,
            onChange: (v) => {
              setStatusFilter(v);
              setPage(1);
            },
            options: [
              { label: 'All Statuses', value: 'ALL' },
              { label: 'Active', value: 'Active' },
              { label: 'Inactive', value: 'Inactive' }
            ]
          }
        ]}
        addLabel="Add Employee"
        onAdd={() => setModalOpen(true)}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Job Title</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 text-right">Base Salary</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No employees found.
                  </td>
                </tr>
              ) : (
                pageItems.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-[#c68a00]">{e.code}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{e.fullName}</td>
                    <td className="py-3 px-4">{e.jobTitle || '—'}</td>
                    <td className="py-3 px-4">{e.department || '—'}</td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums">{formatEtb(e.baseSalary)}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10px]">
                        {e.status || 'Active'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <Modal
        open={modalOpen}
        title="Register New Employee"
        subtitle="Enter employee details and salary configuration."
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        submitLabel="Save Employee"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Phone *</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Job Title *</label>
            <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Department</label>
            <input value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-700 mb-1">Base Salary (ETB)</label>
            <input type="number" value={baseSalary} onChange={(e) => setBaseSalary(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
