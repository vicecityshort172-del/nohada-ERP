'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Search, ChevronDown, Plus, Trash2, SlidersHorizontal } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

interface ExtraContainer {
  containerNumber: string;
  containerType: string;
  sealNumber: string;
}

interface JobShipment {
  id: string;
  fileRefNumber: string;
  consignee?: { name?: string; tin?: string };
  operationPort?: string;
  blNumber?: string;
  permitNo?: string;
  mark?: string;
  shippingLine?: string;
  deliveryTerms?: string;
  exporterName?: string;
  exchangeRate?: number;
  vesselName?: string;
  voyageNumber?: string;
  cargoDescription?: string;
  packageQty?: number;
  grossWeightKg?: number;
  containerNumber?: string;
  containerOpeningNo?: string;
  containerType?: string;
  sealNumber?: string;
  arrivalDate?: string;
  freeDaysRemaining?: number;
  returnDate?: string;
  tillDate?: string;
  transportDoct?: string;
  containers?: ExtraContainer[];
}

export default function ShipmentPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState<JobShipment[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [selectedJob, setSelectedJob] = useState<JobShipment | null>(null);
  const [refQuery, setRefQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [blNumber, setBlNumber] = useState('');
  const [permitNo, setPermitNo] = useState('');
  const [mark, setMark] = useState('CY/TO CY');
  const [shippingLine, setShippingLine] = useState('CMA CGM');
  const [deliveryTerms, setDeliveryTerms] = useState('FOB');
  const [exporterName, setExporterName] = useState('');
  const [exchangeRate, setExchangeRate] = useState('');
  const [vesselName, setVesselName] = useState('');
  const [voyageNumber, setVoyageNumber] = useState('');

  const [cargoDescription, setCargoDescription] = useState('');
  const [packageQty, setPackageQty] = useState('');
  const [grossWeightKg, setGrossWeightKg] = useState('');
  const [containerNumber, setContainerNumber] = useState('');
  const [containerOpeningNo, setContainerOpeningNo] = useState('');
  const [containerType, setContainerType] = useState("1*20' GP");
  const [containerTypeOther, setContainerTypeOther] = useState('');
  const [sealNumber, setSealNumber] = useState('');
  const [arrivalDate, setArrivalDate] = useState('');
  const [freeDaysRemaining, setFreeDaysRemaining] = useState('14');
  const [returnDate, setReturnDate] = useState('');
  const [transportDoct, setTransportDoct] = useState('');
  const [extraContainers, setExtraContainers] = useState<ExtraContainer[]>([]);

  useEffect(() => {
    apiFetch<JobShipment[]>('/api/jobs').then((d) => setJobs(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const handleSelectJob = (j: JobShipment) => {
    setSelectedId(j.id);
    setSelectedJob(j);
    setRefQuery(`${j.fileRefNumber} — ${j.consignee?.name || 'N/A'}`);
    setDropdownOpen(false);

    setBlNumber(j.blNumber || '');
    setPermitNo(j.permitNo || '');
    setMark(j.mark || 'CY/TO CY');
    setShippingLine(j.shippingLine || 'CMA CGM');
    setDeliveryTerms(j.deliveryTerms || 'FOB');
    setExporterName(j.exporterName || '');
    setExchangeRate(j.exchangeRate ? String(j.exchangeRate) : '');
    setVesselName(j.vesselName || '');
    setVoyageNumber(j.voyageNumber || '');
    setCargoDescription(j.cargoDescription || '');
    setPackageQty(j.packageQty ? String(j.packageQty) : '');
    setGrossWeightKg(j.grossWeightKg ? String(j.grossWeightKg) : '');
    setContainerNumber(j.containerNumber || '');
    setContainerOpeningNo(j.containerOpeningNo || '');
    const cType = j.containerType || "1*20' GP";
    if (["1*20' GP", "1*40' HQ", "45' HC", "1*40' GP", "42GP", "20GP"].includes(cType)) {
      setContainerType(cType);
      setContainerTypeOther('');
    } else {
      setContainerType('Other');
      setContainerTypeOther(cType);
    }
    setSealNumber(j.sealNumber || '');
    setArrivalDate(j.arrivalDate || '');
    setFreeDaysRemaining(String(j.freeDaysRemaining ?? 14));
    setReturnDate(j.returnDate || j.tillDate || '');
    setTransportDoct(j.transportDoct || '');
    setExtraContainers(Array.isArray(j.containers) ? j.containers.slice(1) : []);
  };

  const recalcReturnDate = (arr: string, days: string) => {
    if (!arr) return;
    const d = new Date(arr);
    if (isNaN(d.getTime())) return;
    d.setDate(d.getDate() + (Number(days) || 14));
    setReturnDate(d.toISOString().split('T')[0]);
  };

  const filteredJobs = jobs.filter((j) => {
    const q = refQuery.toLowerCase().trim();
    if (!q || (selectedJob && q === `${selectedJob.fileRefNumber} — ${selectedJob.consignee?.name || 'N/A'}`.toLowerCase())) {
      return true;
    }
    return (
      (j.fileRefNumber || '').toLowerCase().includes(q) ||
      (j.consignee?.name || '').toLowerCase().includes(q) ||
      (j.consignee?.tin || '').toLowerCase().includes(q) ||
      (j.operationPort || '').toLowerCase().includes(q)
    );
  });

  const handleSave = async () => {
    if (!selectedId) {
      showToast('Please select a File Ref No. first.', 'warning');
      return;
    }
    const finalContainerType = containerType === 'Other' ? (containerTypeOther.trim() || 'Custom Container') : containerType;
    try {
      await apiFetch(`/api/jobs/${encodeURIComponent(selectedId)}/shipment`, {
        method: 'PUT',
        body: JSON.stringify({
          blNumber,
          permitNo,
          mark,
          shippingLine,
          deliveryTerms,
          exporterName,
          exchangeRate: Number(exchangeRate) || null,
          vesselName,
          voyageNumber,
          cargoDescription,
          packageQty: Number(packageQty) || 0,
          grossWeightKg: Number(grossWeightKg) || 0,
          containerNumber,
          containerOpeningNo,
          containerType: finalContainerType,
          sealNumber,
          arrivalDate: arrivalDate || null,
          freeDaysRemaining: Number(freeDaysRemaining) || 14,
          returnDate: returnDate || null,
          tillDate: returnDate || null,
          transportDoct,
          containers: [{ containerNumber, containerType: finalContainerType, sealNumber }, ...extraContainers]
        })
      });
      showToast('Shipment, Cargo & Container details saved!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Shipment, Cargo &amp; Container Details</h1>
          <p className="text-xs text-slate-500 mt-1">Select a File Ref No. opened in New Job File, then enter Bill of Lading, Cargo &amp; Container details</p>
        </div>
        <button
          type="button"
          onClick={() => (selectedId ? router.push(`/cockpit?id=${encodeURIComponent(selectedId)}`) : showToast('Select a File Ref No. first', 'warning'))}
          className="border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Open Cockpit</span>
        </button>
      </div>

      {/* Searchable File Ref Combobox */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 relative">
          <label className="block font-bold text-slate-700 mb-1.5">Select File Ref No. (Search by Ref, Consignee, TIN or Port) *</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={refQuery}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setRefQuery(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder="Click or type File Ref No. / Consignee..."
              className="w-full border border-slate-300 rounded-lg pl-9 pr-9 py-2 font-bold text-slate-800 bg-white"
            />
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 p-1 cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
          {dropdownOpen && (
            <div className="absolute z-40 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-64 overflow-y-auto divide-y divide-slate-100">
              {filteredJobs.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => handleSelectJob(j)}
                  className="w-full px-3 py-2 text-left hover:bg-amber-50 flex justify-between"
                >
                  <span className="font-bold text-[#c68a00]">{j.fileRefNumber}</span>
                  <span className="text-slate-700 truncate ml-2">{j.consignee?.name || 'N/A'} ({j.operationPort || 'MOJ'})</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-[#fef9ec] border border-amber-200 rounded-lg px-4 py-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#c68a00] mb-0.5">Linked Master Job File (Consignee &amp; Port)</div>
          <div className="text-slate-700 font-semibold">
            {selectedJob
              ? `${selectedJob.fileRefNumber} · ${selectedJob.consignee?.name || 'N/A'} · TIN: ${selectedJob.consignee?.tin || '—'} · Port: ${selectedJob.operationPort || 'MOJ'}`
              : 'Select a File Ref No. on the left to view Consignee & edit Shipment Details'}
          </div>
        </div>
      </div>

      {/* Card 1: B/L & Shipping */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 font-bold text-sm text-slate-800">
          1. Bill of Lading &amp; Shipping Details
        </div>
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">Bill of Lading (B/L) Number *</label>
            <input value={blNumber} onChange={(e) => setBlNumber(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2 font-mono font-semibold" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Bank Permit No.</label>
            <input value={permitNo} onChange={(e) => setPermitNo(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Shipping Mark</label>
            <select value={mark} onChange={(e) => setMark(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2 bg-white">
              <option value="CY/TO CY">CY / TO CY</option>
              <option value="CO">CO</option>
              <option value="LCL">LCL</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Shipping Line</label>
            <input value={shippingLine} onChange={(e) => setShippingLine(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Delivery Terms</label>
            <select value={deliveryTerms} onChange={(e) => setDeliveryTerms(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2 bg-white">
              <option value="FOB">FOB</option>
              <option value="CIF">CIF</option>
              <option value="CFR">CFR</option>
              <option value="EXW">EXW</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Exporter / Consignor</label>
            <input value={exporterName} onChange={(e) => setExporterName(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Exchange Rate (USD/ETB)</label>
            <input type="number" step="0.0001" value={exchangeRate} onChange={(e) => setExchangeRate(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2" />
          </div>
          <div className="lg:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">Vessel Name</label>
            <input value={vesselName} onChange={(e) => setVesselName(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2" />
          </div>
          <div className="lg:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">Voyage Number</label>
            <input value={voyageNumber} onChange={(e) => setVoyageNumber(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2 font-mono" />
          </div>
        </div>
      </div>

      {/* Card 2: Cargo & Containers */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 font-bold text-sm text-slate-800">
          2. Cargo, Containers &amp; Return Dates
        </div>
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">Cargo / Goods Description</label>
            <input value={cargoDescription} onChange={(e) => setCargoDescription(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Package Qty</label>
            <input type="number" value={packageQty} onChange={(e) => setPackageQty(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Gross Weight (KG)</label>
            <input type="number" value={grossWeightKg} onChange={(e) => setGrossWeightKg(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Container #1 Number *</label>
            <input value={containerNumber} onChange={(e) => setContainerNumber(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Container Opening No.</label>
            <input value={containerOpeningNo} onChange={(e) => setContainerOpeningNo(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Container Type</label>
            <select value={containerType} onChange={(e) => setContainerType(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2 bg-white">
              <option value="1*20' GP">1×20&apos; GP</option>
              <option value="1*40' HQ">1×40&apos; HQ</option>
              <option value="45' HC">45&apos; HC (45 Foot High Cube)</option>
              <option value="1*40' GP">1×40&apos; GP</option>
              <option value="42GP">42GP</option>
              <option value="20GP">20GP</option>
              <option value="Other">Other Container Type...</option>
            </select>
            {containerType === 'Other' && (
              <input
                value={containerTypeOther}
                onChange={(e) => setContainerTypeOther(e.target.value)}
                placeholder="Specify container type..."
                className="w-full mt-2 border border-sky-300 rounded-md px-3 py-1.5 text-xs bg-sky-50/50"
              />
            )}
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Seal Number</label>
            <input value={sealNumber} onChange={(e) => setSealNumber(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Container Arrival Date</label>
            <input
              type="date"
              value={arrivalDate}
              onChange={(e) => {
                setArrivalDate(e.target.value);
                recalcReturnDate(e.target.value, freeDaysRemaining);
              }}
              className="w-full border border-slate-300 rounded-md px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Free Detention Days</label>
            <input
              type="number"
              value={freeDaysRemaining}
              onChange={(e) => {
                setFreeDaysRemaining(e.target.value);
                recalcReturnDate(arrivalDate, e.target.value);
              }}
              className="w-full border border-slate-300 rounded-md px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Return Date (Container Return Expiry)</label>
            <input type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} className="w-full border border-amber-300 bg-amber-50/40 rounded-md px-3 py-2 font-semibold" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Transport Doct / Remarks</label>
            <input value={transportDoct} onChange={(e) => setTransportDoct(e.target.value)} className="w-full border border-slate-300 rounded-md px-3 py-2" />
          </div>

          <div className="lg:col-span-4 border-t border-slate-100 pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 uppercase">Additional Containers</span>
              <button
                type="button"
                onClick={() => setExtraContainers([...extraContainers, { containerNumber: '', containerType: "1*20' GP", sealNumber: '' }])}
                className="inline-flex items-center gap-1 font-bold text-[#c68a00] bg-[#fef9ec] px-3 py-1 rounded-md border border-amber-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Container
              </button>
            </div>
            {extraContainers.map((c, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                <input
                  value={c.containerNumber}
                  onChange={(e) => {
                    const copy = [...extraContainers];
                    copy[idx].containerNumber = e.target.value;
                    setExtraContainers(copy);
                  }}
                  placeholder="Container #"
                  className="border border-slate-300 rounded px-2.5 py-1.5 font-mono"
                />
                <input
                  value={c.containerType}
                  onChange={(e) => {
                    const copy = [...extraContainers];
                    copy[idx].containerType = e.target.value;
                    setExtraContainers(copy);
                  }}
                  placeholder="Type (e.g. 45' HC)"
                  className="border border-slate-300 rounded px-2.5 py-1.5"
                />
                <input
                  value={c.sealNumber}
                  onChange={(e) => {
                    const copy = [...extraContainers];
                    copy[idx].sealNumber = e.target.value;
                    setExtraContainers(copy);
                  }}
                  placeholder="Seal #"
                  className="border border-slate-300 rounded px-2.5 py-1.5 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setExtraContainers(extraContainers.filter((_, i) => i !== idx))}
                  className="text-rose-600 font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Save Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="text-slate-500">
          All changes are saved directly to the selected <strong>File Ref No.</strong> across Cockpit, Djibouti &amp; Customs.
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="bg-[#c68a00] hover:bg-[#a87400] text-white px-6 py-2.5 rounded-lg font-bold inline-flex items-center gap-2 shadow-sm cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Shipment Details</span>
        </button>
      </div>
    </div>
  );
}
