'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function LeavePage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({
    employeeName: '', leaveType: 'Annual Leave', startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0], days: 1, reason: ''
  });

  const loadData = useCallback(async () => {
    try {
      const res = await api.get('/api/hr/data');
      setItems(Array.isArray(res?.leaveRequests) ? res.leaveRequests : []);
      setEmployees(Array.isArray(res?.employees) ? res.employees : []);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/hr/leave', { ...form, days: Number(form.days) || 1 });
      showToast('Leave request submitted', 'success');
      setForm({ ...form, days: 1, reason: '' });
      loadData();
    } catch (err) {
      showToast(err.message || 'Save failed', 'error');
    }
  };

  const setStatus = async (id, status) => {
    try {
      await api.put(`/api/hr/leave/${encodeURIComponent(id)}`, { status });
      showToast(`Leave ${status.toLowerCase()}`, 'success');
      loadData();
    } catch {}
  };

  const handleDelete = async (id) => {
    try {
      await api.del(`/api/hr/leave/${encodeURIComponent(id)}`);
      loadData();
    } catch {}
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Leave Management</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Annual, sick &amp; emergency leave requests and approvals.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs">
        <input list="lv-emp" required value={form.employeeName} onChange={(e) => setForm({ ...form, employeeName: e.target.value })} placeholder="Employee Name" className="h-10 px-3 rounded-lg border border-slate-300 outline-none" />
        <datalist id="lv-emp">{employees.map((e) => <option key={e.id} value={e.fullName} />)}</datalist>
        <select value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 font-bold">
          <option>Annual Leave</option>
          <option>Sick Leave</option>
          <option>Maternity / Paternity</option>
          <option>Unpaid Leave</option>
        </select>
        <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="h-10 px-2.5 rounded-lg border border-slate-300" />
        <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="h-10 px-2.5 rounded-lg border border-slate-300" />
        <input type="number" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} placeholder="Days" className="h-10 px-3 rounded-lg border border-slate-300 font-mono" />
        <button type="submit" className="h-10 px-4 rounded-lg bg-[#c28b00] text-white font-bold inline-flex items-center justify-center gap-1">
          <Plus className="w-4 h-4" />
          <span>Request</span>
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Dates</th>
              <th className="px-4 py-3">Days</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 font-bold text-slate-800">{l.employeeName}</td>
                <td className="px-4 py-3 text-slate-600">{l.leaveType}</td>
                <td className="px-4 py-3 font-mono text-slate-600">{l.startDate} → {l.endDate}</td>
                <td className="px-4 py-3 font-mono font-bold">{l.days}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    l.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                    l.status === 'REJECTED' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}>{l.status}</span>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                  {l.status === 'PENDING' && (
                    <>
                      <button type="button" onClick={() => setStatus(l.id, 'APPROVED')} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded" title="Approve"><CheckCircle2 className="w-4 h-4" /></button>
                      <button type="button" onClick={() => setStatus(l.id, 'REJECTED')} className="p-1 text-rose-600 hover:bg-rose-50 rounded" title="Reject"><XCircle className="w-4 h-4" /></button>
                    </>
                  )}
                  <button type="button" onClick={() => handleDelete(l.id)} className="p-1 text-slate-400 hover:text-rose-600 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">No leave requests yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
