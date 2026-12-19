'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';

export default function NewJobPage() {
  const router = useRouter();
  const [consigneeName, setConsigneeName] = useState('');
  const [consigneeTin, setConsigneeTin] = useState('');
  const [consigneePhone, setConsigneePhone] = useState('');
  const [fileRefNumber, setFileRefNumber] = useState('');
  const [division, setDivision] = useState('ABM');
  const [operationPort, setOperationPort] = useState('MOJ');
  const [djAgent, setDjAgent] = useState('DJIBODDA TRANSIT');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({
          division,
          fileRefNumber,
          consigneeName,
          consigneeTin,
          consigneePhone,
          operationPort,
          djAgent,
          blNumber: 'PENDING',
          containerNumber: 'PENDING'
        })
      });
      router.push('/jobs');
    } catch (err) {
      alert((err as Error).message);
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">New Job File — Consignee &amp; File Assignment</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Register Consignee &amp; File Ref No. (Shipment, Cargo &amp; Containers are entered in Djibouti &amp; Customs)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Consignee Name *</label>
            <input required value={consigneeName} onChange={(e) => setConsigneeName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Company File Ref No.</label>
            <input value={fileRefNumber} onChange={(e) => setFileRefNumber(e.target.value)} placeholder="e.g. ABM00246/26" className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">TIN Number *</label>
            <input required value={consigneeTin} onChange={(e) => setConsigneeTin(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Phone Number *</label>
            <input required value={consigneePhone} onChange={(e) => setConsigneePhone(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Division</label>
            <select value={division} onChange={(e) => setDivision(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="ABM">ABM Operations</option>
              <option value="HALAL">HALAL Follow-up</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Dry Port / Customs Office</label>
            <select value={operationPort} onChange={(e) => setOperationPort(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="MOJ">Mojo Dry Port (MOJ)</option>
              <option value="NAZ">Adama / Nazreth (NAZ)</option>
              <option value="KAL">Kality (KAL)</option>
              <option value="DDL">Dewele (DDL)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Djibouti Transit Agent</label>
            <select value={djAgent} onChange={(e) => setDjAgent(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="DJIBODDA TRANSIT">DJIBODDA TRANSIT</option>
              <option value="NIFAN">NIFAN</option>
              <option value="MULTI MODAL">MULTI MODAL</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" onClick={() => router.push('/jobs')} className="px-4 py-2 rounded-lg border border-slate-200 font-bold text-slate-600 cursor-pointer">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white font-bold cursor-pointer">
            {saving ? 'Opening...' : 'Open Blue File Jacket'}
          </button>
        </div>
      </form>
    </div>
  );
}
