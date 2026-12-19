'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQS } from '../lib/data';
import { useLang } from '../context/LangContext';

export default function FaqSection() {
  const { t } = useLang();
  const [openIds, setOpenIds] = useState(['faq-1', 'faq-2']);

  const toggle = (id) => {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <section className="py-16 bg-slate-50 border-y border-slate-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-4xl font-black text-[#0F2C59]">
            {t('የተለመዱ ጥያቄዎችና መልሶቻቸው (FAQ)', 'Frequently Asked Questions')}
          </h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((f) => {
            const open = openIds.includes(f.id);
            return (
              <div key={f.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggle(f.id)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50"
                >
                  <span className="font-extrabold text-[#0F2C59] text-sm sm:text-base">{t(f.qAm, f.qEn)}</span>
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform ${open ? 'bg-[#0F2C59] text-white rotate-180' : 'bg-slate-100 text-slate-600'}`}>
                    <ChevronDown className="w-4 h-4" />
                  </span>
                </button>
                {open && (
                  <div className="px-5 pb-5 pt-2 text-slate-600 text-xs sm:text-sm leading-relaxed border-t border-slate-100 bg-slate-50/50">
                    {t(f.aAm, f.aEn)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
