'use client';

import Link from 'next/link';
import { Send, Phone, Mail } from 'lucide-react';
import { COMPANY, NAV_ITEMS } from '../lib/data';
import { useLang } from '../context/LangContext';

export default function Footer() {
  const { t } = useLang();

  return (
    <footer className="bg-white text-[#0F2C59] pt-8 pb-8 border-t border-slate-200 nh-footer-dots">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-slate-200">
          <div className="flex flex-wrap items-center justify-center gap-6 text-[11px] font-extrabold tracking-widest uppercase">
            <a href={COMPANY.telegramUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-[#1D4ED8]">
              <Send className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>{t('ቴሌግራም', 'TELEGRAM')}</span>
            </a>
            <a href={`tel:${COMPANY.phoneMainRaw}`} className="flex items-center gap-1.5 hover:text-[#1D4ED8]">
              <Phone className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>{t('ስልክ', 'PHONE')}</span>
            </a>
            <a href={`mailto:${COMPANY.email}`} className="flex items-center gap-1.5 hover:text-[#1D4ED8]">
              <Mail className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>{t('ኢሜይል', 'EMAIL')}</span>
            </a>
          </div>

          <Link href="/" className="w-11 h-11 rounded-xl bg-[#0F2C59] p-1 border-2 border-[#E5A93C] shadow-sm">
            <img src="/nohada-logo.png" alt="Nohada Logo" className="w-full h-full object-contain rounded-lg" />
          </Link>

          <nav className="flex flex-wrap items-center justify-center gap-5 text-[11px] font-extrabold tracking-widest uppercase">
            {NAV_ITEMS.map((n) => (
              <Link key={n.id} href={n.href} className="hover:text-[#1D4ED8]">
                {t(n.labelAm, n.labelEn)}
              </Link>
            ))}
          </nav>
        </div>

        <div className="py-8 sm:py-12 border-b border-slate-200 text-center select-none">
          <div className="font-serif-brand font-black tracking-tight text-[#0F2C59] leading-none text-4xl sm:text-6xl lg:text-[5rem] uppercase">
            {t('ኖሃዳ ትሬዲንግ', 'NOHADA TRADING')}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] sm:text-[11px] font-bold tracking-widest uppercase text-slate-500">
          <div>{t('© 2026 ኖሃዳ ትሬዲንግ ኃ/የተ/የግ/ማ. መብቱ በህግ የተጠበቀ ነው።', '© 2026 NOHADA TRADING PLC. ALL RIGHTS RESERVED.')}</div>
          <div className="inline-flex items-center gap-2 text-slate-600">
            <span>{t('የተሰራው በ', 'BUILT BY')}</span>
            <img src="/wisehub-logo.png" alt="WiseHub Digital" className="h-5 w-auto object-contain" />
            <span className="font-black text-[#0F2C59]">WiseHub Digital</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
