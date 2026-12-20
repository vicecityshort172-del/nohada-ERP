'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Save, ArrowLeft } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function NewReceptionEntryPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    companyName: '',
    phone: '',
    address: '',
    cargoType: 'Import Customs Clearing (40ft HQ Container)',
    declarationNo: '',
    blNumber: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/api/reception', { ...form, source: 'RECEPTION_DESK' });
      showToast('Reception entry registered successfully', 'success');
      router.push('/erp/reception/files');
    } catch (err) {
      showToast(err.message || 'Failed to save entry', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">New Reception Entry</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Register a walk-in client or incoming shipment booking with a 10-point document checklist.</p>
        </div>
        <Link href="/erp/reception/files" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="e.g. Abebe Kebede" className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Company Name</label>
            <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="e.g. Ethio Trading PLC" className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Phone Number *</label>
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0911 22 33 44" className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Address *</label>
            <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Addis Ababa / Bole" className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Cargo / Service Type</label>
            <input value={form.cargoType} onChange={(e) => setForm({ ...form, cargoType: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">B/L Number</label>
            <input value={form.blNumber} onChange={(e) => setForm({ ...form, blNumber: e.target.value })} placeholder="e.g. MSK-9948271" className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-700 mb-1">Declaration Number (Optional)</label>
            <input value={form.declarationNo} onChange={(e) => setForm({ ...form, declarationNo: e.target.value })} placeholder="e.g. DEC-884920" className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono" />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <Link href="/erp/reception/files" className="px-4 h-10 rounded-lg border border-slate-200 font-semibold text-slate-600 inline-flex items-center hover:bg-slate-50">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-5 h-10 rounded-lg bg-[#c28b00] hover:bg-[#a67600] text-white font-bold shadow-xs">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Reception Entry'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
