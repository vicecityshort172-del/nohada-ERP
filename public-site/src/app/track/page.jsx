'use client';

import { useState } from 'react';
import { Ship, Search, Globe, Anchor, ShieldCheck, Truck, Package, CheckCircle2 } from 'lucide-react';
import { INTERNATIONAL_CARRIERS, QUICK_TRACKS } from '../../lib/data';
import { trackShipment } from '../../lib/api';
import { useLang } from '../../context/LangContext';
import InternationalTracker from '../../components/InternationalTracker';

const STAGES = [
  { step: 1, am: 'ጥያቄ እና ግዥ', en: 'Order & Sourcing', Icon: Globe },
  { step: 2, am: 'የባህር / አየር ጭነት', en: 'Ocean / Air Freight', Icon: Ship },
  { step: 3, am: 'ጅቡቲ ወደብ', en: 'Djibouti Port', Icon: Anchor },
  { step: 4, am: 'eCMS ጉምሩክ', en: 'eCMS Clearance', Icon: ShieldCheck },
  { step: 5, am: 'የየብስ ትራንስፖርት', en: 'Inland Transport', Icon: Truck },
  { step: 6, am: 'መጋዘን መድረስ', en: 'Warehouse Delivery', Icon: Package }
];

export default function TrackPage() {
  const { t, showToast } = useLang();
  const [query, setQuery] = useState('');
  const [carrier, setCarrier] = useState('auto');
  const [result, setResult] = useState(QUICK_TRACKS[0]);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      showToast(t('እባክዎ የመከታተያ ቁጥር ያስገቡ', 'Please enter a Tracking ID, B/L, or Container No.'), 'error');
      return;
    }

    if (carrier !== 'auto') {
      const chosen = INTERNATIONAL_CARRIERS.find((c) => c.id === carrier);
      if (chosen) {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
          navigator.clipboard.writeText(q).catch(() => {});
        }
        window.open(chosen.url(q), '_blank', 'noopener,noreferrer');
        showToast(t(`${chosen.name} ተከፍቷል — ${q} ተቀድቷል`, `Opening ${chosen.name} — ${q} copied`), 'success');
        return;
      }
    }

    setLoading(true);
    try {
      const { ok, data } = await trackShipment(q);
      if (ok && data.found) {
        setResult(data);
        setNotFound(false);
      } else {
        setResult(null);
        setNotFound(true);
      }
    } catch {
      setResult(null);
      setNotFound(true);
    }
    setLoading(false);
  };

  const handleQuickTrack = async (id) => {
    setQuery(id);
    const fallback = QUICK_TRACKS.find((x) => x.trackingId === id);
    try {
      const { ok, data } = await trackShipment(id);
      setResult(ok && data.found ? data : fallback);
      setNotFound(false);
    } catch {
      setResult(fallback);
      setNotFound(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen py-12 sm:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 text-[#D97706] text-xs font-black uppercase tracking-widest bg-[#FEF3C7] px-3.5 py-1 rounded-full border border-[#E5A93C]">
            <Ship className="w-3.5 h-3.5" />
            <span>{t('የኖሃዳ ጭነት እና ጉምሩክ ክትትል', 'NOHADA CARGO & CUSTOMS TRACKER')}</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-[#0F2C59]">
            {t('ዕቃዎ የት እንደደረሰ ይከታተሉ', 'Track Your Cargo & Clearance')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 font-medium">
            {t('የ File Ref No.፣ Bill of Lading (B/L) ወይም Container ቁጥር ያስገቡ።', 'Enter your File Ref No., Bill of Lading (B/L), or Container Number to check live status.')}
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 sm:p-7 border-2 border-[#E5A93C] shadow-xl">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-grow">
              <Search className="w-5 h-5 text-[#D97706] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('ምሳሌ፡ ABM00240/26, ZSN0899042 ወይም MSCU4829104', 'e.g. ABM00240/26, ZSN0899042, or MSCU4829104')}
                className="w-full h-12 pl-12 pr-4 bg-slate-50 border-2 border-slate-200 focus:border-[#0F2C59] rounded-xl font-mono font-bold text-sm text-[#0F2C59] outline-none"
              />
            </div>
            <select
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              aria-label="Carrier"
              className="h-12 px-3 bg-slate-50 border-2 border-slate-200 focus:border-[#0F2C59] rounded-xl text-xs font-extrabold text-[#0F2C59] outline-none sm:w-48 shrink-0"
            >
              <option value="auto">{t('Nohada ERP (ወይም Auto)', 'Nohada ERP (Auto)')}</option>
              {INTERNATIONAL_CARRIERS.map((c) => (
                <option key={c.id} value={c.id}>{c.name} (Live)</option>
              ))}
            </select>
            <button type="submit" className="h-12 px-8 rounded-xl bg-[#0F2C59] hover:bg-[#1D4ED8] text-white font-black text-sm flex items-center justify-center gap-2 shadow-md border border-[#E5A93C] shrink-0">
              <Search className="w-4 h-4 text-[#E5A93C]" />
              <span>{loading ? t('በመፈለግ ላይ...', 'Searching...') : t('ፈልግ', 'Track Cargo')}</span>
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-bold">{t('የሙከራ ቁጥሮች፡', 'Quick Track:')}</span>
            {QUICK_TRACKS.map((q) => (
              <button
                key={q.trackingId}
                type="button"
                onClick={() => handleQuickTrack(q.trackingId)}
                className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0F2C59] border border-blue-200 font-mono font-bold transition-colors"
              >
                {q.trackingId} ({q.containerNo})
              </button>
            ))}
          </div>
        </div>

        {result ? (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-xl space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-lg bg-[#0F2C59] text-[#E5A93C] font-mono font-black text-xs">{result.trackingId}</span>
                  <span className="px-3 py-1 rounded-lg bg-blue-50 text-[#1D4ED8] border border-blue-200 font-mono font-bold text-xs">B/L: {result.blNumber}</span>
                  <span className="px-3 py-1 rounded-lg bg-[#FEF3C7] text-[#0F2C59] border border-[#E5A93C] font-bold text-xs">{t(result.etaAm, result.etaEn)}</span>
                </div>
                <h2 className="text-xl font-black text-[#0F2C59] pt-2">{result.companyName}</h2>
                <p className="text-xs text-slate-600 font-semibold">{t(result.cargoDescAm, result.cargoDescEn)}</p>
              </div>
              <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 text-xs space-y-1.5 min-w-[240px]">
                <div className="font-bold text-[#0F2C59]">{t(result.originAm, result.originEn)} → {t(result.destinationAm, result.destinationEn)}</div>
                <div className="text-slate-700 font-mono font-semibold">Container: {result.containerNo}</div>
                <div className="text-[#1D4ED8] font-black">{t(`eCMS ሰነዶች፡ ${result.docsVerified} / 10`, `eCMS Docs: ${result.docsVerified} / 10 Verified`)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {STAGES.map((s) => {
                const done = (result.currentStage || 1) > s.step;
                const curr = (result.currentStage || 1) === s.step;
                const Icon = done ? CheckCircle2 : s.Icon;
                return (
                  <div
                    key={s.step}
                    className={`p-4 rounded-2xl border-2 text-center flex flex-col items-center gap-2 ${
                      curr ? 'bg-[#0F2C59] text-white border-[#E5A93C] shadow-lg' :
                      done ? 'bg-blue-50 text-[#0F2C59] border-[#1D4ED8]' : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      curr ? 'bg-[#E5A93C] text-[#0F2C59]' :
                      done ? 'bg-[#1D4ED8] text-white' : 'bg-white text-slate-400 border border-slate-200'
                    }`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-extrabold leading-tight">{t(s.am, s.en)}</span>
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-2xl bg-[#FEF3C7]/60 border border-[#E5A93C] text-xs">
              <div className="font-black text-[#0F2C59]">{t('የቅርብ ጊዜ መረጃ', 'Latest Status Update')}</div>
              <p className="text-slate-700 font-semibold mt-0.5">{t(result.lastUpdateAm, result.lastUpdateEn)}</p>
            </div>
          </div>
        ) : notFound ? (
          <div className="bg-white rounded-3xl p-8 border-2 border-slate-200 text-center space-y-4 shadow-md">
            <Package className="w-12 h-12 text-[#D97706] mx-auto" />
            <h3 className="text-lg font-black text-[#0F2C59]">{t('ጭነቱ በ Nohada ERP ውስጥ አልተገኘም', 'Not Found in Nohada Internal Records')}</h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              {t('ቁጥሩን ከታች ባሉት ዓለም አቀፍ የመርከብ ድርጅቶች ድረ-ገጽ ላይ በቀጥታ መከታተል ይችላሉ።', 'You can track this B/L or Container directly on the official international carrier website below.')}
            </p>
          </div>
        ) : null}

        <InternationalTracker refValue={query || (result && (result.blNumber || result.containerNo)) || ''} />
      </div>
    </div>
  );
}
