'use client';

import { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, RotateCcw } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function CpoGuaranteesPage() {
  const { showToast } = useToast();
  const [deposits, setDeposits] = useState([]);
  const [status, setStatus] = useState('ALL');

  const loadData = useCallback(async () => {
    try {
      const qs = status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
      const res = await api.get(`/api/cpo${qs}`);
      setDeposits(Array.isArray(res) ? res : []);
    } catch {}
  }, [status]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleReturn = async (dep) => {
    const returnedTo = prompt('Returned to (agent / client name):', dep.consigneeName || 'Customer Agent');
    if (!returnedTo) return;
    try {
      await api.put(`/api/cpo/return/${encodeURIComponent(dep.id)}`, { returnedTo });
      showToast('CPO marked as RETURNED', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Return failed', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#c28b00]" />
            <span>CPO Guarantees &amp; Deposits</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Master registry of held/returned container CPOs and client deposits.</p>
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold sm:w-44">
          <option value="ALL">All Statuses</option>
          <option value="HELD">HELD</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="RETURNED">RETURNED</option>
          <option value="UNPAID">UNPAID</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">File Ref / Client</th>
                <th className="px-4 py-3">Bank / Type</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Amount (ETB)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deposits.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3">
                    <div className="font-mono font-bold text-slate-900">{d.fileRefNumber}</div>
                    <div className="text-[11px] text-slate-500">{d.consigneeName}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-700">{d.bank}</div>
                    <div className="text-[10px] text-slate-400">{d.category}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600">{d.date}</td>
                  <td className="px-4 py-3 text-right font-mono font-extrabold text-slate-900">{Number(d.amount || 0).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      d.status === 'RETURNED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      d.status === 'HELD' ? 'bg-amber-50 text-amber-800 border-amber-300' :
                      d.status === 'UNPAID' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-sky-50 text-sky-700 border-sky-200'
                    }`}>{d.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {d.status === 'HELD' && (
                      <button type="button" onClick={() => handleReturn(d)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1e3a5f] text-white text-[10px] font-bold">
                        <RotateCcw className="w-3 h-3" />
                        <span>Return</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {deposits.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">No deposits or CPOs found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
