'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Save, ArrowLeft } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function NewJobFilePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fileRefNumber: '',
    division: 'ABM',
    consigneeName: '',
    consigneeTin: '',
    consigneePhone: '',
    consigneeAddress: 'Addis Ababa',
    customerName: '',
    declarantName: 'ABEMHUT TRADING PLC',
    djAgent: 'DJIBODDA TRANSIT',
    operationPort: 'MOJ',
    assignedStaff: 'Imran (0911525317)',
    openingDate: new Date().toISOString().split('T')[0],
    remarks: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/api/jobs', form);
      showToast(`Job File ${res?.job?.fileRefNumber || form.fileRefNumber} created!`, 'success');
      router.push('/erp/customs/shipment');
    } catch (err) {
      showToast(err.message || 'Failed to create job file', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">New Job File — Consignee &amp; File Assignment</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Open the unique File Ref No. here; Shipment, Cargo &amp; Container details are entered under <strong>Djibouti &amp; Customs</strong>.
          </p>
        </div>
        <Link href="/erp/jobs" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Registry</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5 text-xs">
        <div className="border-b border-slate-100 pb-3 font-extrabold text-slate-800 text-sm">
          Consignee &amp; File Assignment
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Company File Ref No. *</label>
            <input required value={form.fileRefNumber} onChange={(e) => setForm({ ...form, fileRefNumber: e.target.value })} placeholder="e.g. ABM00250/26" className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono font-bold" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Division</label>
            <select value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-bold">
              <option value="ABM">ABM</option>
              <option value="HALAL">HALAL</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Opening Date</label>
            <input type="date" value={form.openingDate} onChange={(e) => setForm({ ...form, openingDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-700 mb-1">Consignee Name *</label>
            <input required value={form.consigneeName} onChange={(e) => setForm({ ...form, consigneeName: e.target.value })} placeholder="Client / Company Name" className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-bold" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">TIN Number</label>
            <input value={form.consigneeTin} onChange={(e) => setForm({ ...form, consigneeTin: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Phone</label>
            <input value={form.consigneePhone} onChange={(e) => setForm({ ...form, consigneePhone: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Customer Representative</label>
            <input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Address</label>
            <input value={form.consigneeAddress} onChange={(e) => setForm({ ...form, consigneeAddress: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Operation Port</label>
            <select value={form.operationPort} onChange={(e) => setForm({ ...form, operationPort: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-bold">
              <option value="MOJ">Mojo Dry Port (MOJ)</option>
              <option value="NAZ">Adama / Nazreth (NAZ)</option>
              <option value="KAL">Kality Dry Port (KAL)</option>
              <option value="DDL">Dewele / Djibouti (DDL)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Djibouti Transit Agent</label>
            <input value={form.djAgent} onChange={(e) => setForm({ ...form, djAgent: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Assigned Staff</label>
            <input value={form.assignedStaff} onChange={(e) => setForm({ ...form, assignedStaff: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block font-bold text-slate-700 mb-1">Remarks</label>
            <textarea rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className="w-full p-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <Link href="/erp/jobs" className="px-4 h-10 rounded-lg border border-slate-200 font-semibold text-slate-600 inline-flex items-center">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-5 h-10 rounded-lg bg-[#c28b00] hover:bg-[#a67600] text-white font-bold">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Create Job File'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
