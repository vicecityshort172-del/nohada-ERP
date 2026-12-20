'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Search, PlusCircle, FileText, X, CheckCircle2, ArrowRightLeft } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';
import Pagination from '../../../../components/ui/Pagination';

const PAGE_SIZE = 10;

export default function ReceptionFilesPage() {
  const { showToast } = useToast();
  const [entries, setEntries] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [activeEntry, setActiveEntry] = useState(null);
  const [linkRef, setLinkRef] = useState('');

  const loadData = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      const [recData, jobData] = await Promise.all([
        api.get(`/api/reception?${qs.toString()}`),
        api.get('/api/jobs').catch(() => [])
      ]);
      if (Array.isArray(recData)) setEntries(recData);
      if (Array.isArray(jobData)) setJobs(jobData);
    } catch {}
  }, [search, statusFilter]);

  useEffect(() => {
    loadData();
    setPage(1);
  }, [loadData]);

  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const paged = entries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleStatusChange = async (entry, status) => {
    try {
      const safeId = encodeURIComponent(entry.id.replace(/\//g, '-'));
      await api.put(`/api/reception/${safeId}/status`, { status });
      showToast(`Status updated to ${status}`, 'success');
      await loadData();
      if (activeEntry?.id === entry.id) setActiveEntry({ ...activeEntry, status });
    } catch (err) {
      showToast(err.message || 'Failed to update status', 'error');
    }
  };

  const handleDocUpload = async (entry, docCode, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const safeId = encodeURIComponent(entry.id.replace(/\//g, '-'));
        const res = await api.put(`/api/reception/${safeId}/document`, {
          docCode,
          fileName: file.name,
          fileUrl: ev.target.result,
          status: 'UPLOADED'
        });
        showToast('Document uploaded', 'success');
        await loadData();
        if (res?.entry) setActiveEntry(res.entry);
      } catch (err) {
        showToast(err.message || 'Upload failed', 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConvert = async (entry) => {
    try {
      const res = await api.post(`/api/reception/${encodeURIComponent(entry.id)}/convert-to-job`, {});
      showToast(res.message || 'Converted to Job File', 'success');
      await loadData();
      setActiveEntry(null);
    } catch (err) {
      showToast(err.message || 'Conversion failed', 'error');
    }
  };

  const handleLink = async (entry) => {
    if (!linkRef.trim()) return showToast('Select or enter a Job File Ref No.', 'error');
    try {
      const safeId = encodeURIComponent(entry.id.replace(/\//g, '-'));
      const res = await api.put(`/api/reception/${safeId}/link-job`, { jobFileRef: linkRef.trim() });
      showToast(res.message || 'Linked to Job File', 'success');
      setLinkRef('');
      await loadData();
      setActiveEntry(null);
    } catch (err) {
      showToast(err.message || 'Link failed', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Reception Entry Files</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Verify 10-point documents and convert or link entries to Blue Job Files.</p>
        </div>
        <Link href="/erp/reception/new" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs font-bold shadow-xs shrink-0">
          <PlusCircle className="w-4 h-4" />
          <span>New Entry</span>
        </Link>
      </div>

      {/* Unified Search & Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ref, client name, company, phone..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#c28b00] outline-none text-xs font-medium"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none focus:border-[#c28b00] sm:w-44"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Booking Ref</th>
                <th className="px-4 py-3">Client / Company</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">B/L</th>
                <th className="px-4 py-3">Checklist</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">
                    <div>{e.bookingRef || e.id}</div>
                    {e.convertedFileRef && (
                      <div className="text-[10px] text-emerald-700 font-semibold">→ {e.convertedFileRef}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-800">{e.fullName}</div>
                    {e.companyName && <div className="text-[11px] text-slate-500">{e.companyName}</div>}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600">{e.phone}</td>
                  <td className="px-4 py-3 font-mono text-slate-600">{e.blNumber || '—'}</td>
                  <td className="px-4 py-3">
                    <span className="font-bold text-slate-800">{e.uploadedDocCount ?? 0}/{e.totalDocCount ?? 10}</span>
                    <span className="text-[10px] text-slate-400 ml-1">({e.completionPercent ?? 0}%)</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      (e.status || '').toUpperCase() === 'APPROVED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : (e.status || '').toUpperCase() === 'REJECTED'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}>{e.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => { setActiveEntry(e); setLinkRef(e.convertedFileRef || ''); }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1e3a5f] hover:bg-[#0f2c59] text-white text-[11px] font-bold"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Docs / Manage</span>
                    </button>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">No entries match your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={totalPages} totalItems={entries.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </div>

      {/* 10-Point Document Modal */}
      {activeEntry && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setActiveEntry(null)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">{activeEntry.bookingRef || activeEntry.id} — {activeEntry.fullName}</h2>
                <p className="text-xs text-slate-500">{activeEntry.companyName || 'Walk-in Client'} • {activeEntry.phone}</p>
              </div>
              <button type="button" onClick={() => setActiveEntry(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {['Pending', 'Approved', 'Rejected'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStatusChange(activeEntry, st)}
                    className={`px-3 py-1.5 rounded-lg border font-bold ${
                      activeEntry.status === st ? 'bg-[#c28b00] text-white border-[#c28b00]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Mark {st}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(activeEntry.documents || []).map((doc) => {
                  const uploaded = (doc.status || '').toUpperCase() === 'UPLOADED' || doc.fileName;
                  return (
                    <div key={doc.code} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${uploaded ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 truncate flex items-center gap-1.5">
                          {uploaded && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                          <span className="truncate">{doc.name}</span>
                        </div>
                        {doc.fileName && <div className="text-[10px] font-mono text-slate-500 truncate mt-0.5">{doc.fileName}</div>}
                      </div>
                      <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-[#c28b00] text-[11px] font-bold text-slate-700 shrink-0">
                        {uploaded ? 'Replace' : 'Upload'}
                        <input type="file" className="hidden" onChange={(e) => handleDocUpload(activeEntry, doc.code, e.target.files?.[0])} />
                      </label>
                    </div>
                  );
                })}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <ArrowRightLeft className="w-4 h-4 text-[#c28b00]" />
                  <span>Convert or Link to Job File</span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    list="job-ref-options"
                    value={linkRef}
                    onChange={(e) => setLinkRef(e.target.value)}
                    placeholder="Select or type File Ref No. (e.g. ABM00240/26)"
                    className="flex-1 h-9 px-3 rounded-lg border border-slate-300 bg-white outline-none focus:border-[#c28b00] font-mono"
                  />
                  <datalist id="job-ref-options">
                    {jobs.map((j) => <option key={j.id} value={j.fileRefNumber} />)}
                  </datalist>
                  <button type="button" onClick={() => handleLink(activeEntry)} className="h-9 px-4 rounded-lg bg-[#1e3a5f] text-white font-bold">
                    Link to File
                  </button>
                  <button type="button" onClick={() => handleConvert(activeEntry)} className="h-9 px-4 rounded-lg bg-[#c28b00] text-white font-bold">
                    Convert New Job
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
