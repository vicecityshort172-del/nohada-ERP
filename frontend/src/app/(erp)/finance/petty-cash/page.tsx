'use client';

import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Wallet, Trash2 } from 'lucide-react';
import { apiFetch, formatEtb } from '@/lib/api';
import { KpiCard } from '@/components/ui/KpiCard';
import { FilterToolbar } from '@/components/ui/FilterToolbar';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

interface PettyRow {
  id: string;
  date: string;
  entryType: string;
  accountSource: string;
  fromPerson?: string;
  category?: string;
  description: string;
  amount: number;
  linkedJobRef?: string;
}

export default function PettyCashPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<PettyRow[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [acctFilter, setAcctFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [entryType, setEntryType] = useState<'GEBI' | 'WOCHI'>('WOCHI');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [accountSource, setAccountSource] = useState('Abmehut Telebirr');
  const [fromPerson, setFromPerson] = useState('');
  const [category, setCategory] = useState('Office Expense');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [linkedJobRef, setLinkedJobRef] = useState('');

  const load = () => {
    apiFetch<PettyRow[]>('/api/petty-cash').then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const totalGebi = rows.filter((r) => r.entryType === 'GEBI').reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalWochi = rows.filter((r) => r.entryType !== 'GEBI').reduce((s, r) => s + Number(r.amount || 0), 0);

  const openModal = (type: 'GEBI' | 'WOCHI') => {
    setEntryType(type);
    setCategory(type === 'GEBI' ? 'Cash In (GEBI)' : 'Office Expense');
    setDescription('');
    setAmount('');
    setFromPerson('');
    setLinkedJobRef('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!amount || Number(amount) <= 0) return;
    try {
      await apiFetch('/api/petty-cash', {
        method: 'POST',
        body: JSON.stringify({
          date,
          entryType,
          accountSource,
          fromPerson,
          category,
          description,
          amount: Number(amount),
          linkedJobRef
        })
      });
      setModalOpen(false);
      showToast(`${entryType} recorded!`, 'success');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this petty cash entry?')) return;
    try {
      await apiFetch(`/api/petty-cash/${encodeURIComponent(id)}`, { method: 'DELETE' });
      showToast('Entry deleted', 'success');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase().trim();
    const matchQ =
      !q ||
      (r.description || '').toLowerCase().includes(q) ||
      (r.accountSource || '').toLowerCase().includes(q) ||
      (r.linkedJobRef || '').toLowerCase().includes(q);
    const matchT = typeFilter === 'ALL' || (r.entryType || '').toUpperCase() === typeFilter;
    const matchA = acctFilter === 'ALL' || (r.accountSource || '') === acctFilter;
    return matchQ && matchT && matchA;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Office Petty Cash (GEBI &amp; WOCHI)</h1>
          <p className="text-xs text-slate-500 mt-0.5">Abmehut Telebirr &amp; Nohada Office Cash Box ledger</p>
        </div>
        <div className="flex gap-2 text-xs">
          <button type="button" onClick={() => openModal('GEBI')} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <ArrowDownLeft className="w-3.5 h-3.5" /> + Record GEBI (Cash In)
          </button>
          <button type="button" onClick={() => openModal('WOCHI')} className="px-4 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <ArrowUpRight className="w-3.5 h-3.5" /> + Record WOCHI (Expense)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard label="GEBI (Total Cash / Telebirr In)" value={formatEtb(totalGebi)} icon={ArrowDownLeft} badgeTone="emerald" />
        <KpiCard label="WOCHI (Total Office Expenses)" value={formatEtb(totalWochi)} icon={ArrowUpRight} badgeTone="rose" />
        <KpiCard label="Remaining Petty Cash Balance" value={formatEtb(totalGebi - totalWochi)} icon={Wallet} badgeTone="amber" />
      </div>

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search DHL, ABM0148, Hayat, Tele..."
        filters={[
          {
            value: acctFilter,
            onChange: setAcctFilter,
            options: [
              { label: 'All Accounts', value: 'ALL' },
              { label: 'Abmehut Telebirr', value: 'Abmehut Telebirr' },
              { label: 'Nohada Petty Cash', value: 'Nohada Petty Cash' },
              { label: 'Office Cash Box', value: 'Office Cash Box' }
            ]
          },
          {
            value: typeFilter,
            onChange: setTypeFilter,
            options: [
              { label: 'All (GEBI & WOCHI)', value: 'ALL' },
              { label: 'GEBI (Cash In)', value: 'GEBI' },
              { label: 'WOCHI (Expense)', value: 'WOCHI' }
            ]
          }
        ]}
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Account</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4">Linked Ref</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="py-3 px-4">{r.date}</td>
                <td className="py-3 px-4 font-bold">{r.entryType}</td>
                <td className="py-3 px-4">{r.accountSource}</td>
                <td className="py-3 px-4">{r.description}</td>
                <td className="py-3 px-4 font-mono">{r.linkedJobRef || '—'}</td>
                <td className="py-3 px-4 text-right font-bold tabular-nums">{formatEtb(r.amount)}</td>
                <td className="py-3 px-4 text-center">
                  <button type="button" onClick={() => handleDelete(r.id)} className="text-slate-400 hover:text-rose-600 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title={`Record ${entryType} Entry`} onClose={() => setModalOpen(false)} onSubmit={handleSave}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-bold mb-1">Date *</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
            <div>
              <label className="block font-bold mb-1">Account Source *</label>
              <select value={accountSource} onChange={(e) => setAccountSource(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                <option value="Abmehut Telebirr">Abmehut Telebirr</option>
                <option value="Nohada Petty Cash">Nohada Petty Cash</option>
                <option value="Office Cash Box">Office Cash Box</option>
              </select>
            </div>
          </div>
          {entryType === 'GEBI' && (
            <div><label className="block font-bold mb-1">Received From</label><input value={fromPerson} onChange={(e) => setFromPerson(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          )}
          <div><label className="block font-bold mb-1">Description *</label><input value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-bold mb-1">Amount (ETB) *</label><input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
            <div><label className="block font-bold mb-1">Linked File Ref</label><input value={linkedJobRef} onChange={(e) => setLinkedJobRef(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono" /></div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
