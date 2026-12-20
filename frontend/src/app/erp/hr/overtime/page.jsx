'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function OvertimePage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({ employeeName: '', date: new Date().toISOString().split('T')[0], hours: 2, multiplier: 1.5, reason: '' });

  const loadData = useCallback(async () => {
    try {
      const res = await api.get('/api/hr/data');
      setItems(Array.isArray(res?.overtime) ? res.overtime : []);
      setEmployees(Array.isArray(res?.employees) ? res.employees : []);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/hr/overtime', { ...form, hours: Number(form.hours) || 0, multiplier: Number(form.multiplier) || 1.5 });
      showToast('Overtime logged', 'success');
      setForm({ ...form, hours: 2, reason: '' });
      loadData();
    } catch (err) {
      showToast(err.message || 'Save failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.del(`/api/hr/overtime/${encodeURIComponent(id)}`);
      loadData();
    } catch {}
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Overtime (OT)</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Track approved overtime hours auto-included in monthly batch payroll.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
        <input list="ot-emp" required value={form.employeeName} onChange={(e) => setForm({ ...form, employeeName: e.target.value })} placeholder="Employee Name" className="h-10 px-3 rounded-lg border border-slate-300 outline-none" />
        <datalist id="ot-emp">{employees.map((e) => <option key={e.id} value={e.fullName} />)}</datalist>
        <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300" />
        <input type="number" step="0.5" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} placeholder="Hours" className="h-10 px-3 rounded-lg border border-slate-300 font-mono" />
        <select value={form.multiplier} onChange={(e) => setForm({ ...form, multiplier: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 font-bold">
          <option value={1.5}>1.5x (Weekday)</option>
          <option value={1.75}>1.75x (Night)</option>
          <option value={2}>2.0x (Weekend)</option>
          <option value={2.5}>2.5x (Holiday)</option>
        </select>
        <button type="submit" className="h-10 px-4 rounded-lg bg-[#c28b00] text-white font-bold inline-flex items-center justify-center gap-1">
          <Plus className="w-4 h-4" />
          <span>Add OT</span>
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Hours × Rate</th>
              <th className="px-4 py-3">OT Pay</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3 font-mono text-slate-600">{o.date}</td>
                <td className="px-4 py-3 font-bold text-slate-800">{o.employeeName}</td>
                <td className="px-4 py-3 font-mono text-slate-600">{o.hours}h × {o.multiplier}x</td>
                <td className="px-4 py-3 font-mono font-bold text-emerald-700">{Number(o.otPayEtb || 0).toLocaleString()} ETB</td>
                <td className="px-4 py-3 text-right"><button type="button" onClick={() => handleDelete(o.id)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></button></td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-400">No overtime records yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
