'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { ECMS_DOCUMENTS } from '../../lib/data';
import { submitReservation } from '../../lib/api';
import { useLang } from '../../context/LangContext';

export default function ReservePage() {
  const { t, showToast } = useLang();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ fullName: '', companyName: '', phone: '', address: '' });
  const [docs, setDocs] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const attachedCount = Object.values(docs).filter((d) => d && d.attached).length;

  const handleStep1 = (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim() || !form.address.trim()) {
      showToast(t('እባክዎ አስፈላጊ መረጃዎችን ይሙሉ', 'Please complete required fields'), 'error');
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFileChange = (code, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setDocs((prev) => ({
        ...prev,
        [code]: { attached: true, fileName: file.name, fileUrl: ev.target.result }
      }));
      showToast(t('ሰነድ ተያይዟል', 'Document attached successfully'), 'success');
    };
    reader.readAsDataURL(file);
  };

  const removeDoc = (code) => {
    setDocs((prev) => {
      const next = { ...prev };
      delete next[code];
      return next;
    });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const uploadedDocs = Object.entries(docs)
      .filter(([, v]) => v && v.attached)
      .map(([code, v]) => ({ code, fileName: v.fileName || `${code}.pdf`, fileUrl: v.fileUrl || '' }));

    try {
      const { ok } = await submitReservation({
        ...form,
        source: 'CLIENT_PORTAL',
        uploadedDocs
      });
      if (ok) {
        setSubmitted(true);
        showToast(t('ጥያቄዎ በተሳካ ሁኔታ ተልኳል!', 'Reservation submitted successfully!'), 'success');
      } else {
        showToast(t('እባክዎ እንደገና ይሞክሩ', 'Failed to submit. Please try again.'), 'error');
      }
    } catch {
      showToast(t('የኢንተርኔት ግንኙነት ችግር', 'Network error. Please try again.'), 'error');
    }
    setSubmitting(false);
  };

  if (submitted) {
    return (
      <div className="py-16 px-4 bg-slate-50 min-h-[75vh] flex items-center justify-center">
        <div className="max-w-xl w-full bg-white rounded-3xl p-8 border-2 border-slate-200 shadow-xl text-center space-y-5">
          <div className="w-20 h-20 rounded-full bg-[#0F2C59] text-[#E5A93C] flex items-center justify-center mx-auto border-4 border-[#E5A93C]">
            <Check className="w-10 h-10" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-[#0F2C59]">{t('እናመሰግናለን! ጥያቄዎ ደርሶናል', 'Thank You! Request Submitted')}</h2>
          <p className="text-sm text-slate-600">{t('የኖሃዳ ትሬዲንግ ባለሙያዎች ሰነዶችዎን መርምረው በቅርቡ ያነጋግሩዎታል።', 'Our customs clearance team will review your eCMS documents and contact you shortly.')}</p>
          <div className="p-4 bg-blue-50 rounded-2xl border border-blue-200 text-left text-xs space-y-1">
            <p className="font-bold text-[#0F2C59]">{form.fullName} {form.companyName ? `— ${form.companyName}` : ''}</p>
            <p className="font-mono text-slate-700">{form.phone}</p>
            <p className="text-slate-700">{form.address}</p>
            <p className="font-bold text-[#0F2C59] pt-1">{t(`የተያያዙ ሰነዶች፦ ${attachedCount} / 10`, `Attached eCMS Documents: ${attachedCount} / 10`)}</p>
          </div>
          <Link href="/" className="w-full h-12 rounded-xl bg-[#0F2C59] text-white font-black text-sm border border-[#E5A93C] flex items-center justify-center">
            {t('ወደ መነሻ ገጽ ተመለስ', 'Return to Home')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 space-y-8">
        <div className="text-center space-y-2">
          <span className="text-[#D97706] text-xs font-black uppercase tracking-widest bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
            NOHADA TRADING PLC
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-[#0F2C59]">
            {t('የገቢ-ወጪ ንግድና የጉምሩክ ማስለቀቅ አገልግሎት ጥያቄ', 'Import & Customs Clearance Service Request')}
          </h1>
        </div>

        <div className="flex items-center justify-center gap-6">
          {[
            { n: 1, am: '1. ደንበኛ መረጃ', en: '1. Client Info' },
            { n: 2, am: '2. ሰነዶች (eCMS)', en: '2. Documents' },
            { n: 3, am: '3. ማረጋገጫ', en: '3. Confirm' }
          ].map((s) => (
            <div key={s.n} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full font-black text-xs flex items-center justify-center border-2 ${
                step > s.n ? 'bg-[#0F2C59] text-white border-[#0F2C59]' :
                step === s.n ? 'bg-[#E5A93C] text-[#0F2C59] border-[#0F2C59]' : 'bg-white text-slate-400 border-slate-300'
              }`}>{s.n}</div>
              <span className={`text-xs font-bold hidden sm:inline ${step === s.n ? 'text-[#0F2C59]' : 'text-slate-400'}`}>{t(s.am, s.en)}</span>
            </div>
          ))}
        </div>

        {step === 1 && (
          <form onSubmit={handleStep1} className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-xl space-y-5 text-xs">
            <h2 className="text-lg font-black text-[#0F2C59] border-b border-slate-200 pb-3">{t('ደረጃ 1፦ የደንበኛ መረጃ', 'Step 1: Client & Company Information')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-extrabold text-[#0F2C59] block mb-1">{t('ሙሉ ስም *', 'Full Name *')}</label>
                <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-bold outline-none focus:border-[#0F2C59]" />
              </div>
              <div>
                <label className="font-extrabold text-[#0F2C59] block mb-1">{t('የድርጅት ስም', 'Company Name (Optional)')}</label>
                <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-bold outline-none focus:border-[#0F2C59]" />
              </div>
              <div>
                <label className="font-extrabold text-[#0F2C59] block mb-1">{t('ስልክ ቁጥር *', 'Phone Number *')}</label>
                <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0911 23 45 67" className="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold outline-none focus:border-[#0F2C59]" />
              </div>
              <div>
                <label className="font-extrabold text-[#0F2C59] block mb-1">{t('አድራሻ *', 'Address *')}</label>
                <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder={t('አዲስ አበባ፣ መርካቶ / ቦሌ', 'Addis Ababa, Merkato / Bole')} className="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-bold outline-none focus:border-[#0F2C59]" />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button type="submit" className="h-12 px-6 rounded-xl bg-[#0F2C59] text-white font-black text-xs border border-[#E5A93C]">
                {t('ወደ ሰነዶች ይቀጥሉ ›', 'Continue to Documents ›')}
              </button>
            </div>
          </form>
        )}

        {step === 2 && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-xl space-y-5 text-xs">
            <div className="border-b border-slate-200 pb-3">
              <h2 className="text-lg font-black text-[#0F2C59]">{t('ደረጃ 2፦ የጉምሩክ (eCMS) ሰነዶች', 'Step 2: eCMS Single Window Documents')}</h2>
              <p className="text-[#D97706] font-bold mt-0.5">{t(`${attachedCount} / 10 ሰነዶች ተያይዘዋል`, `${attachedCount} / 10 Attached`)}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ECMS_DOCUMENTS.map((doc) => {
                const st = docs[doc.apiCode] || {};
                return (
                  <div key={doc.apiCode} className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-2 ${st.attached ? 'bg-blue-50 border-[#1D4ED8]' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-8 h-8 rounded-lg font-mono font-black text-xs flex items-center justify-center shrink-0 ${st.attached ? 'bg-[#E5A93C] text-[#0F2C59]' : 'bg-[#0F2C59] text-[#E5A93C]'}`}>{doc.code}</span>
                      <div className="min-w-0">
                        <div className="font-extrabold text-[#0F2C59] truncate">{t(doc.nameAm, doc.nameEn)}</div>
                        {st.fileName && <div className="text-[10px] font-mono text-[#1D4ED8] truncate">{st.fileName}</div>}
                      </div>
                    </div>
                    {st.attached ? (
                      <button type="button" onClick={() => removeDoc(doc.apiCode)} className="px-2.5 py-1.5 rounded-lg bg-[#0F2C59] text-[#E5A93C] font-black text-[11px]">
                        {t('አስወግድ', 'Remove')}
                      </button>
                    ) : (
                      <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#0F2C59] text-[#0F2C59] font-bold text-[11px]">
                        {t('አያይዝ', 'Attach')}
                        <input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" className="hidden" onChange={(e) => handleFileChange(doc.apiCode, e.target.files?.[0])} />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button type="button" onClick={() => setStep(1)} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold">{t('‹ ተመለስ', '‹ Back')}</button>
              <button
                type="button"
                onClick={() => {
                  if (attachedCount === 0) {
                    showToast(t('ቢያንስ አንድ የ eCMS ሰነድ ያያይዙ', 'Please attach at least one eCMS document'), 'error');
                    return;
                  }
                  setStep(3);
                }}
                className="h-12 px-6 rounded-xl bg-[#0F2C59] text-white font-black border border-[#E5A93C]"
              >
                {t('ወደ ማረጋገጫ ›', 'Proceed to Summary ›')}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-xl space-y-5 text-xs">
            <h2 className="text-lg font-black text-[#0F2C59] border-b border-slate-200 pb-3">{t('ደረጃ 3፦ ያረጋግጡና ይላኩ', 'Step 3: Review & Submit Request')}</h2>
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <p className="font-extrabold text-[#0F2C59] text-sm">{form.fullName} {form.companyName ? `— ${form.companyName}` : ''}</p>
              <p className="font-mono font-bold text-slate-700">{form.phone}</p>
              <p className="font-bold text-slate-700">{form.address}</p>
              <p className="font-bold text-[#0F2C59] pt-1">{t(`የተያያዙ eCMS ሰነዶች፦ ${attachedCount} / 10`, `Attached eCMS Documents: ${attachedCount} / 10`)}</p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button type="button" onClick={() => setStep(2)} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold">{t('‹ ተመለስ', '‹ Back')}</button>
              <button type="button" disabled={submitting} onClick={handleSubmit} className="h-14 px-8 rounded-xl bg-[#0F2C59] hover:bg-blue-900 text-white font-black text-sm border-2 border-[#E5A93C]">
                {submitting ? t('እየተላከ ነው...', 'Submitting...') : t('ጥያቄውን ላክ — SUBMIT', 'SUBMIT SERVICE REQUEST')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
