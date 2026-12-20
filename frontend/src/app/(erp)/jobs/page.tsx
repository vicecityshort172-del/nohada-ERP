'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, Trash2, Info, ArrowLeft, Printer, SlidersHorizontal } from 'lucide-react';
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

  const [viewMode, setViewMode] = useState<'list' | 'profile'>('list');
  const [activeProfileJob, setActiveProfileJob] = useState<JobRow | null>(null);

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

  const handlePrintA4 = (job: JobRow) => {
    const win = window.open('', '_blank');
    if (!win) return;
    const consigneeName = job.consignee?.name || job.consigneeName || 'N/A';
    const clientName = job.clientName || job.customerName || consigneeName;
    const tin = job.consignee?.tin || job.consigneeTin || 'N/A';
    const phone = job.consignee?.phone || job.consigneePhone || 'N/A';

    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Job File Summary — ${job.fileRefNumber}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #1e293b; line-height: 1.5; }
          .header { border-bottom: 3px solid #0284c7; padding-bottom: 15px; margin-bottom: 20px; display: flex; justify-content: space-between; }
          .company { font-size: 22px; font-weight: 800; color: #0284c7; text-transform: uppercase; }
          .sub { font-size: 12px; color: #64748b; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
          .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; }
          .card-title { font-weight: 800; font-size: 14px; color: #0284c7; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; margin-bottom: 10px; }
          .row { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 6px; }
          .label { font-weight: 600; color: #64748b; }
          .val { font-weight: 700; color: #0f172a; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="company">NOHADA TRADING PLC</div>
            <div class="sub">Customs Clearing, Shipping & Forwarding Agent — Addis Ababa, Ethiopia</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 18px; font-weight: 800; color: #0284c7;">${job.fileRefNumber}</div>
            <div class="sub">Division: ${job.division || 'ABM'}</div>
          </div>
        </div>

        <div class="grid">
          <div class="card">
            <div class="card-title">1. CONSIGNEE & CLIENT DETAILS</div>
            <div class="row"><span class="label">Consignee Name:</span> <span class="val">${consigneeName}</span></div>
            <div class="row"><span class="label">Client Name:</span> <span class="val">${clientName}</span></div>
            <div class="row"><span class="label">TIN Number:</span> <span class="val">${tin}</span></div>
            <div class="row"><span class="label">Phone Number:</span> <span class="val">${phone}</span></div>
          </div>
          <div class="card">
            <div class="card-title">2. FILE & STAFF ASSIGNMENT</div>
            <div class="row"><span class="label">Company File Ref No:</span> <span class="val">${job.fileRefNumber}</span></div>
            <div class="row"><span class="label">Assigned Staff:</span> <span class="val">${job.assignedStaff || 'Imran'}</span></div>
            <div class="row"><span class="label">Mode of Operation:</span> <span class="val">${job.modeOfOperation || 'Unimodal'}</span></div>
            <div class="row"><span class="label">Shipping Mark:</span> <span class="val">${job.mark || 'CY/TO CY'}</span></div>
          </div>
          <div class="card">
            <div class="card-title">3. CUSTOMS & DRY PORT LOGISTICS</div>
            <div class="row"><span class="label">Operation Port:</span> <span class="val">${job.operationPort || 'MOJ'}</span></div>
            <div class="row"><span class="label">Djibouti Agent:</span> <span class="val">${job.djAgent || '—'}</span></div>
            <div class="row"><span class="label">Customs Dec No:</span> <span class="val">${job.declaration?.decNumber || 'Pending Dec'}</span></div>
            <div class="row"><span class="label">Bill of Lading (B/L):</span> <span class="val">${job.blNumber || 'PENDING'}</span></div>
          </div>
          <div class="card">
            <div class="card-title">4. INITIAL DEPOSIT & FINANCIALS</div>
            <div class="row"><span class="label">Initial Deposit:</span> <span class="val">${Number(job.initialDepositAmount || 0).toLocaleString()} ETB</span></div>
            <div class="row"><span class="label">Payment Type:</span> <span class="val">${job.initialDepositType || 'Cash'}</span></div>
            <div class="row"><span class="label">Deposit Date:</span> <span class="val">${job.initialDepositDate || job.openingDate || 'N/A'}</span></div>
            <div class="row"><span class="label">Net Balance:</span> <span class="val">${Number(job.netBalance || 0).toLocaleString()} ETB</span></div>
          </div>
        </div>

        <script>window.onload = function() { window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  // RENDER FULL PAGE PROFILE VIEW (MATCHING WORKSHOP SAMPLE SCREENSHOT 1:1)
  if (viewMode === 'profile' && activeProfileJob) {
    const j = activeProfileJob;
    const consigneeName = j.consignee?.name || j.consigneeName || 'N/A';
    const clientName = j.clientName || j.customerName || consigneeName;
    const tin = j.consignee?.tin || j.consigneeTin || 'N/A';
    const phone = j.consignee?.phone || j.consigneePhone || 'N/A';
    const address = j.consignee?.address || j.consigneeAddress || 'N/A';
    const rep = j.consignee?.customerRep || j.consigneeRep || 'N/A';
    const assignedStaff = j.assignedStaff || 'Imran (Operations)';
    const mode = j.modeOfOperation || 'Unimodal';
    const mark = j.mark || 'CY/TO CY';
    const port = j.operationPort || 'MOJ';
    const djAgent = j.djAgent || 'DJIBODDA TRANSIT';
    const decNo = j.declaration?.decNumber || 'Pending Dec';
    const blNo = j.blNumber || 'PENDING';
    const openingDate = j.openingDate || 'N/A';

    const depositsList = j.deposits || [];
    const firstDep = depositsList.length > 0 ? depositsList[0] : null;
    const depAmt = Number(j.initialDepositAmount || firstDep?.amount || 0);
    const depType = j.initialDepositType || firstDep?.type || 'Cash';
    const depBank = j.initialDepositBank || firstDep?.bank || 'Bank of Abyssinia (BOA)';
    const depCategory = j.initialDepositCategory || firstDep?.category || 'OPERATIONAL_CASH';
    const depDate = j.initialDepositDate || firstDep?.date || openingDate;
    const depAttachment = firstDep?.attachment || j.initialDepositAttachment || null;

    const netBal = Number(j.netBalance || 0);

    return (
      <div className="space-y-6">
        {/* Top Breadcrumb Navigation Bar (Matching Sample Image 1:1) */}
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <button type="button" onClick={() => router.push('/dashboard')} className="hover:text-sky-600 transition cursor-pointer">
            Home
          </button>
          <span>/</span>
          <button type="button" onClick={() => setViewMode('list')} className="hover:text-sky-600 transition cursor-pointer">
            Job Files Registry
          </button>
          <span>/</span>
          <span className="text-slate-800 font-bold">{j.fileRefNumber}</span>
          <span>/</span>
          <span className="text-slate-400 font-normal">Profile</span>
        </div>

        {/* Header Title & Action Bar (Matching Sample Image 1:1) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{j.fileRefNumber} — {consigneeName}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-purple-100 text-purple-800 border border-purple-200">
                {j.division || 'ABM'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                {(j.status || 'IN TRANSIT').toUpperCase()}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                ACTIVE
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Division: {j.division || 'ABM'} Operations · File Opening Date: {openingDate}
            </p>
          </div>

          {/* Action Buttons Top Right (Matching Sample Image 1:1) */}
          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Directory</span>
            </button>
            <button
              type="button"
              onClick={() => handlePrintA4(j)}
              className="px-4 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print A4 File</span>
            </button>
            <button
              type="button"
              onClick={() => router.push(`/cockpit?id=${encodeURIComponent(j.id)}`)}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Master Cockpit</span>
            </button>
          </div>
        </div>

        {/* TWO-COLUMN CARDS GRID (MATCHING SAMPLE SCREENSHOT 1:1 LAYOUT) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          {/* CARD 1: CONSIGNEE & CLIENT DETAILS */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="font-extrabold text-slate-900 text-sm border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>Consignee &amp; Client Identity Details</span>
              <span className="text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-100">CLIENT INFO</span>
            </h2>
            <div className="space-y-3.5">
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Consignee Name</span>
                <span className="font-bold text-slate-900 text-right">{consigneeName}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Client Name</span>
                <span className="font-bold text-sky-800 text-right">{clientName}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">TIN Number</span>
                <span className="font-mono font-bold text-slate-800 text-right">{tin}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Phone Number</span>
                <span className="font-mono text-slate-800 text-right">{phone}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Client Address</span>
                <span className="text-slate-800 text-right">{address}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-slate-500">Customer Representative</span>
                <span className="text-slate-800 text-right">{rep}</span>
              </div>
            </div>
          </div>

          {/* CARD 2: FILE & STAFF ASSIGNMENT */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="font-extrabold text-slate-900 text-sm border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>File &amp; Staff Assignment</span>
              <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">FILE ASSIGNMENT</span>
            </h2>
            <div className="space-y-3.5">
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Company File Ref No.</span>
                <span className="font-mono font-extrabold text-sky-800 text-sm text-right">{j.fileRefNumber}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Division / Prefix</span>
                <span className="font-bold text-purple-800 bg-purple-100 px-2.5 py-0.5 rounded text-right">{j.division || 'ABM'}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Assigned Staff</span>
                <span className="font-bold text-sky-900 bg-sky-100 px-2.5 py-0.5 rounded text-right">{assignedStaff}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Mode of Operation</span>
                <span className="font-bold text-indigo-800 bg-indigo-100 px-2.5 py-0.5 rounded text-right">{mode}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Mark (የዕቃ ምልክት)</span>
                <span className="font-mono font-bold text-slate-800 text-right">{mark}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-slate-500">File Opening Date</span>
                <span className="font-semibold text-slate-800 text-right">{openingDate}</span>
              </div>
            </div>
          </div>

          {/* CARD 3: CUSTOMS & DRY PORT OPERATIONS */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="font-extrabold text-slate-900 text-sm border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>Customs &amp; Dry Port Operations</span>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">LOGISTICS</span>
            </h2>
            <div className="space-y-3.5">
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Operation Port</span>
                <span className="font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded text-right">{port}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Djibouti Agent</span>
                <span className="font-semibold text-slate-800 text-right">{djAgent}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Customs Dec No.</span>
                <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded text-right">{decNo}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Bill of Lading (B/L)</span>
                <span className="font-mono text-slate-800 text-right">{blNo}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Primary Container</span>
                <span className="font-mono text-slate-800 text-right">{j.containerNumber || 'PENDING'}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-slate-500">Clearance Status</span>
                <span className="font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded text-right">{j.status || 'In Transit'}</span>
              </div>
            </div>
          </div>

          {/* CARD 4: INITIAL DEPOSIT & FINANCIAL SUMMARY */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="font-extrabold text-slate-900 text-sm border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>Initial Deposit &amp; Financial Summary</span>
              <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-100">FINANCIALS</span>
            </h2>
            <div className="space-y-3.5">
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Initial Deposit Amount</span>
                <span className="font-extrabold text-emerald-700 text-sm text-right">{depAmt > 0 ? formatEtb(depAmt) : 'No Deposit Registered'}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Payment Type</span>
                <span className="font-bold text-slate-800 text-right">{depType}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Deposit Date</span>
                <span className="text-slate-800 text-right">{depDate || 'N/A'}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Bank Account</span>
                <span className="text-slate-800 font-semibold text-right">{depBank}</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="font-bold text-slate-500">Net Running Balance</span>
                <span className={`font-extrabold text-right ${netBal < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{formatEtb(netBal)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-500">Bank Receipt Screenshot</span>
                <div>
                  {depAttachment ? (
                    <a
                      href={depAttachment.url || String(depAttachment)}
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
        </div>
      </div>
    );
  }

  // DEFAULT REGISTRY TABLE VIEW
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
                            onClick={() => {
                              setActiveProfileJob(j);
                              setViewMode('profile');
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-50 border border-sky-200 text-sky-700 font-bold hover:bg-sky-100 cursor-pointer"
                            title="Full Profile"
                          >
                            <Info className="w-3.5 h-3.5" />
                            <span>Profile</span>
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
    </div>
  );
}
