'use client';

import { Globe, ExternalLink } from 'lucide-react';
import { INTERNATIONAL_CARRIERS } from '../lib/data';
import { useLang } from '../context/LangContext';

export function detectCarrierByRef(ref) {
  const clean = String(ref || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!clean) return null;
  return INTERNATIONAL_CARRIERS.find((c) => (c.prefixes || []).some((p) => clean.startsWith(p))) || null;
}

export default function InternationalTracker({ refValue }) {
  const { t, showToast } = useLang();
  const ref = String(refValue || '').trim();
  const detected = detectCarrierByRef(ref);

  const handleCarrierClick = () => {
    if (ref && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(ref).catch(() => {});
      showToast(t(`ቁጥሩ (${ref}) ተቀድቷል — በመርከብ ሳይቱ ላይ ይለጥፉ`, `Copied ${ref} to clipboard for carrier site`), 'info');
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-[#1D4ED8]/30 shadow-xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[#1D4ED8] text-[10px] font-black uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            <Globe className="w-3.5 h-3.5" />
            <span>{t('ዓለም አቀፍ የመርከብ ክትትል', 'INTERNATIONAL CARRIER LIVE TRACKING')}</span>
          </span>
          <h2 className="text-xl font-black text-[#0F2C59] mt-2">
            {t('በቀጥታ በመርከብ ድርጅቱ ድረ-ገጽ ላይ ይከታተሉ', 'Track B/L or Container on Official Carrier Sites')}
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            {t(
              'የ B/L ወይም Container ቁጥርዎን አስገብተው የመርከብ ድርጅቱን ይምረጡ — ቁጥሩ በቀጥታ ወደዚያ ድረ-ገጽ ይወሰዳል ወይም ይቀዳል (Auto-copy)።',
              'Enter your B/L or Container number and click your shipping line — the number is sent directly or copied for instant tracking.'
            )}
          </p>
        </div>
        {detected && (
          <div className="px-3.5 py-2 rounded-xl bg-[#FEF3C7] border border-[#E5A93C] text-xs font-black text-[#0F2C59] shrink-0">
            {t('የተገኘ መርከብ፡', 'Detected Carrier:')} {detected.name}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {INTERNATIONAL_CARRIERS.map((c) => {
          const isMatch = detected && detected.id === c.id;
          return (
            <a
              key={c.id}
              href={c.url(ref)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleCarrierClick}
              className={`group p-3.5 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${
                isMatch
                  ? 'bg-blue-50 border-[#1D4ED8] shadow-md'
                  : 'bg-[#F8FAFC] border-slate-200 hover:border-[#E5A93C] hover:bg-white'
              }`}
            >
              <img src={c.logo} alt={c.name} className="h-10 w-auto max-w-[140px] object-contain" loading="lazy" />
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F2C59] group-hover:bg-[#1D4ED8] text-white text-[10px] font-black uppercase shrink-0">
                <span>{t('ክፈት', 'Track')}</span>
                <ExternalLink className="w-3 h-3 text-[#E5A93C]" />
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}
