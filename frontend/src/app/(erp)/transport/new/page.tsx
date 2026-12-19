'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

export default function NewTransportPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [fileRef, setFileRef] = useState('');
  const [containerNumber, setContainerNumber] = useState('');
  const [waybillNo, setWaybillNo] = useState('');
  const [route, setRoute] = useState('Djibouti -> Mojo');
  const [dispatchDate, setDispatchDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [truckPlate, setTruckPlate] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [status, setStatus] = useState('IN_TRANSIT');
  const [tariffMode, setTariffMode] = useState<'MANUAL' | 'QUINTAL' | 'CONTAINER_FLAT'>('MANUAL');
  const [quintalQty, setQuintalQty] = useState('0');
  const [quintalRate, setQuintalRate] = useState('0');
  const [flatRate, setFlatRate] = useState('20000');
  const [totalFreightEtb, setTotalFreightEtb] = useState('0');
  const [advancePaidEtb, setAdvancePaidEtb] = useState('0');
  const [paidBy, setPaidBy] = useState('');
  const [syncToJobExpense, setSyncToJobExpense] = useState(true);

  const recalcTariff = (mode: 'MANUAL' | 'QUINTAL' | 'CONTAINER_FLAT', qQty: string, qRate: string, flat: string) => {
    if (mode === 'QUINTAL') {
      setTotalFreightEtb(String((Number(qQty) || 0) * (Number(qRate) || 0)));
    } else if (mode === 'CONTAINER_FLAT') {
      setTotalFreightEtb(flat);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!truckPlate.trim()) {
      showToast('Truck Plate # is required.', 'warning');
      return;
    }
    try {
      await apiFetch('/api/transport', {
        method: 'POST',
        body: JSON.stringify({
          fileRef,
          containerNumber,
          waybillNo,
          route,
          dispatchDate,
          truckPlate,
          driverName,
          driverPhone,
          status,
          totalFreightEtb: Number(totalFreightEtb || 0),
          advancePaidEtb: Number(advancePaidEtb || 0),
          paidBy,
          syncToJobExpense
        })
      });
      showToast('Truck Dispatch saved!', 'success');
      router.push('/transport');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5 max-w-5xl text-xs">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">New Truck Dispatch &amp; Waybill</h1>
          <p className="text-xs text-slate-500 mt-0.5">Record truck plate, driver info, waybill #, freight tariff &amp; driver advance</p>
        </div>
        <button type="button" onClick={() => router.push('/transport')} className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white font-semibold cursor-pointer">
          Back to Fleet
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div><label className="block font-bold mb-1">Linked Job Ref</label><input value={fileRef} onChange={(e) => setFileRef(e.target.value)} placeholder="e.g. ABM00176/26" className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Container #</label><input value={containerNumber} onChange={(e) => setContainerNumber(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono" /></div>
          <div><label className="block font-bold mb-1">Waybill / Transport Doct #</label><input value={waybillNo} onChange={(e) => setWaybillNo(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Route</label><input value={route} onChange={(e) => setRoute(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Dispatch Date</label><input type="date" value={dispatchDate} onChange={(e) => setDispatchDate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div>
            <label className="block font-bold mb-1">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="IN_TRANSIT">In Transit</option>
              <option value="DELIVERED">Delivered</option>
            </select>
          </div>
          <div><label className="block font-bold mb-1">Truck Plate # *</label><input required value={truckPlate} onChange={(e) => setTruckPlate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Driver Name</label><input value={driverName} onChange={(e) => setDriverName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Driver Phone</label><input value={driverPhone} onChange={(e) => setDriverPhone(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="font-bold">Tariff Mode:</label>
            <select
              value={tariffMode}
              onChange={(e) => {
                const m = e.target.value as 'MANUAL' | 'QUINTAL' | 'CONTAINER_FLAT';
                setTariffMode(m);
                recalcTariff(m, quintalQty, quintalRate, flatRate);
              }}
              className="border border-slate-300 rounded-lg px-3 py-1.5 bg-white font-bold"
            >
              <option value="MANUAL">Manual Total Freight</option>
              <option value="QUINTAL">By Quintal Tariff</option>
              <option value="CONTAINER_FLAT">By Container Flat Rate</option>
            </select>
          </div>

          {tariffMode === 'QUINTAL' && (
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block font-bold mb-1">Quintals</label><input type="number" value={quintalQty} onChange={(e) => { setQuintalQty(e.target.value); recalcTariff('QUINTAL', e.target.value, quintalRate, flatRate); }} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
              <div><label className="block font-bold mb-1">Rate / Quintal (ETB)</label><input type="number" value={quintalRate} onChange={(e) => { setQuintalRate(e.target.value); recalcTariff('QUINTAL', quintalQty, e.target.value, flatRate); }} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
            </div>
          )}

          {tariffMode === 'CONTAINER_FLAT' && (
            <div>
              <label className="block font-bold mb-1">Flat Rate</label>
              <select value={flatRate} onChange={(e) => { setFlatRate(e.target.value); recalcTariff('CONTAINER_FLAT', quintalQty, quintalRate, e.target.value); }} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                <option value="20000">Loaded 40&apos; HQ / 42GP (20,000 ETB)</option>
                <option value="15000">Loaded 20&apos; GP (15,000 ETB)</option>
                <option value="10000">Empty Return (10,000 ETB)</option>
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><label className="block font-bold mb-1">Total Freight (ETB) *</label><input type="number" value={totalFreightEtb} onChange={(e) => setTotalFreightEtb(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold" /></div>
            <div><label className="block font-bold mb-1">Advance Paid (ETB)</label><input type="number" value={advancePaidEtb} onChange={(e) => setAdvancePaidEtb(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold" /></div>
            <div><label className="block font-bold mb-1">Paid By / Advance To</label><input value={paidBy} onChange={(e) => setPaidBy(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          </div>

          <label className="flex items-center gap-2 font-semibold cursor-pointer">
            <input type="checkbox" checked={syncToJobExpense} onChange={(e) => setSyncToJobExpense(e.target.checked)} />
            <span>Auto-sync Advance/Freight to Linked Job&apos;s Expenses</span>
          </label>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => router.push('/transport')} className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white font-bold cursor-pointer">Cancel</button>
          <button type="submit" className="px-6 py-2.5 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Save className="w-4 h-4" /> Save Truck Dispatch
          </button>
        </div>
      </form>
    </div>
  );
}
