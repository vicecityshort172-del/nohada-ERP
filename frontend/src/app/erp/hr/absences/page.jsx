'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function AbsencesPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({ employeeName: '', date: new Date().toISOString().split('T')[0], absenceType: 'UNEXCUSED', days: 1, deductible: true, reason: '' });

  const loadData = useCallback(async () => {
    try {
      const res = await api.get('/api/hr/data');
      setItems(Array.isArray(res?.absences) ? res.absences : []);
      setEmployees(Array.isArray(res?.employees) ? res.employees : []);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/hr/absences', { ...form, days: Number(form.days) || 1 });
      showToast('Absence logged', 'success');
      setForm({ ...form, days: 1, reason: '' });
      loadData();
    } catch (err) {
      showToast(err.message || 'Save failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.del(`/api/hr/absences/${encodeURIComponent(id)}`);
      loadData();
    } catch {}
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Absence Tracking</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Track deductible &amp; excused absences auto-reflected in batch payroll.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
        <input list="abs-emp" required value={form.employeeName} onChange={(e) => setForm({ ...form, employeeName: e.target.value })} placeholder="Employee Name" className="h-10 px-3 rounded-lg border border-slate-300 outline-none" />
        <datalist id="abs-emp">{employees.map((e) => <option key={e.id} value={e.fullName} />)}</datalist>
        <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300" />
        <select value={form.absenceType} onChange={(e) => setForm({ ...form, absenceType: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 font-bold">
          <option value="UNEXCUSED">Unexcused</option>
          <option value="EXCUSED">Excused</option>
          <option value="SICK">Sick</option>
        </select>
        <input type="number" step="0.5" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} placeholder="Days" className="h-10 px-3 rounded-lg border border-slate-300 font-mono" />
        <button type="submit" className="h-10 px-4 rounded-lg bg-[#c28b00] text-white font-bold inline-flex items-center justify-center gap-1">
          <Plus className="w-4 h-4" />
          <span>Add Absence</span>
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Days</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-3 font-mono text-slate-600">{a.date}</td>
                <td className="px-4 py-3 font-bold text-slate-800">{a.employeeName}</td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">{a.absenceType}</span></td>
                <td className="px-4 py-3 font-mono font-bold">{a.days}</td>
                <td className="px-4 py-3 text-right"><button type="button" onClick={() => handleDelete(a.id)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></button></td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-400">No absences recorded.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
