'use client';

import Link from 'next/link';
import { Globe, Ship, Anchor, Truck, ShieldCheck, Briefcase, Package, FileCheck, ArrowRight } from 'lucide-react';
import { SERVICES } from '../lib/data';
import { useLang } from '../context/LangContext';

const ICONS = { Globe, Ship, Anchor, Truck, ShieldCheck, Briefcase, Package, FileCheck };

export default function ServicesPage() {
  const { t } = useLang();

  return (
    <div className="bg-[#F8FAFC] min-h-screen">
      <section className="bg-[#0F2C59] text-white py-16 sm:py-20 border-b-4 border-[#E5A93C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-white/10 border border-[#E5A93C]/60 text-[#E5A93C] text-xs font-black uppercase tracking-widest">
            {t('የኖሃዳ ትሬዲንግ አገልግሎቶች', 'NOHADA TRADING SERVICES')}
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            {t('ሁሉን አቀፍ የንግድ እና የሎጂስቲክስ መፍትሄዎች', 'Our Core Services & Capabilities')}
          </h1>
          <p className="text-slate-200 text-sm sm:text-base max-w-2xl mx-auto">
            {t('ከዓለም አቀፍ ግዥ እና የመርከብ ጭነት ጀምሮ እስከ eCMS የጉምሩክ ማስለቀቅና መጋዘንዎ ድረስ።', 'From global sourcing and ocean shipping to eCMS customs clearance and final warehouse delivery.')}
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICES.map((s) => {
            const Icon = ICONS[s.icon] || Globe;
            return (
              <Link
                key={s.id}
                href="/reserve"
                className="group bg-white rounded-3xl border border-slate-200 p-8 shadow-sm hover:shadow-2xl hover:border-[#1D4ED8] transition-all flex flex-col justify-between min-h-[340px]"
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 rounded-2xl bg-[#1D4ED8] group-hover:bg-[#0F2C59] text-white flex items-center justify-center shadow-lg transition-colors">
                      <Icon className="w-7 h-7" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider bg-blue-50 text-[#1D4ED8] px-3 py-1.5 rounded-full border border-blue-100">
                      {t(s.badgeAm, s.badgeEn)}
                    </span>
                  </div>
                  <h2 className="text-xl font-black uppercase text-[#0F2C59] group-hover:text-[#1D4ED8] transition-colors">
                    {t(s.titleAm, s.titleEn)}
                  </h2>
                  <p className="text-slate-600 text-sm leading-relaxed">{t(s.descAm, s.descEn)}</p>
                </div>
                <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[#1D4ED8] font-black text-xs uppercase tracking-widest flex items-center gap-1.5">
                    <span>{t('አገልግሎቱን ይጀምሩ', 'START THIS SERVICE')}</span>
                    <ArrowRight className="w-4 h-4 text-[#D97706]" />
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-400">{s.num}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
