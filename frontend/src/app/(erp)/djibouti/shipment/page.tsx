'use client';

import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface JobOption {
  id: string;
  fileRefNumber: string;
  consignee?: { name?: string };
  blNumber?: string;
  containerNumber?: string;
  shippingLine?: string;
  vesselName?: string;
  cargoDescription?: string;
}

export default function ShipmentPage() {
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [blNumber, setBlNumber] = useState('');
  const [containerNumber, setContainerNumber] = useState('');
  const [shippingLine, setShippingLine] = useState('CMA CGM');
  const [vesselName, setVesselName] = useState('');
  const [cargoDescription, setCargoDescription] = useState('');

  useEffect(() => {
    apiFetch<JobOption[]>('/api/jobs').then((d) => setJobs(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    const job = jobs.find((j) => j.id === id);
    if (job) {
      setBlNumber(job.blNumber || '');
      setContainerNumber(job.containerNumber || '');
      setShippingLine(job.shippingLine || 'CMA CGM');
      setVesselName(job.vesselName || '');
      setCargoDescription(job.cargoDescription || '');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) {
      alert('Please select a File Ref No. first.');
      return;
    }
    try {
      await apiFetch(`/api/jobs/${encodeURIComponent(selectedId)}/shipment`, {
        method: 'PUT',
        body: JSON.stringify({ blNumber, containerNumber, shippingLine, vesselName, cargoDescription })
      });
      alert('Shipment & Cargo details saved!');
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Shipment, Cargo &amp; Container Details</h1>
        <p className="text-xs text-slate-500 mt-0.5">Select a File Ref No. opened in New Job File, then enter B/L, Cargo &amp; Containers</p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4 text-xs">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Select File Ref No. *</label>
          <select value={selectedId} onChange={(e) => handleSelect(e.target.value)} required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 bg-white font-bold">
            <option value="">-- Select File Ref No. --</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.fileRefNumber} — {j.consignee?.name || 'N/A'}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Bill of Lading (B/L) *</label>
            <input value={blNumber} onChange={(e) => setBlNumber(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Container # *</label>
            <input value={containerNumber} onChange={(e) => setContainerNumber(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Shipping Line</label>
            <input value={shippingLine} onChange={(e) => setShippingLine(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Vessel Name</label>
            <input value={vesselName} onChange={(e) => setVesselName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-700 mb-1">Cargo Description</label>
            <input value={cargoDescription} onChange={(e) => setCargoDescription(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Save className="w-4 h-4" />
            <span>Save Shipment Details</span>
          </button>
        </div>
      </form>
    </div>
  );
}
