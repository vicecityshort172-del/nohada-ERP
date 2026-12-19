'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Folder,
  CheckCircle2,
  Ship,
  ShieldCheck,
  Inbox,
  Truck,
  Wallet,
  Users,
  FolderPlus,
  AlertTriangle
} from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';
import { KpiCard } from '@/components/ui/KpiCard';

interface StatsData {
  activeJobFiles?: number;
  clearedCount?: number;
  containersInTransit?: number;
  totalCpoGuarantees?: number;
  cpoHeldCount?: number;
  receptionBookingsCount?: number;
  trucksInTransit?: number;
  pettyCashBalance?: number;
  registeredClientsCount?: number;
}

interface JobItem {
  id: string;
  fileRefNumber: string;
  consignee?: { name?: string };
  blNumber?: string;
  operationPort?: string;
  containerNumber?: string;
  status?: string;
}

interface AlertItem {
  jobId: string;
  fileRef: string;
  consignee: string;
  container?: string;
  message: string;
  status: string;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<StatsData>({});
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  useEffect(() => {
    apiFetch<StatsData>('/api/stats').then(setStats).catch(() => {});
    apiFetch<JobItem[]>('/api/jobs').then((list) => setJobs(Array.isArray(list) ? list.slice(0, 6) : [])).catch(() => {});
    apiFetch<AlertItem[]>('/api/alerts').then((list) => setAlerts(Array.isArray(list) ? list.slice(0, 3) : [])).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Operations &amp; Settlement Overview</h1>
          <p className="text-xs text-slate-500 mt-1">
            Nohada Trading PLC • Customs Clearing, Inland Freight &amp; Multi-Bank Settlement System
          </p>
        </div>
        <Link
          href="/jobs/new"
          className="inline-flex items-center gap-1.5 bg-[#c68a00] hover:bg-[#a87400] text-white px-4 py-2 rounded-lg text-xs font-bold shadow-xs transition"
        >
          <FolderPlus className="w-4 h-4" />
          <span>Open New Job File</span>
        </Link>
      </div>

      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a, i) => (
            <div
              key={i}
              className={`rounded-xl p-3.5 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                a.status === 'CRITICAL'
                  ? 'border-rose-300 bg-rose-50 text-rose-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              <div className="flex items-center gap-2.5 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  <strong>{a.fileRef}</strong> ({a.consignee}) — {a.message}
                </span>
              </div>
              <Link
                href={`/jobs?ref=${encodeURIComponent(a.fileRef)}`}
                className="bg-slate-900 hover:bg-black text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
              >
                Review File
              </Link>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Active Job Files" value={stats.activeJobFiles ?? 0} icon={Folder} badgeText="Live" badgeTone="emerald" />
        <KpiCard label="Consignments Cleared" value={stats.clearedCount ?? 0} icon={CheckCircle2} badgeText="eCMS" badgeTone="emerald" />
        <KpiCard label="Transit Containers" value={stats.containersInTransit ?? 0} icon={Ship} badgeText="Ports" badgeTone="sky" />
        <KpiCard
          label="Total CPO Guarantees"
          value={formatEtb(stats.totalCpoGuarantees ?? 0)}
          icon={ShieldCheck}
          badgeText={`${stats.cpoHeldCount ?? 0} Held`}
          badgeTone="amber"
        />
        <KpiCard label="Reception Bookings" value={stats.receptionBookingsCount ?? 0} icon={Inbox} badgeText="Pending" badgeTone="amber" />
        <KpiCard label="Truck Dispatches" value={stats.trucksInTransit ?? 0} icon={Truck} badgeText="In Transit" badgeTone="sky" />
        <KpiCard label="Petty Cash Balance" value={formatEtb(stats.pettyCashBalance ?? 0)} icon={Wallet} badgeText="GEBI/WOCHI" badgeTone="emerald" />
        <KpiCard label="Registered Clients" value={stats.registeredClientsCount ?? 0} icon={Users} badgeText="Accounts" badgeTone="amber" />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Recent Job Files</h2>
          <Link href="/jobs" className="text-xs font-bold text-[#c68a00] hover:underline">
            View All Files →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">File Ref</th>
                <th className="py-3 px-4">Consignee &amp; B/L</th>
                <th className="py-3 px-4">Port</th>
                <th className="py-3 px-4">Container</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    No job files recorded yet.
                  </td>
                </tr>
              ) : (
                jobs.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-[#c68a00]">{j.fileRefNumber}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{j.consignee?.name || 'N/A'}</div>
                      <div className="text-[10px] text-slate-500">{j.blNumber || 'PENDING'}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold">{j.operationPort || 'MOJ'}</td>
                    <td className="py-3 px-4 font-mono">{j.containerNumber || 'PENDING'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px]">
                        {j.status || 'In Transit'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
