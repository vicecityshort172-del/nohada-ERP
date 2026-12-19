'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MessageSquare, Phone, Send, X } from 'lucide-react';
import { COMPANY } from '../lib/data';
import { useLang } from '../context/LangContext';

export default function FloatingChat() {
  const [open, setOpen] = useState(false);
  const { t } = useLang();

  return (
    <div className="fixed bottom-6 left-5 z-40">
      {open && (
        <div className="mb-3 w-72 bg-white rounded-2xl border-2 border-[#E5A93C] shadow-2xl overflow-hidden text-xs">
          <div className="bg-[#0F2C59] text-white px-4 py-3 flex items-center justify-between">
            <span className="font-black">{t('ፈጣን ድጋፍ', 'Quick Support')}</span>
            <button type="button" onClick={() => setOpen(false)} className="text-slate-200 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 space-y-2.5">
            <a href={`tel:${COMPANY.phoneMainRaw}`} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50 font-bold text-[#0F2C59]">
              <Phone className="w-4 h-4 text-[#D97706]" />
              <span>{COMPANY.phone2}</span>
            </a>
            <a href={COMPANY.telegramUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50 font-bold text-[#0F2C59]">
              <Send className="w-4 h-4 text-[#1D4ED8]" />
              <span>Telegram</span>
            </a>
            <Link
              href="/reserve"
              onClick={() => setOpen(false)}
              className="w-full h-10 rounded-xl bg-[#0F2C59] text-white font-black border border-[#E5A93C] flex items-center justify-center"
            >
              {t('ቦታ ያስይዙ', 'Reserve Service')}
            </Link>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Support chat"
        className="w-12 h-12 rounded-full bg-[#0F2C59] hover:bg-[#1D4ED8] text-[#E5A93C] border-2 border-[#E5A93C] shadow-2xl flex items-center justify-center transition-transform hover:scale-105"
      >
        <MessageSquare className="w-5 h-5" />
      </button>
    </div>
  );
}
