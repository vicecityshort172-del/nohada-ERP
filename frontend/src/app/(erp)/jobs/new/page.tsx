'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FolderPlus, Search, ShieldCheck, UserCheck, Check, Users, ChevronDown, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

interface ClientSummary {
  clientName: string;
  tin?: string;
  phone?: string;
}

const ALL_OPERATIONS_STAFF = [
  { name: 'Imran (Operations)', display: 'Imran', role: 'Operations & Admin' },
  { name: 'Sofia (Clearing)', display: 'Sofia', role: 'Operations & Clearing' },
  { name: 'Tofik (Transit)', display: 'Tofik', role: 'Transit Follow-up' },
  { name: 'Abera (Customs)', display: 'Abera', role: 'Customs Officer' },
  { name: 'Kibrom (Finance)', display: 'Kibrom', role: 'Finance & Accounts' },
  { name: 'Zelalem (Documentation)', display: 'Zelalem', role: 'Docs Specialist' },
  { name: 'Dawit (Port Ops)', display: 'Dawit', role: 'Mojo Port Coordinator' },
  { name: 'Mekonnen (Logistics)', display: 'Mekonnen', role: 'Logistics Supervisor' },
  { name: 'Beni (Follow-up)', display: 'Beni', role: 'Customs Representative' },
  { name: 'Henok (Customs Clearance)', display: 'Henok', role: 'Clearing Agent' }
];

