'use client';

import { useEffect, useState, useMemo } from 'react';
import { Save, FileSpreadsheet, Plus, Trash2, Printer, Calculator } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';
import { calculateDemurrage, numberToWordsUsd, DEMURRAGE_SCALES } from '../../../../lib/demurrage';

const ALPHA_USD_FIELDS = [
  ['declaration', 'Declaration ($)'],
  ['demurrage', 'Demurrage ($)'],
  ['service', 'Service Fee ($)'],
  ['portCharges', 'Port Charges ($)'],
  ['agentFee', 'Agent Fee ($)'],
  ['correction', 'Correction ($)'],
  ['capitainerie', 'Capitainerie ($)'],
  ['seal', 'Seal ($)'],
  ['custom', 'Custom ($)'],
  ['ectn', 'ECTN ($)'],
  ['offloading', 'Offloading ($)'],
  ['labour', 'Labour ($)'],
  ['transferCharge', 'Transfer Charge ($)'],
  ['officeCharge', 'Office Charge ($)'],
  ['doct', 'Doct ($)']
];

const EMPTY_ALPHA = Object.fromEntries(ALPHA_USD_FIELDS.map(([k]) => [k, 0]));

const DEFAULT_NIFAN_ITEMS = [
  { num: 1, description: 'Delivery order', reference: '', amountUsd: 0, group: 1 },
  { num: 2, description: 'Container demurrage charge', reference: '', amountUsd: 0, group: 1 },
  { num: 3, description: 'Correction Fee', reference: '', amountUsd: 0, group: 1 },
  { num: 4, description: 'Port Dues Charges', reference: '', amountUsd: 0, group: 1 },
  { num: 5, description: 'Documentation charge', reference: '', amountUsd: 0, group: 1 },
  { num: 6, description: 'Gate pass Djibouti custom', reference: '', amountUsd: 0, group: 1 },
  { num: 7, description: 'Transfer charge', reference: '', amountUsd: 0, group: 1 },
  { num: 8, description: 'Transit service charge & Commission', reference: '', amountUsd: 0, group: 2 }
];

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function DjiboutiCostSheetPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [saving, setSaving] = useState(false);

  // Common meta linked to job
  const [meta, setMeta] = useState({
    djAgent: 'Alpha',
    djAgentOther: '',
    shippingLine: 'CMA CGM',
    containerType: "1*40' HQ",
    arrivalDate: '',
    freeDaysRemaining: 10,
    predictedReturnDate: '',
    actualReturnDate: '',
    demurrageDepositUsd: 0,
    djInvDate: '',
    exchangeRate: 161.81,
    transportEtb: 0
  });

  // Alpha fields
  const [alphaCosts, setAlphaCosts] = useState({ ...EMPTY_ALPHA });
  const [customItems, setCustomItems] = useState([]);
  const [customTier1Rate, setCustomTier1Rate] = useState('');
  const [customTier2Rate, setCustomTier2Rate] = useState('');

  // Nifan Invoice fields (matching Image #1)
  const [nifan, setNifan] = useState({
    freightForwarder: 'ABEMHUT CUSTOMS',
    shipper: '',
    reference: '',
    operationNo: '',
    invoiceNo: '',
    invoiceDate: new Date().toISOString().split('T')[0],
    declarationNoEth: '',
    status: 'OPEN',
    remarks: '',
    djfRate: 175,
    accountNo: '1003552120',
    bankName: 'CAC Bank',
    items: DEFAULT_NIFAN_ITEMS.map((x) => ({ ...x }))
  });

  const activeJob = useMemo(() => jobs.find((j) => j.id === selectedId) || null, [jobs, selectedId]);
  const isNifan = String(meta.djAgent || '').toLowerCase() === 'nifan';
  const displayAgent = meta.djAgent === 'Other' && meta.djAgentOther ? meta.djAgentOther : meta.djAgent;

  const loadJob = (job) => {
    if (!job) return;
    setSelectedId(job.id);
    const d = job.djCosts || {};
    const agent = d.agentType || job.djAgent || 'Alpha';

    setMeta({
      djAgent: agent,
      djAgentOther: job.djAgentOther || '',
      shippingLine: job.shippingLine || 'CMA CGM',
      containerType: job.containerType || "1*40' HQ",
      arrivalDate: job.arrivalDate || '',
      freeDaysRemaining: job.freeDaysRemaining ?? 10,
      predictedReturnDate: job.predictedReturnDate || job.returnDate || job.tillDate || '',
      actualReturnDate: job.actualReturnDate || '',
      demurrageDepositUsd: Number(job.demurrageDepositUsd || 0),
      djInvDate: job.djInvDate || '',
      exchangeRate: Number(d.exchangeRate || job.exchangeRate || 161.81),
      transportEtb: Number(d.transportEtb || 0)
    });

    setAlphaCosts({
      ...EMPTY_ALPHA,
      ...Object.fromEntries(ALPHA_USD_FIELDS.map(([k]) => [k, Number(d[k] || 0)]))
    });
    setCustomItems(Array.isArray(d.customItems) ? d.customItems.map((it) => ({ ...it })) : []);
    setCustomTier1Rate('');
    setCustomTier2Rate('');

    const ni = d.nifanInvoice;
    setNifan({
      freightForwarder: ni?.freightForwarder || 'ABEMHUT CUSTOMS',
      shipper: ni?.shipper || job.exporterName || '',
      reference: ni?.reference || '',
      operationNo: ni?.operationNo || job.fileRefNumber || '',
      invoiceNo: ni?.invoiceNo || '',
      invoiceDate: ni?.invoiceDate || job.djInvDate || new Date().toISOString().split('T')[0],
      declarationNoEth: ni?.declarationNoEth || job.declaration?.decNumber || '',
      status: ni?.status || 'OPEN',
      remarks: ni?.remarks || '',
      djfRate: Number(ni?.djfRate) || 175,
      accountNo: ni?.accountNo || '1003552120',
      bankName: ni?.bankName || 'CAC Bank',
      items: Array.isArray(ni?.items) && ni.items.length > 0
        ? ni.items.map((x) => ({ ...x }))
        : DEFAULT_NIFAN_ITEMS.map((x) => ({ ...x }))
    });
  };

  useEffect(() => {
    api.get('/api/jobs').then((list) => {
      if (Array.isArray(list) && list.length > 0) {
        setJobs(list);
        loadJob(list[0]);
      }
    }).catch(() => {});
  }, []);

  // Real-time tiered demurrage calculation
  const dem = useMemo(() => calculateDemurrage({
    shippingLine: meta.shippingLine,
    containerType: meta.containerType,
    arrivalDate: meta.arrivalDate,
    freeDays: meta.freeDaysRemaining,
    predictedReturnDate: meta.predictedReturnDate,
    actualReturnDate: meta.actualReturnDate,
    depositUsd: meta.demurrageDepositUsd,
    customTier1Rate,
    customTier2Rate
  }), [meta.shippingLine, meta.containerType, meta.arrivalDate, meta.freeDaysRemaining, meta.predictedReturnDate, meta.actualReturnDate, meta.demurrageDepositUsd, customTier1Rate, customTier2Rate]);

  // Dynamic "+ Other (Specify)" helpers
  const addOtherRow = () => {
    setCustomItems((prev) => [...prev, { id: `oth-${Date.now()}`, label: '', reference: '', amountUsd: 0 }]);
  };
  const updateOtherRow = (idx, key, val) => {
    setCustomItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [key]: val } : it)));
  };
  const removeOtherRow = (idx) => {
    setCustomItems((prev) => prev.filter((_, i) => i !== idx));
  };
  const customTotalUsd = customItems.reduce((s, it) => s + (Number(it.amountUsd) || 0), 0);

  // Totals for Alpha
  const alphaBaseUsd = ALPHA_USD_FIELDS.reduce((s, [k]) => s + (Number(alphaCosts[k]) || 0), 0);
  const alphaTotalUsd = alphaBaseUsd + customTotalUsd;

  // Totals for Nifan
  const nifanSubTotal1 = nifan.items.filter((it) => Number(it.group) === 1).reduce((s, it) => s + (Number(it.amountUsd) || 0), 0);
  const nifanSubTotal2 = nifan.items.filter((it) => Number(it.group) !== 1).reduce((s, it) => s + (Number(it.amountUsd) || 0), 0);
  const nifanTotalUsd = nifanSubTotal1 + nifanSubTotal2 + customTotalUsd;

  const grandTotalUsd = isNifan ? nifanTotalUsd : alphaTotalUsd;
  const grandTotalEtb = grandTotalUsd * (Number(meta.exchangeRate) || 0) + (Number(meta.transportEtb) || 0);

  const applyDemurrageToCost = () => {
    const val = dem.actual ? dem.actual.totalUsd : dem.predicted.totalUsd;
    if (isNifan) {
      setNifan((prev) => ({
        ...prev,
        remarks: `Demurrage is estimated based on ${dem.lineLabel} Scale (${dem.sizeKey}").`,
        items: prev.items.map((it) => (it.num === 2 ? { ...it, amountUsd: val } : it))
      }));
    } else {
      setAlphaCosts((prev) => ({ ...prev, demurrage: val }));
    }
    showToast(`Applied $${val.toFixed(2)} demurrage (${dem.lineLabel})`, 'success');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedId) return showToast('Select a File Ref No.', 'error');
    setSaving(true);
    try {
      const resolvedReturn = meta.actualReturnDate || meta.predictedReturnDate || '';
      const payload = {
        agentType: meta.djAgent,
        ...alphaCosts,
        customItems,
        nifanInvoice: isNifan ? { ...nifan, subTotal1: nifanSubTotal1, subTotal2: nifanSubTotal2 } : null,
        demurrageSummary: {
          lineLabel: dem.lineLabel,
          sizeKey: dem.sizeKey,
          freeDays: dem.freeDays,
          freeDetentionEndDate: dem.freeDetentionEndDate,
          predictedUsd: dem.predicted.totalUsd,
          actualUsd: dem.actual?.totalUsd ?? null,
          dayDifference: dem.dayDifference,
          refundUsd: dem.refundUsd,
          extraPayableUsd: dem.extraPayableUsd,
          settlementStatus: dem.settlementStatus
        },
        exchangeRate: Number(meta.exchangeRate) || 161.81,
        transportEtb: Number(meta.transportEtb) || 0,
        returnDate: resolvedReturn,
        tillDate: resolvedReturn,
        predictedReturnDate: meta.predictedReturnDate,
        actualReturnDate: meta.actualReturnDate,
        demurrageDepositUsd: Number(meta.demurrageDepositUsd) || 0,
        djInvDate: meta.djInvDate || nifan.invoiceDate
      };

      await api.put(`/api/jobs/${encodeURIComponent(selectedId)}/dj-costs`, payload);
      showToast(`${isNifan ? 'NIFAN Invoice' : 'Alpha Cost Sheet'} saved & synced to Job Expenses`, 'success');
      const updated = await api.get('/api/jobs');
      if (Array.isArray(updated)) setJobs(updated);
    } catch (err) {
      showToast(err.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const containersText = activeJob?.containers?.length
    ? activeJob.containers.map((c) => c.containerNumber).filter(Boolean).join(', ')
    : (activeJob?.containerNumber || 'PENDING');

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {isNifan ? 'Djibouti Cost Sheet — NIFAN Transit & Transport Invoice' : `Djibouti Port & Loading Cost Sheet (${displayAgent || 'Alpha'})`}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Automatically switches between <strong>Alpha</strong> cost matrix and <strong>Nifan</strong> invoice based on the Job&apos;s Transit Agent.
          </p>
        </div>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F2C59] hover:bg-[#1e3a5f] text-white text-xs font-bold shadow-xs shrink-0">
          <Printer className="w-4 h-4 text-[#e5a93c]" />
          <span>Print Sheet</span>
        </button>
      </div>

      {/* File Selector & Totals */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col lg:flex-row lg:items-end justify-between gap-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-2xl">
          <div>
            <label className="block font-bold text-slate-600 mb-1">Select File Ref No.</label>
            <select
              value={selectedId}
              onChange={(e) => loadJob(jobs.find((j) => j.id === e.target.value))}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 font-mono font-bold text-slate-800 outline-none focus:border-[#c28b00]"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.fileRefNumber} — {j.consignee?.name || 'Client'} [{j.djAgent === 'Other' && j.djAgentOther ? j.djAgentOther : (j.djAgent || 'Alpha')}]
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">Active Agent Sheet</label>
            <div className="h-10 px-3 rounded-xl border border-amber-200 bg-amber-50 flex items-center justify-between font-bold text-amber-900">
              <span>{displayAgent || 'Alpha'}</span>
              <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white border border-amber-200">
                {isNifan ? 'Invoice Format' : 'ONLY DJ Format'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200">
            <div className="text-[10px] font-bold text-amber-700 uppercase">Total USD</div>
            <div className="text-lg font-extrabold font-mono text-slate-900">${fmt(grandTotalUsd)}</div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-[10px] font-bold text-emerald-700 uppercase">Total ETB</div>
            <div className="text-lg font-extrabold font-mono text-emerald-800">{fmt(grandTotalEtb)} ETB</div>
          </div>
        </div>
      </div>

      {/* Shared Containers & Return Date / Demurrage Difference Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 font-extrabold text-sm text-slate-800">
            <Calculator className="w-4 h-4 text-[#c28b00]" />
            <span>Containers &amp; Return Date — Demurrage Difference &amp; Settlement</span>
          </div>
          <button
            type="button"
            onClick={applyDemurrageToCost}
            className="no-print px-3 py-1.5 rounded-lg bg-[#1e3a5f] hover:bg-[#0F2C59] text-white font-bold text-[11px]"
          >
            Apply to Demurrage Cost
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="block font-bold text-slate-600 mb-1">Shipping Line</label>
            <select value={meta.shippingLine} onChange={(e) => setMeta({ ...meta, shippingLine: e.target.value })} className="w-full h-9 px-2.5 rounded-lg border border-slate-300 font-bold">
              {Object.keys(DEMURRAGE_SCALES).map((k) => <option key={k} value={k}>{DEMURRAGE_SCALES[k].label}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">Container Type</label>
            <input value={meta.containerType} onChange={(e) => setMeta({ ...meta, containerType: e.target.value })} className="w-full h-9 px-2.5 rounded-lg border border-slate-300 font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">Arrival Date</label>
            <input type="date" value={meta.arrivalDate} onChange={(e) => setMeta({ ...meta, arrivalDate: e.target.value })} className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">Free Days</label>
            <input type="number" value={meta.freeDaysRemaining} onChange={(e) => setMeta({ ...meta, freeDaysRemaining: e.target.value })} className="w-full h-9 px-2.5 rounded-lg border border-slate-300 font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">Predicted Return Date</label>
            <input type="date" value={meta.predictedReturnDate} onChange={(e) => setMeta({ ...meta, predictedReturnDate: e.target.value })} className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">Actual Return Date</label>
            <input type="date" value={meta.actualReturnDate} onChange={(e) => setMeta({ ...meta, actualReturnDate: e.target.value })} className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div>
            <label className="block font-bold text-slate-600 mb-1">Demurrage Deposit (USD)</label>
            <input type="number" step="0.01" value={meta.demurrageDepositUsd} onChange={(e) => setMeta({ ...meta, demurrageDepositUsd: e.target.value })} className="w-full h-9 px-2.5 rounded-lg border border-slate-300 font-mono font-bold" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">Tier 1 Override ($/day, first 7d)</label>
            <input type="number" step="0.01" value={customTier1Rate} onChange={(e) => setCustomTier1Rate(e.target.value)} placeholder={`Auto (${dem.sizeKey}": $${dem.sizeKey === '40' ? dem.tiers[0]?.rate40 : dem.tiers[0]?.rate20})`} className="w-full h-9 px-2.5 rounded-lg border border-slate-300 font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">Tier 2 Override ($/day, day 8+)</label>
            <input type="number" step="0.01" value={customTier2Rate} onChange={(e) => setCustomTier2Rate(e.target.value)} placeholder={dem.tiers[1] ? `Auto (${dem.sizeKey}": $${dem.sizeKey === '40' ? dem.tiers[1]?.rate40 : dem.tiers[1]?.rate20})` : 'N/A'} className="w-full h-9 px-2.5 rounded-lg border border-slate-300 font-mono" />
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-center">
            <div className="text-[10px] font-bold text-slate-500 uppercase">Demurrage Difference</div>
            <div className="font-mono font-extrabold text-sm mt-0.5">
              {dem.settlementStatus === 'REFUND_DUE' && <span className="text-emerald-700">REFUND ${fmt(dem.refundUsd)} ({dem.dayDifference}d)</span>}
              {dem.settlementStatus === 'EXTRA_PAYMENT_DUE' && <span className="text-rose-600">EXTRA ${fmt(dem.extraPayableUsd)} (+{dem.dayDifference}d)</span>}
              {dem.settlementStatus === 'SETTLED' && <span className="text-slate-700">SETTLED ($0.00)</span>}
              {dem.settlementStatus === 'PENDING' && <span className="text-amber-700">Pred: ${fmt(dem.predicted.totalUsd)}</span>}
            </div>
          </div>
        </div>

        {(dem.predicted.breakdown.length > 0 || (dem.actual && dem.actual.breakdown.length > 0)) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-[11px]">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="font-bold text-slate-700 mb-1">Predicted Breakdown ({dem.predicted.chargeableDays} chargeable day(s))</div>
              {dem.predicted.breakdown.map((b, i) => (
                <div key={i} className="flex justify-between font-mono text-slate-600">
                  <span>{b.label} ({b.days}d × ${b.rate})</span>
                  <span className="font-bold text-slate-900">${fmt(b.subtotal)}</span>
                </div>
              ))}
            </div>
            {dem.actual && (
              <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200">
                <div className="font-bold text-slate-700 mb-1">Actual Breakdown ({dem.actual.chargeableDays} chargeable day(s))</div>
                {dem.actual.breakdown.map((b, i) => (
                  <div key={i} className="flex justify-between font-mono text-slate-600">
                    <span>{b.label} ({b.days}d × ${b.rate})</span>
                    <span className="font-bold text-slate-900">${fmt(b.subtotal)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Form: switches between Alpha & Nifan */}
      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {!isNifan ? (
          /* ======================= CASE A: ALPHA / MULTIMODAL / OTHER ======================= */
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 font-extrabold text-sm text-slate-800">
                <FileSpreadsheet className="w-4 h-4 text-[#c28b00]" />
                <span>ONLY DJ Cost Breakdown ({displayAgent || 'Alpha'}) — USD</span>
              </div>
              <span className="text-[11px] font-mono font-bold text-slate-500">
                Container: {containersText} • {meta.containerType}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              {ALPHA_USD_FIELDS.map(([key, label]) => (
                <div key={key}>
                  <label className="block font-bold text-slate-600 mb-1">{label}</label>
                  <input
                    type="number"
                    step="0.01"
                    value={alphaCosts[key]}
                    onChange={(e) => setAlphaCosts({ ...alphaCosts, [key]: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono font-bold"
                  />
                </div>
              ))}
            </div>

            {/* + Other (Specify) Custom Extra Cost Rows */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-800">Other Costs (Specify) — Displayed in Summary Columns</h3>
                <button type="button" onClick={addOtherRow} className="no-print inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 font-bold hover:bg-amber-100">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Other (Specify)</span>
                </button>
              </div>
              {customItems.length === 0 ? (
                <p className="text-[11px] text-slate-400">No extra custom costs added. Click &ldquo;Add Other (Specify)&rdquo; to include additional charges.</p>
              ) : (
                <div className="space-y-2">
                  {customItems.map((it, idx) => (
                    <div key={it.id || idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        value={it.label}
                        onChange={(e) => updateOtherRow(idx, 'label', e.target.value)}
                        placeholder="Cost Description (e.g. Scanner Fee)"
                        className="sm:col-span-5 h-9 px-3 rounded-lg border border-slate-300 outline-none focus:border-[#c28b00]"
                      />
                      <input
                        value={it.reference || ''}
                        onChange={(e) => updateOtherRow(idx, 'reference', e.target.value)}
                        placeholder="Reference (optional)"
                        className="sm:col-span-3 h-9 px-3 rounded-lg border border-slate-300 outline-none font-mono"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={it.amountUsd}
                        onChange={(e) => updateOtherRow(idx, 'amountUsd', e.target.value)}
                        placeholder="USD"
                        className="sm:col-span-3 h-9 px-3 rounded-lg border border-slate-300 font-mono font-bold outline-none focus:border-[#c28b00]"
                      />
                      <button type="button" onClick={() => removeOtherRow(idx)} className="sm:col-span-1 h-9 rounded-lg text-rose-500 hover:bg-rose-50 flex items-center justify-center">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Exchange Rate (USD → ETB)</label>
                <input type="number" step="0.0001" value={meta.exchangeRate} onChange={(e) => setMeta({ ...meta, exchangeRate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Transport (ETB)</label>
                <input type="number" step="0.01" value={meta.transportEtb} onChange={(e) => setMeta({ ...meta, transportEtb: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">DJ Invoice Date</label>
                <input type="date" value={meta.djInvDate} onChange={(e) => setMeta({ ...meta, djInvDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300" />
              </div>
            </div>
          </div>
        ) : (
          /* ======================= CASE B: NIFAN TRANSIT & TRANSPORT INVOICE ======================= */
          <div className="bg-white rounded-2xl border-2 border-slate-300 p-6 sm:p-8 shadow-sm space-y-5">
            {/* Invoice Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#0F2C59] pb-4">
              <div>
                <div className="text-2xl font-black text-[#0F2C59] tracking-tight">NIFAN TRANSIT &amp; TRANSPORT</div>
                <div className="text-[11px] font-semibold text-slate-500 mt-0.5">Mob: +25377814467 • email: fktefera@yahoo.com</div>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-xl font-black uppercase tracking-widest text-slate-900">INVOICE</div>
                <div className="text-[11px] font-mono text-slate-500">Ref: {activeJob?.fileRefNumber || '—'}</div>
              </div>
            </div>

            {/* Metadata Grid (matching Image #1) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-slate-300 rounded-lg overflow-hidden divide-y divide-slate-200">
                <div className="grid grid-cols-3"><span className="bg-slate-50 px-3 py-2 font-bold">Consignee</span><span className="col-span-2 px-3 py-2 font-bold text-slate-900">{activeJob?.consignee?.name || '—'}</span></div>
                <div className="grid grid-cols-3"><span className="bg-slate-50 px-3 py-2 font-bold">Reference</span><input value={nifan.reference} onChange={(e) => setNifan({ ...nifan, reference: e.target.value })} className="col-span-2 px-3 py-1.5 outline-none" /></div>
                <div className="grid grid-cols-3"><span className="bg-slate-50 px-3 py-2 font-bold">Description</span><span className="col-span-2 px-3 py-2">{meta.containerType} {activeJob?.cargoDescription || ''}</span></div>
                <div className="grid grid-cols-3"><span className="bg-slate-50 px-3 py-2 font-bold">B/L</span><span className="col-span-2 px-3 py-2 font-mono font-bold">{activeJob?.blNumber || 'PENDING'}</span></div>
                <div className="grid grid-cols-3"><span className="bg-slate-50 px-3 py-2 font-bold">Operation No.</span><input value={nifan.operationNo} onChange={(e) => setNifan({ ...nifan, operationNo: e.target.value })} className="col-span-2 px-3 py-1.5 font-mono outline-none" /></div>
                <div className="grid grid-cols-3"><span className="bg-slate-50 px-3 py-2 font-bold">Container No.</span><span className="col-span-2 px-3 py-2 font-mono text-[11px]">{containersText}</span></div>
              </div>

              <div className="border border-slate-300 rounded-lg overflow-hidden divide-y divide-slate-200">
                <div className="grid grid-cols-3"><span className="bg-slate-50 px-3 py-2 font-bold">Freight Forwarder</span><input value={nifan.freightForwarder} onChange={(e) => setNifan({ ...nifan, freightForwarder: e.target.value })} className="col-span-2 px-3 py-1.5 font-bold outline-none" /></div>
                <div className="grid grid-cols-3"><span className="bg-slate-50 px-3 py-2 font-bold">Shipper</span><input value={nifan.shipper} onChange={(e) => setNifan({ ...nifan, shipper: e.target.value })} className="col-span-2 px-3 py-1.5 outline-none" /></div>
                <div className="grid grid-cols-3"><span className="bg-slate-50 px-3 py-2 font-bold">Invoice N°</span><input value={nifan.invoiceNo} onChange={(e) => setNifan({ ...nifan, invoiceNo: e.target.value })} placeholder="00258/26/IMP" className="col-span-2 px-3 py-1.5 font-mono font-bold outline-none" /></div>
                <div className="grid grid-cols-3"><span className="bg-slate-50 px-3 py-2 font-bold">Date</span><input type="date" value={nifan.invoiceDate} onChange={(e) => setNifan({ ...nifan, invoiceDate: e.target.value })} className="col-span-2 px-3 py-1.5 outline-none" /></div>
                <div className="grid grid-cols-3"><span className="bg-slate-50 px-3 py-2 font-bold">Declaration No ETH</span><input value={nifan.declarationNoEth} onChange={(e) => setNifan({ ...nifan, declarationNoEth: e.target.value })} className="col-span-2 px-3 py-1.5 font-mono outline-none" /></div>
                <div className="grid grid-cols-3">
                  <span className="bg-slate-50 px-3 py-2 font-bold">Status</span>
                  <select value={nifan.status} onChange={(e) => setNifan({ ...nifan, status: e.target.value })} className="col-span-2 px-3 py-1.5 font-bold outline-none">
                    <option value="OPEN">OPEN</option>
                    <option value="CLOSED">CLOSED</option>
                    <option value="PAID">PAID</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Remarks */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 border border-slate-300 rounded-lg px-3 py-2">
              <span className="font-extrabold text-slate-700 uppercase shrink-0">Remarks:</span>
              <input value={nifan.remarks} onChange={(e) => setNifan({ ...nifan, remarks: e.target.value })} placeholder="e.g. Demurrage estimation based on Maersk Scale." className="flex-1 outline-none" />
            </div>

            {/* Invoice Line Items Table */}
            <div className="border border-slate-300 rounded-lg overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 border-b border-slate-300 text-slate-800 uppercase text-[10px] font-extrabold">
                  <tr>
                    <th className="px-3 py-2.5 w-10">#</th>
                    <th className="px-3 py-2.5">Description</th>
                    <th className="px-3 py-2.5 w-48">Reference</th>
                    <th className="px-3 py-2.5 w-40 text-right">Amount USD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {nifan.items.filter((it) => Number(it.group) === 1).map((it) => (
                    <tr key={it.num}>
                      <td className="px-3 py-2 font-mono font-bold text-slate-500">{it.num}</td>
                      <td className="px-3 py-2 font-semibold text-slate-900">{it.description}</td>
                      <td className="px-3 py-1.5">
                        <input
                          value={it.reference}
                          onChange={(e) => setNifan((prev) => ({ ...prev, items: prev.items.map((x) => (x.num === it.num ? { ...x, reference: e.target.value } : x)) }))}
                          className="w-full h-8 px-2 border border-slate-200 rounded font-mono outline-none"
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <input
                          type="number"
                          step="0.01"
                          value={it.amountUsd}
                          onChange={(e) => setNifan((prev) => ({ ...prev, items: prev.items.map((x) => (x.num === it.num ? { ...x, amountUsd: e.target.value } : x)) }))}
                          className="w-full h-8 px-2 border border-slate-200 rounded font-mono font-bold text-right outline-none focus:border-[#c28b00]"
                        />
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-extrabold">
                    <td colSpan={3} className="px-3 py-2.5 text-right uppercase">Sub Total 1</td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-900">${fmt(nifanSubTotal1)}</td>
                  </tr>
                  {nifan.items.filter((it) => Number(it.group) !== 1).map((it) => (
                    <tr key={it.num}>
                      <td className="px-3 py-2 font-mono font-bold text-slate-500">{it.num}</td>
                      <td className="px-3 py-2 font-semibold text-slate-900">{it.description}</td>
                      <td className="px-3 py-1.5">
                        <input
                          value={it.reference}
                          onChange={(e) => setNifan((prev) => ({ ...prev, items: prev.items.map((x) => (x.num === it.num ? { ...x, reference: e.target.value } : x)) }))}
                          className="w-full h-8 px-2 border border-slate-200 rounded font-mono outline-none"
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <input
                          type="number"
                          step="0.01"
                          value={it.amountUsd}
                          onChange={(e) => setNifan((prev) => ({ ...prev, items: prev.items.map((x) => (x.num === it.num ? { ...x, amountUsd: e.target.value } : x)) }))}
                          className="w-full h-8 px-2 border border-slate-200 rounded font-mono font-bold text-right outline-none focus:border-[#c28b00]"
                        />
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-extrabold">
                    <td colSpan={3} className="px-3 py-2.5 text-right uppercase">Sub Total 2</td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-900">${fmt(nifanSubTotal2)}</td>
                  </tr>
                  {customItems.map((it, idx) => (
                    <tr key={it.id || idx}>
                      <td className="px-3 py-2 font-mono text-amber-700">+</td>
                      <td className="px-3 py-1.5">
                        <input value={it.label} onChange={(e) => updateOtherRow(idx, 'label', e.target.value)} placeholder="Other (Specify)" className="w-full h-8 px-2 border border-slate-200 rounded outline-none" />
                      </td>
                      <td className="px-3 py-1.5">
                        <input value={it.reference || ''} onChange={(e) => updateOtherRow(idx, 'reference', e.target.value)} className="w-full h-8 px-2 border border-slate-200 rounded font-mono outline-none" />
                      </td>
                      <td className="px-3 py-1.5 flex items-center gap-1">
                        <input type="number" step="0.01" value={it.amountUsd} onChange={(e) => updateOtherRow(idx, 'amountUsd', e.target.value)} className="w-full h-8 px-2 border border-slate-200 rounded font-mono font-bold text-right outline-none" />
                        <button type="button" onClick={() => removeOtherRow(idx)} className="no-print text-rose-500 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#0F2C59] text-white font-black text-sm">
                    <td colSpan={3} className="px-3 py-3 text-right">
                      Total USD <span className="text-[11px] font-mono text-[#e5a93c] ml-2">($1 = {nifan.djfRate} DJF)</span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono">${fmt(nifanTotalUsd)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="no-print flex justify-start">
              <button type="button" onClick={addOtherRow} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 font-bold hover:bg-amber-100">
                <Plus className="w-3.5 h-3.5" />
                <span>Add Other (Specify) Row</span>
              </button>
            </div>

            {/* Amount in Words & Bank Details */}
            <div className="border border-slate-300 rounded-lg p-4 space-y-2 bg-slate-50">
              <div className="text-[11px] font-extrabold text-slate-900">
                AMOUNT IN WORD: <span className="font-mono text-[#0F2C59]">{numberToWordsUsd(nifanTotalUsd)}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200 text-[11px]">
                <div><label className="font-bold text-slate-500 block">Account No.</label><input value={nifan.accountNo} onChange={(e) => setNifan({ ...nifan, accountNo: e.target.value })} className="w-full h-8 px-2 bg-white border border-slate-300 rounded font-mono font-bold" /></div>
                <div><label className="font-bold text-slate-500 block">Bank Name</label><input value={nifan.bankName} onChange={(e) => setNifan({ ...nifan, bankName: e.target.value })} className="w-full h-8 px-2 bg-white border border-slate-300 rounded font-bold" /></div>
                <div><label className="font-bold text-slate-500 block">$1 → DJF Rate</label><input type="number" step="0.01" value={nifan.djfRate} onChange={(e) => setNifan({ ...nifan, djfRate: e.target.value })} className="w-full h-8 px-2 bg-white border border-slate-300 rounded font-mono font-bold" /></div>
                <div><label className="font-bold text-slate-500 block">USD → ETB Rate</label><input type="number" step="0.0001" value={meta.exchangeRate} onChange={(e) => setMeta({ ...meta, exchangeRate: e.target.value })} className="w-full h-8 px-2 bg-white border border-slate-300 rounded font-mono font-bold" /></div>
              </div>
            </div>
          </div>
        )}

        <div className="no-print flex justify-end">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-6 h-11 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white font-bold shadow-xs">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : isNifan ? 'Save NIFAN Invoice & Sync' : 'Save ONLY DJ Cost Sheet & Sync'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
