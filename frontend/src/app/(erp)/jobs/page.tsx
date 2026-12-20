'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, Trash2, Info, FolderCheck, Truck, ShieldCheck, UserCheck, X } from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';

interface JobRow {
  id: string;
  fileRefNumber: string;
  division?: string;
  consignee?: { name?: string; tin?: string; phone?: string; address?: string; customerRep?: string };
  consigneeName?: string;
  clientName?: string;
  customerName?: string;
  consigneeTin?: string;
  consigneePhone?: string;
  consigneeAddress?: string;
  consigneeRep?: string;
  blNumber?: string;
  djAgent?: string;
  operationPort?: string;
  containerNumber?: string;
  assignedStaff?: string;
  modeOfOperation?: string;
  mark?: string;
  declaration?: { decNumber?: string; decDate?: string };
  openingDate?: string;
  initialDepositAmount?: number;
  initialDepositType?: string;
  initialDepositBank?: string;
  initialDepositCategory?: string;
  initialDepositDate?: string;
  initialDepositAttachment?: { name?: string; url?: string } | null;
  deposits?: Array<{ amount?: number; type?: string; bank?: string; category?: string; date?: string; attachment?: { name?: string; url?: string } | null }>;
  status?: string;
  cpoStatus?: string;
  netBalance?: number;
}

