'use client';

import React, { useEffect, useState } from 'react';
import { CornerUpLeft } from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

interface CpoRow {
  id: string;
  jobId: string;
  fileRefNumber: string;
  consigneeName: string;
  bank: string;
  type: string;
  category?: string;
  amount: number;
  status: string;
  returnedTo?: string;
  returnDate?: string;
}

export default function CpoPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<CpoRow[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);

  const [retRow, setRetRow] = useState<CpoRow | null>(null);
  const [returnedTo, setReturnedTo] = useState('');
  const [returnDate, setReturnDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [returnRemarks, setReturnRemarks] = useState('');

  const load = () => {
    apiFetch<CpoRow[]>('/api/cpo').then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleReturn = async () => {
    if (!retRow || !returnedTo.trim()) return;
    try {
      await apiFetch(`/api/jobs/${encodeURIComponent(retRow.jobId)}/deposits/${encodeURIComponent(retRow.id)}/return`, {
        method: 'PUT',
        body: JSON.stringify({ returnedTo: returnedTo.trim(), returnDate, remarks: returnRemarks })
      });
      setRetRow(null);
      setReturnedTo('');
      setReturnRemarks('');
      showToast('CPO Guarantee marked as Returned!', 'success');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase().trim();
    const matchQ = !q || (r.fileRefNumber || '').toLowerCase().includes(q) || (r.consigneeName || '').toLowerCase().includes(q) || (r.bank || '').toLowerCase().includes(q);
    const matchS = status === 'ALL' || r.status === status;
    return matchQ && matchS;
  });

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Multi-Bank CPO Guarantees Registry</h1>
        <p className="text-xs text-slate-500 mt-0.5">Track Held &amp; Returned container CPO guarantees across BOA, CBE, Awash &amp; Abukii</p>
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search File Ref, Consignee or Bank..."
        filters={[
          {
            value: status,
            onChange: (v) => {
              setStatus(v);
              setPage(1);
            },
            options: [
              { label: 'All Statuses', value: 'ALL' },
              { label: 'Held at Bank', value: 'HELD' },
              { label: 'Returned', value: 'RETURNED' }
            ]
          }
        ]}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-3 px-4">File Ref</th>
              <th className="py-3 px-4">Consignee</th>
              <th className="py-3 px-4">Bank</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageItems.map((r) => (
              <tr key={r.id}>
                <td className="py-3 px-4 font-bold text-[#c68a00]">{r.fileRefNumber}</td>
                <td className="py-3 px-4 font-semibold">{r.consigneeName}</td>
                <td className="py-3 px-4">{r.bank}</td>
                <td className="py-3 px-4">{r.type}</td>
                <td className="py-3 px-4 text-right font-bold tabular-nums">{formatEtb(r.amount)}</td>
                <td className="py-3 px-4 font-bold">{r.status}</td>
                <td className="py-3 px-4 text-center">
                  {r.status === 'HELD' && r.category === 'GUARANTEE_CPO' ? (
                    <button
                      type="button"
                      onClick={() => setRetRow(r)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#c68a00] text-white font-bold cursor-pointer"
                    >
                      <CornerUpLeft className="w-3 h-3" /> Return CPO
                    </button>
                  ) : (
                    <span className="text-slate-400">{r.returnedTo ? `To: ${r.returnedTo}` : 'Settled'}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <Modal open={Boolean(retRow)} title="Return CPO Guarantee to Customer" onClose={() => setRetRow(null)} onSubmit={handleReturn} submitLabel="Confirm CPO Handover">
        <div className="space-y-3">
          <div>Held Amount: <strong>{formatEtb(retRow?.amount)}</strong> ({retRow?.bank})</div>
          <div><label className="block font-bold mb-1">Returned To (Person / Agent) *</label><input value={returnedTo} onChange={(e) => setReturnedTo(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Return Date *</label><input type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Remarks</label><textarea value={returnRemarks} onChange={(e) => setReturnRemarks(e.target.value)} rows={2} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
        </div>
      </Modal>
    </div>
  );
}
