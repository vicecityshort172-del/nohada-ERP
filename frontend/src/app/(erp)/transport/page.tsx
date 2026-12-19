'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch, formatEtb } from '@/lib/api';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Modal } from '@/components/ui/Modal';

interface DispatchRow {
  id: string;
  fileRef?: string;
  waybillNo?: string;
  truckPlate?: string;
  driverName?: string;
  route?: string;
  totalFreightEtb?: number;
  advancePaidEtb?: number;
  status?: string;
}

export default function TransportPage() {
  const [rows, setRows] = useState<DispatchRow[]>([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [fileRef, setFileRef] = useState('');
  const [truckPlate, setTruckPlate] = useState('');
  const [waybillNo, setWaybillNo] = useState('');
  const [driverName, setDriverName] = useState('');
  const [totalFreightEtb, setTotalFreightEtb] = useState('0');

  const load = () => {
    apiFetch<DispatchRow[]>('/api/transport').then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase().trim();
    return !q || (r.fileRef || '').toLowerCase().includes(q) || (r.truckPlate || '').toLowerCase().includes(q) || (r.waybillNo || '').toLowerCase().includes(q);
  });

  const handleSave = async () => {
    if (!truckPlate.trim()) return;
    try {
      await apiFetch('/api/transport', {
        method: 'POST',
        body: JSON.stringify({ fileRef, truckPlate, waybillNo, driverName, totalFreightEtb: Number(totalFreightEtb || 0), route: 'Djibouti -> Mojo' })
      });
      setModalOpen(false);
      setTruckPlate('');
      setWaybillNo('');
      load();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Truck Dispatch &amp; Waybill Tracker</h1>
        <p className="text-xs text-slate-500 mt-0.5">Djibouti ➔ Mojo / Adama / Kality / Dewele fleet &amp; freight advances</p>
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search Job Ref, Waybill, Truck Plate..."
        addLabel="New Truck Dispatch"
        onAdd={() => setModalOpen(true)}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-3 px-4">Job Ref</th>
              <th className="py-3 px-4">Truck Plate &amp; Waybill</th>
              <th className="py-3 px-4">Driver &amp; Route</th>
              <th className="py-3 px-4 text-right">Total Freight</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="py-3 px-4 font-bold text-[#c68a00]">{r.fileRef || '—'}</td>
                <td className="py-3 px-4">{r.truckPlate} · {r.waybillNo || '—'}</td>
                <td className="py-3 px-4">{r.driverName || '—'} ({r.route || ''})</td>
                <td className="py-3 px-4 text-right font-bold">{formatEtb(r.totalFreightEtb)}</td>
                <td className="py-3 px-4 font-semibold">{r.status || 'IN_TRANSIT'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title="New Truck Dispatch" subtitle="Record truck plate, waybill & freight" onClose={() => setModalOpen(false)} onSubmit={handleSave}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold mb-1">Linked File Ref</label>
            <input value={fileRef} onChange={(e) => setFileRef(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold mb-1">Truck Plate # *</label>
            <input value={truckPlate} onChange={(e) => setTruckPlate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold mb-1">Waybill #</label>
            <input value={waybillNo} onChange={(e) => setWaybillNo(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold mb-1">Driver Name</label>
            <input value={driverName} onChange={(e) => setDriverName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-bold mb-1">Total Freight (ETB)</label>
            <input type="number" value={totalFreightEtb} onChange={(e) => setTotalFreightEtb(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
