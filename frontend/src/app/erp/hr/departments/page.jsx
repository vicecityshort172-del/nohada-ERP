'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, X, Sparkles } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function DepartmentsPage() {
  const { showToast } = useToast();
  const [departments, setDepartments] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', headName: '', description: '' });

  const loadData = useCallback(async () => {
    try {
      const res = await api.get('/api/hr/data');
      setDepartments(Array.isArray(res?.departments) ? res.departments : []);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSeed = async () => {
    try {
      await api.post('/api/hr/departments/seed-defaults', {});
      showToast('Default departments seeded', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Seed failed', 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/hr/departments', form);
      showToast('Department created', 'success');
      setOpen(false);
      setForm({ code: '', name: '', headName: '', description: '' });
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to save department', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this department?')) return;
    try {
      await api.del(`/api/hr/departments/${encodeURIComponent(id)}`);
      showToast('Department deleted', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Departments</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Organizational structure &amp; headcount across offices and ports.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleSeed} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700">
            <Sparkles className="w-4 h-4 text-[#c28b00]" />
            <span>Seed Defaults</span>
          </button>
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs font-bold">
            <Plus className="w-4 h-4" />
            <span>Add Department</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((d) => (
          <div key={d.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">{d.code}</span>
                <h3 className="text-sm font-extrabold text-slate-900 mt-1.5">{d.name}</h3>
              </div>
              <button type="button" onClick={() => handleDelete(d.id)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
            <p className="text-xs text-slate-500">{d.description || '—'}</p>
            <div className="pt-2 border-t border-slate-100 text-[11px] font-bold text-[#c28b00]">
              {d.employeeCount ?? 0} Active Employee(s)
            </div>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900">Create Department</h2>
              <button type="button" onClick={() => setOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Code</label>
                  <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="OPS" className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
                </div>
                <div className="col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Name *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Head of Department</label>
                <input value={form.headName} onChange={(e) => setForm({ ...form, headName: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-300" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setOpen(false)} className="px-4 h-9 rounded-lg border border-slate-200 font-bold text-slate-600">Cancel</button>
                <button type="submit" className="px-5 h-9 rounded-lg bg-[#c28b00] text-white font-bold">Save Department</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
