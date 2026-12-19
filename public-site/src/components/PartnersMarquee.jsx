'use client';

import { PARTNERS } from '../lib/data';
import { useLang } from '../context/LangContext';

export default function PartnersMarquee() {
  const { t } = useLang();
  const list = [...PARTNERS, ...PARTNERS];

  return (
    <section className="bg-white py-12 border-b border-slate-100 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-7 text-center">
        <span className="text-xs font-black uppercase tracking-widest text-[#0F2C59] bg-blue-50 px-3.5 py-1 rounded-full border border-blue-200 inline-block mb-2">
          {t('አጋሮቻችን', 'OUR PARTNERS')}
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-[#0F2C59] tracking-tight">
          {t('የመርከብ፣ የወደብና የሎጂስቲክስ አጋሮቻችን', 'Shipping, Port & Global Logistics Partners')}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1.5">
          {t('ከቻይና እስከ ጅቡቲ ወደብ እና የኢትዮጵያ ደረቅ ወደቦች የሚሰሩ ታዋቂ አጋሮች', 'Connected ocean carriers and port terminals across China, Djibouti & Ethiopia')}
        </p>
      </div>
      <div className="relative w-full overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />
        <div className="animate-nh-marquee items-center gap-5 sm:gap-7 px-4">
          {list.map((p, idx) => (
            <div
              key={`${p.id}-${idx}`}
              className="flex items-center justify-center shrink-0 px-6 py-4 rounded-2xl bg-white border-2 border-slate-200/90 hover:border-[#E5A93C] hover:shadow-lg transition-all shadow-sm"
              title={t(p.nameAm, p.nameEn)}
            >
              <img src={p.logo} alt={t(p.nameAm, p.nameEn)} className="h-14 sm:h-16 w-auto max-w-[220px] object-contain" loading="lazy" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
