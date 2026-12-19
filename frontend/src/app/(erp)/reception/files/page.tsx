'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { Upload, Eye } from 'lucide-react';

interface DocSlot {
  code: string;
  name: string;
  status?: string;
  fileName?: string;
  fileUrl?: string;
}

interface ReceptionEntry {
  id: string;
  bookingRef: string;
  fullName: string;
  companyName?: string;
  phone: string;
  address: string;
  cargoType?: string;
  status: string;
  statusNotes?: string;
  uploadedDocCount?: number;
  documents?: DocSlot[];
}

export default function ReceptionFilesPage() {
  const { showToast } = useToast();
  const [entries, setEntries] = useState<ReceptionEntry[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState<ReceptionEntry | null>(null);
  const [notes, setNotes] = useState('');
  const [linkRef, setLinkRef] = useState('');

  const load = () => {
    apiFetch<{ success: boolean; entries: ReceptionEntry[] }>('/api/reception')
      .then((d) => setEntries(Array.isArray(d.entries) ? d.entries : []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = entries.filter((e) => {
    const q = search.toLowerCase().trim();
    const matchQ =
      !q ||
      (e.bookingRef || '').toLowerCase().includes(q) ||
      (e.fullName || '').toLowerCase().includes(q) ||
      (e.phone || '').toLowerCase().includes(q);
    const matchS = statusFilter === 'ALL' || (e.status || '').toLowerCase() === statusFilter.toLowerCase();
    return matchQ && matchS;
  });

  const openDetail = (entry: ReceptionEntry) => {
    setSelected(entry);
    setNotes(entry.statusNotes || '');
    setLinkRef('');
  };

  const handleUploadDoc = (docCode: string, file?: File) => {
    if (!selected || !file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const res = await apiFetch<{ success: boolean; entry: ReceptionEntry }>(
          `/api/reception/${encodeURIComponent(selected.id.replace(/\//g, '-'))}/document`,
          {
            method: 'PUT',
            body: JSON.stringify({
              docCode,
              fileName: file.name,
              fileUrl: String(e.target?.result || ''),
              status: 'UPLOADED'
            })
          }
        );
        if (res.success && res.entry) {
          setSelected(res.entry);
          load();
          showToast(`Uploaded ${file.name}`, 'success');
        }
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateStatus = async (status: string) => {
    if (!selected) return;
    try {
      await apiFetch(`/api/reception/${encodeURIComponent(selected.id.replace(/\//g, '-'))}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, statusNotes: notes })
      });
      showToast(`Status updated to ${status}`, 'success');
      setSelected({ ...selected, status, statusNotes: notes });
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleConvert = async () => {
    if (!selected) return;
    try {
      const res = await apiFetch<{ success: boolean; job: { fileRefNumber: string } }>(
        `/api/reception/${encodeURIComponent(selected.id)}/convert-to-job`,
        { method: 'POST' }
      );
      showToast(`Converted to Job File ${res.job?.fileRefNumber}`, 'success');
      setSelected(null);
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleLinkJob = async () => {
    if (!selected || !linkRef.trim()) return;
    try {
      await apiFetch(`/api/reception/${encodeURIComponent(selected.id)}/link-job`, {
        method: 'PUT',
        body: JSON.stringify({ jobFileRef: linkRef.trim() })
      });
      showToast(`Linked to Job File ${linkRef.trim()}`, 'success');
      setSelected(null);
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reception Entry Files</h1>
        <p className="text-xs text-slate-500 mt-0.5">Review 10-point document checklist, approve bookings &amp; convert to Blue Job Files</p>
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search booking ref, client name, phone..."
        filters={[
          {
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: 'All Statuses', value: 'ALL' },
              { label: 'Pending', value: 'Pending' },
              { label: 'Approved', value: 'Approved' },
              { label: 'Rejected', value: 'Rejected' }
            ]
          }
        ]}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-3 px-4">Booking Ref</th>
              <th className="py-3 px-4">Client</th>
              <th className="py-3 px-4">Phone</th>
              <th className="py-3 px-4">10-Point Docs</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-mono font-bold text-[#c68a00]">{e.bookingRef || e.id}</td>
                <td className="py-3 px-4 font-semibold text-slate-900">{e.fullName}</td>
                <td className="py-3 px-4">{e.phone}</td>
                <td className="py-3 px-4 font-bold">{e.uploadedDocCount ?? 0} / 10</td>
                <td className="py-3 px-4">{e.status}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => openDetail(e)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#fef9ec] border border-amber-200 text-[#c68a00] font-bold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Inspect Docs</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(selected)}
        title={`Reception Booking — ${selected?.bookingRef || ''}`}
        subtitle={`${selected?.fullName || ''} · ${selected?.phone || ''}`}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(selected.documents || []).map((d) => {
                const isUp = (d.status || '').toUpperCase() === 'UPLOADED' || Boolean(d.fileUrl);
                return (
                  <label
                    key={d.code}
                    className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer ${
                      isUp ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[11px] truncate">{d.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">{d.fileName || 'Missing'}</div>
                    </div>
                    <Upload className="w-3.5 h-3.5 text-[#c68a00] shrink-0" />
                    <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => handleUploadDoc(d.code, e.target.files?.[0])} />
                  </label>
                );
              })}
            </div>

            <div>
              <label className="block font-bold mb-1">Status Notes</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => handleUpdateStatus('Approved')} className="px-3 py-1.5 rounded bg-emerald-600 text-white font-bold cursor-pointer">
                Approve
              </button>
              <button type="button" onClick={() => handleUpdateStatus('Rejected')} className="px-3 py-1.5 rounded bg-rose-600 text-white font-bold cursor-pointer">
                Reject
              </button>
              <button type="button" onClick={handleConvert} className="px-3 py-1.5 rounded bg-[#c68a00] text-white font-bold cursor-pointer">
                Convert to Blue Job File
              </button>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <input value={linkRef} onChange={(e) => setLinkRef(e.target.value)} placeholder="Existing File Ref e.g. ABM00240/26" className="flex-1 border border-slate-300 rounded-lg px-3 py-1.5" />
              <button type="button" onClick={handleLinkJob} className="px-3 py-1.5 rounded bg-slate-800 text-white font-bold cursor-pointer">
                Link to Job
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