export default function NewJobPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Field values
  const [consigneeName, setConsigneeName] = useState('');
  const [clientName, setClientName] = useState('');
  const [assignedStaffList, setAssignedStaffList] = useState<string[]>(['Imran (Operations)']);
  const [staffSearchQuery, setStaffSearchQuery] = useState('');
  const [isStaffMenuOpen, setIsStaffMenuOpen] = useState(false);

  const [division, setDivision] = useState('ABM');
  const [fileRefNumber, setFileRefNumber] = useState('');
  const [decNumber, setDecNumber] = useState('');
  const [consigneeTin, setConsigneeTin] = useState('');
  const [consigneePhone, setConsigneePhone] = useState('');
  const [consigneeRep, setConsigneeRep] = useState('');
  const [mark, setMark] = useState('CY/TO CY');
  const [modeOfOperation, setModeOfOperation] = useState('Unimodal');
  const [djAgent, setDjAgent] = useState('DJIBODDA TRANSIT');
  const [djAgentOther, setDjAgentOther] = useState('');
  const [openingDate, setOpeningDate] = useState('');
  const [consigneeAddress, setConsigneeAddress] = useState('');
  const [operationPort, setOperationPort] = useState('MOJ');
  const [portOther, setPortOther] = useState('');

  // Initial Deposit
  const [depositCategory, setDepositCategory] = useState('');
  const [depositDate, setDepositDate] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositType, setDepositType] = useState('Cash');
  const [depositBank, setDepositBank] = useState('Bank of Abyssinia (BOA)');
  const [depositBankOther, setDepositBankOther] = useState('');
  const [depositAttachment, setDepositAttachment] = useState<{ name: string; url: string } | null>(null);

  // Validation / Error tracking for red highlights
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch<ClientSummary[]>('/api/clients/summary')
      .then((d) => setClients(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, []);

  const matchedClients = consigneeName.trim()
    ? clients.filter((c) => (c.clientName || '').toLowerCase().includes(consigneeName.toLowerCase())).slice(0, 6)
    : [];

  const handleStaffToggle = (staffName: string) => {
    setAssignedStaffList((prev) => {
      const next = prev.includes(staffName) ? prev.filter((s) => s !== staffName) : [...prev, staffName];
      if (next.length > 0) {
        setErrors((errs) => {
          const updated = { ...errs };
          delete updated.assignedStaff;
          return updated;
        });
      }
      return next;
    });
  };

  const filteredStaffOptions = ALL_OPERATIONS_STAFF.filter((s) => {
    if (!staffSearchQuery.trim()) return true;
    const q = staffSearchQuery.toLowerCase();
    return s.name.toLowerCase().includes(q) || s.role.toLowerCase().includes(q);
  });

  const validateField = (field: string, val: string, labelMsg: string) => {
    if (!val.trim()) {
      setErrors((prev) => ({ ...prev, [field]: labelMsg }));
    } else {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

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

    const newErrors: Record<string, string> = {};
    if (!consigneeName.trim()) newErrors.consigneeName = 'Consignee Name is required *';
    if (!clientName.trim()) newErrors.clientName = 'Client Name is required *';
    if (assignedStaffList.length === 0) newErrors.assignedStaff = 'Select at least 1 assigned staff *';
    if (!fileRefNumber.trim()) newErrors.fileRefNumber = 'Company File Ref No. is required *';
    if (!consigneeTin.trim()) newErrors.consigneeTin = 'TIN Number is required *';
    if (!consigneePhone.trim()) newErrors.consigneePhone = 'Phone Number is required *';

    const amtNum = Number(depositAmount || 0);
    if (amtNum > 0 && !depositAttachment) {
      newErrors.depositAttachment = 'Bank Receipt screenshot required when Amount > 0 *';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      showToast('Please fill in all required fields highlighted in red (*).', 'warning');
      return;
    }

    const finalPort = operationPort === 'OTHER' ? portOther.trim() || 'OTHER' : operationPort;
    const finalAgent = djAgent === 'Other' ? djAgentOther.trim() || 'Other Agent' : djAgent;
    const finalBank = depositBank === 'Other' ? depositBankOther.trim() || 'Other Bank' : depositBank;
    const finalStaff = assignedStaffList.join(', ');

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
          clientName,
          customerName: clientName || consigneeRep || consigneeName,
          consigneeTin,
          consigneePhone,
          consigneeAddress,
          consigneeRep,
          mark,
          modeOfOperation,
          blNumber: 'PENDING',
          operationPort: finalPort,
          assignedStaff: finalStaff,
          containerNumber: 'PENDING',
          containers: [],
          openingDate: openingDate || null,
          initialDepositDate: depositDate || null,
          initialDepositAmount: amtNum > 0 ? amtNum : '',
          initialDepositBank: amtNum > 0 ? finalBank : '',
          initialDepositType: amtNum > 0 ? depositType : '',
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

  const getInputStyle = (field: string, baseExtra = '') => {
    const hasError = !!errors[field];
    return `w-full border rounded-lg px-3 py-2.5 text-sm transition ${
      hasError
        ? 'border-red-500 bg-red-50/30 text-red-900 focus:ring-2 focus:ring-red-400 focus:outline-none'
        : 'border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-400'
    } ${baseExtra}`;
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
        {/* Section 1: 3 Columns Grid */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="flex items-center gap-2 px-6 py-4 border-b border-slate-100">
            <UserCheck className="w-4 h-4 text-[#0284c7]" />
            <h2 className="font-semibold text-sm text-[#0284c7]">Consignee &amp; File Assignment</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* 1. Consignee Name */}
            <div className="relative">
              <label className={`block font-semibold mb-1.5 ${errors.consigneeName ? 'text-red-600 font-bold' : 'text-slate-600'}`}>
                Consignee Name *
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={consigneeName}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(e) => {
                    setConsigneeName(e.target.value);
                    setShowSuggestions(true);
                    validateField('consigneeName', e.target.value, 'Consignee Name is required *');
                  }}
                  onBlur={(e) => validateField('consigneeName', e.target.value, 'Consignee Name is required *')}
                  placeholder="Search returning client or type new consignee..."
                  className={getInputStyle('consigneeName', 'pl-8')}
                />
              </div>
              {errors.consigneeName && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.consigneeName}</p>}

              {showSuggestions && matchedClients.length > 0 && (
                <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-sky-200 rounded-xl shadow-lg max-h-48 overflow-y-auto divide-y">
                  {matchedClients.map((c) => (
                    <button
                      key={c.clientName}
                      type="button"
                      onClick={() => {
                        setConsigneeName(c.clientName);
                        setClientName(c.clientName);
                        if (c.tin) setConsigneeTin(c.tin);
                        if (c.phone) setConsigneePhone(c.phone);
                        setShowSuggestions(false);
                        setErrors((errs) => {
                          const updated = { ...errs };
                          delete updated.consigneeName;
                          delete updated.clientName;
                          return updated;
                        });
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-sky-50 flex justify-between"
                    >
                      <span className="font-bold text-slate-900">{c.clientName}</span>
                      <span className="text-slate-500 font-mono">{c.tin || c.phone || ''}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Client Name */}
            <div>
              <label className={`block font-semibold mb-1.5 ${errors.clientName ? 'text-red-600 font-bold' : 'text-slate-600'}`}>
                Client Name *
              </label>
              <input
                value={clientName}
                onChange={(e) => {
                  setClientName(e.target.value);
                  validateField('clientName', e.target.value, 'Client Name is required *');
                }}
                onBlur={(e) => validateField('clientName', e.target.value, 'Client Name is required *')}
                placeholder="e.g. Abemhut Trading PLC..."
                className={getInputStyle('clientName')}
              />
              {errors.clientName && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.clientName}</p>}
            </div>

            {/* 3. Assigned Staff * (Right next to Client Name in Row 1!) */}
            <div className="relative">
              <div className="flex items-center justify-between mb-1.5">
                <label className={`font-semibold ${errors.assignedStaff ? 'text-red-600 font-bold' : 'text-slate-700'}`}>
                  Assigned Staff *
                </label>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  assignedStaffList.length > 0 ? 'text-sky-700 bg-sky-100' : 'text-red-600 bg-red-100'
                }`}>
                  {assignedStaffList.length > 0 ? `${assignedStaffList.length} Selected` : 'None *'}
                </span>
              </div>

              {/* Dropdown Trigger Styled Like Screenshot */}
              <div
                onClick={() => setIsStaffMenuOpen(!isStaffMenuOpen)}
                className={`w-full border rounded-lg px-3 py-2 text-xs bg-white flex items-center justify-between cursor-pointer transition min-h-[38px] ${
                  errors.assignedStaff
                    ? 'border-red-500 bg-red-50/20'
                    : 'border-slate-300 hover:border-sky-400 focus-within:ring-2 focus-within:ring-sky-400'
                }`}
              >
                <div className="flex items-center gap-1.5 flex-1 overflow-hidden">
                  <Search className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                  <input
                    type="text"
                    value={staffSearchQuery}
                    onFocus={() => setIsStaffMenuOpen(true)}
                    onChange={(e) => {
                      setStaffSearchQuery(e.target.value);
                      setIsStaffMenuOpen(true);
                    }}
                    placeholder="Click or type staff..."
                    className="w-full text-xs outline-none bg-transparent placeholder-slate-400 font-medium"
                  />
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0 ml-1" />
              </div>

              {/* Floating Dropdown List */}
              {isStaffMenuOpen && (
                <div className="absolute z-40 left-0 right-0 mt-1 bg-white border border-sky-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {filteredStaffOptions.length === 0 ? (
                    <div className="p-3 text-slate-400 text-center font-semibold">No matching staff found</div>
                  ) : (
                    filteredStaffOptions.map((s) => {
                      const isSelected = assignedStaffList.includes(s.name);
                      return (
                        <div
                          key={s.name}
                          onClick={() => handleStaffToggle(s.name)}
                          className={`p-2.5 hover:bg-sky-50 flex items-center justify-between cursor-pointer transition ${
                            isSelected ? 'bg-sky-50/80 font-bold' : ''
                          }`}
                        >
                          <div>
                            <div className="font-bold text-slate-800 text-xs">{s.display}</div>
                            <div className="text-[11px] text-slate-500">{s.role}</div>
                          </div>
                          <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
                            isSelected ? 'bg-sky-600 border-sky-600 text-white font-extrabold' : 'border-slate-300 bg-white'
                          }`}>
                            {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Selected Staff Removable Badges */}
              <div className="flex flex-wrap gap-1 mt-1.5">
                {assignedStaffList.map((staffName) => (
                  <span
                    key={staffName}
                    className="inline-flex items-center gap-1 bg-sky-100 border border-sky-300 text-sky-800 text-[11px] font-semibold px-2.5 py-1 rounded-lg shadow-xs"
                  >
                    <span>{staffName}</span>
                    <button
                      type="button"
                      onClick={() => handleStaffToggle(staffName)}
                      className="hover:text-red-600 font-bold ml-0.5 text-xs cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              {errors.assignedStaff && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.assignedStaff}</p>}
            </div>

            {/* Division */}
            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Division / Prefix</label>
              <select value={division} onChange={(e) => setDivision(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white">
                <option value="ABM">ABM Operations</option>
                <option value="HALAL">HALAL Follow-up</option>
              </select>
            </div>

            {/* Company File Ref No. */}
            <div>
              <label className={`block font-semibold mb-1.5 ${errors.fileRefNumber ? 'text-red-600 font-bold' : 'text-slate-600'}`}>
                Company File Ref No. *
              </label>
              <input
                value={fileRefNumber}
                onChange={(e) => {
                  setFileRefNumber(e.target.value);
                  validateField('fileRefNumber', e.target.value, 'Company File Ref No. is required *');
                }}
                onBlur={(e) => validateField('fileRefNumber', e.target.value, 'Company File Ref No. is required *')}
                placeholder="e.g. ABM00246/26"
                className={getInputStyle('fileRefNumber', 'font-mono font-bold')}
              />
              {errors.fileRefNumber && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.fileRefNumber}</p>}
            </div>

            {/* Customs Declaration No. */}
            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Customs Declaration No.</label>
              <input value={decNumber} onChange={(e) => setDecNumber(e.target.value)} placeholder="e.g. 4-006380" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-mono" />
            </div>

            {/* TIN Number */}
            <div>
              <label className={`block font-semibold mb-1.5 ${errors.consigneeTin ? 'text-red-600 font-bold' : 'text-slate-600'}`}>
                TIN Number *
              </label>
              <input
                value={consigneeTin}
                onChange={(e) => {
                  setConsigneeTin(e.target.value);
                  validateField('consigneeTin', e.target.value, 'TIN Number is required *');
                }}
                onBlur={(e) => validateField('consigneeTin', e.target.value, 'TIN Number is required *')}
                placeholder="e.g. 0107735519"
                className={getInputStyle('consigneeTin', 'font-mono')}
              />
              {errors.consigneeTin && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.consigneeTin}</p>}
            </div>

            {/* Phone Number */}
            <div>
              <label className={`block font-semibold mb-1.5 ${errors.consigneePhone ? 'text-red-600 font-bold' : 'text-slate-600'}`}>
                Phone Number *
              </label>
              <input
                value={consigneePhone}
                onChange={(e) => {
                  setConsigneePhone(e.target.value);
                  validateField('consigneePhone', e.target.value, 'Phone Number is required *');
                }}
                onBlur={(e) => validateField('consigneePhone', e.target.value, 'Phone Number is required *')}
                placeholder="e.g. 0951448385"
                className={getInputStyle('consigneePhone')}
              />
              {errors.consigneePhone && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.consigneePhone}</p>}
            </div>

            {/* Customer Representative */}
            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Customer Representative</label>
              <input value={consigneeRep} onChange={(e) => setConsigneeRep(e.target.value)} placeholder="e.g. Hamid / 0938542494" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" />
            </div>

            {/* Mark */}
            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Mark (የዕቃ ምልክት)</label>
              <input value={mark} onChange={(e) => setMark(e.target.value)} placeholder="e.g. CY/TO CY, FCL/FCL..." className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" />
            </div>

            {/* Mode of Operation */}
            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Mode of Operation *</label>
              <select value={modeOfOperation} onChange={(e) => setModeOfOperation(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white">
                <option value="Unimodal">Unimodal</option>
                <option value="Multimodal">Multimodal</option>
                <option value="Intermodal">Intermodal</option>
              </select>
            </div>

            {/* Djibouti Transit Agent (4 Options Only) */}
            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Djibouti Transit Agent *</label>
              <select value={djAgent} onChange={(e) => setDjAgent(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-bold bg-white">
                <option value="Alpha">Alpha</option>
                <option value="Nifan">Nifan</option>
                <option value="Multimodal">Multimodal</option>
                <option value="Other">Other (Specify)...</option>
              </select>
              {djAgent === 'Other' && (
                <input
                  value={djAgentOther}
                  onChange={(e) => setDjAgentOther(e.target.value)}
                  placeholder="Specify Agent Name *..."
                  className="w-full mt-2 border border-sky-300 rounded-lg px-3 py-2 text-xs font-semibold bg-sky-50/40"
                />
              )}
            </div>

            {/* Opening Date */}
            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">File Opening Date</label>
              <input type="date" value={openingDate} onChange={(e) => setOpeningDate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" />
            </div>

            {/* Address */}
            <div>
              <label className="block font-semibold text-slate-600 mb-1.5">Client Address</label>
              <input value={consigneeAddress} onChange={(e) => setConsigneeAddress(e.target.value)} placeholder="e.g. Addis Ababa, Kolfe W-07" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" />
            </div>

            {/* Operation Dry Port */}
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
                <input value={portOther} onChange={(e) => setPortOther(e.target.value)} placeholder="Enter custom Dry Port..." className="w-full mt-2 border border-sky-300 rounded-lg px-3 py-2 text-xs bg-sky-50/40" />
              )}
            </div>
          </div>
        </div>

        {/* Section 2: 6 Columns Grid */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0284c7]" />
              <h2 className="font-semibold text-sm text-[#0284c7]">Initial Deposit</h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">Optional</span>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-1">
              <label className="block font-semibold text-slate-600 mb-1.5">Deposit Category</label>
              <select value={depositCategory} onChange={(e) => setDepositCategory(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white">
                <option value="">— No Deposit —</option>
                <option value="GUARANTEE_CPO">CPO Guarantee (Held at Bank)</option>
                <option value="OPERATIONAL_CASH">Operating Cash Advance</option>
              </select>
            </div>
            <div className="lg:col-span-1">
              <label className="block font-semibold text-slate-600 mb-1.5">Deposit Date</label>
              <input type="date" value={depositDate} onChange={(e) => setDepositDate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
            </div>
            <div className="lg:col-span-1">
              <label className="block font-semibold text-slate-600 mb-1.5">Amount (ETB)</label>
              <input type="number" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} placeholder="e.g. 385000" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold" />
            </div>
            <div className="lg:col-span-1">
              <label className="block font-semibold text-slate-600 mb-1.5">Payment Type</label>
              <select value={depositType} onChange={(e) => setDepositType(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white">
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block font-semibold text-slate-600 mb-1.5">Bank Account</label>
              <select value={depositBank} onChange={(e) => setDepositBank(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white">
                <option value="Bank of Abyssinia (BOA)">Bank of Abyssinia (BOA)</option>
                <option value="Commercial Bank of Ethiopia (CBE)">Commercial Bank of Ethiopia (CBE)</option>
                <option value="Awash Bank">Awash Bank</option>
                <option value="Abukii Bank">Abukii Bank</option>
                <option value="Gulf Badr Group">Gulf Badr Group</option>
                <option value="NIB Bank">NIB International Bank</option>
                <option value="Other">Other Bank...</option>
              </select>
              {depositBank === 'Other' && (
                <input value={depositBankOther} onChange={(e) => setDepositBankOther(e.target.value)} placeholder="Enter bank name..." className="w-full mt-2 border border-sky-300 rounded-lg px-3 py-2 text-xs" />
              )}
            </div>
            <div className="lg:col-span-6 bg-slate-50 border border-dashed border-slate-300 rounded-xl p-3.5">
              <label className={`block font-bold mb-1.5 ${errors.depositAttachment ? 'text-red-600 font-bold' : 'text-slate-700'}`}>
                Bank Receipt / WhatsApp Payment Screenshot (Required if Deposit Amount &gt; 0)
              </label>
              <input type="file" accept="image/*" onChange={(e) => handleReceiptSelect(e.target.files?.[0])} className="w-full text-xs text-slate-600" />
              {errors.depositAttachment && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.depositAttachment}</p>}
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
          <button type="submit" disabled={saving} className="bg-[#0284c7] hover:bg-[#0369a1] text-white px-6 py-2.5 rounded-lg text-sm font-bold inline-flex items-center gap-2 shadow-sm cursor-pointer">
            <FolderPlus className="w-4 h-4" />
            <span>{saving ? 'Opening...' : 'Open Blue File Jacket'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
