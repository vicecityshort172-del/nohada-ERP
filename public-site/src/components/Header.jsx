'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin, Phone, Mail, Send, Globe, ChevronDown, Menu, X, FileText } from 'lucide-react';
import { COMPANY, NAV_ITEMS } from '../lib/data';
import { useLang } from '../context/LangContext';

export default function Header() {
  const pathname = usePathname() || '/';
  const { locale, toggleLocale, t } = useLang();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-sm text-[#0F2C59]">
      {/* Top Info Bar */}
      <div className="hidden lg:block bg-[#1D3575] text-white text-xs py-2 px-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center font-medium">
          <div className="flex items-center gap-5 text-slate-100">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>{t(COMPANY.addressAm, COMPANY.addressEn)}</span>
            </span>
            <span className="text-white/30">|</span>
            <a href={`tel:${COMPANY.phoneMainRaw}`} className="flex items-center gap-1.5 font-mono font-semibold hover:text-[#E5A93C] transition-colors">
              <Phone className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>{COMPANY.phone1} / {COMPANY.phone2}</span>
            </a>
            <span className="text-white/30">|</span>
            <a href={`mailto:${COMPANY.email}`} className="flex items-center gap-1.5 hover:text-[#E5A93C] transition-colors">
              <Mail className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>{COMPANY.email}</span>
            </a>
          </div>
          <div className="flex items-center gap-4 text-white">
            <a href={COMPANY.telegramUrl} target="_blank" rel="noreferrer" aria-label="Telegram" className="hover:text-[#E5A93C] transition-colors">
              <Send className="w-3.5 h-3.5" />
            </a>
            <a href={`tel:${COMPANY.phoneMainRaw}`} aria-label="Phone" className="hover:text-[#E5A93C] transition-colors">
              <Phone className="w-3.5 h-3.5" />
            </a>
            <a href={`mailto:${COMPANY.email}`} aria-label="Email" className="hover:text-[#E5A93C] transition-colors">
              <Mail className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Nav Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3 text-left group shrink-0">
          <div className="w-11 h-11 rounded-xl bg-[#0F2C59] flex items-center justify-center p-1 shadow-sm border-2 border-[#E5A93C] group-hover:border-[#1D4ED8] transition-colors overflow-hidden">
            <img src="/nohada-logo.png" alt={COMPANY.nameEn} className="w-full h-full object-contain rounded-lg" />
          </div>
          <div>
            <div className="font-black text-base sm:text-lg tracking-tight leading-none text-[#0F2C59] group-hover:text-[#1D4ED8] transition-colors whitespace-nowrap">
              {t(COMPANY.nameAm, COMPANY.nameEn)}
            </div>
            <div className="text-[10px] sm:text-[11px] font-bold tracking-wide mt-1 text-[#D97706] whitespace-nowrap">
              {t(COMPANY.sloganAm, COMPANY.sloganEn)}
            </div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center bg-white border border-slate-200 rounded-full px-3 py-1.5 shadow-sm gap-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className={`px-5 py-2 rounded-full text-xs xl:text-sm font-bold whitespace-nowrap transition-all duration-200 ${
                isActive(item.href)
                  ? 'bg-[#0F2C59] text-white shadow-sm'
                  : 'text-[#0F2C59] hover:text-[#1D4ED8] hover:bg-blue-50/70'
              }`}
            >
              {t(item.labelAm, item.labelEn)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleLocale}
            className="flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-200 hover:border-[#0F2C59] text-[#0F2C59] bg-white hover:bg-slate-50 text-xs font-extrabold whitespace-nowrap transition-all"
            title="Switch Language / ቋንቋ ይቀይሩ"
          >
            <Globe className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>{locale === 'am' ? 'ENGLISH' : 'አማርኛ'}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          <Link
            href="/reserve"
            className="hidden sm:inline-flex items-center justify-center h-11 px-7 bg-[#1D3575] hover:bg-[#0F2C59] text-white font-black text-xs tracking-wider uppercase whitespace-nowrap shadow-md transition-all active:scale-95 border-b-2 border-[#E5A93C] reserve-clip"
          >
            {t('ቦታ ያስይዙ', 'RESERVE')}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="lg:hidden p-2 rounded-xl border border-slate-200 bg-white text-[#0F2C59] hover:border-[#0F2C59]"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-full bg-white shadow-2xl border-b-4 border-[#0F2C59] p-5 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-200">
              <div className="font-black text-sm text-[#0F2C59]">{t(COMPANY.nameAm, COMPANY.nameEn)}</div>
              <button type="button" onClick={() => setMobileOpen(false)} className="p-2 rounded-xl bg-slate-100 text-[#0F2C59]">
                <X className="w-5 h-5" />
              </button>
            </div>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`w-full h-12 px-4 rounded-xl flex items-center justify-between text-sm font-extrabold border ${
                  isActive(item.href) ? 'bg-[#0F2C59] text-white border-[#0F2C59]' : 'bg-white text-[#0F2C59] border-slate-200'
                }`}
              >
                <span>{t(item.labelAm, item.labelEn)}</span>
                <span className="text-[#E5A93C] text-lg">›</span>
              </Link>
            ))}
            <Link
              href="/reserve"
              onClick={() => setMobileOpen(false)}
              className="w-full h-12 mt-3 rounded-xl bg-[#0F2C59] text-white font-black text-sm flex items-center justify-center gap-2 border border-[#E5A93C]"
            >
              <FileText className="w-4 h-4 text-[#E5A93C]" />
              <span>{t('ቦታ ያስይዙ / ይዘዙ', 'RESERVE / BOOK SERVICE')}</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
