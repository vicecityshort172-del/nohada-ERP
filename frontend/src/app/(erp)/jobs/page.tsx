'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, Trash2 } from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';

interface JobRow {
  id: string;
  fileRefNumber: string;
  division?: string;
  consignee?: { name?: string; tin?: string; phone?: string };
  blNumber?: string;
  djAgent?: string;
  operationPort?: string;
  containerNumber?: string;
  assignedStaff?: string;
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
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const load = () => {
    apiFetch<JobRow[]>('/api/jobs').then((data) => setJobs(Array.isArray(data) ? data : [])).catch(() => {});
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
        (j.consignee?.name || '').toLowerCase().includes(q) ||
        (j.consignee?.tin || '').toLowerCase().includes(q) ||
        (j.blNumber || '').toLowerCase().includes(q) ||
        (j.containerNumber || '').toLowerCase().includes(q);
      const matchPort = portFilter === 'ALL' || (j.operationPort || '') === portFilter;
      const div = (j.division || (j.fileRefNumber?.toUpperCase().startsWith('HALAL') ? 'HALAL' : 'ABM')).toUpperCase();
      const matchDiv = divFilter === 'ALL' || div === divFilter;
      return matchQ && matchPort && matchDiv;
    });
  }, [jobs, tab, search, portFilter, divFilter]);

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
                tab === t ? 'bg-[#c68a00] text-white' : 'text-slate-600 hover:text-slate-900'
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
        searchPlaceholder="Search File Ref, Consignee, TIN, B/L or Container..."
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
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No matching job files found.
                  </td>
                </tr>
              ) : (
                pageItems.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-[#c68a00]">{j.fileRefNumber}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{j.consignee?.name || 'N/A'}</div>
                      <div className="text-[10px] text-slate-400">{j.consignee?.tin || ''}</div>
                    </td>
                    <td className="py-3 px-4 font-mono">{j.blNumber || 'PENDING'}</td>
                    <td className="py-3 px-4">{j.operationPort || 'MOJ'}</td>
                    <td className="py-3 px-4 font-mono">{j.containerNumber || 'PENDING'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px]">
                        {j.status || 'In Transit'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums">{formatEtb(j.netBalance)}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/cockpit?id=${encodeURIComponent(j.id)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#fef9ec] border border-amber-200 text-[#c68a00] font-bold"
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
