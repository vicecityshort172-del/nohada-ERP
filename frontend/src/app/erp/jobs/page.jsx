'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Search, FilePlus2, Trash2, SlidersHorizontal } from 'lucide-react';
import { api } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';
import Pagination from '../../../components/ui/Pagination';

const PAGE_SIZE = 10;

export default function JobFilesRegistryPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [port, setPort] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);

  const loadJobs = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (port !== 'ALL') qs.set('port', port);
      if (status !== 'ALL') qs.set('status', status);
      const data = await api.get(`/api/jobs?${qs.toString()}`);
      if (Array.isArray(data)) setJobs(data);
    } catch {}
  }, [search, port, status]);

  useEffect(() => {
    loadJobs();
    setPage(1);
  }, [loadJobs]);

  const handleDelete = async (job) => {
    if (!confirm(`Delete job file "${job.fileRefNumber}"?`)) return;
    try {
      await api.del(`/api/jobs/${encodeURIComponent(job.id)}`);
      showToast('Job deleted', 'success');
      loadJobs();
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  const totalPages = Math.max(1, Math.ceil(jobs.length / PAGE_SIZE));
  const paged = jobs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Job Files Registry</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">All master Blue Job Files indexed by File Ref No.</p>
        </div>
        <Link href="/erp/jobs/new" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs font-bold shadow-xs shrink-0">
          <FilePlus2 className="w-4 h-4" />
          <span>New Job File</span>
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search File Ref No., consignee, B/L, container, declaration..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#c28b00] outline-none text-xs font-medium"
          />
        </div>
        <select value={port} onChange={(e) => setPort(e.target.value)} className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none sm:w-36">
          <option value="ALL">All Ports</option>
          <option value="MOJ">MOJ (Mojo)</option>
          <option value="NAZ">NAZ (Adama)</option>
          <option value="KAL">KAL (Kality)</option>
          <option value="DDL">DDL (Djibouti)</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none sm:w-40">
          <option value="ALL">All Statuses</option>
          <option value="In Transit">In Transit</option>
          <option value="At Djibouti">At Djibouti</option>
          <option value="Customs Check">Customs Check</option>
          <option value="Tax Paid">Tax Paid</option>
          <option value="Cleared">Cleared</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">File Ref No.</th>
                <th className="px-4 py-3">Consignee</th>
                <th className="px-4 py-3">Port</th>
                <th className="px-4 py-3">B/L / Container</th>
                <th className="px-4 py-3">Net Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((j) => (
                <tr key={j.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">
                    <div>{j.fileRefNumber}</div>
                    <div className="text-[10px] text-slate-400">{j.division}</div>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-800">{j.consignee?.name || j.customerName || '—'}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-700">{j.operationPort}</span></td>
                  <td className="px-4 py-3 font-mono text-slate-600">
                    <div>{j.blNumber || 'PENDING'}</div>
                    <div className="text-[10px] text-slate-400">{j.containerNumber || 'PENDING'}</div>
                  </td>
                  <td className={`px-4 py-3 font-mono font-bold ${Number(j.netBalance) < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {Number(j.netBalance || 0).toLocaleString()} ETB
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      j.status === 'Cleared' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-sky-50 text-sky-700 border-sky-200'
                    }`}>{j.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                    <Link
                      href={`/erp/jobs/cockpit?id=${encodeURIComponent(j.id)}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1e3a5f] text-white text-[11px] font-bold"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Cockpit</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(j)}
                      className="inline-flex items-center p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">No job files found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={totalPages} totalItems={jobs.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </div>
    </div>
  );
}
