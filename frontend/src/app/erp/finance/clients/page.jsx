'use client';

import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { api } from '../../../../lib/api';

export default function ClientAccountsPage() {
  const [clients, setClients] = useState([]);

  useEffect(() => {
    api.get('/api/clients/summary')
      .then((res) => setClients(Array.isArray(res) ? res : []))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <Users className="w-6 h-6 text-[#c28b00]" />
          <span>Client Accounts &amp; Running Balances</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Consolidated operating deposits, expenses, held CPOs &amp; net balances per client.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Client Name</th>
                <th className="px-4 py-3">Jobs</th>
                <th className="px-4 py-3 text-right">Operating Cash</th>
                <th className="px-4 py-3 text-right">Total Billed / Exp</th>
                <th className="px-4 py-3 text-right">Held CPO</th>
                <th className="px-4 py-3 text-right">Net Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clients.map((c) => (
                <tr key={c.clientName} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{c.clientName}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{c.tin || '—'} • {c.phone || '—'}</div>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-700">{c.jobCount} ({c.activeJobs} active)</td>
                  <td className="px-4 py-3 text-right font-mono text-emerald-700">{Number(c.totalOperatingCash || 0).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-mono text-slate-800">{Number(c.totalExpenses || 0).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-mono text-amber-800">{Number(c.totalGuaranteeCpo || 0).toLocaleString()}</td>
                  <td className={`px-4 py-3 text-right font-mono font-extrabold ${Number(c.netBalance) < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {Number(c.netBalance || 0).toLocaleString()} ETB
                  </td>
                </tr>
              ))}
              {clients.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">No client accounts found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
