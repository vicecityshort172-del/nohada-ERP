'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Truck, PlusCircle, Search, Trash2, CheckCircle2 } from 'lucide-react';
import { api } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';
import Pagination from '../../../components/ui/Pagination';

const PAGE_SIZE = 10;

export default function TransportPage() {
  const { showToast } = useToast();
  const [dispatches, setDispatches] = useState([]);
  const [summary, setSummary] = useState({});
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);

  const loadData = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (status !== 'ALL') qs.set('status', status);
      const res = await api.get(`/api/transport?${qs.toString()}`);
      setDispatches(Array.isArray(res?.dispatches) ? res.dispatches : []);
      setSummary(res?.summary || {});
    } catch {}
  }, [search, status]);

  useEffect(() => {
    loadData();
    setPage(1);
  }, [loadData]);

  const markDelivered = async (d) => {
    try {
      await api.put(`/api/transport/${encodeURIComponent(d.id)}`, {
        status: 'DELIVERED',
        deliveryDate: new Date().toISOString().split('T')[0]
      });
      showToast('Marked as DELIVERED', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Update failed', 'error');
    }
  };

  const handleDelete = async (d) => {
    if (!confirm(`Delete dispatch "${d.waybillNo || d.truckPlate}"?`)) return;
    try {
      await api.del(`/api/transport/${encodeURIComponent(d.id)}`);
      showToast('Dispatch deleted', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  const totalPages = Math.max(1, Math.ceil(dispatches.length / PAGE_SIZE));
  const paged = dispatches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Fleet &amp; Waybills</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Inland truck dispatches, drivers, freight advances &amp; balances.</p>
        </div>
        <Link href="/erp/transport/new" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs font-bold shadow-xs shrink-0">
          <PlusCircle className="w-4 h-4" />
          <span>New Truck Dispatch</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Total Dispatches</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{summary.totalDispatches ?? 0}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">In Transit</div>
          <div className="text-2xl font-extrabold text-sky-700 mt-2">{summary.inTransitCount ?? 0}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Total Freight</div>
          <div className="text-xl font-extrabold font-mono text-slate-900 mt-2">{Number(summary.totalFreightEtb || 0).toLocaleString()} ETB</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Balance Due</div>
          <div className="text-xl font-extrabold font-mono text-rose-600 mt-2">{Number(summary.balanceDueEtb || 0).toLocaleString()} ETB</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search File Ref No., truck plate, waybill, driver..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#c28b00] outline-none text-xs"
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 sm:w-44">
          <option value="ALL">All Statuses</option>
          <option value="IN_TRANSIT">In Transit</option>
          <option value="DISPATCHED">Dispatched</option>
          <option value="DELIVERED">Delivered</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">File Ref / Waybill</th>
                <th className="px-4 py-3">Truck &amp; Driver</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Freight / Advance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono">
                    <div className="font-bold text-slate-900">{d.fileRef || '—'}</div>
                    <div className="text-[10px] text-slate-500">WB: {d.waybillNo || '—'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-800 flex items-center gap-1"><Truck className="w-3.5 h-3.5 text-[#c28b00]" />{d.truckPlate}</div>
                    <div className="text-[11px] text-slate-500">{d.driverName || '—'} {d.driverPhone ? `(${d.driverPhone})` : ''}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 font-medium">{d.route}</td>
                  <td className="px-4 py-3 font-mono">
                    <div className="font-bold text-slate-900">{Number(d.totalFreightEtb || 0).toLocaleString()} ETB</div>
                    <div className="text-[10px] text-emerald-700">Adv: {Number(d.advancePaidEtb || 0).toLocaleString()}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      d.status === 'DELIVERED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-sky-50 text-sky-700 border-sky-200'
                    }`}>{d.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                    {d.status !== 'DELIVERED' && (
                      <button type="button" onClick={() => markDelivered(d)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Deliver</span>
                      </button>
                    )}
                    <button type="button" onClick={() => handleDelete(d)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">No dispatches found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={totalPages} totalItems={dispatches.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </div>
    </div>
  );
}
