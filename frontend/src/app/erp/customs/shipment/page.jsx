'use client';

import { useEffect, useState } from 'react';
import { Save, PackageSearch } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';
import { calculateDemurrage } from '../../../../lib/demurrage';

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
    grossWeightKg: 0, cbm: 0, arrivalDate: '', freeDaysRemaining: 10,
    predictedReturnDate: '', actualReturnDate: '', returnDate: '', demurrageDepositUsd: 0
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
      freeDaysRemaining: job.freeDaysRemaining ?? 10,
      predictedReturnDate: job.predictedReturnDate || job.returnDate || job.tillDate || '',
      actualReturnDate: job.actualReturnDate || '',
      returnDate: job.returnDate || job.tillDate || '',
      demurrageDepositUsd: Number(job.demurrageDepositUsd || 0)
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
      const resolvedReturn = form.actualReturnDate || form.predictedReturnDate || form.returnDate || '';
      await api.put(`/api/jobs/${encodeURIComponent(selectedId)}`, {
        ...form,
        returnDate: resolvedReturn,
        tillDate: resolvedReturn,
        packageQty: Number(form.packageQty) || 0,
        grossWeightKg: Number(form.grossWeightKg) || 0,
        cbm: Number(form.cbm) || 0,
        freeDaysRemaining: Number(form.freeDaysRemaining) || 10,
        demurrageDepositUsd: Number(form.demurrageDepositUsd) || 0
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
          {[
            ['blNumber', 'Bill of Lading (B/L)', 'font-mono'],
            ['permitNo', 'Bank Permit No.', 'font-mono'],
            ['containerOpeningNo', 'Container Opening No.', 'font-mono'],
            ['shippingLine', 'Shipping Line', ''],
            ['vesselName', 'Vessel Name', ''],
            ['voyageNumber', 'Voyage Number', 'font-mono'],
            ['originPort', 'Origin Port', ''],
            ['deliveryTerms', 'Delivery Terms (FOB/CIF)', ''],
            ['containerNumber', 'Primary Container No.', 'font-mono'],
            ['containerType', 'Container Type', ''],
            ['sealNumber', 'Seal Number', 'font-mono']
          ].map(([key, label, cls]) => (
            <div key={key}>
              <label className="block font-bold text-slate-700 mb-1">{label}</label>
              <input
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className={`w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none ${cls}`}
              />
            </div>
          ))}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Packages Qty</label>
            <input type="number" value={form.packageQty} onChange={(e) => setForm({ ...form, packageQty: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Gross Weight (KG)</label>
            <input type="number" value={form.grossWeightKg} onChange={(e) => setForm({ ...form, grossWeightKg: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">CBM</label>
            <input type="number" step="0.01" value={form.cbm} onChange={(e) => setForm({ ...form, cbm: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Arrival Date</label>
            <input type="date" value={form.arrivalDate} onChange={(e) => setForm({ ...form, arrivalDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Free Detention Days</label>
            <input type="number" value={form.freeDaysRemaining} onChange={(e) => setForm({ ...form, freeDaysRemaining: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Predicted Return Date</label>
            <input type="date" value={form.predictedReturnDate} onChange={(e) => setForm({ ...form, predictedReturnDate: e.target.value, returnDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Actual Return Date</label>
            <input type="date" value={form.actualReturnDate} onChange={(e) => setForm({ ...form, actualReturnDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Demurrage Deposit (USD)</label>
            <input type="number" step="0.01" value={form.demurrageDepositUsd} onChange={(e) => setForm({ ...form, demurrageDepositUsd: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none font-mono font-bold" />
          </div>
          {(() => {
            const d = calculateDemurrage({
              shippingLine: form.shippingLine,
              containerType: form.containerType,
              arrivalDate: form.arrivalDate,
              freeDays: form.freeDaysRemaining,
              predictedReturnDate: form.predictedReturnDate,
              actualReturnDate: form.actualReturnDate,
              depositUsd: form.demurrageDepositUsd
            });
            if (!form.arrivalDate || (!form.predictedReturnDate && !form.actualReturnDate)) return null;
            return (
              <div className="sm:col-span-2 lg:col-span-3 p-3.5 rounded-xl border border-amber-200 bg-amber-50/60 flex flex-wrap items-center justify-between gap-3">
                <div className="text-[11px] font-bold text-slate-700">
                  <span className="text-[#c28b00] uppercase mr-1">{d.lineLabel} ({d.sizeKey}&quot;):</span>
                  Free End: <span className="font-mono">{d.freeDetentionEndDate || '—'}</span> •
                  Predicted: <span className="font-mono">${d.predicted.totalUsd.toFixed(2)}</span>
                  {d.actual && <> • Actual: <span className="font-mono">${d.actual.totalUsd.toFixed(2)}</span></>}
                </div>
                {d.settlementStatus === 'REFUND_DUE' && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[11px]">
                    REFUND DUE: ${d.refundUsd.toFixed(2)} ({d.dayDifference}d early)
                  </span>
                )}
                {d.settlementStatus === 'EXTRA_PAYMENT_DUE' && (
                  <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[11px]">
                    EXTRA PAYMENT: ${d.extraPayableUsd.toFixed(2)} (+{d.dayDifference}d late)
                  </span>
                )}
                {d.settlementStatus === 'SETTLED' && (
                  <span className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-800 font-extrabold text-[11px]">
                    SETTLED / EXACT
                  </span>
                )}
              </div>
            );
          })()}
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
