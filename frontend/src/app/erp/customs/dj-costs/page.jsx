'use client';

import { useEffect, useState } from 'react';
import { Save, FileSpreadsheet } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

const USD_FIELDS = [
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
  ['doct', 'Doct ($)'],
];

const EMPTY_COSTS = Object.fromEntries(USD_FIELDS.map(([k]) => [k, 0]));

export default function DjiboutiCostSheetPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [costs, setCosts] = useState({ ...EMPTY_COSTS, agentTariff: 'Alpha', exchangeRate: 161.81, transportEtb: 0, returnDate: '', tillDate: '', djInvDate: '' });
  const [saving, setSaving] = useState(false);

  const loadJob = (job) => {
    if (!job) return;
    setSelectedId(job.id);
    const d = job.djCosts || {};
    const retDate = job.returnDate || job.tillDate || '';
    setCosts({
      ...EMPTY_COSTS,
      ...Object.fromEntries(USD_FIELDS.map(([k]) => [k, Number(d[k] || 0)])),
      agentTariff: d.agentTariff || job.djAgent || 'Alpha',
      exchangeRate: Number(d.exchangeRate || job.exchangeRate || 161.81),
      transportEtb: Number(d.transportEtb || 0),
      returnDate: retDate,
      tillDate: retDate,
      djInvDate: job.djInvDate || ''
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

  const handleAgentChange = (agent) => {
    const updated = { ...costs, agentTariff: agent };
    if (agent === 'NIFAN') {
      updated.agentFee = 150;
      updated.declaration = 50;
      updated.portCharges = 120;
      updated.ectn = 60;
      updated.service = 100;
    } else if (agent === 'Alpha') {
      updated.agentFee = 120;
      updated.declaration = 40;
      updated.portCharges = 100;
    }
    setCosts(updated);
  };

  const totalUsd = USD_FIELDS.reduce((s, [k]) => s + (Number(costs[k]) || 0), 0);
  const totalEtb = totalUsd * (Number(costs.exchangeRate) || 0) + (Number(costs.transportEtb) || 0);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedId) return showToast('Select a File Ref No.', 'error');
    setSaving(true);
    try {
      await api.put(`/api/jobs/${encodeURIComponent(selectedId)}/dj-costs`, {
        ...costs,
        tillDate: costs.returnDate
      });
      showToast('Djibouti Cost Sheet saved & synced to Job Expenses', 'success');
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
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Djibouti Port &amp; Loading Cost Sheet (ONLY DJ)</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Standalone USD/ETB cost matrix synced directly to the selected File Ref No. expenses.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-xs">
        <div className="flex-1 max-w-md">
          <label className="block font-bold text-slate-600 mb-1">Select File Ref No.</label>
          <select
            value={selectedId}
            onChange={(e) => loadJob(jobs.find((j) => j.id === e.target.value))}
            className="w-full h-10 px-3 rounded-xl border border-slate-300 font-mono font-bold text-slate-800 outline-none focus:border-[#c28b00]"
          >
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>{j.fileRefNumber} — {j.consignee?.name || 'Client'}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-4">
          <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200">
            <div className="text-[10px] font-bold text-amber-700 uppercase">Total USD</div>
            <div className="text-lg font-extrabold font-mono text-slate-900">${totalUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-[10px] font-bold text-emerald-700 uppercase">Total ETB</div>
            <div className="text-lg font-extrabold font-mono text-emerald-800">{totalEtb.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5 text-xs">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 font-extrabold text-sm text-slate-800">
          <FileSpreadsheet className="w-4 h-4 text-[#c28b00]" />
          <span>USD Cost Breakdown ({costs.agentTariff || 'Alpha'})</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {USD_FIELDS.map(([key, label]) => (
            <div key={key}>
              <label className="block font-bold text-slate-600 mb-1">{label}</label>
              <input
                type="number"
                step="0.01"
                value={costs[key]}
                onChange={(e) => setCosts({ ...costs, [key]: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-mono font-bold"
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-4 border-t border-slate-100">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Agent / Tariff Structure</label>
            <select value={costs.agentTariff} onChange={(e) => handleAgentChange(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-bold bg-white outline-none">
              <option value="Alpha">Alpha Djibouti Agent</option>
              <option value="NIFAN">NIFAN Djibouti Agent</option>
              <option value="DJIBODDA TRANSIT">DJIBODDA TRANSIT</option>
              <option value="MULTI MODAL">MULTI MODAL</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Exchange Rate (USD → ETB)</label>
            <input type="number" step="0.0001" value={costs.exchangeRate} onChange={(e) => setCosts({ ...costs, exchangeRate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Transport (ETB)</label>
            <input type="number" step="0.01" value={costs.transportEtb} onChange={(e) => setCosts({ ...costs, transportEtb: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">DJ Invoice Date</label>
            <input type="date" value={costs.djInvDate} onChange={(e) => setCosts({ ...costs, djInvDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Return Date</label>
            <input type="date" value={costs.returnDate} onChange={(e) => setCosts({ ...costs, returnDate: e.target.value, tillDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 outline-none font-semibold" />
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-6 h-11 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white font-bold">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save ONLY DJ Cost Sheet'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
