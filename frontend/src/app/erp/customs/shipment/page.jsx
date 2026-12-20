'use client';

import { useEffect, useState } from 'react';
import { Save, PackageSearch } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function ShipmentCargoPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [searchRef, setSearchRef] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    blNumber: '', permitNo: '', containerOpeningNo: '', shippingLine: 'CMA CGM',
    vesselName: '', voyageNumber: '', originPort: 'Nansha Pt (China)',
    deliveryTerms: 'FOB', cargoDescription: '', containerNumber: '',
    containerType: "1*40' HQ", sealNumber: '', packageQty: 0,
    grossWeightKg: 0, cbm: 0, arrivalDate: '', freeDaysRemaining: 14, returnDate: '', tillDate: ''
  });

  useEffect(() => {
    api.get('/api/jobs').then((list) => {
      if (Array.isArray(list) && list.length > 0) {
        setJobs(list);
        selectJob(list[0]);
      }
    }).catch(() => {});
  }, []);

  const selectJob = (job) => {
    if (!job) return;
    setSelectedId(job.id);
    const retDate = job.returnDate || job.tillDate || '';
    setForm({
      blNumber: job.blNumber || '',
      permitNo: job.permitNo || '',
      containerOpeningNo: job.containerOpeningNo || '',
      shippingLine: job.shippingLine || 'CMA CGM',
      vesselName: job.vesselName || '',
      voyageNumber: job.voyageNumber || '',
      originPort: job.originPort || 'Nansha Pt (China)',
      deliveryTerms: job.deliveryTerms || 'FOB',
      cargoDescription: job.cargoDescription || '',
      containerNumber: job.containerNumber || '',
      containerType: job.containerType || "1*40' HQ",
      sealNumber: job.sealNumber || '',
      packageQty: job.packageQty || 0,
      grossWeightKg: job.grossWeightKg || 0,
      cbm: job.cbm || 0,
      arrivalDate: job.arrivalDate || '',
      freeDaysRemaining: job.freeDaysRemaining || 14,
      returnDate: retDate,
      tillDate: retDate
    });
  };

  const filteredJobs = jobs.filter((j) => {
    const q = searchRef.toLowerCase();
    return !q || (j.fileRefNumber || '').toLowerCase().includes(q) || (j.consignee?.name || '').toLowerCase().includes(q);
  });

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedId) return showToast('Select a File Ref No. first', 'error');
    setSaving(true);
    try {
      await api.put(`/api/jobs/${encodeURIComponent(selectedId)}`, {
        ...form,
        tillDate: form.returnDate,
        packageQty: Number(form.packageQty) || 0,
        grossWeightKg: Number(form.grossWeightKg) || 0,
        cbm: Number(form.cbm) || 0,
        freeDaysRemaining: Number(form.freeDaysRemaining) || 14
      });
      showToast('Shipment, Cargo & Container details saved', 'success');
      const updated = await api.get('/api/jobs');
      if (Array.isArray(updated)) setJobs(updated);
    } catch (err) {
      showToast(err.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Shipment, Cargo &amp; Container Details</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Select a File Ref No. to attach Bill of Lading, vessel, cargo &amp; container information.</p>
      </div>

      {/* Searchable File Ref No. Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block font-bold text-slate-600 mb-1">Search File Ref No. / Consignee</label>
          <input
            value={searchRef}
            onChange={(e) => setSearchRef(e.target.value)}
            placeholder="Filter dropdown..."
            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#c28b00] outline-none"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-600 mb-1">Select File Ref No. *</label>
          <select
            value={selectedId}
            onChange={(e) => selectJob(jobs.find((j) => j.id === e.target.value))}
            className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white focus:border-[#c28b00] outline-none font-mono font-bold text-slate-800"
          >
            {filteredJobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.fileRefNumber} — {j.consignee?.name || j.customerName || 'Client'}
              </option>
            ))}
          </select>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5 text-xs">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 font-extrabold text-sm text-slate-800">
          <PackageSearch className="w-4 h-4 text-[#c28b00]" />
          <span>Shipment, B/L &amp; Container Matrix</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Bill of Lading (B/L)</label>
            <input value={form.blNumber} onChange={(e) => setForm({ ...form, blNumber: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Bank Permit No.</label>
            <input value={form.permitNo} onChange={(e) => setForm({ ...form, permitNo: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Container Opening No.</label>
            <input value={form.containerOpeningNo} onChange={(e) => setForm({ ...form, containerOpeningNo: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Shipping Line</label>
            <input value={form.shippingLine} onChange={(e) => setForm({ ...form, shippingLine: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Vessel Name</label>
            <input value={form.vesselName} onChange={(e) => setForm({ ...form, vesselName: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Voyage Number</label>
            <input value={form.voyageNumber} onChange={(e) => setForm({ ...form, voyageNumber: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Primary Container No.</label>
            <input value={form.containerNumber} onChange={(e) => setForm({ ...form, containerNumber: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Container Type</label>
            <select value={form.containerType} onChange={(e) => setForm({ ...form, containerType: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-bold bg-white">
              <option value="1*20' GP">1×20' GP</option>
              <option value="1*40' HQ">1×40' HQ</option>
              <option value="45' HC">45' HC (45 Foot High Cube)</option>
              <option value="1*40' GP">1×40' GP</option>
              <option value="42GP">42GP</option>
              <option value="20GP">20GP</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Seal Number</label>
            <input value={form.sealNumber} onChange={(e) => setForm({ ...form, sealNumber: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Arrival Date</label>
            <input type="date" value={form.arrivalDate} onChange={(e) => setForm({ ...form, arrivalDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Free Days</label>
            <input type="number" value={form.freeDaysRemaining} onChange={(e) => setForm({ ...form, freeDaysRemaining: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Return Date (Container Return Expiry)</label>
            <input type="date" value={form.returnDate} onChange={(e) => setForm({ ...form, returnDate: e.target.value, tillDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none font-semibold" />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block font-bold text-slate-700 mb-1">Cargo Description</label>
            <textarea rows={2} value={form.cargoDescription} onChange={(e) => setForm({ ...form, cargoDescription: e.target.value })} className="w-full p-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-100">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-6 h-11 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white font-bold shadow-xs">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Shipment Details'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
