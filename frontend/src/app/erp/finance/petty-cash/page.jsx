'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';
import Pagination from '../../../../components/ui/Pagination';

const PAGE_SIZE = 10;

export default function PettyCashPage() {
  const { showToast } = useToast();
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState({});
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({
    entryType: 'WOCHI', accountSource: 'Abmehut Telebirr', category: 'Office Expense',
    description: '', amount: '', linkedJobRef: '', date: new Date().toISOString().split('T')[0]
  });

  const loadData = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (typeFilter !== 'ALL') qs.set('type', typeFilter);
      const res = await api.get(`/api/finance/petty-cash?${qs.toString()}`);
      setEntries(Array.isArray(res?.entries) ? res.entries : []);
      setSummary(res?.summary || {});
    } catch {}
  }, [search, typeFilter]);

  useEffect(() => { loadData(); setPage(1); }, [loadData]);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/finance/petty-cash', { ...form, amount: Number(form.amount) || 0 });
      showToast('Petty cash entry recorded', 'success');
      setForm({ ...form, description: '', amount: '', linkedJobRef: '' });
      loadData();
    } catch (err) {
      showToast(err.message || 'Save failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this entry?')) return;
    try {
      await api.del(`/api/finance/petty-cash/${encodeURIComponent(id)}`);
      loadData();
    } catch {}
  };

  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const paged = entries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Petty Cash (GEBI / WOCHI)</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Track office cash inflows (GEBI) and outflows (WOCHI) with optional File Ref No. sync.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-emerald-700">Total GEBI (Cash In)</div>
          <div className="text-xl font-extrabold font-mono text-emerald-800 mt-1">{Number(summary.totalGebi || 0).toLocaleString()} ETB</div>
        </div>
        <div className="bg-white rounded-2xl border border-rose-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-rose-700">Total WOCHI (Cash Out)</div>
          <div className="text-xl font-extrabold font-mono text-rose-700 mt-1">{Number(summary.totalWochi || 0).toLocaleString()} ETB</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Current Balance</div>
          <div className="text-xl font-extrabold font-mono text-slate-900 mt-1">{Number(summary.balance || 0).toLocaleString()} ETB</div>
        </div>
      </div>

      <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs">
        <select value={form.entryType} onChange={(e) => setForm({ ...form, entryType: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 font-bold">
          <option value="WOCHI">WOCHI (Out)</option>
          <option value="GEBI">GEBI (In)</option>
        </select>
        <input value={form.accountSource} onChange={(e) => setForm({ ...form, accountSource: e.target.value })} placeholder="Account" className="h-10 px-3 rounded-lg border border-slate-300" />
        <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="h-10 px-3 rounded-lg border border-slate-300 sm:col-span-2" />
        <input required type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="Amount ETB" className="h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold" />
        <button type="submit" className="h-10 px-4 rounded-lg bg-[#c28b00] hover:bg-[#a67600] text-white font-bold inline-flex items-center justify-center gap-1">
          <Plus className="w-4 h-4" />
          <span>Add Entry</span>
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search description, category, linked File Ref..." className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none" />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold sm:w-40">
          <option value="ALL">All Types</option>
          <option value="GEBI">GEBI (In)</option>
          <option value="WOCHI">WOCHI (Out)</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3 text-right">Amount (ETB)</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3 font-mono text-slate-600">{e.date}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      e.entryType === 'GEBI' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>{e.entryType}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{e.description}</td>
                  <td className="px-4 py-3 text-slate-600">{e.accountSource}</td>
                  <td className={`px-4 py-3 text-right font-mono font-bold ${e.entryType === 'GEBI' ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {Number(e.amount || 0).toLocaleString()} ETB
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => handleDelete(e.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">No petty cash entries found.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={totalPages} totalItems={entries.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </div>
    </div>
  );
}
