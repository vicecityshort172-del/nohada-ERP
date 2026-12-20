'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Inbox, Clock, CheckCircle2, FileText, PlusCircle, ArrowRight } from 'lucide-react';
import { api } from '../../../lib/api';

export default function ReceptionOverviewPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/reception')
      .then((data) => { if (Array.isArray(data)) setEntries(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const total = entries.length;
  const pending = entries.filter((e) => (e.status || '').toUpperCase() === 'PENDING').length;
  const approved = entries.filter((e) => (e.status || '').toUpperCase() === 'APPROVED').length;
  const avgDocs = total ? Math.round(entries.reduce((s, e) => s + Number(e.completionPercent || 0), 0) / total) : 0;

  const cards = [
    { label: 'Total Entries', value: total, badge: 'All Time', cls: 'bg-sky-50 text-sky-700 border-sky-200', Icon: Inbox },
    { label: 'Pending Review', value: pending, badge: 'Awaiting', cls: 'bg-amber-50 text-amber-800 border-amber-200', Icon: Clock },
    { label: 'Approved / Ready', value: approved, badge: 'Verified', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
    { label: 'Avg Checklist Completion', value: `${avgDocs}%`, badge: '10-Point', cls: 'bg-slate-100 text-slate-700 border-slate-200', Icon: FileText }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Reception Desk Overview</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Client onboarding, online bookings &amp; 10-point eCMS document verification</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/erp/reception/files" className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700">
            View Entry Files
          </Link>
          <Link href="/erp/reception/new" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs font-bold shadow-xs">
            <PlusCircle className="w-4 h-4" />
            <span>New Entry</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.Icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between">
                <span className="text-xs font-semibold text-slate-500">{c.label}</span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-[#c28b00]">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-extrabold text-slate-900">{loading ? '—' : c.value}</span>
                <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${c.cls}`}>{c.badge}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Recent Reception Entries</h2>
          <Link href="/erp/reception/files" className="text-xs font-bold text-[#c28b00] inline-flex items-center gap-1 hover:underline">
            <span>Manage All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Ref No.</th>
                <th className="px-4 py-3">Client / Company</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Docs</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.slice(0, 6).map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">{e.bookingRef || e.id}</td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-800">{e.fullName}</div>
                    {e.companyName && <div className="text-[11px] text-slate-500">{e.companyName}</div>}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600">{e.phone}</td>
                  <td className="px-4 py-3 font-bold text-slate-700">{e.uploadedDocCount ?? 0} / {e.totalDocCount ?? 10}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      (e.status || '').toUpperCase() === 'APPROVED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : (e.status || '').toUpperCase() === 'REJECTED'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}>{e.status}</span>
                  </td>
                </tr>
              ))}
              {!loading && entries.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-400">No reception entries yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
