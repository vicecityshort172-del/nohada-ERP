'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function GradesPage() {
  const { showToast } = useToast();
  const [grades, setGrades] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', title: '', level: 'Level 1', minSalary: 0, maxSalary: 0, annualLeaveDays: 25, description: '' });

  const loadData = useCallback(async () => {
    try {
      const res = await api.get('/api/hr/data');
      setGrades(Array.isArray(res?.grades) ? res.grades : []);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/hr/grades', {
        ...form,
        minSalary: Number(form.minSalary) || 0,
        maxSalary: Number(form.maxSalary) || 0,
        annualLeaveDays: Number(form.annualLeaveDays) || 25
      });
      showToast('Grade added', 'success');
      setOpen(false);
      setForm({ code: '', title: '', level: 'Level 1', minSalary: 0, maxSalary: 0, annualLeaveDays: 25, description: '' });
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to save grade', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this grade?')) return;
    try {
      await api.del(`/api/hr/grades/${encodeURIComponent(id)}`);
      showToast('Grade removed', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Grade &amp; Level</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Salary bands and annual leave entitlements by job grade.</p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs font-bold">
          <Plus className="w-4 h-4" />
          <span>Add Grade</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {grades.map((g) => (
          <div key={g.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-mono text-[10px] font-bold">{g.code}</span>
                <h3 className="text-sm font-extrabold text-slate-900 mt-1.5">{g.title}</h3>
                <p className="text-[11px] text-slate-500">{g.level}</p>
              </div>
              <button type="button" onClick={() => handleDelete(g.id)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
            <div className="text-xs text-slate-600 pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="font-mono font-bold">{Number(g.minSalary || 0).toLocaleString()} – {Number(g.maxSalary || 0).toLocaleString()} ETB</span>
              <span className="text-[10px] font-bold text-slate-500">{g.annualLeaveDays}d leave</span>
            </div>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900">Add Grade &amp; Level</h2>
              <button type="button" onClick={() => setOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Code *</label>
                  <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="G-5" className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Level</label>
                  <input value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Title *</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Min ETB</label>
                  <input type="number" value={form.minSalary} onChange={(e) => setForm({ ...form, minSalary: e.target.value })} className="w-full h-10 px-2.5 rounded-lg border border-slate-300 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Max ETB</label>
                  <input type="number" value={form.maxSalary} onChange={(e) => setForm({ ...form, maxSalary: e.target.value })} className="w-full h-10 px-2.5 rounded-lg border border-slate-300 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Leave Days</label>
                  <input type="number" value={form.annualLeaveDays} onChange={(e) => setForm({ ...form, annualLeaveDays: e.target.value })} className="w-full h-10 px-2.5 rounded-lg border border-slate-300 font-mono" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setOpen(false)} className="px-4 h-9 rounded-lg border border-slate-200 font-bold text-slate-600">Cancel</button>
                <button type="submit" className="px-5 h-9 rounded-lg bg-[#c28b00] text-white font-bold">Save Grade</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
