'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, Save } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

const CHECKLIST_DOCS = [
  { code: 'DOC_INV', name: '1. Commercial Invoice' },
  { code: 'DOC_PKG', name: '2. Packing List' },
  { code: 'DOC_BOL', name: '3. Bill of Lading (B/L)' },
  { code: 'DOC_FX', name: '4. Bank Permit / FX Approval' },
  { code: 'DOC_COO', name: '5. Certificate of Origin' },
  { code: 'DOC_DEC', name: '6. Customs Duty & Tax Declaration' },
  { code: 'DOC_TIN', name: '7. TIN & Business License Copy' },
  { code: 'DOC_INS', name: '8. Insurance Certificate' },
  { code: 'DOC_QUAL', name: '9. Quality / Inspection Cert (ECA)' },
  { code: 'DOC_AUTH', name: '10. Authorization & Support Letter' }
];

export default function NewReceptionEntryPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [cargoType, setCargoType] = useState('Customs Clearing');
  const [declarationNo, setDeclarationNo] = useState('');
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, { code: string; fileName: string; fileUrl: string }>>({});
  const [saving, setSaving] = useState(false);

  const handleFile = (code: string, file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setUploadedDocs((prev) => ({
        ...prev,
        [code]: { code, fileName: file.name, fileUrl: String(e.target?.result || '') }
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ success: boolean; entry: { bookingRef: string } }>('/api/reception', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          companyName,
          phone,
          address,
          cargoType,
          declarationNo,
          source: 'RECEPTION_DESK',
          uploadedDocs: Object.values(uploadedDocs)
        })
      });
      showToast(`Reception Entry Registered: ${res.entry?.bookingRef || ''}`, 'success');
      router.push('/reception/files');
    } catch (err) {
      showToast((err as Error).message, 'error');
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">New Reception Entry</h1>
        <p className="text-xs text-slate-500 mt-0.5">Register walk-in client order &amp; attach available 10-point customs checklist documents</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Company Name</label>
            <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Phone Number *</label>
            <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Address *</label>
            <input required value={address} onChange={(e) => setAddress(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Cargo Type</label>
            <input value={cargoType} onChange={(e) => setCargoType(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Declaration # (Optional)</label>
            <input value={declarationNo} onChange={(e) => setDeclarationNo(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono" />
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
          <div className="font-bold text-slate-800 uppercase text-[11px]">10-Point Customs Checklist Documents</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CHECKLIST_DOCS.map((doc) => {
              const up = uploadedDocs[doc.code];
              return (
                <label key={doc.code} className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer ${up ? 'bg-emerald-50 border-emerald-300' : 'bg-white border-slate-200'}`}>
                  <div className="min-w-0">
                    <div className="font-bold truncate">{doc.name}</div>
                    <div className="text-[10px] text-slate-500 truncate">{up ? up.fileName : 'Click to attach'}</div>
                  </div>
                  <Upload className="w-3.5 h-3.5 text-[#c68a00] shrink-0" />
                  <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => handleFile(doc.code, e.target.files?.[0])} />
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" onClick={() => router.push('/reception/files')} className="px-4 py-2 rounded-lg border border-slate-200 font-bold text-slate-600 cursor-pointer">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Register Reception Entry'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
