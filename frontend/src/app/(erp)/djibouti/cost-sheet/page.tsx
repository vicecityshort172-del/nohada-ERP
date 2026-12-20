'use client';

import React, { useEffect, useState } from 'react';
import { Ship, DollarSign, AlertTriangle, Folder, Pencil } from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';
import { KpiCard } from '@/components/ui/KpiCard';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

interface DjCosts {
  agentTariff?: string;
  returnDate?: string;
  tillDate?: string;
  djInvDate?: string;
  exchangeRate?: number;
  transportEtb?: number;
  declaration?: number;
  demurrage?: number;
  service?: number;
  portCharges?: number;
  agentFee?: number;
  correction?: number;
  capitainerie?: number;
  seal?: number;
  custom?: number;
  ectn?: number;
  offloading?: number;
  labour?: number;
  transferCharge?: number;
  officeCharge?: number;
  doct?: number;
}

interface DjRow {
  jobId: string;
  fileRefNumber: string;
  division: string;
  consigneeName: string;
  containerNumber: string;
  containerType?: string;
  arrivalDate?: string;
  returnDate?: string;
  tillDate?: string;
  daysToTillDate?: number | null;
  totalUsd: number;
  grandTotalEtb: number;
  djCosts?: DjCosts;
}

const USD_FIELDS: Array<{ key: keyof DjCosts; label: string }> = [
  { key: 'declaration', label: 'Declaration ($)' },
  { key: 'demurrage', label: 'Demurrage ($)' },
  { key: 'service', label: 'Service ($)' },
  { key: 'portCharges', label: 'Port Charges ($)' },
  { key: 'agentFee', label: 'Agent Fee ($)' },
  { key: 'correction', label: 'Correction ($)' },
  { key: 'capitainerie', label: 'Capitainerie ($)' },
  { key: 'seal', label: 'Seal ($)' },
  { key: 'custom', label: 'Custom ($)' },
  { key: 'ectn', label: 'ECTN ($)' },
  { key: 'offloading', label: 'Offloading ($)' },
  { key: 'labour', label: 'Labour ($)' },
  { key: 'transferCharge', label: 'Transfer Charge ($)' },
  { key: 'officeCharge', label: 'Office Charge ($)' },
  { key: 'doct', label: 'Doct ($)' }
];

