'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FolderPlus, Search, ShieldCheck, UserCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

interface ClientSummary {
  clientName: string;
  tin?: string;
  phone?: string;
}

interface StaffUserOption {
  username: string;
  displayName: string;
  role: string;
}

export default function NewJobPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [staffList, setStaffList] = useState<StaffUserOption[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [consigneeName, setConsigneeName] = useState('');
  const [assignedStaff, setAssignedStaff] = useState('Imran (Director / Admin)');
  const [division, setDivision] = useState('ABM');
  const [fileRefNumber, setFileRefNumber] = useState('');
  const [decNumber, setDecNumber] = useState('');
  const [consigneeTin, setConsigneeTin] = useState('');
  const [consigneePhone, setConsigneePhone] = useState('');
  const [consigneeRep, setConsigneeRep] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [djAgent, setDjAgent] = useState('DJIBODDA TRANSIT');
  const [djAgentOther, setDjAgentOther] = useState('');
  const [openingDate, setOpeningDate] = useState('');
  const [consigneeAddress, setConsigneeAddress] = useState('');
  const [operationPort, setOperationPort] = useState('MOJ');
  const [portOther, setPortOther] = useState('');

  // Initial Deposit / CPO
  const [depositCategory, setDepositCategory] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositType, setDepositType] = useState('Bank Transfer');
  const [depositBank, setDepositBank] = useState('Bank of Abyssinia (BOA)');
  const [depositBankOther, setDepositBankOther] = useState('');
  const [depositAttachment, setDepositAttachment] = useState<{ name: string; url: string } | null>(null);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch<ClientSummary[]>('/api/clients/summary').then((d) => setClients(Array.isArray(d) ? d : [])).catch(() => {});
    apiFetch<{ success: boolean; users: StaffUserOption[] }>('/api/admin/roles')
      .then((d) => {
        if (d.success && Array.isArray(d.users) && d.users.length > 0) {
          setStaffList(d.users);
          setAssignedStaff(d.users[0].displayName || d.users[0].username);
        }
      })
      .catch(() => {});
  }, []);

  const matchedClients = consigneeName.trim()
    ? clients.filter((c) => (c.clientName || '').toLowerCase().includes(consigneeName.toLowerCase())).slice(0, 6)
    : [];

  const handleReceiptSelect = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setDepositAttachment({ name: file.name, url: String(e.target?.result || '') });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consigneeName.trim() || !consigneeTin.trim() || !consigneePhone.trim()) {
      showToast('Consignee Name, TIN Number, and Phone Number are required.', 'warning');
      return;
    }
    const amtNum = Number(depositAmount || 0);
    if (amtNum > 0 && !depositAttachment) {
      showToast('Bank Receipt / Payment Screenshot is required when Deposit Amount > 0.', 'warning');
      return;
    }
    const finalPort = operationPort === 'OTHER' ? portOther.trim() || 'OTHER' : operationPort;
    const finalAgent = djAgent === 'Other' ? djAgentOther.trim() || 'Other Agent' : djAgent;
    const finalBank = depositBank === 'Other' ? depositBankOther.trim() || 'Other Bank' : depositBank;

    setSaving(true);
    try {
      const res = await apiFetch<{ job: { id: string; fileRefNumber: string } }>('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({
          division,
          fileRefNumber,
          decNumber: decNumber || undefined,
          officeCode: `DJ/${finalPort}`,
          djAgent: finalAgent,
          consigneeName,
          customerName: customerName || consigneeRep || consigneeName,
          consigneeTin,
          consigneePhone,
          consigneeAddress,
          consigneeRep,
          blNumber: 'PENDING',
          operationPort: finalPort,
          assignedStaff,
          containerNumber: 'PENDING',
          containers: [],
          openingDate: openingDate || null,
          initialDepositAmount: depositCategory ? depositAmount : '',
          initialDepositBank: depositCategory ? finalBank : '',
          initialDepositType: depositCategory ? depositType : '',
          initialDepositCategory: depositCategory,
          initialDepositAttachment: depositAttachment
        })
      });
      showToast(`Blue File Jacket "${res.job.fileRefNumber}" opened!`, 'success');
      router.push(`/cockpit?id=${encodeURIComponent(res.job.id)}`);
    } catch (err) {
      showToast((err as Error).message, 'error');
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">New Job File — Consignee &amp; File Assignment</h1>
          <p className="text-xs text-slate-500 mt-1">
            Step 1: Register Consignee, File Ref No. &amp; Initial Deposit (Shipment, Cargo &amp; Containers are entered in Djibouti &amp; Customs)
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push('/jobs')}
          className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          Back to Registry
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 text-xs">
        {/* Section 1 */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="flex items-center gap-2 px-6 py-4 border-b border-slate-100">
            <UserCheck className="w-4 h-4 text-[#c68a00]" />
            <h2 className="font-semibold text-sm text-[#c68a00]">Consignee &amp; File Assignment</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2 relative">
              <label className="block font-semibold text-slate-600 mb-1.5">Consignee (Client) Name *</label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  required
                  value={consigneeName}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(e) => {
                    setConsigneeName(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Search returning client or type new client name..."
                  className="w-full border border-slate-300 rounded-lg pl-8 pr-3 py-2.5 text-sm"
                />
              </div>
              {showSuggestions && matchedClients.length > 0 && (
                <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-amber-200 rounded-xl shadow-lg max-h-48 overflow-y-auto divide-y">
                  {matchedClients.map((c) => (
                    <button
                      key={c.clientName}
                      type="button"
                      onClick={() => {
                        setConsigneeName(c.clientName);
                        if (c.tin) setConsigneeTin(c.tin);
                        if (c.phone) setConsigneePhone(c.phone);
                        setShowSuggestions(false);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-amber-50 flex justify-between"
                    >
                      <span className="font-bold text-slate-900">{c.clientName}</span>
                      <span className="text-slate-500 font-mono">{c.tin || c.phone || ''}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Assigned Staff *</label>
              <select value={assignedStaff} onChange={(e) => setAssignedStaff(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white">
                {staffList.length === 0 ? (
                  <>
                    <option value="Imran (Director / Admin)">Imran (Operations)</option>
                    <option value="Sofia (Operations & Clearing)">Sofia (Clearing)</option>
                  </>
                ) : (
                  staffList.map((u) => (
                    <option key={u.username} value={u.displayName || u.username}>
                      {u.displayName || u.username} ({u.role})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Division / Prefix</label>
              <select value={division} onChange={(e) => setDivision(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white">
                <option value="ABM">ABM Operations</option>
                <option value="HALAL">HALAL Follow-up</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Company File Ref No.</label>
              <input value={fileRefNumber} onChange={(e) => setFileRefNumber(e.target.value)} placeholder="e.g. ABM00246/26" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-mono" />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Customs Declaration No.</label>
              <input value={decNumber} onChange={(e) => setDecNumber(e.target.value)} placeholder="e.g. 4-006380" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-mono" />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">TIN Number *</label>
              <input required value={consigneeTin} onChange={(e) => setConsigneeTin(e.target.value)} placeholder="e.g. 0107735519" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-mono" />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Phone Number *</label>
              <input required value={consigneePhone} onChange={(e) => setConsigneePhone(e.target.value)} placeholder="e.g. 0951448385" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Customer Representative</label>
              <input value={consigneeRep} onChange={(e) => setConsigneeRep(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Customer Name (If Different)</label>
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Djibouti Transit Agent</label>
              <select value={djAgent} onChange={(e) => setDjAgent(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white">
                <option value="DJIBODDA TRANSIT">DJIBODDA TRANSIT</option>
                <option value="NIFAN">NIFAN</option>
                <option value="MULTI MODAL">MULTI MODAL</option>
                <option value="Other">Other Agent...</option>
              </select>
              {djAgent === 'Other' && (
                <input value={djAgentOther} onChange={(e) => setDjAgentOther(e.target.value)} placeholder="Custom agent..." className="w-full mt-2 border border-amber-300 rounded-lg px-3 py-2 text-xs bg-amber-50/40" />
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">File Opening Date</label>
              <input type="date" value={openingDate} onChange={(e) => setOpeningDate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-600 mb-1.5">Client Address</label>
              <input value={consigneeAddress} onChange={(e) => setConsigneeAddress(e.target.value)} placeholder="e.g. Addis Ababa, Kolfe W-07" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-600 mb-1.5">Operation Dry Port / Customs Office *</label>
              <select value={operationPort} onChange={(e) => setOperationPort(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white font-bold">
                <option value="MOJ">Mojo Dry Port (MOJ)</option>
                <option value="NAZ">Adama / Nazreth Customs (NAZ00)</option>
                <option value="KAL">Kality Dry Port (KAL)</option>
                <option value="DDL">Dewele / Djibouti Border (DDL)</option>
                <option value="Semera">Semera Dry Port</option>
                <option value="Dire Dawa">Dire Dawa Customs</option>
                <option value="Gelan">Gelan Dry Port</option>
                <option value="OTHER">Other Customs Office (Specify)...</option>
              </select>
              {operationPort === 'OTHER' && (
                <input value={portOther} onChange={(e) => setPortOther(e.target.value)} placeholder="Enter custom Dry Port..." className="w-full mt-2 border border-amber-300 rounded-lg px-3 py-2 text-xs bg-amber-50/40" />
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Initial Deposit / CPO */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#c68a00]" />
              <h2 className="font-semibold text-sm text-[#c68a00]">Initial Deposit / CPO Guarantee</h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">Optional</span>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Deposit Category</label>
              <select value={depositCategory} onChange={(e) => setDepositCategory(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white">
                <option value="">— No Deposit —</option>
                <option value="GUARANTEE_CPO">CPO Guarantee (Held at Bank)</option>
                <option value="OPERATIONAL_CASH">Operating Cash Advance</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Amount (ETB)</label>
              <input type="number" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} placeholder="e.g. 385000" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-semibold" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Payment Type</label>
              <select value={depositType} onChange={(e) => setDepositType(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white">
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Bank Deposit">Bank Deposit</option>
                <option value="Cash">Cash Deposit</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Bank Account</label>
              <select value={depositBank} onChange={(e) => setDepositBank(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white">
                <option value="Bank of Abyssinia (BOA)">Bank of Abyssinia (BOA)</option>
                <option value="Commercial Bank of Ethiopia (CBE)">Commercial Bank of Ethiopia (CBE)</option>
                <option value="Awash Bank">Awash Bank</option>
                <option value="Abukii Bank">Abukii Bank</option>
                <option value="Gulf Badr Group">Gulf Badr Group</option>
                <option value="NIB Bank">NIB International Bank</option>
                <option value="Other">Other Bank...</option>
              </select>
              {depositBank === 'Other' && (
                <input value={depositBankOther} onChange={(e) => setDepositBankOther(e.target.value)} placeholder="Enter bank name..." className="w-full mt-2 border border-amber-300 rounded-lg px-3 py-2 text-xs" />
              )}
            </div>
            <div className="md:col-span-2 lg:col-span-4 bg-slate-50 border border-dashed border-slate-300 rounded-xl p-3.5">
              <label className="block font-bold text-slate-700 mb-1.5">
                Bank Receipt / WhatsApp Payment Screenshot (Required if Deposit Amount &gt; 0)
              </label>
              <input type="file" accept="image/*" onChange={(e) => handleReceiptSelect(e.target.files?.[0])} className="w-full text-xs text-slate-600" />
              {depositAttachment && (
                <div className="mt-2 flex items-center gap-2">
                  <img src={depositAttachment.url} alt="Receipt" className="w-12 h-12 object-cover rounded border" />
                  <span className="font-semibold text-emerald-700">{depositAttachment.name}</span>
                  <button type="button" onClick={() => setDepositAttachment(null)} className="text-rose-600 font-bold hover:underline">
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex justify-end gap-2 shadow-xs">
          <button type="button" onClick={() => router.push('/jobs')} className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-300 cursor-pointer">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="bg-[#c68a00] hover:bg-[#a87400] text-white px-6 py-2.5 rounded-lg text-sm font-bold inline-flex items-center gap-2 shadow-sm cursor-pointer">
            <FolderPlus className="w-4 h-4" />
            <span>{saving ? 'Opening...' : 'Open Blue File Jacket'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
