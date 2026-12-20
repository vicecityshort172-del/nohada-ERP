'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Receipt, Search } from 'lucide-react';
import { api } from '../../../../lib/api';

export default function ClientInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [summary, setSummary] = useState({});
  const [search, setSearch] = useState('');

  const loadData = useCallback(async () => {
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await api.get(`/api/finance/invoices${qs}`);
      setInvoices(Array.isArray(res?.invoices) ? res.invoices : []);
      setSummary(res?.summary || {});
    } catch {}
  }, [search]);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <Receipt className="w-6 h-6 text-[#c28b00]" />
          <span>Client Invoices &amp; Service Charge</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Agency service fees, total billed amounts &amp; payment statuses per File Ref No.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Service Revenue</div>
          <div className="text-xl font-extrabold font-mono text-emerald-700 mt-1">{Number(summary.totalServiceRevenue || 0).toLocaleString()} ETB</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Total Billed</div>
          <div className="text-xl font-extrabold font-mono text-slate-900 mt-1">{Number(summary.totalBilledEtb || 0).toLocaleString()} ETB</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Total Outstanding</div>
          <div className="text-xl font-extrabold font-mono text-rose-600 mt-1">{Number(summary.totalOutstandingEtb || 0).toLocaleString()} ETB</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoice #, File Ref No., client..." className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Invoice / Ref</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3 text-right">Service Fee</th>
                <th className="px-4 py-3 text-right">Total Billed</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr key={inv.jobId}>
                  <td className="px-4 py-3 font-mono">
                    <div className="font-bold text-slate-900">{inv.invoiceNo}</div>
                    <div className="text-[10px] text-slate-500">{inv.fileRefNumber}</div>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-800">{inv.consigneeName}</td>
                  <td className="px-4 py-3 text-right font-mono">{Number(inv.serviceChargeEtb + inv.officeChargeEtb).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold">{Number(inv.totalBilled || 0).toLocaleString()} ETB</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      inv.paymentStatus === 'PAID' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      inv.paymentStatus === 'PARTIAL' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>{inv.paymentStatus}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/erp/finance/desk?id=${encodeURIComponent(inv.jobId)}`} className="px-2.5 py-1 rounded-lg bg-[#1e3a5f] text-white text-[10px] font-bold">
                      Open Desk
                    </Link>
                  </td>
                </tr>
              ))}
              {invoices.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">No invoices found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
