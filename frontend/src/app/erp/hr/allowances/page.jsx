'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function AllowancesPage() {
  const { showToast } = useToast();
  const [allowances, setAllowances] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', defaultAmount: 0, customerName: '', employeeName: '', taxable: false, description: '' });

  const loadData = useCallback(async () => {
    try {
      const res = await api.get('/api/hr/data');
      setAllowances(Array.isArray(res?.allowances) ? res.allowances : []);
      setEmployees(Array.isArray(res?.employees) ? res.employees : []);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/hr/allowances', { ...form, defaultAmount: Number(form.defaultAmount) || 0 });
      showToast('Allowance type added', 'success');
      setOpen(false);
      setForm({ name: '', defaultAmount: 0, customerName: '', employeeName: '', taxable: false, description: '' });
      loadData();
    } catch (err) {
      showToast(err.message || 'Save failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this allowance?')) return;
    try {
      await api.del(`/api/hr/allowances/${encodeURIComponent(id)}`);
      showToast('Allowance deleted', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Allowance Types</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Configure transport, airtime &amp; field per diem allowances linked to staff/customers.</p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs font-bold">
          <Plus className="w-4 h-4" />
          <span>Add Allowance</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Allowance Name</th>
                <th className="px-4 py-3">Customer / Employee</th>
                <th className="px-4 py-3">Default Amount</th>
                <th className="px-4 py-3">Taxable</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allowances.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-slate-800">{a.name}</td>
                  <td className="px-4 py-3 text-slate-600">{a.employeeName || a.customerName || 'All Staff'}</td>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">{Number(a.defaultAmount || 0).toLocaleString()} ETB</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${a.taxable ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                      {a.taxable ? 'Taxable' : 'Exempt'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => handleDelete(a.id)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900">Add Allowance Type</h2>
              <button type="button" onClick={() => setOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Allowance Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Employee / Customer</label>
                <select value={form.employeeName} onChange={(e) => setForm({ ...form, employeeName: e.target.value, customerName: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300">
                  <option value="">-- All Staff / Optional --</option>
                  {employees.map((e) => <option key={e.id} value={e.fullName}>{e.fullName}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Default Amount (ETB)</label>
                <input type="number" value={form.defaultAmount} onChange={(e) => setForm({ ...form, defaultAmount: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
              </div>
              <label className="inline-flex items-center gap-2 font-bold text-slate-700">
                <input type="checkbox" checked={form.taxable} onChange={(e) => setForm({ ...form, taxable: e.target.checked })} className="w-4 h-4 accent-[#c28b00]" />
                <span>Taxable</span>
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setOpen(false)} className="px-4 h-9 rounded-lg border border-slate-200 font-bold text-slate-600">Cancel</button>
                <button type="submit" className="px-5 h-9 rounded-lg bg-[#c28b00] text-white font-bold">Save Allowance</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
