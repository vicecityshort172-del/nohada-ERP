'use client';

import { REVIEWS } from '../lib/data';
import { useLang } from '../context/LangContext';

export default function ReviewsSection() {
  const { t } = useLang();

  return (
    <section className="py-16 md:py-20 bg-[#F8FAFC] border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-black uppercase tracking-widest text-[#D97706] bg-[#FEF3C7] px-3.5 py-1 rounded-full border border-[#E5A93C] inline-block mb-2">
            {t('የደንበኞች አስተያየት', 'CLIENT REVIEWS')}
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-[#0F2C59] tracking-tight">
            {t('ደንበኞቻችን ስለ እኛ ምን ይላሉ?', 'What Our Clients Say About Us')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 font-medium mt-2">
            {t('ከቻይና፣ ዱባይና ጅቡቲ ጋር አብረውን ከሚሰሩ አስመጪዎች የተሰጡ እውነተኛ አስተያየቶች', 'Trusted feedback from importers shipping across China, Dubai, Djibouti & Ethiopia')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {REVIEWS.map((rev, idx) => {
            const name = t(rev.nameAm, rev.nameEn);
            return (
              <div
                key={idx}
                className="bg-white rounded-3xl p-7 border-2 border-slate-200 hover:border-[#E5A93C] shadow-sm hover:shadow-xl transition-all flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-[#E5A93C]">{'★'.repeat(rev.rating || 5)}</div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-50 text-[#0F2C59] border border-blue-200 font-mono">
                      {rev.route}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed font-medium">
                    “{t(rev.textAm, rev.textEn)}”
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#0F2C59] text-[#E5A93C] font-black text-sm flex items-center justify-center border-2 border-[#E5A93C] shrink-0">
                    {name.charAt(0)}
                  </div>
                  <div>
                    <div className="text-sm font-black text-[#0F2C59] leading-tight">{name}</div>
                    <div className="text-xs font-semibold text-slate-500 mt-0.5">{t(rev.roleAm, rev.roleEn)}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