export default function JobsRegistryPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [tab, setTab] = useState<'all' | 'active' | 'cleared' | 'finalised'>('all');
  const [search, setSearch] = useState('');
  const [portFilter, setPortFilter] = useState('ALL');
  const [divFilter, setDivFilter] = useState('ALL');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [staffFilter, setStaffFilter] = useState('ALL');

  const [selectedJobDetail, setSelectedJobDetail] = useState<JobRow | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const load = () => {
    apiFetch<JobRow[]>('/api/jobs')
      .then((data) => setJobs(Array.isArray(data) ? data : []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return jobs.filter((j) => {
      const st = (j.status || '').toLowerCase();
      if (tab === 'active' && st === 'cleared') return false;
      if (tab === 'cleared' && st !== 'cleared') return false;
      if (tab === 'finalised' && st !== 'cleared') return false;

      const q = search.toLowerCase().trim();
      const matchQ =
        !q ||
        (j.fileRefNumber || '').toLowerCase().includes(q) ||
        (j.consignee?.name || j.consigneeName || '').toLowerCase().includes(q) ||
        (j.clientName || j.customerName || '').toLowerCase().includes(q) ||
        (j.consignee?.tin || j.consigneeTin || '').toLowerCase().includes(q) ||
        (j.consignee?.phone || j.consigneePhone || '').toLowerCase().includes(q) ||
        (j.assignedStaff || '').toLowerCase().includes(q) ||
        (j.declaration?.decNumber || '').toLowerCase().includes(q) ||
        (j.blNumber || '').toLowerCase().includes(q) ||
        (j.containerNumber || '').toLowerCase().includes(q);

      const matchPort = portFilter === 'ALL' || (j.operationPort || '') === portFilter;
      const div = (j.division || (j.fileRefNumber?.toUpperCase().startsWith('HALAL') ? 'HALAL' : 'ABM')).toUpperCase();
      const matchDiv = divFilter === 'ALL' || div === divFilter;
      const matchMode = modeFilter === 'ALL' || (j.modeOfOperation || 'Unimodal').toLowerCase() === modeFilter.toLowerCase();
      const matchStaff = staffFilter === 'ALL' || (j.assignedStaff || '').toLowerCase().includes(staffFilter.toLowerCase());

      return matchQ && matchPort && matchDiv && matchMode && matchStaff;
    });
  }, [jobs, tab, search, portFilter, divFilter, modeFilter, staffFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleDelete = async (id: string, ref: string) => {
    if (!confirm(`Delete job file ${ref}?`)) return;
    try {
      await apiFetch(`/api/jobs/${encodeURIComponent(id)}`, { method: 'DELETE' });
      showToast(`Deleted ${ref}`, 'success');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Job Files Registry</h1>
          <p className="text-xs text-slate-500 mt-0.5">Master registry of all ABM &amp; HALAL clearing files linked by File Ref No.</p>
        </div>
        <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs gap-1">
          {(['all', 'active', 'cleared', 'finalised'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setPage(1);
              }}
              className={`px-3 py-1 rounded-md font-bold capitalize cursor-pointer ${
                tab === t ? 'bg-[#0284c7] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search File Ref, Consignee, Client, TIN, Phone, Staff or Dec #..."
        filters={[
          {
            value: portFilter,
            onChange: (v) => {
              setPortFilter(v);
              setPage(1);
            },
            options: [
              { label: 'All Dry Ports', value: 'ALL' },
              { label: 'Mojo (MOJ)', value: 'MOJ' },
              { label: 'Adama (NAZ)', value: 'NAZ' },
              { label: 'Kality (KAL)', value: 'KAL' },
              { label: 'Dewele (DDL)', value: 'DDL' }
            ]
          },
          {
            value: modeFilter,
            onChange: (v) => {
              setModeFilter(v);
              setPage(1);
            },
            options: [
              { label: 'All Modes', value: 'ALL' },
              { label: 'Unimodal', value: 'Unimodal' },
              { label: 'Multimodal', value: 'Multimodal' },
              { label: 'Intermodal', value: 'Intermodal' }
            ]
          },
          {
            value: staffFilter,
            onChange: (v) => {
              setStaffFilter(v);
              setPage(1);
            },
            options: [
              { label: 'All Staff', value: 'ALL' },
              { label: 'Imran', value: 'Imran' },
              { label: 'Sofia', value: 'Sofia' },
              { label: 'Tofik', value: 'Tofik' },
              { label: 'Abera', value: 'Abera' },
              { label: 'Kibrom', value: 'Kibrom' }
            ]
          },
          {
            value: divFilter,
            onChange: (v) => {
              setDivFilter(v);
              setPage(1);
            },
            options: [
              { label: 'All Divisions', value: 'ALL' },
              { label: 'ABM', value: 'ABM' },
              { label: 'HALAL', value: 'HALAL' }
            ]
          }
        ]}
        addLabel="Open New Job File"
        onAdd={() => router.push('/jobs/new')}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-3">File Ref &amp; Div</th>
                <th className="py-3 px-3">Consignee &amp; Client</th>
                <th className="py-3 px-3">Assigned Staff</th>
                <th className="py-3 px-3">Mode &amp; Mark</th>
                <th className="py-3 px-3">TIN &amp; Phone</th>
                <th className="py-3 px-3">Port &amp; DJ Agent</th>
                <th className="py-3 px-3">Customs Dec # / BL</th>
                <th className="py-3 px-3">Initial Deposit</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Net Balance</th>
                <th className="py-3 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400">
                    No matching job files found.
                  </td>
                </tr>
              ) : (
                pageItems.map((j) => {
                  const consigneeName = j.consignee?.name || j.consigneeName || 'N/A';
                  const clientName = j.clientName || j.customerName || consigneeName;
                  const tin = j.consignee?.tin || j.consigneeTin || '—';
                  const phone = j.consignee?.phone || j.consigneePhone || '';
                  const mode = j.modeOfOperation || 'Unimodal';
                  const decNo = j.declaration?.decNumber || 'Pending Dec';

                  const depositsList = j.deposits || [];
                  const firstDep = depositsList.length > 0 ? depositsList[0] : null;
                  const depAmt = Number(j.initialDepositAmount || firstDep?.amount || 0);
                  const depType = j.initialDepositType || firstDep?.type || 'Cash';

                  return (
                    <tr key={j.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-extrabold text-[#0284c7]">{j.fileRefNumber}</div>
                        <div className="text-[10px] text-slate-400">{j.division || 'ABM'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{consigneeName}</div>
                        <div className="text-[11px] text-sky-700 font-semibold">{clientName}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-700 bg-sky-50 text-sky-900 px-2 py-0.5 rounded text-[11px]">
                          {j.assignedStaff || 'Imran (Operations)'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[10px]">
                          {mode}
                        </span>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">{j.mark || 'CY/TO CY'}</div>
                      </td>
                      <td className="py-3 px-3 font-mono">
                        <div>{tin}</div>
                        <div className="text-[10px] text-slate-400 font-sans">{phone}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800">{j.operationPort || 'MOJ'}</div>
                        <div className="text-[10px] text-slate-400">{j.djAgent || '—'}</div>
                      </td>
                      <td className="py-3 px-3 font-mono">
                        <div className="font-bold text-slate-800">{decNo}</div>
                        <div className="text-[10px] text-slate-400">BL: {j.blNumber || 'PENDING'}</div>
                      </td>
                      <td className="py-3 px-3">
                        {depAmt > 0 ? (
                          <div>
                            <div className="font-bold text-emerald-700">{formatEtb(depAmt)}</div>
                            <div className="text-[10px] text-slate-400">{depType}</div>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">— No Deposit —</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px]">
                          {j.status || 'In Transit'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-bold tabular-nums">{formatEtb(j.netBalance)}</td>
                      <td className="py-3 px-3 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedJobDetail(j)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-50 border border-sky-200 text-sky-700 font-bold hover:bg-sky-100 cursor-pointer"
                            title="Full Details"
                          >
                            <Info className="w-3.5 h-3.5" />
                            <span>Info</span>
                          </button>
                          <Link
                            href={`/cockpit?id=${encodeURIComponent(j.id)}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#fef9ec] border border-amber-200 text-[#c68a00] font-bold"
                            title="Master Cockpit"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Cockpit</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(j.id, j.fileRefNumber)}
                            className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      {/* FULL JOB FILE DETAIL MODAL / DRAWER */}
      {selectedJobDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200 text-xs">
            <div className="bg-gradient-to-r from-sky-700 via-sky-800 to-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base">Blue Job File Jacket — Master Summary</h3>
                <p className="text-xs text-sky-200">File Ref No: {selectedJobDetail.fileRefNumber} ({selectedJobDetail.division || 'ABM'})</p>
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
              {/* Card 1: Consignee & Client */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="font-extrabold text-sm text-[#0284c7] flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <UserCheck className="w-4 h-4" />
                  <span>Consignee &amp; Client Details</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div><span class="font-bold text-slate-500 block">Consignee Name:</span> <span className="font-bold text-slate-900">{selectedJobDetail.consignee?.name || selectedJobDetail.consigneeName || 'N/A'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Client Name:</span> <span className="font-bold text-sky-800">{selectedJobDetail.clientName || selectedJobDetail.customerName || 'N/A'}</span></div>
                  <div><span class="font-bold text-slate-500 block">TIN Number:</span> <span className="font-mono font-bold text-slate-800">{selectedJobDetail.consignee?.tin || selectedJobDetail.consigneeTin || 'N/A'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Phone Number:</span> <span className="font-mono text-slate-800">{selectedJobDetail.consignee?.phone || selectedJobDetail.consigneePhone || 'N/A'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Client Address:</span> <span>{selectedJobDetail.consignee?.address || selectedJobDetail.consigneeAddress || 'N/A'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Customer Rep:</span> <span>{selectedJobDetail.consignee?.customerRep || selectedJobDetail.consigneeRep || 'N/A'}</span></div>
                </div>
              </div>

              {/* Card 2: File & Assignment */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="font-extrabold text-sm text-[#0284c7] flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <FolderCheck className="w-4 h-4" />
                  <span>File &amp; Staff Assignment</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div><span class="font-bold text-slate-500 block">File Ref No:</span> <span className="font-mono font-extrabold text-sky-800">{selectedJobDetail.fileRefNumber}</span></div>
                  <div><span class="font-bold text-slate-500 block">Division:</span> <span className="font-bold text-purple-800 bg-purple-100 px-2 py-0.5 rounded">{selectedJobDetail.division || 'ABM'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Assigned Staff:</span> <span className="font-bold text-sky-900 bg-sky-100 px-2 py-0.5 rounded">{selectedJobDetail.assignedStaff || 'Imran (Operations)'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Mode of Operation:</span> <span className="font-bold text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded">{selectedJobDetail.modeOfOperation || 'Unimodal'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Mark (የዕቃ ምልክት):</span> <span className="font-mono font-bold text-slate-800">{selectedJobDetail.mark || 'CY/TO CY'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Opening Date:</span> <span className="font-semibold text-slate-800">{selectedJobDetail.openingDate || 'N/A'}</span></div>
                </div>
              </div>

              {/* Card 3: Customs & Logistics */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="font-extrabold text-sm text-[#0284c7] flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <Truck className="w-4 h-4" />
                  <span>Customs &amp; Logistics</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div><span class="font-bold text-slate-500 block">Operation Port:</span> <span className="font-bold text-slate-900 bg-slate-200 px-2 py-0.5 rounded">{selectedJobDetail.operationPort || 'MOJ'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Djibouti Agent:</span> <span className="font-semibold text-slate-800">{selectedJobDetail.djAgent || '—'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Customs Dec No:</span> <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">{selectedJobDetail.declaration?.decNumber || 'Pending Dec'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Bill of Lading:</span> <span className="font-mono text-slate-800">{selectedJobDetail.blNumber || 'PENDING'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Primary Container:</span> <span className="font-mono text-slate-800">{selectedJobDetail.containerNumber || 'PENDING'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Status:</span> <span className="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">{selectedJobDetail.status || 'In Transit'}</span></div>
                </div>
              </div>

              {/* Card 4: Initial Deposit */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="font-extrabold text-sm text-[#0284c7] flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Initial Deposit Info</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div><span class="font-bold text-slate-500 block">Amount:</span> <span className="font-extrabold text-emerald-700">{formatEtb(selectedJobDetail.initialDepositAmount || selectedJobDetail.deposits?.[0]?.amount)}</span></div>
                  <div><span class="font-bold text-slate-500 block">Payment Type:</span> <span className="font-bold text-slate-800">{selectedJobDetail.initialDepositType || selectedJobDetail.deposits?.[0]?.type || 'Cash'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Deposit Date:</span> <span>{selectedJobDetail.initialDepositDate || selectedJobDetail.deposits?.[0]?.date || 'N/A'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Bank Account:</span> <span>{selectedJobDetail.initialDepositBank || selectedJobDetail.deposits?.[0]?.bank || 'Bank of Abyssinia (BOA)'}</span></div>
                  <div><span class="font-bold text-slate-500 block">Category:</span> <span>{selectedJobDetail.initialDepositCategory || selectedJobDetail.deposits?.[0]?.category || 'OPERATIONAL_CASH'}</span></div>
                  <div>
                    <span class="font-bold text-slate-500 block mb-1">Bank Receipt Screenshot:</span>
                    {(selectedJobDetail.initialDepositAttachment || selectedJobDetail.deposits?.[0]?.attachment) ? (
                      <a
                        href={(selectedJobDetail.initialDepositAttachment?.url || selectedJobDetail.deposits?.[0]?.attachment?.url || String(selectedJobDetail.initialDepositAttachment || ''))}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sky-700 font-bold hover:underline inline-flex items-center gap-1"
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
              <button
                type="button"
                onClick={() => router.push(`/cockpit?id=${encodeURIComponent(selectedJobDetail.id)}`)}
                className="bg-[#0284c7] hover:bg-[#0369a1] text-white px-5 py-2 rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Eye className="w-4 h-4" />
                <span>Open Master Cockpit ({selectedJobDetail.fileRefNumber})</span>
              </button>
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
