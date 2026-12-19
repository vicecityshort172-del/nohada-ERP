'use client';

import Link from 'next/link';
import { FileText, ArrowRight, MapPin, Briefcase, Ship, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { COMPANY } from '../lib/data';
import { useLang } from '../context/LangContext';

const PILLARS = [
  {
    num: '01', Icon: Briefcase,
    titleAm: 'የንግድ እና የኢንቨስትመንት ፈቃድ ማማከር', titleEn: 'Trade & Investment Licensing',
    pointsAm: [
      'የንግድ ፈቃድ እና የኢንቨስትመንት ፈቃድ በአካልና በኦንላይን ማውጣትና ማማከር',
      'የባንክ ፈቃድ (L/C, CAD) እና የፋይናንስ ሂደቶችን ማመቻቸት',
      'ከቀረጥ ነፃ (Duty-Free) መብቶችን ማማከርና ማስፈጸም'
    ],
    pointsEn: [
      'Onsite & online consulting for Business and Investment licenses',
      'Bank permit (LC / CAD) advisory and execution',
      'Duty-free privileges advisory and regulatory processing'
    ]
  },
  {
    num: '02', Icon: Ship,
    titleAm: 'የውጭ ንግድ አጋርነት (Joint Venture) እና የባህር ጭነት', titleEn: 'Joint Venture & Ocean Shipping',
    pointsAm: [
      'ከቻይና፣ ዱባይ እና ሌሎች ሀገራት ካምፓኒዎች ጋር በጋራ ማስመጣት',
      'ጭነቶችን እስከ ጅቡቲ ወደብ በመርከብ ድርጅቶች ማጓጓዝ',
      'አስተማማኝ የመርከብ ቦታ ማስያዝ እና የኮንቴይነር ክትትል'
    ],
    pointsEn: [
      'Joint Venture import partnerships with firms in China, Dubai & beyond',
      'Ocean shipping from origin ports directly to Djibouti Port',
      'Reliable carrier booking and end-to-end container tracking'
    ]
  },
  {
    num: '03', Icon: ShieldCheck,
    titleAm: 'የጉምሩክ ማስለቀቅ፣ መጋዘን እና የየብስ ትራንስፖርት', titleEn: 'Customs Clearance, Warehousing & Export',
    pointsAm: [
      'በሞጆ፣ ቃሊቲ፣ ሰመራ፣ ገላን እና አዳማ ደረቅ ወደቦች የጉምሩክ (eCMS) ማስለቀቅ',
      'በጅቡቲ እና በደረቅ ወደቦች የመጋዘን እና የወደብ ስራዎች',
      'ከጅቡቲ ወደብ ወደ ደረቅ ወደብ የየብስ ትራንስፖርት እና Export ሂደቶች'
    ],
    pointsEn: [
      'Full eCMS customs clearance across Modjo, Kality, Semera, Gelan & Adama',
      'Djibouti port handling and dry-port warehousing coordination',
      'Inland container transport and complete Export process execution'
    ]
  }
];

export default function AboutPage() {
  const { locale, t } = useLang();

  return (
    <>
      <section className="bg-[#0F2C59] text-white py-16 sm:py-24 border-b-4 border-[#E5A93C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-white/10 border border-[#E5A93C]/60 text-[#E5A93C] text-xs font-black uppercase tracking-widest">
              {t('ስለ ድርጅቱ · ABOUT COMPANY', 'ABOUT NOHADA TRADING PLC')}
            </span>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">{t(COMPANY.nameAm, COMPANY.nameEn)}</h1>
            <p className="text-lg font-extrabold text-[#E5A93C]">{t(COMPANY.sloganAm, COMPANY.sloganEn)}</p>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              {t(
                'በኢትዮጵያ የሚገኝ ከንግድ፣ ከባንክና ከጉምሩክ ጋር የተያያዙ ጉዳዮችን ለማማከርና ለማስፈጸም የተቋቋመ ድርጅት ነው።',
                'Established in Ethiopia to advise on and execute trade, banking, and customs-related operations end-to-end — connecting international markets directly to Ethiopian businesses.'
              )}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href="/reserve" className="h-12 px-7 rounded-xl bg-[#E5A93C] hover:bg-[#D97706] text-[#0F2C59] font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg">
                <FileText className="w-4 h-4" />
                <span>{t('የአገልግሎት ጥያቄ አቅርብ', 'REQUEST IMPORT SERVICE')}</span>
              </Link>
              <Link href="/services" className="h-12 px-6 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/40 font-bold text-xs flex items-center gap-2">
                <span>{t('አገልግሎቶቻችን', 'Explore Services')}</span>
                <ArrowRight className="w-4 h-4 text-[#E5A93C]" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden border-2 border-[#E5A93C] shadow-2xl bg-[#07152B]">
              <img src="/nohada-hero.jpg" alt="Nohada Trading Global Freight" className="w-full h-72 sm:h-80 object-cover" />
              <div className="p-5 bg-[#07152B]/95 border-t border-[#E5A93C]/40 flex items-center justify-between text-xs">
                <div>
                  <div className="text-[#E5A93C] font-black uppercase tracking-wider">{t('ዋና መስመሮች', 'ACTIVE TRADE LANES')}</div>
                  <div className="text-white font-bold mt-1">CN China · AE Dubai → DJ Djibouti → ET Ethiopia</div>
                </div>
                <MapPin className="w-6 h-6 text-[#E5A93C] shrink-0" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
            <span className="text-xs font-black uppercase tracking-widest text-[#1D4ED8] bg-white px-3 py-1 rounded-full border border-blue-200 inline-block">
              {t('ዋና የስራ መስኮች', 'CORE PILLARS')}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#0F2C59]">
              {t('የኖሃዳ ትሬዲንግ 3ቱ ዋና ምሶሶዎች', 'What We Execute For Your Business')}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PILLARS.map((p) => {
              const Icon = p.Icon;
              const pts = locale === 'am' ? p.pointsAm : p.pointsEn;
              return (
                <div key={p.num} className="bg-white rounded-3xl p-7 border border-slate-200 hover:border-[#1D4ED8] shadow-sm hover:shadow-xl transition-all flex flex-col gap-5">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] border border-blue-200 flex items-center justify-center">
                      <Icon className="w-6 h-6 text-[#1D4ED8]" />
                    </div>
                    <span className="text-2xl font-mono font-black text-[#E5A93C]">{p.num}</span>
                  </div>
                  <h3 className="text-xl font-black text-[#0F2C59] leading-snug">{t(p.titleAm, p.titleEn)}</h3>
                  <ul className="space-y-3 pt-2 border-t border-slate-100">
                    {pts.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
