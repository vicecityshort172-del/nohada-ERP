'use client';

import Link from 'next/link';
import {
  Ship, FileText, Search, Globe, Anchor, Truck, ShieldCheck, Briefcase, Package, FileCheck,
  ChevronRight, ArrowRight
} from 'lucide-react';
import { COMPANY, SERVICES } from '../lib/data';
import { useLang } from '../context/LangContext';
import PartnersMarquee from '../components/PartnersMarquee';
import ReviewsSection from '../components/ReviewsSection';
import FaqSection from '../components/FaqSection';

const ICONS = { Globe, Ship, Anchor, Truck, ShieldCheck, Briefcase, Package, FileCheck };

export default function HomePage() {
  const { t } = useLang();
  const coreSix = SERVICES.slice(0, 6);

  return (
    <>
      {/* Hero Section */}
      <section className="relative overflow-hidden py-24 sm:py-32 border-b-4 border-[#E5A93C] bg-slate-900 text-white min-h-[75vh] flex items-center justify-center text-center">
        <div className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0">
          <video autoPlay loop muted playsInline preload="auto" poster="/nohada-hero.jpg" className="w-full h-full object-cover object-center scale-105">
            <source src="/ship vedio.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-[#07152B]/55" />
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0F2C59]/80 backdrop-blur-md border-2 border-[#E5A93C] text-[#E5A93C] text-xs font-black uppercase tracking-widest mb-6 shadow-2xl">
            <Ship className="w-4 h-4" />
            <span>NOHADA TRADING PLC · IMPORT &amp; EXPORT</span>
          </div>
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight leading-tight mb-3 drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
            {t('ኖሃዳ ትሬዲንግ', 'NOHADA TRADING')}
            <br />
            {t('ኃ/የተ/የግ/ማ', 'PLC')}
          </h1>
          <p className="text-2xl sm:text-3xl md:text-4xl text-[#E5A93C] font-black tracking-wide mb-8 font-serif-brand drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)]">
            {t(COMPANY.sloganAm, COMPANY.sloganEn)}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
            <Link
              href="/reserve"
              className="w-full sm:w-auto h-14 px-8 rounded-xl bg-[#E5A93C] hover:bg-[#D97706] text-[#0F2C59] font-black text-base shadow-2xl transition-all flex items-center justify-center gap-2 border-2 border-white"
            >
              <FileText className="w-5 h-5" />
              <span>{t('ቦታ ያስይዙ / አገልግሎት', 'Reserve / Book Service')}</span>
            </Link>
            <Link
              href="/track"
              className="w-full sm:w-auto h-14 px-8 rounded-xl bg-[#0F2C59]/85 hover:bg-[#0F2C59] backdrop-blur-md text-white border-2 border-[#E5A93C] font-extrabold text-base shadow-xl transition-all flex items-center justify-center gap-2"
            >
              <Search className="w-5 h-5 text-[#E5A93C]" />
              <span>{t('ጭነትዎን ይከታተሉ', 'Track Shipment')}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-slate-50 border-b border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-2xl sm:text-3xl font-black text-[#0F2C59] font-mono">10+</div>
            <p className="text-xs text-slate-600 font-bold mt-1">{t('ዓመት በዓለም አቀፍ ንግድና ሎጂስቲክስ', 'Years Trade Experience')}</p>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-2xl sm:text-3xl font-black text-[#0F2C59] font-mono">5,000+</div>
            <p className="text-xs text-slate-600 font-bold mt-1">{t('የተለቀቁ ኮንቴይነሮችና ጭነቶች', 'Consignments Cleared')}</p>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-2xl sm:text-3xl font-black text-[#0F2C59] font-mono">5</div>
            <p className="text-xs text-slate-600 font-bold mt-1">{t('የሚገለገሉባቸው ደረቅ ወደቦች', 'Ethiopia Dry Ports')}</p>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-2xl sm:text-3xl font-black text-[#D97706] font-mono">100%</div>
            <p className="text-xs text-slate-600 font-bold mt-1">{t('ህጋዊ የ eCMS ሰነድ ታማኝነት', 'Customs Compliance')}</p>
          </div>
        </div>
      </section>

      <PartnersMarquee />

      {/* Core Services Preview */}
      <section className="py-16 md:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-[#D97706] text-xs sm:text-sm font-black uppercase tracking-widest">{t('አገልግሎቶቻችን', 'Our Capabilities')}</span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#0F2C59] tracking-tight mt-2">{t('የኖሃዳ ትሬዲንግ ዋና ዋና አገልግሎቶች', 'Nohada Trading Core Services')}</h2>
            <p className="text-slate-600 text-sm sm:text-base mt-3 font-medium">
              {t('ከዓለም አቀፍ ግዢ እስከ ጉምሩክ ማስለቀቅና የሀገር ውስጥ ትራንስፖርት ድረስ የተሟላ አገልግሎት እንሰጣለን።', 'From global sourcing and ocean shipping to eCMS customs clearance and inland delivery.')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coreSix.map((svc) => {
              const Icon = ICONS[svc.icon] || Globe;
              return (
                <div key={svc.id} className="bg-white rounded-2xl p-6 border-2 border-slate-200 hover:border-[#0F2C59] shadow-sm hover:shadow-xl transition-all flex flex-col justify-between">
                  <div>
                    <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#0F2C59] mb-4">
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-extrabold text-[#0F2C59] mb-2">{t(svc.titleAm, svc.titleEn)}</h3>
                    <p className="text-slate-600 text-xs sm:text-sm leading-relaxed mb-4">{t(svc.descAm, svc.descEn)}</p>
                  </div>
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <Link href="/services" className="text-[#0F2C59] font-black text-xs hover:text-[#D97706] inline-flex items-center gap-1">
                      <span>{t('ተጨማሪ ዝርዝር', 'View Details')}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                    <span className="text-xs font-mono font-bold text-slate-400">{svc.num}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            <Link href="/services" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F2C59] text-white font-bold text-sm hover:bg-blue-900 transition-colors border border-[#E5A93C]">
              <span>{t('ሁሉንም አገልግሎቶች ይመልከቱ', 'Explore All Services')}</span>
              <ArrowRight className="w-4 h-4 text-[#E5A93C]" />
            </Link>
          </div>
        </div>
      </section>

      <ReviewsSection />
      <FaqSection />

      {/* CTA Banner */}
      <section className="bg-[#0F2C59] text-white py-16 border-t-4 border-[#E5A93C] text-center">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight">
            {t('የገቢ ወይም የወጪ ንግድ ሰነዶችዎን ለማስለቀቅ ዝግጁ ነዎት?', 'Ready to clear your import or export consignments?')}
          </h2>
          <p className="text-slate-200 max-w-xl mx-auto text-sm sm:text-base">
            {t('ጥያቄዎን አሁኑኑ በኦንላይን ይላኩ፤ የኖሃዳ ትሬዲንግ ባለሙያዎች በፍጥነት ምላሽ ይሰጡዎታል።', 'Submit your trade clearance request online now. Our specialists will review and contact you shortly.')}
          </p>
          <Link href="/reserve" className="inline-flex items-center gap-2 h-14 px-8 rounded-xl bg-[#E5A93C] hover:bg-[#D97706] text-[#0F2C59] font-black text-sm shadow-xl border-2 border-white">
            <FileText className="w-5 h-5" />
            <span>{t('ቦታ ያስይዙ / ይዘዙ', 'Reserve / Book Service')}</span>
          </Link>
        </div>
      </section>
    </>
  );
}
