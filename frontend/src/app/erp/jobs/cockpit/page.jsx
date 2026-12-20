'use client';

import { Suspense, useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { SlidersHorizontal, CheckCircle2, FileText, Container, Plus, Wallet, ArrowRight } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

const STAGES = [
  { step: 1, label: 'Doc Received' },
  { step: 2, label: 'At Djibouti' },
  { step: 3, label: 'In Transit' },
  { step: 4, label: 'Customs Check' },
  { step: 5, label: 'Tax Paid' },
  { step: 6, label: 'Cleared' },
  { step: 7, label: 'Delivered' }
];

function CockpitInner() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get('id') || '';
  const { showToast } = useToast();

  const [jobs, setJobs] = useState([]);
  const [selectedId, setSelectedId] = useState(initialId);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(false);
  const [newCtr, setNewCtr] = useState({ containerNumber: '', containerType: "1*40' HQ", sealNumber: '', freeDays: 14 });
  const [addingCtr, setAddingCtr] = useState(false);

  const loadJobs = useCallback(async () => {
    try {
      const list = await api.get('/api/jobs');
      if (Array.isArray(list)) {
        setJobs(list);
        if (!selectedId && list.length > 0) {
          setSelectedId(list[0].id);
        }
      }
    } catch {}
  }, [selectedId]);

  const loadJobDetail = useCallback(async (id) => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await api.get(`/api/jobs/${encodeURIComponent(id)}`);
      setJob(data);
    } catch (err) {
      showToast(err.message || 'Failed to load job cockpit', 'error');
      setJob(null);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    if (selectedId) loadJobDetail(selectedId);
  }, [selectedId, loadJobDetail]);

  const handleStageUpdate = async (step) => {
    if (!job) return;
    try {
      await api.put(`/api/jobs/${encodeURIComponent(job.id)}/stage`, { stage: step });
      showToast(`Stage updated to ${STAGES.find((s) => s.step === step)?.label || step}`, 'success');
      loadJobDetail(job.id);
    } catch (err) {
      showToast(err.message || 'Stage update failed', 'error');
    }
  };

  const handleToggleDoc = async (doc) => {
    if (!job) return;
    const nextStatus = doc.status === 'verified' ? 'missing' : 'verified';
    try {
      await api.put(`/api/jobs/${encodeURIComponent(job.id)}/document`, { docCode: doc.code, status: nextStatus });
      showToast(`Document ${doc.code} marked ${nextStatus}`, 'success');
      loadJobDetail(job.id);
    } catch (err) {
      showToast(err.message || 'Document update failed', 'error');
    }
  };

  const handleAddContainer = async (e) => {
    e.preventDefault();
    if (!job || !newCtr.containerNumber.trim()) return;
    setAddingCtr(true);
    try {
      await api.post(`/api/jobs/${encodeURIComponent(job.id)}/containers`, {
        ...newCtr,
        containerNumber: newCtr.containerNumber.trim(),
        freeDays: Number(newCtr.freeDays) || 14
      });
      showToast('Container added to job file', 'success');
      setNewCtr({ containerNumber: '', containerType: "1*40' HQ", sealNumber: '', freeDays: 14 });
      loadJobDetail(job.id);
    } catch (err) {
      showToast(err.message || 'Failed to add container', 'error');
    } finally {
      setAddingCtr(false);
    }
  };

  const fin = job?.financialSummary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <SlidersHorizontal className="w-6 h-6 text-[#c28b00]" />
            <span>Master File Cockpit</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Unified operational control center indexed by File Ref No.</p>
        </div>
        {job && (
          <Link
            href={`/erp/finance/desk?id=${encodeURIComponent(job.id)}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F2C59] hover:bg-[#1e3a5f] text-white text-xs font-bold shadow-xs shrink-0"
          >
            <Wallet className="w-4 h-4 text-[#e5a93c]" />
            <span>Open Finance Desk</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex-1 max-w-md">
          <label className="block font-bold text-slate-600 mb-1">Active File Ref No.</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-300 font-mono font-bold text-slate-800 outline-none focus:border-[#c28b00]"
          >
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.fileRefNumber} — {j.consignee?.name || j.customerName || 'Client'}
              </option>
            ))}
          </select>
        </div>
        {job && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1.5 rounded-lg bg-slate-100 font-mono font-bold text-slate-700">B/L: {job.blNumber || 'PENDING'}</span>
            <span className="px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 font-bold text-indigo-800">
              Agent: {job.djAgent === 'Other' && job.djAgentOther ? job.djAgentOther : (job.djAgent || 'Alpha')}
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 font-bold text-amber-800">{job.operationPort || 'MOJ'}</span>
            {(job.returnDate || job.tillDate) && (
              <span className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 font-mono font-bold text-emerald-800">
                Return: {job.actualReturnDate || job.predictedReturnDate || job.returnDate || job.tillDate}
              </span>
            )}
            <span className="px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 font-bold text-sky-700">{job.status}</span>
          </div>
        )}
      </div>

      {loading && <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">Loading job cockpit...</div>}

      {job && !loading && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500">Operational Cash In</div>
              <div className="text-xl font-extrabold font-mono text-emerald-700 mt-1">{Number(fin.totalOperatingCash || 0).toLocaleString()} ETB</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500">Disbursed Expenses</div>
              <div className="text-xl font-extrabold font-mono text-slate-900 mt-1">{Number(fin.totalExpenses || 0).toLocaleString()} ETB</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500">Held CPO Guarantee</div>
              <div className="text-xl font-extrabold font-mono text-[#c28b00] mt-1">{Number(fin.totalGuaranteeCpo || 0).toLocaleString()} ETB</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500">Net Balance</div>
              <div className={`text-xl font-extrabold font-mono mt-1 ${Number(fin.netBalance) < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                {Number(fin.netBalance || 0).toLocaleString()} ETB
              </div>
            </div>
          </div>

          {/* 7-Stage Pipeline */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-extrabold text-slate-900">Clearance Progress Stage (1 – 7)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {STAGES.map((s) => {
                const active = Number(job.statusStep || 1) >= s.step;
                const current = Number(job.statusStep || 1) === s.step;
                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => handleStageUpdate(s.step)}
                    className={`p-2.5 rounded-xl border text-center text-[11px] font-bold transition ${
                      current
                        ? 'bg-[#c28b00] text-white border-[#c28b00] shadow-xs'
                        : active
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-[10px] opacity-75">Step {s.step}</div>
                    <div className="truncate mt-0.5">{s.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Containers */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
                <Container className="w-4 h-4 text-[#c28b00]" />
                <span>Containers &amp; Return Date ({(job.containers || []).length})</span>
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {(job.containers || []).map((c) => (
                  <div key={c.id || c.containerNumber} className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white">
                    <div>
                      <div className="font-mono font-bold text-slate-900">{c.containerNumber}</div>
                      <div className="text-[10px] text-slate-500">{c.containerType} • Seal: {c.sealNumber || '—'} • Free: {c.freeDays}d</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      c.emptyReturned ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}>
                      {c.emptyReturned ? 'Returned' : 'Active'}
                    </span>
                  </div>
                ))}
                {(job.containers || []).length === 0 && (
                  <div className="px-3.5 py-4 text-center text-slate-400">No containers registered.</div>
                )}
              </div>

              <form onSubmit={handleAddContainer} className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                <input
                  required
                  value={newCtr.containerNumber}
                  onChange={(e) => setNewCtr({ ...newCtr, containerNumber: e.target.value })}
                  placeholder="Container No."
                  className="col-span-2 h-9 px-3 rounded-lg border border-slate-300 font-mono outline-none focus:border-[#c28b00]"
                />
                <input
                  value={newCtr.containerType}
                  onChange={(e) => setNewCtr({ ...newCtr, containerType: e.target.value })}
                  placeholder="Type"
                  className="h-9 px-2.5 rounded-lg border border-slate-300 outline-none"
                />
                <button
                  type="submit"
                  disabled={addingCtr}
                  className="h-9 px-3 rounded-lg bg-[#c28b00] hover:bg-[#a67600] text-white font-bold inline-flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
            </div>

            {/* Documents Checklist */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
                <FileText className="w-4 h-4 text-[#c28b00]" />
                <span>Documents Checklist</span>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {(job.documents || []).map((doc) => {
                  const verified = doc.status === 'verified';
                  return (
                    <button
                      key={doc.code}
                      type="button"
                      onClick={() => handleToggleDoc(doc)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition ${
                        verified ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200 hover:border-[#c28b00]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 truncate flex items-center gap-1.5">
                          <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${verified ? 'text-emerald-600' : 'text-slate-300'}`} />
                          <span className="font-mono text-[10px] text-slate-500">{doc.code}</span>
                          <span className="truncate">{doc.name}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 truncate">{doc.ref || '—'}</div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                        verified ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>{doc.status}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function FileCockpitPage() {
  return (
    <Suspense fallback={<div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">Loading File Cockpit...</div>}>
      <CockpitInner />
    </Suspense>
  );
}
