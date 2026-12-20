'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Save, ArrowLeft, Check, Users, Search, ChevronDown, X } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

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

export default function NewJobFilePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [staffSearchQuery, setStaffSearchQuery] = useState('');
  const [isStaffMenuOpen, setIsStaffMenuOpen] = useState(false);

  const [form, setForm] = useState({
    fileRefNumber: '',
    division: 'ABM',
    consigneeName: '',
    clientName: '',
    assignedStaff: ['Imran (Operations)'],
    consigneeTin: '',
    consigneePhone: '',
    consigneeAddress: 'Addis Ababa',
    consigneeRep: '',
    mark: 'CY/TO CY',
    modeOfOperation: 'Unimodal',
    declarantName: 'ABEMHUT TRADING PLC',
    djAgent: 'Alpha',
    djAgentOther: '',
    operationPort: 'MOJ',
    openingDate: new Date().toISOString().split('T')[0],
    initialDepositDate: '',
    initialDepositAmount: '',
    initialDepositType: 'Cash',
    initialDepositBank: 'Bank of Abyssinia (BOA)',
    initialDepositCategory: '',
    remarks: ''
  });

  const handleStaffToggle = (staffName) => {
    setForm((prev) => {
      const current = Array.isArray(prev.assignedStaff) ? prev.assignedStaff : [];
      const updated = current.includes(staffName) ? current.filter((s) => s !== staffName) : [...current, staffName];
      return { ...prev, assignedStaff: updated };
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next.assignedStaff;
      return next;
    });
  };

  const filteredStaffOptions = ALL_OPERATIONS_STAFF.filter((s) => {
    if (!staffSearchQuery.trim()) return true;
    const q = staffSearchQuery.toLowerCase();
    return s.name.toLowerCase().includes(q) || s.role.toLowerCase().includes(q);
  });

  const validateField = (field, val, message) => {
    if (!val || !val.trim()) {
      setErrors((prev) => ({ ...prev, [field]: message }));
    } else {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!form.consigneeName.trim()) newErrors.consigneeName = 'Consignee Name is required *';
    if (!form.clientName.trim()) newErrors.clientName = 'Client Name is required *';
    if (!form.fileRefNumber.trim()) newErrors.fileRefNumber = 'Company File Ref No. is required *';
    if (!form.consigneeTin.trim()) newErrors.consigneeTin = 'TIN Number is required *';
    if (!form.consigneePhone.trim()) newErrors.consigneePhone = 'Phone Number is required *';
    if (!form.assignedStaff || form.assignedStaff.length === 0) newErrors.assignedStaff = 'Select at least 1 assigned staff *';
    if (form.djAgent === 'Other' && !form.djAgentOther.trim()) newErrors.djAgentOther = 'Please specify the Djibouti Transit Agent name *';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      showToast('Please fill in all required fields highlighted in red (*).', 'warning');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        assignedStaff: Array.isArray(form.assignedStaff) ? form.assignedStaff.join(', ') : form.assignedStaff
      };
      const res = await api.post('/api/jobs', payload);
      showToast(`Job File ${res?.job?.fileRefNumber || form.fileRefNumber} created!`, 'success');
      router.push('/erp/customs/shipment');
    } catch (err) {
      showToast(err.message || 'Failed to create job file', 'error');
    } finally {
      setSaving(false);
    }
  };

  const getInputClass = (field, extra = '') => {
    const hasErr = !!errors[field];
    return `w-full h-10 px-3 rounded-lg border text-xs outline-none transition ${
      hasErr
        ? 'border-red-500 bg-red-50/30 text-red-900 focus:ring-2 focus:ring-red-400'
        : 'border-slate-300 focus:border-[#c28b00]'
    } ${extra}`;
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">New Job File — Consignee &amp; File Assignment</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Open the unique File Ref No. here; Shipment, Cargo &amp; Container details are entered under <strong>Djibouti &amp; Customs</strong>.
          </p>
        </div>
        <Link href="/erp/jobs" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Registry</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5 text-xs">
        {/* Section 1: 3-Column Grid */}
        <div className="border-b border-slate-100 pb-3 font-extrabold text-slate-800 text-sm">
          Consignee &amp; File Assignment
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* 1. Consignee Name */}
          <div>
            <label className={`block font-bold mb-1 ${errors.consigneeName ? 'text-red-600' : 'text-slate-700'}`}>
              Consignee Name *
            </label>
            <input
              value={form.consigneeName}
              onChange={(e) => {
                setForm({ ...form, consigneeName: e.target.value });
                validateField('consigneeName', e.target.value, 'Consignee Name is required *');
              }}
              onBlur={(e) => validateField('consigneeName', e.target.value, 'Consignee Name is required *')}
              placeholder="Consignee Full Name"
              className={getInputClass('consigneeName', 'font-bold')}
            />
            {errors.consigneeName && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.consigneeName}</p>}
          </div>

          {/* 2. Client Name */}
          <div>
            <label className={`block font-bold mb-1 ${errors.clientName ? 'text-red-600' : 'text-slate-700'}`}>
              Client Name *
            </label>
            <input
              value={form.clientName}
              onChange={(e) => {
                setForm({ ...form, clientName: e.target.value });
                validateField('clientName', e.target.value, 'Client Name is required *');
              }}
              onBlur={(e) => validateField('clientName', e.target.value, 'Client Name is required *')}
              placeholder="e.g. Abemhut Trading PLC..."
              className={getInputClass('clientName')}
            />
            {errors.clientName && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.clientName}</p>}
          </div>

          {/* 3. Assigned Staff * (Right next to Client Name in Row 1!) */}
          <div className="relative">
            <div className="flex items-center justify-between mb-1">
              <label className={`font-bold ${errors.assignedStaff ? 'text-red-600' : 'text-slate-700'}`}>
                Assigned Staff *
              </label>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                form.assignedStaff.length > 0 ? 'text-[#c28b00] bg-amber-50' : 'text-red-600 bg-red-50'
              }`}>
                {form.assignedStaff.length > 0 ? `${form.assignedStaff.length} Selected` : 'None *'}
              </span>
            </div>

            {/* Dropdown Trigger */}
            <div
              onClick={() => setIsStaffMenuOpen(!isStaffMenuOpen)}
              className={`w-full h-10 px-3 rounded-lg border text-xs bg-white flex items-center justify-between cursor-pointer transition ${
                errors.assignedStaff
                  ? 'border-red-500 bg-red-50/20'
                  : 'border-slate-300 focus:border-[#c28b00]'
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
              <div className="absolute z-40 left-0 right-0 mt-1 bg-white border border-amber-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100 text-xs">
                {filteredStaffOptions.length === 0 ? (
                  <div className="p-3 text-slate-400 text-center font-semibold">No matching staff found</div>
                ) : (
                  filteredStaffOptions.map((s) => {
                    const isSelected = form.assignedStaff.includes(s.name);
                    return (
                      <div
                        key={s.name}
                        onClick={() => handleStaffToggle(s.name)}
                        className={`p-2.5 hover:bg-amber-50 flex items-center justify-between cursor-pointer transition ${
                          isSelected ? 'bg-amber-50/80 font-bold' : ''
                        }`}
                      >
                        <div>
                          <div className="font-bold text-slate-800 text-xs">{s.display}</div>
                          <div className="text-[11px] text-slate-500">{s.role}</div>
                        </div>
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
                          isSelected ? 'bg-[#c28b00] border-[#c28b00] text-white font-extrabold' : 'border-slate-300 bg-white'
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
              {form.assignedStaff.map((staffName) => (
                <span
                  key={staffName}
                  className="inline-flex items-center gap-1 bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-semibold px-2 py-0.5 rounded-md shadow-xs"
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

          {/* Company File Ref No. */}
          <div>
            <label className={`block font-bold mb-1 ${errors.fileRefNumber ? 'text-red-600' : 'text-slate-700'}`}>
              Company File Ref No. *
            </label>
            <input
              value={form.fileRefNumber}
              onChange={(e) => {
                setForm({ ...form, fileRefNumber: e.target.value });
                validateField('fileRefNumber', e.target.value, 'Company File Ref No. is required *');
              }}
              onBlur={(e) => validateField('fileRefNumber', e.target.value, 'Company File Ref No. is required *')}
              placeholder="e.g. ABM00250/26"
              className={getInputClass('fileRefNumber', 'font-mono font-bold')}
            />
            {errors.fileRefNumber && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.fileRefNumber}</p>}
          </div>

          {/* Division */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Division</label>
            <select value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-bold">
              <option value="ABM">ABM</option>
              <option value="HALAL">HALAL</option>
            </select>
          </div>

          {/* TIN Number */}
          <div>
            <label className={`block font-bold mb-1 ${errors.consigneeTin ? 'text-red-600' : 'text-slate-700'}`}>
              TIN Number *
            </label>
            <input
              value={form.consigneeTin}
              onChange={(e) => {
                setForm({ ...form, consigneeTin: e.target.value });
                validateField('consigneeTin', e.target.value, 'TIN Number is required *');
              }}
              onBlur={(e) => validateField('consigneeTin', e.target.value, 'TIN Number is required *')}
              placeholder="e.g. 0107735519"
              className={getInputClass('consigneeTin', 'font-mono')}
            />
            {errors.consigneeTin && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.consigneeTin}</p>}
          </div>

          {/* Phone */}
          <div>
            <label className={`block font-bold mb-1 ${errors.consigneePhone ? 'text-red-600' : 'text-slate-700'}`}>
              Phone *
            </label>
            <input
              value={form.consigneePhone}
              onChange={(e) => {
                setForm({ ...form, consigneePhone: e.target.value });
                validateField('consigneePhone', e.target.value, 'Phone Number is required *');
              }}
              onBlur={(e) => validateField('consigneePhone', e.target.value, 'Phone Number is required *')}
              placeholder="e.g. 0951448385"
              className={getInputClass('consigneePhone', 'font-mono')}
            />
            {errors.consigneePhone && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.consigneePhone}</p>}
          </div>

          {/* Customer Representative */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Customer Representative</label>
            <input value={form.consigneeRep} onChange={(e) => setForm({ ...form, consigneeRep: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>

          {/* Mark */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Mark (የዕቃ ምልክት)</label>
            <input value={form.mark} onChange={(e) => setForm({ ...form, mark: e.target.value })} placeholder="e.g. CY/TO CY, FCL/FCL..." className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>

          {/* Mode of Operation */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Mode of Operation *</label>
            <select value={form.modeOfOperation} onChange={(e) => setForm({ ...form, modeOfOperation: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none">
              <option value="Unimodal">Unimodal</option>
              <option value="Multimodal">Multimodal</option>
              <option value="Intermodal">Intermodal</option>
            </select>
          </div>

          {/* Operation Port */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Operation Port</label>
            <select value={form.operationPort} onChange={(e) => setForm({ ...form, operationPort: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-bold">
              <option value="MOJ">Mojo Dry Port (MOJ)</option>
              <option value="NAZ">Adama / Nazreth (NAZ)</option>
              <option value="KAL">Kality Dry Port (KAL)</option>
              <option value="DDL">Dewele / Djibouti (DDL)</option>
            </select>
          </div>

          {/* Djibouti Transit Agent */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Djibouti Transit Agent *</label>
            <select
              value={form.djAgent}
              onChange={(e) => setForm({ ...form, djAgent: e.target.value, djAgentOther: e.target.value === 'Other' ? form.djAgentOther : '' })}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-bold"
            >
              <option value="Alpha">Alpha</option>
              <option value="Nifan">Nifan</option>
              <option value="Multimodal">Multimodal</option>
              <option value="Other">Other (Specify)</option>
            </select>
          </div>

          {form.djAgent === 'Other' && (
            <div>
              <label className={`block font-bold mb-1 ${errors.djAgentOther ? 'text-red-600' : 'text-slate-700'}`}>
                Specify Agent Name *
              </label>
              <input
                value={form.djAgentOther}
                onChange={(e) => {
                  setForm({ ...form, djAgentOther: e.target.value });
                  validateField('djAgentOther', e.target.value, 'Please specify the Djibouti Transit Agent name *');
                }}
                placeholder="e.g. Africa Shipping Agency"
                className={getInputClass('djAgentOther')}
              />
              {errors.djAgentOther && <p className="text-[11px] font-bold text-red-600 mt-1">{errors.djAgentOther}</p>}
            </div>
          )}

          {/* File Opening Date */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Opening Date</label>
            <input type="date" value={form.openingDate} onChange={(e) => setForm({ ...form, openingDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>

          {/* Address */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Address</label>
            <input value={form.consigneeAddress} onChange={(e) => setForm({ ...form, consigneeAddress: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>
        </div>

        {/* Section 2: 6-Column Grid */}
        <div className="border-t border-slate-100 pt-4 space-y-4">
          <div className="font-extrabold text-slate-800 text-sm">
            Initial Deposit
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-1">
              <label className="block font-bold text-slate-700 mb-1">Deposit Date</label>
              <input type="date" value={form.initialDepositDate} onChange={(e) => setForm({ ...form, initialDepositDate: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none text-xs" />
            </div>
            <div className="lg:col-span-1">
              <label className="block font-bold text-slate-700 mb-1">Amount (ETB)</label>
              <input type="number" value={form.initialDepositAmount} onChange={(e) => setForm({ ...form, initialDepositAmount: e.target.value })} placeholder="e.g. 385000" className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none font-bold text-xs" />
            </div>
            <div className="lg:col-span-1">
              <label className="block font-bold text-slate-700 mb-1">Payment Type</label>
              <select value={form.initialDepositType} onChange={(e) => setForm({ ...form, initialDepositType: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none text-xs">
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Bank Account</label>
              <select value={form.initialDepositBank} onChange={(e) => setForm({ ...form, initialDepositBank: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none text-xs">
                <option value="Bank of Abyssinia (BOA)">Bank of Abyssinia (BOA)</option>
                <option value="Commercial Bank of Ethiopia (CBE)">Commercial Bank of Ethiopia (CBE)</option>
                <option value="Awash Bank">Awash Bank</option>
                <option value="NIB Bank">NIB International Bank</option>
              </select>
            </div>
            <div className="lg:col-span-1">
              <label className="block font-bold text-slate-700 mb-1">Deposit Category</label>
              <select value={form.initialDepositCategory} onChange={(e) => setForm({ ...form, initialDepositCategory: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none text-xs">
                <option value="">— No Deposit —</option>
                <option value="GUARANTEE_CPO">CPO Guarantee</option>
                <option value="OPERATIONAL_CASH">Operating Cash</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <Link href="/erp/jobs" className="px-4 h-10 rounded-lg border border-slate-200 font-semibold text-slate-600 inline-flex items-center">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-5 h-10 rounded-lg bg-[#c28b00] hover:bg-[#a67600] text-white font-bold">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Create Job File'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
