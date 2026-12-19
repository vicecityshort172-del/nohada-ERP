'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, formatEtb } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Pagination } from '@/components/ui/Pagination';

interface JobRow {
  id: string;
  fileRefNumber: string;
  consignee?: { name?: string; tin?: string };
  blNumber?: string;
  operationPort?: string;
  containerNumber?: string;
  assignedStaff?: string;
  status?: string;
  netBalance?: number;
}

export default function JobsRegistryPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [search, setSearch] = useState('');
  const [portFilter, setPortFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    apiFetch<JobRow[]>('/api/jobs').then((data) => setJobs(Array.isArray(data) ? data : [])).catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    return jobs.filter((j) => {
      const q = search.toLowerCase().trim();
      const matchQ =
        !q ||
        (j.fileRefNumber || '').toLowerCase().includes(q) ||
        (j.consignee?.name || '').toLowerCase().includes(q) ||
        (j.blNumber || '').toLowerCase().includes(q) ||
        (j.containerNumber || '').toLowerCase().includes(q);
      const matchPort = portFilter === 'ALL' || (j.operationPort || '') === portFilter;
      const matchStatus = statusFilter === 'ALL' || (j.status || '') === statusFilter;
      return matchQ && matchPort && matchStatus;
    });
  }, [jobs, search, portFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Job Files Registry</h1>
        <p className="text-xs text-slate-500 mt-0.5">Master registry of all ABM &amp; HALAL clearing files linked by File Ref No.</p>
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search File Ref, Consignee, B/L or Container..."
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
            value: statusFilter,
            onChange: (v) => {
              setStatusFilter(v);
              setPage(1);
            },
            options: [
              { label: 'All Statuses', value: 'ALL' },
              { label: 'In Transit', value: 'In Transit' },
              { label: 'Cleared', value: 'Cleared' }
            ]
          }
        ]}
        addLabel="New Job File"
        onAdd={() => router.push('/jobs/new')}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">File Ref No.</th>
                <th className="py-3 px-4">Consignee</th>
                <th className="py-3 px-4">B/L Number</th>
                <th className="py-3 px-4">Port</th>
                <th className="py-3 px-4">Container</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Net Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No matching job files found.
                  </td>
                </tr>
              ) : (
                pageItems.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-[#c68a00]">{j.fileRefNumber}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{j.consignee?.name || 'N/A'}</td>
                    <td className="py-3 px-4 font-mono">{j.blNumber || 'PENDING'}</td>
                    <td className="py-3 px-4">{j.operationPort || 'MOJ'}</td>
                    <td className="py-3 px-4 font-mono">{j.containerNumber || 'PENDING'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px]">
                        {j.status || 'In Transit'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums">{formatEtb(j.netBalance)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </div>
  );
}
