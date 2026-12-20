'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Save, ArrowLeft } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function NewTransportDispatchPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fileRef: '',
    containerNumber: '',
    waybillNo: '',
    truckPlate: '',
    driverName: '',
    driverPhone: '',
    route: 'Djibouti -> Mojo',
    dispatchDate: new Date().toISOString().split('T')[0],
    totalFreightEtb: 0,
    advancePaidEtb: 0,
    paidBy: '',
    status: 'IN_TRANSIT',
    remarks: '',
    syncToJobExpenses: true
  });

  useEffect(() => {
    api.get('/api/jobs').then((list) => {
      if (Array.isArray(list)) setJobs(list);
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/api/transport', {
        ...form,
        totalFreightEtb: Number(form.totalFreightEtb) || 0,
        advancePaidEtb: Number(form.advancePaidEtb) || 0
      });
      showToast('Truck dispatch saved', 'success');
      router.push('/erp/transport');
    } catch (err) {
      showToast(err.message || 'Failed to save dispatch', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">New Truck Dispatch</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Dispatch an inland truck and optionally sync advance/freight to Job Expenses.</p>
        </div>
        <Link href="/erp/transport" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Linked File Ref No.</label>
            <input list="tr-job-refs" value={form.fileRef} onChange={(e) => setForm({ ...form, fileRef: e.target.value })} placeholder="e.g. ABM00240/26" className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold outline-none focus:border-[#c28b00]" />
            <datalist id="tr-job-refs">
              {jobs.map((j) => <option key={j.id} value={j.fileRefNumber} />)}
            </datalist>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Container Number</label>
            <input value={form.containerNumber} onChange={(e) => setForm({ ...form, containerNumber: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Truck Plate *</label>
            <input required value={form.truckPlate} onChange={(e) => setForm({ ...form, truckPlate: e.target.value })} placeholder="ET-3-12345" className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold outline-none focus:border-[#c28b00]" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Waybill / Transport Doct #</label>
            <input value={form.waybillNo} onChange={(e) => setForm({ ...form, waybillNo: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Driver Name</label>
            <input value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Driver Phone</label>
            <input value={form.driverPhone} onChange={(e) => setForm({ ...form, driverPhone: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Route</label>
            <input value={form.route} onChange={(e) => setForm({ ...form, route: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Dispatch Date</label>
            <input type="date" value={form.dispatchDate} onChange={(e) => setForm({ ...form, dispatchDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Total Freight (ETB)</label>
            <input type="number" value={form.totalFreightEtb} onChange={(e) => setForm({ ...form, totalFreightEtb: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Advance Paid (ETB)</label>
            <input type="number" value={form.advancePaidEtb} onChange={(e) => setForm({ ...form, advancePaidEtb: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold outline-none" />
          </div>
          <div className="sm:col-span-2 flex items-center gap-2 pt-1">
            <input id="syncExp" type="checkbox" checked={form.syncToJobExpenses} onChange={(e) => setForm({ ...form, syncToJobExpenses: e.target.checked })} className="w-4 h-4 accent-[#c28b00]" />
            <label htmlFor="syncExp" className="font-bold text-slate-700">Auto-sync Advance / Freight to linked Job File Expenses</label>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <Link href="/erp/transport" className="px-4 h-10 rounded-lg border border-slate-200 font-semibold text-slate-600 inline-flex items-center">Cancel</Link>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-5 h-10 rounded-lg bg-[#c28b00] hover:bg-[#a67600] text-white font-bold">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Dispatch'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
