'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Save, ArrowLeft, Check, Users } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

const ALL_OPERATIONS_STAFF = [
  'Imran (Operations)',
  'Sofia (Clearing)',
  'Tofik (Transit)',
  'Abera (Customs)',
  'Kibrom (Finance)',
  'Zelalem (Documentation)',
  'Dawit (Port Ops)',
  'Mekonnen (Logistics)',
  'Beni (Follow-up)',
  'Henok (Customs Clearance)'
];

export default function NewJobFilePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [staffSearchQuery, setStaffSearchQuery] = useState('');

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
    djAgent: 'DJIBODDA TRANSIT',
    operationPort: 'MOJ',
    openingDate: new Date().toISOString().split('T')[0],
    initialDepositDate: '',
    initialDepositAmount: '',
    initialDepositType: 'Cash',
    initialDepositBank: 'Bank of Abyssinia (BOA)',
    initialDepositCategory: '',
    remarks: ''
  });

  const handleStaffToggle = (staff) => {
    setForm((prev) => {
      const current = Array.isArray(prev.assignedStaff) ? prev.assignedStaff : [];
      const updated = current.includes(staff) ? current.filter((s) => s !== staff) : [...current, staff];
      return { ...prev, assignedStaff: updated };
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next.assignedStaff;
      return next;
    });
  };

  const visibleStaffOptions = ALL_OPERATIONS_STAFF.filter((staff, idx) => {
    if (staffSearchQuery.trim()) {
      return staff.toLowerCase().includes(staffSearchQuery.toLowerCase()) || form.assignedStaff.includes(staff);
    }
    return idx < 3 || form.assignedStaff.includes(staff);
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
          Consignee &amp; File Assignment (3 Columns)
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* 1. Consignee Name */}
          <div className="sm:col-span-2">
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

          {/* 3. Assigned Staff (With Search & 3 Defaults) */}
          <div className="sm:col-span-2 lg:col-span-3 border border-slate-200 rounded-xl p-3 bg-slate-50/50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className={`font-bold flex items-center gap-1.5 ${errors.assignedStaff ? 'text-red-600' : 'text-slate-700'}`}>
                <Users className="w-3.5 h-3.5 text-[#c28b00]" />
                <span>Assigned Staff *</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={staffSearchQuery}
                  onChange={(e) => setStaffSearchQuery(e.target.value)}
                  placeholder="Search ops staff (20+)..."
                  className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#c28b00] w-48"
                />
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  form.assignedStaff.length > 0 ? 'text-[#c28b00] bg-amber-50' : 'text-red-600 bg-red-50'
                }`}>
                  {form.assignedStaff.length > 0 ? `${form.assignedStaff.length} Selected` : 'None Selected *'}
                </span>
              </div>
            </div>
            <div className={`flex flex-wrap gap-2 p-1 transition ${errors.assignedStaff ? 'border border-red-500 bg-red-50/20 rounded-lg' : ''}`}>
              {visibleStaffOptions.map((staff) => {
                const isSelected = form.assignedStaff.includes(staff);
                return (
                  <button
                    key={staff}
                    type="button"
                    onClick={() => handleStaffToggle(staff)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition select-none cursor-pointer ${
                      isSelected
                        ? 'bg-amber-50 border-[#c28b00] text-amber-900 shadow-xs ring-1 ring-amber-200'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-[#c28b00]' : 'bg-slate-300'}`} />
                    <span>{staff}</span>
                    {isSelected && <Check className="w-3 h-3 text-[#c28b00]" />}
                  </button>
                );
              })}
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
            <label className="block font-bold text-slate-700 mb-1">Djibouti Transit Agent</label>
            <input value={form.djAgent} onChange={(e) => setForm({ ...form, djAgent: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#c28b00] outline-none" />
          </div>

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
            Initial Deposit (6 Columns)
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
