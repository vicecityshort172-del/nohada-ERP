'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Search, FilePlus2, Trash2, SlidersHorizontal, Info, X, UserCheck, FolderCheck, Truck, ShieldCheck } from 'lucide-react';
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
  const [modeFilter, setModeFilter] = useState('ALL');
  const [staffFilter, setStaffFilter] = useState('ALL');

  const [selectedJobDetail, setSelectedJobDetail] = useState(null);
  const [page, setPage] = useState(1);

  const loadJobs = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (port !== 'ALL') qs.set('port', port);
      if (status !== 'ALL') qs.set('status', status);
      if (modeFilter !== 'ALL') qs.set('modeOfOperation', modeFilter);
      if (staffFilter !== 'ALL') qs.set('assignedStaff', staffFilter);
      const data = await api.get(`/api/jobs?${qs.toString()}`);
      if (Array.isArray(data)) setJobs(data);
    } catch {}
  }, [search, port, status, modeFilter, staffFilter]);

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

      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search File Ref No., consignee, client, TIN, phone, B/L..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#c28b00] outline-none text-xs font-medium"
          />
        </div>
        <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none">
          <option value="ALL">All Modes</option>
          <option value="Unimodal">Unimodal</option>
          <option value="Multimodal">Multimodal</option>
          <option value="Intermodal">Intermodal</option>
        </select>
        <select value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)} className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none">
          <option value="ALL">All Staff</option>
          <option value="Imran">Imran</option>
          <option value="Sofia">Sofia</option>
          <option value="Tofik">Tofik</option>
          <option value="Abera">Abera</option>
        </select>
        <select value={port} onChange={(e) => setPort(e.target.value)} className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none">
          <option value="ALL">All Ports</option>
          <option value="MOJ">MOJ (Mojo)</option>
          <option value="NAZ">NAZ (Adama)</option>
          <option value="KAL">KAL (Kality)</option>
          <option value="DDL">DDL (Djibouti)</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none">
          <option value="ALL">All Statuses</option>
          <option value="In Transit">In Transit</option>
          <option value="At Djibouti">At Djibouti</option>
          <option value="Customs Check">Customs Check</option>
          <option value="Cleared">Cleared</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">File Ref &amp; Div</th>
                <th className="px-4 py-3">Consignee &amp; Client</th>
                <th className="px-4 py-3">Assigned Staff</th>
                <th className="px-4 py-3">Mode &amp; Mark</th>
                <th className="px-4 py-3">Port &amp; DJ Agent</th>
                <th className="px-4 py-3">Dec # / B/L</th>
                <th className="px-4 py-3">Return Date</th>
                <th className="px-4 py-3">DJ Cost (Other)</th>
                <th className="px-4 py-3">Net Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((j) => {
                const consigneeName = j.consignee?.name || j.consigneeName || '—';
                const clientName = j.clientName || j.customerName || consigneeName;
                const mode = j.modeOfOperation || 'Unimodal';
                const decNo = j.declaration?.decNumber || 'Pending Dec';

                return (
                  <tr key={j.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">
                      <div className="text-[#c28b00]">{j.fileRefNumber}</div>
                      <div className="text-[10px] text-slate-400">{j.division || 'ABM'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{consigneeName}</div>
                      <div className="text-[11px] text-sky-700 font-semibold">{clientName}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 font-bold text-amber-900 text-[10px]">
                        {j.assignedStaff || 'Imran (Operations)'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-700 text-[10px]">{mode}</span>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">{j.mark || 'CY/TO CY'}</div>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-700">
                      <div>{j.operationPort || 'MOJ'}</div>
                      <div className="text-[10px] text-indigo-700 font-bold">{j.djAgent === 'Other' && j.djAgentOther ? j.djAgentOther : (j.djAgent || 'Alpha')}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">
                      <div className="font-bold text-slate-800">{decNo}</div>
                      <div className="text-[10px] text-slate-400">BL: {j.blNumber || 'PENDING'}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-700">
                      {j.actualReturnDate || j.predictedReturnDate || j.returnDate || j.tillDate || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-700">
                      <div className="font-bold">${Number(j.djCostTotalUsd || 0).toLocaleString()}</div>
                      {Number(j.djCosts?.customTotalUsd || 0) > 0 && (
                        <div className="text-[10px] text-amber-700 font-semibold">Other: ${Number(j.djCosts.customTotalUsd).toLocaleString()}</div>
                      )}
                    </td>
                    <td className={`px-4 py-3 font-mono font-bold ${Number(j.netBalance) < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {Number(j.netBalance || 0).toLocaleString()} ETB
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        j.status === 'Cleared' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>{j.status || 'In Transit'}</span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedJobDetail(j)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold"
                        title="Full Info"
                      >
                        <Info className="w-3 h-3" />
                        <span>Info</span>
                      </button>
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
                );
              })}
              {paged.length === 0 && (
                <tr><td colSpan={11} className="px-4 py-10 text-center text-slate-400">No job files found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={totalPages} totalItems={jobs.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </div>

      {/* FULL JOB FILE DETAIL MODAL */}
      {selectedJobDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200 text-xs">
            <div className="bg-gradient-to-r from-amber-700 via-amber-800 to-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base">Blue Job File Jacket — Full Summary</h3>
                <p className="text-xs text-amber-200">File Ref No: {selectedJobDetail.fileRefNumber} ({selectedJobDetail.division || 'ABM'})</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJobDetail(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white font-bold cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 max-h-[75vh] overflow-y-auto space-y-4 text-slate-700">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="font-extrabold text-sm text-[#c28b00] flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <UserCheck className="w-4 h-4" />
                  <span>Consignee &amp; Client Details</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div><span className="font-bold text-slate-500 block">Consignee Name:</span> <span className="font-bold text-slate-900">{selectedJobDetail.consignee?.name || selectedJobDetail.consigneeName || 'N/A'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Client Name:</span> <span className="font-bold text-amber-800">{selectedJobDetail.clientName || selectedJobDetail.customerName || 'N/A'}</span></div>
                  <div><span className="font-bold text-slate-500 block">TIN Number:</span> <span className="font-mono font-bold text-slate-800">{selectedJobDetail.consignee?.tin || selectedJobDetail.consigneeTin || 'N/A'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Phone Number:</span> <span className="font-mono text-slate-800">{selectedJobDetail.consignee?.phone || selectedJobDetail.consigneePhone || 'N/A'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Address:</span> <span>{selectedJobDetail.consignee?.address || selectedJobDetail.consigneeAddress || 'N/A'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Customer Rep:</span> <span>{selectedJobDetail.consignee?.customerRep || selectedJobDetail.consigneeRep || 'N/A'}</span></div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="font-extrabold text-sm text-[#c28b00] flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <FolderCheck className="w-4 h-4" />
                  <span>File &amp; Staff Assignment</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div><span className="font-bold text-slate-500 block">File Ref No:</span> <span className="font-mono font-extrabold text-amber-800">{selectedJobDetail.fileRefNumber}</span></div>
                  <div><span className="font-bold text-slate-500 block">Division:</span> <span className="font-bold text-purple-800 bg-purple-100 px-2 py-0.5 rounded">{selectedJobDetail.division || 'ABM'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Assigned Staff:</span> <span className="font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded">{selectedJobDetail.assignedStaff || 'Imran (Operations)'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Mode of Operation:</span> <span className="font-bold text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded">{selectedJobDetail.modeOfOperation || 'Unimodal'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Mark (የዕቃ ምልክት):</span> <span className="font-mono font-bold text-slate-800">{selectedJobDetail.mark || 'CY/TO CY'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Opening Date:</span> <span className="font-semibold text-slate-800">{selectedJobDetail.openingDate || 'N/A'}</span></div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="font-extrabold text-sm text-[#c28b00] flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <Truck className="w-4 h-4" />
                  <span>Customs &amp; Logistics</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div><span className="font-bold text-slate-500 block">Operation Port:</span> <span className="font-bold text-slate-900 bg-slate-200 px-2 py-0.5 rounded">{selectedJobDetail.operationPort || 'MOJ'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Djibouti Agent:</span> <span className="font-semibold text-indigo-800">{selectedJobDetail.djAgent === 'Other' && selectedJobDetail.djAgentOther ? selectedJobDetail.djAgentOther : (selectedJobDetail.djAgent || 'Alpha')}</span></div>
                  <div><span className="font-bold text-slate-500 block">Return Date:</span> <span className="font-mono font-semibold text-slate-800">{selectedJobDetail.actualReturnDate || selectedJobDetail.predictedReturnDate || selectedJobDetail.returnDate || selectedJobDetail.tillDate || 'N/A'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Customs Dec No:</span> <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">{selectedJobDetail.declaration?.decNumber || 'Pending Dec'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Bill of Lading:</span> <span className="font-mono text-slate-800">{selectedJobDetail.blNumber || 'PENDING'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Container:</span> <span className="font-mono text-slate-800">{selectedJobDetail.containerNumber || 'PENDING'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Status:</span> <span className="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">{selectedJobDetail.status || 'In Transit'}</span></div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="font-extrabold text-sm text-[#c28b00] flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Initial Deposit Info</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div><span className="font-bold text-slate-500 block">Deposit Amount:</span> <span className="font-extrabold text-emerald-700">{Number(selectedJobDetail.initialDepositAmount || selectedJobDetail.deposits?.[0]?.amount || 0).toLocaleString()} ETB</span></div>
                  <div><span className="font-bold text-slate-500 block">Payment Type:</span> <span className="font-bold text-slate-800">{selectedJobDetail.initialDepositType || selectedJobDetail.deposits?.[0]?.type || 'Cash'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Deposit Date:</span> <span>{selectedJobDetail.initialDepositDate || selectedJobDetail.deposits?.[0]?.date || 'N/A'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Bank Account:</span> <span>{selectedJobDetail.initialDepositBank || selectedJobDetail.deposits?.[0]?.bank || 'Bank of Abyssinia (BOA)'}</span></div>
                  <div><span className="font-bold text-slate-500 block">Category:</span> <span>{selectedJobDetail.initialDepositCategory || selectedJobDetail.deposits?.[0]?.category || 'OPERATIONAL_CASH'}</span></div>
                  <div>
                    <span className="font-bold text-slate-500 block mb-1">Bank Receipt Screenshot:</span>
                    {(selectedJobDetail.initialDepositAttachment || selectedJobDetail.deposits?.[0]?.attachment) ? (
                      <a
                        href={(selectedJobDetail.initialDepositAttachment?.url || selectedJobDetail.deposits?.[0]?.attachment?.url || String(selectedJobDetail.initialDepositAttachment || ''))}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#c28b00] font-bold hover:underline inline-flex items-center gap-1"
                      >
                        <span>View Receipt Screenshot 🔍</span>
                      </a>
                    ) : (
                      <span className="text-slate-400 font-normal">No receipt attachment</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
              <Link
                href={`/erp/jobs/cockpit?id=${encodeURIComponent(selectedJobDetail.id)}`}
                className="bg-[#c28b00] hover:bg-[#a67600] text-white px-5 py-2 rounded-lg font-bold inline-flex items-center gap-1.5 shadow-xs"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Open Master Cockpit ({selectedJobDetail.fileRefNumber})</span>
              </Link>
              <button
                type="button"
                onClick={() => setSelectedJobDetail(null)}
                className="px-5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
