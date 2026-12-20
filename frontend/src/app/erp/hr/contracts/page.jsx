'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function ContractsPage() {
  const { showToast } = useToast();
  const [contracts, setContracts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    employeeName: '', contractType: 'Permanent', startDate: new Date().toISOString().split('T')[0],
    endDate: '', salaryEtb: 0, status: 'ACTIVE', notes: ''
  });

  const loadData = useCallback(async () => {
    try {
      const res = await api.get('/api/hr/data');
      setContracts(Array.isArray(res?.contracts) ? res.contracts : []);
      setEmployees(Array.isArray(res?.employees) ? res.employees : []);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/hr/contracts', { ...form, salaryEtb: Number(form.salaryEtb) || 0 });
      showToast('Contract created', 'success');
      setOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to save contract', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this contract?')) return;
    try {
      await api.del(`/api/hr/contracts/${encodeURIComponent(id)}`);
      showToast('Contract deleted', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Employment Contracts</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Manage permanent, fixed-term &amp; renewal contract dates.</p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs font-bold">
          <Plus className="w-4 h-4" />
          <span>Add Contract</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Contract #</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Start / End</th>
                <th className="px-4 py-3">Salary</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contracts.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">{c.contractNumber}</td>
                  <td className="px-4 py-3 font-bold text-slate-800">{c.employeeName}</td>
                  <td className="px-4 py-3 text-slate-600">{c.contractType}</td>
                  <td className="px-4 py-3 font-mono text-slate-600">{c.startDate} → {c.endDate || 'Open'}</td>
                  <td className="px-4 py-3 font-mono font-bold">{Number(c.salaryEtb || 0).toLocaleString()} ETB</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">{c.status}</span></td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => handleDelete(c.id)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
              {contracts.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">No contracts added yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900">New Contract</h2>
              <button type="button" onClick={() => setOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Employee Name *</label>
                <input list="hr-emp-list" required value={form.employeeName} onChange={(e) => setForm({ ...form, employeeName: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
                <datalist id="hr-emp-list">{employees.map((e) => <option key={e.id} value={e.fullName} />)}</datalist>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contract Type</label>
                  <select value={form.contractType} onChange={(e) => setForm({ ...form, contractType: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300">
                    <option>Permanent</option>
                    <option>Fixed-Term</option>
                    <option>Probation</option>
                    <option>Consultant</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Salary (ETB)</label>
                  <input type="number" value={form.salaryEtb} onChange={(e) => setForm({ ...form, salaryEtb: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Date</label>
                  <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">End Date</label>
                  <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setOpen(false)} className="px-4 h-9 rounded-lg border border-slate-200 font-bold text-slate-600">Cancel</button>
                <button type="submit" className="px-5 h-9 rounded-lg bg-[#c28b00] text-white font-bold">Save Contract</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