export default function DjiboutiCostSheetPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<DjRow[]>([]);
  const [search, setSearch] = useState('');
  const [divFilter, setDivFilter] = useState('ALL');
  const [urgentFilter, setUrgentFilter] = useState('ALL');

  const [editingRow, setEditingRow] = useState<DjRow | null>(null);
  const [form, setForm] = useState<DjCosts>({ agentTariff: 'Alpha', exchangeRate: 161.8102, transportEtb: 0 });

  const load = () => {
    apiFetch<DjRow[]>('/api/dj-sheet').then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase().trim();
    const matchQ =
      !q ||
      (r.fileRefNumber || '').toLowerCase().includes(q) ||
      (r.consigneeName || '').toLowerCase().includes(q) ||
      (r.containerNumber || '').toLowerCase().includes(q) ||
      (r.containerType || '').toLowerCase().includes(q);
    const matchDiv = divFilter === 'ALL' || r.division === divFilter;
    const isUrgent = r.daysToTillDate !== null && r.daysToTillDate !== undefined && r.daysToTillDate <= 3;
    const matchUrgent = urgentFilter === 'ALL' || (urgentFilter === 'URGENT' ? isUrgent : !isUrgent);
    return matchQ && matchDiv && matchUrgent;
  });

  const totalUsd = filtered.reduce((s, r) => s + Number(r.totalUsd || 0), 0);
  const totalEtb = filtered.reduce((s, r) => s + Number(r.grandTotalEtb || 0), 0);
  const urgentCount = filtered.filter((r) => r.daysToTillDate !== null && r.daysToTillDate !== undefined && r.daysToTillDate <= 3).length;

  const openModal = (row: DjRow) => {
    setEditingRow(row);
    setForm({
      agentTariff: row.djCosts?.agentTariff || 'Alpha',
      returnDate: row.returnDate || row.tillDate || row.djCosts?.returnDate || row.djCosts?.tillDate || '',
      tillDate: row.returnDate || row.tillDate || '',
      djInvDate: row.djCosts?.djInvDate || '',
      exchangeRate: row.djCosts?.exchangeRate || 161.8102,
      transportEtb: row.djCosts?.transportEtb || 0,
      declaration: row.djCosts?.declaration || 0,
      demurrage: row.djCosts?.demurrage || 0,
      service: row.djCosts?.service || 0,
      portCharges: row.djCosts?.portCharges || 0,
      agentFee: row.djCosts?.agentFee || 0,
      correction: row.djCosts?.correction || 0,
      capitainerie: row.djCosts?.capitainerie || 0,
      seal: row.djCosts?.seal || 0,
      custom: row.djCosts?.custom || 0,
      ectn: row.djCosts?.ectn || 0,
      offloading: row.djCosts?.offloading || 0,
      labour: row.djCosts?.labour || 0,
      transferCharge: row.djCosts?.transferCharge || 0,
      officeCharge: row.djCosts?.officeCharge || 0,
      doct: row.djCosts?.doct || 0
    });
  };

  const handleAgentTariffChange = (agent: string) => {
    const updated = { ...form, agentTariff: agent };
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
    setForm(updated);
  };

  const modalUsdTotal = USD_FIELDS.reduce((s, f) => s + (Number(form[f.key]) || 0), 0);
  const modalEtbTotal = modalUsdTotal * (Number(form.exchangeRate) || 161.8102) + (Number(form.transportEtb) || 0);

  const handleSave = async () => {
    if (!editingRow) return;
    try {
      await apiFetch(`/api/jobs/${encodeURIComponent(editingRow.jobId)}/dj-costs`, {
        method: 'PUT',
        body: JSON.stringify({ ...form, tillDate: form.returnDate })
      });
      showToast('Djibouti Cost Sheet saved!', 'success');
      setEditingRow(null);
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Djibouti Port &amp; Loading Cost Sheet (ONLY DJ / HALAL)</h1>
        <p className="text-xs text-slate-500 mt-0.5">Container-level Djibouti USD disbursements, Demurrage Return Date &amp; ETB conversion</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Active DJ Files" value={filtered.length} icon={Folder} badgeText="ABM & HALAL" badgeTone="slate" />
        <KpiCard label="Total Djibouti USD" value={`$${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`} icon={DollarSign} badgeText="USD" badgeTone="sky" />
        <KpiCard label="Total Converted ETB" value={formatEtb(totalEtb)} icon={Ship} badgeText="ETB + Transport" badgeTone="amber" />
        <KpiCard label="Demurrage Alerts (≤ 3d)" value={urgentCount} icon={AlertTriangle} badgeText="Urgent" badgeTone="rose" />
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search File Ref No., Consignee, Container..."
        filters={[
          {
            value: divFilter,
            onChange: setDivFilter,
            options: [
              { label: 'All Divisions', value: 'ALL' },
              { label: 'ABM Operations', value: 'ABM' },
              { label: 'HALAL Follow-up', value: 'HALAL' }
            ]
          },
          {
            value: urgentFilter,
            onChange: setUrgentFilter,
            options: [
              { label: 'All Demurrage Statuses', value: 'ALL' },
              { label: 'Urgent (≤ 3 Days)', value: 'URGENT' },
              { label: 'Safe / Cleared', value: 'SAFE' }
            ]
          }
        ]}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-3">Ref / Div</th>
                <th className="py-3 px-3">Consignee</th>
                <th className="py-3 px-3">Container &amp; Type</th>
                <th className="py-3 px-3">Arrival Date</th>
                <th className="py-3 px-3">Return Date</th>
                <th className="py-3 px-3">Agent / Tariff</th>
                <th className="py-3 px-3 text-right">Decl ($)</th>
                <th className="py-3 px-3 text-right">Dem ($)</th>
                <th className="py-3 px-3 text-right">Port ($)</th>
                <th className="py-3 px-3 text-right">Svc ($)</th>
                <th className="py-3 px-3 text-right">Agent ($)</th>
                <th className="py-3 px-3 text-right">ECTN/Seal</th>
                <th className="py-3 px-3 text-right">Transfer/Lab</th>
                <th className="py-3 px-3 text-right bg-indigo-50 font-bold">Total USD</th>
                <th className="py-3 px-3 text-right">Rate</th>
                <th className="py-3 px-3 text-right bg-amber-50 font-bold">Total ETB</th>
                <th className="py-3 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={17} className="py-8 text-center text-slate-400">
                    No Djibouti cost records found.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const dj = r.djCosts || {};
                  const ectnSeal = (Number(dj.ectn) || 0) + (Number(dj.seal) || 0) + (Number(dj.capitainerie) || 0) + (Number(dj.custom) || 0) + (Number(dj.correction) || 0);
                  const transLab = (Number(dj.transferCharge) || 0) + (Number(dj.labour) || 0) + (Number(dj.offloading) || 0);

                  return (
                    <tr key={r.jobId} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-bold text-[#c68a00]">{r.fileRefNumber}</td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{r.consigneeName}</td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-800">
                        <div>{r.containerNumber || 'PENDING'}</div>
                        <span className="font-bold bg-sky-50 text-sky-800 px-1.5 py-0.5 rounded text-[10px] mt-0.5 inline-block">
                          {r.containerType || "1*20' GP"}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono">{r.arrivalDate || '—'}</td>
                      <td className="py-3 px-3 font-semibold text-slate-800">{r.returnDate || r.tillDate || '—'}</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          r.djCosts?.agentTariff === 'NIFAN' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {r.djCosts?.agentTariff || 'Alpha'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono">${Number(dj.declaration || 0).toFixed(0)}</td>
                      <td className="py-3 px-3 text-right font-mono text-rose-700 font-semibold">${Number(dj.demurrage || 0).toFixed(0)}</td>
                      <td className="py-3 px-3 text-right font-mono">${Number(dj.portCharges || 0).toFixed(0)}</td>
                      <td className="py-3 px-3 text-right font-mono">${Number(dj.service || 0).toFixed(0)}</td>
                      <td className="py-3 px-3 text-right font-mono">${Number(dj.agentFee || 0).toFixed(0)}</td>
                      <td className="py-3 px-3 text-right font-mono">${ectnSeal.toFixed(0)}</td>
                      <td className="py-3 px-3 text-right font-mono">${transLab.toFixed(0)}</td>
                      <td className="py-3 px-3 text-right font-bold tabular-nums text-indigo-900 bg-indigo-50/50">${Number(r.totalUsd || 0).toFixed(2)}</td>
                      <td className="py-3 px-3 text-right font-mono">{Number(dj.exchangeRate || 161.81).toFixed(2)}</td>
                      <td className="py-3 px-3 text-right font-bold tabular-nums text-amber-900 bg-amber-50/50">{formatEtb(r.grandTotalEtb)}</td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => openModal(r)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#fef9ec] border border-amber-200 text-[#c68a00] font-bold cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit DJ Sheet</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(editingRow)}
        title={`Djibouti Port Cost Sheet — ${editingRow?.fileRefNumber || ''}`}
        subtitle={editingRow?.consigneeName || ''}
        onClose={() => setEditingRow(null)}
        onSubmit={handleSave}
        submitLabel="Save Djibouti Cost Sheet"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <div>
              <label className="block font-bold mb-1">Agent / Tariff</label>
              <select value={form.agentTariff || 'Alpha'} onChange={(e) => handleAgentTariffChange(e.target.value)} className="w-full border border-slate-300 rounded px-2 py-1.5 font-bold bg-white">
                <option value="Alpha">Alpha Djibouti Agent</option>
                <option value="NIFAN">NIFAN Djibouti Agent</option>
                <option value="DJIBODDA TRANSIT">DJIBODDA TRANSIT</option>
                <option value="MULTI MODAL">MULTI MODAL</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Return Date</label>
              <input type="date" value={form.returnDate || form.tillDate || ''} onChange={(e) => setForm({ ...form, returnDate: e.target.value, tillDate: e.target.value })} className="w-full border border-slate-300 rounded px-2 py-1.5" />
            </div>
            <div>
              <label className="block font-bold mb-1">DJ Inv Date</label>
              <input type="date" value={form.djInvDate || ''} onChange={(e) => setForm({ ...form, djInvDate: e.target.value })} className="w-full border border-slate-300 rounded px-2 py-1.5" />
            </div>
            <div>
              <label className="block font-bold mb-1">USD Rate (ETB)</label>
              <input type="number" step="0.0001" value={form.exchangeRate || 161.8102} onChange={(e) => setForm({ ...form, exchangeRate: Number(e.target.value) })} className="w-full border border-slate-300 rounded px-2 py-1.5" />
            </div>
            <div>
              <label className="block font-bold mb-1">Transport (ETB)</label>
              <input type="number" value={form.transportEtb || 0} onChange={(e) => setForm({ ...form, transportEtb: Number(e.target.value) })} className="w-full border border-slate-300 rounded px-2 py-1.5" />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
            {USD_FIELDS.map((f) => (
              <div key={f.key}>
                <label className="block font-semibold text-slate-600 mb-0.5 text-[11px]">{f.label}</label>
                <input
                  type="number"
                  step="0.01"
                  value={Number(form[f.key] || 0)}
                  onChange={(e) => setForm({ ...form, [f.key]: Number(e.target.value) })}
                  className="w-full border border-slate-300 rounded px-2 py-1.5"
                />
              </div>
            ))}
          </div>

          <div className="bg-[#fef9ec] border border-amber-200 rounded-lg p-3 flex flex-wrap justify-between gap-2">
            <span>Total Djibouti USD ({form.agentTariff || 'Alpha'}): <strong>${modalUsdTotal.toFixed(2)}</strong></span>
            <span>Grand Total (ETB + Transport): <strong>{formatEtb(modalEtbTotal)}</strong></span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
