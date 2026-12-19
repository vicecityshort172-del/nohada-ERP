'use client';

import React, { useEffect, useState } from 'react';
import { Inbox, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { KpiCard } from '@/components/ui/KpiCard';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Modal } from '@/components/ui/Modal';

interface ReceptionEntry {
  id: string;
  bookingRef: string;
  fullName: string;
  companyName?: string;
  phone: string;
  address: string;
  cargoType?: string;
  status: string;
  source?: string;
}

export default function ReceptionPage() {
  const [entries, setEntries] = useState<ReceptionEntry[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [cargoType, setCargoType] = useState('Customs Clearing');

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

  const handleCreate = async () => {
    if (!fullName.trim() || !phone.trim() || !address.trim()) return;
    try {
      await apiFetch('/api/reception', {
        method: 'POST',
        body: JSON.stringify({ fullName, companyName, phone, address, cargoType, source: 'RECEPTION_DESK', uploadedDocs: [] })
      });
      setModalOpen(false);
      setFullName('');
      setCompanyName('');
      setPhone('');
      setAddress('');
      load();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleConvert = async (id: string) => {
    try {
      await apiFetch(`/api/reception/${encodeURIComponent(id)}/convert-to-job`, { method: 'POST' });
      load();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reception &amp; Client Onboarding</h1>
        <p className="text-xs text-slate-500 mt-0.5">Manage client walk-ins, online portal bookings &amp; convert to Job Files</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Bookings" value={entries.length} icon={Inbox} />
        <KpiCard label="Pending Review" value={entries.filter((e) => e.status === 'Pending').length} icon={Clock} badgeTone="amber" />
        <KpiCard label="Approved" value={entries.filter((e) => e.status === 'Approved').length} icon={CheckCircle2} badgeTone="emerald" />
        <KpiCard label="Rejected" value={entries.filter((e) => e.status === 'Rejected').length} icon={XCircle} badgeTone="rose" />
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
        addLabel="New Reception Entry"
        onAdd={() => setModalOpen(true)}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Booking Ref</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Phone &amp; Address</th>
                <th className="py-3 px-4">Cargo Type</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-bold text-[#c68a00]">{e.bookingRef || e.id}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{e.fullName}</td>
                  <td className="py-3 px-4">{e.phone} · {e.address}</td>
                  <td className="py-3 px-4">{e.cargoType || 'Customs Clearing'}</td>
                  <td className="py-3 px-4">{e.status}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleConvert(e.id)}
                      className="px-3 py-1 rounded bg-[#c68a00] hover:bg-[#a87400] text-white font-bold text-[11px] cursor-pointer"
                    >
                      Convert to Job
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title="New Reception Entry" subtitle="Register walk-in client order" onClose={() => setModalOpen(false)} onSubmit={handleCreate}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold mb-1">Full Name *</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold mb-1">Company Name</label>
            <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold mb-1">Phone *</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold mb-1">Address *</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-bold mb-1">Cargo Type</label>
            <input value={cargoType} onChange={(e) => setCargoType(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
