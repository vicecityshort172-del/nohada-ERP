'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Phone, Mail, MapPin, CheckCircle2 } from 'lucide-react';
import { COMPANY } from '../lib/data';
import { useLang } from '../context/LangContext';

export default function ContactPage() {
  const { t, showToast } = useLang();
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
    showToast(t('ጥያቄዎ ደርሶናል፤ በቅርቡ እናሳውቃለን።', 'Inquiry received! We will contact you shortly.'), 'success');
  };

  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      <section className="bg-[#0F2C59] text-white pt-14 pb-20 border-b-4 border-[#E5A93C] text-center">
        <div className="max-w-7xl mx-auto px-4 space-y-4">
          <span className="text-[#E5A93C] text-xs font-black uppercase tracking-widest bg-white/10 px-4 py-1.5 rounded-full border border-white/20">
            NOHADA TRADING PLC · ኖሃዳ ትሬዲንግ
          </span>
          <h1 className="text-3xl sm:text-5xl font-black">{t('አድራሻና ቀጥታ መገናኛዎቻችን', 'Contact & Office Location')}</h1>
          <p className="text-slate-200 text-sm max-w-2xl mx-auto">
            {t('በመርካቶ የሚገኘውን ዋና ቢሮአችንን ለመጎብኘት፣ በስልክ ለመደወል ወይም በኢሜይል መልእክት ለመላክ።', 'Contact our head office at Merkato, Addis Ababa, call our direct hotlines, or email us.')}
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 -mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10">
        <div className="bg-white p-6 rounded-2xl border-2 border-slate-200 shadow-md flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-200 shrink-0">
            <Phone className="w-6 h-6 text-[#D97706]" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase text-[#0F2C59]">{t('የስልክ ቁጥሮች', 'Direct Phone Lines')}</p>
            <p className="text-sm font-mono font-black text-[#0F2C59]">{COMPANY.phone1}</p>
            <p className="text-xs font-mono font-bold text-slate-600">{COMPANY.phone2} | {COMPANY.phone3}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border-2 border-slate-200 shadow-md flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-200 shrink-0">
            <Mail className="w-6 h-6 text-[#D97706]" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase text-[#0F2C59]">{t('ኢሜይል', 'Email Address')}</p>
            <a href={`mailto:${COMPANY.email}`} className="text-sm font-mono font-extrabold text-[#0F2C59] hover:underline">{COMPANY.email}</a>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border-2 border-slate-200 shadow-md flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-200 shrink-0">
            <MapPin className="w-6 h-6 text-[#D97706]" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase text-[#0F2C59]">Merkato · Addis Ababa</p>
            <p className="text-xs font-black text-[#0F2C59]">{t('መርካቶ ሲኒማ ራስ ሶሳ ህንጻ 9ኛ ፎቅ', 'Ras Sosa Bldg. 9th Floor No 905')}</p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 pt-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl border-2 border-slate-200 shadow-lg space-y-5 text-sm">
          <h2 className="text-xl font-black text-[#0F2C59] border-b border-slate-200 pb-3">{t(COMPANY.nameAm, COMPANY.nameEn)}</h2>
          <p className="text-slate-700 font-semibold">{t(COMPANY.addressAm, COMPANY.addressEn)}</p>
          <p className="text-slate-700 font-mono font-bold">{COMPANY.phoneFormatted}</p>
          <p className="text-slate-600">{t(COMPANY.hoursAm, COMPANY.hoursEn)}</p>
          <Link href="/reserve" className="w-full h-12 rounded-xl bg-[#0F2C59] hover:bg-[#1D4ED8] text-white font-black text-sm border border-[#E5A93C] flex items-center justify-center">
            {t('ቦታ ያስይዙ / ይዘዙ', 'Reserve / Book Service')}
          </Link>
        </div>

        <div className="bg-white p-8 rounded-3xl border-2 border-slate-200 shadow-lg">
          <h2 className="text-lg font-black text-[#0F2C59] border-b border-slate-200 pb-3 mb-5">
            {t('ፈጣን ጥያቄ ይላኩ', 'Send Us a Direct Message')}
          </h2>
          {sent ? (
            <div className="p-6 bg-blue-50 rounded-2xl border-2 border-[#E5A93C] text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#0F2C59] mx-auto" />
              <p className="text-sm font-bold text-[#0F2C59]">{t('እናመሰግናለን! መልእክትዎ ደርሶናል።', 'Thank you! Your message has been received.')}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-extrabold text-[#0F2C59] mb-1">{t('ሙሉ ስም *', 'Full Name *')}</label>
                <input required name="name" className="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-bold outline-none focus:border-[#0F2C59]" />
              </div>
              <div>
                <label className="block font-extrabold text-[#0F2C59] mb-1">{t('ስልክ ቁጥር *', 'Phone Number *')}</label>
                <input required type="tel" name="phone" className="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold outline-none focus:border-[#0F2C59]" />
              </div>
              <div>
                <label className="block font-extrabold text-[#0F2C59] mb-1">{t('መልእክት', 'Message / Inquiry')}</label>
                <textarea rows={4} name="message" className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-medium outline-none focus:border-[#0F2C59]" />
              </div>
              <button type="submit" className="w-full h-12 rounded-xl bg-[#0F2C59] hover:bg-blue-900 text-white font-black text-xs border border-[#E5A93C]">
                {t('መልእክት ላክ', 'Send Message')}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
