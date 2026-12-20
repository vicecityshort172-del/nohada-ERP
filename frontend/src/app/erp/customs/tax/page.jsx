'use client';

import { useState } from 'react';
import { Calculator, Search } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function CustomsTaxEstimatorPage() {
  const { showToast } = useToast();
  const [hsQuery, setHsQuery] = useState('');
  const [hsResults, setHsResults] = useState([]);
  const [exchangeRate, setExchangeRate] = useState(161.5);
  const [item, setItem] = useState({
    hsCode: '', description: '', qty: 1, unitPriceUsd: 1000,
    freightEtb: 0, insuranceEtb: 0, otherEtb: 0,
    dutyRate: 0.35, exciseRate: 0, surtaxRate: 0.10, socialRate: 0.03, vatRate: 0.15, whtRate: 0.03
  });
  const [result, setResult] = useState(null);

  const searchHs = async (e) => {
    e.preventDefault();
    try {
      const res = await api.get(`/api/customs/hs-search?q=${encodeURIComponent(hsQuery)}`);
      setHsResults(res?.items || []);
    } catch (err) {
      showToast(err.message || 'HS lookup failed', 'error');
    }
  };

  const applyHs = (hs) => {
    setItem({
      ...item,
      hsCode: hs.hsCode,
      description: hs.descriptionEn,
      dutyRate: Number(hs.duty || 0) / 100,
      exciseRate: Number(hs.excise || 0) / 100,
      surtaxRate: Number(hs.surtax || 0) / 100,
      socialRate: Number(hs.socialWelfare || 0) / 100,
      vatRate: Number(hs.vat || 15) / 100,
      whtRate: Number(hs.withholding || 3) / 100
    });
    showToast(`Applied tariff for HS ${hs.hsCode}`, 'success');
  };

  const calculate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/tax/estimate', {
        exchangeRate: Number(exchangeRate) || 125.5,
        items: [{
          ...item,
          qty: Number(item.qty) || 1,
          unitPriceUsd: Number(item.unitPriceUsd) || 0,
          freightEtb: Number(item.freightEtb) || 0,
          insuranceEtb: Number(item.insuranceEtb) || 0,
          otherEtb: Number(item.otherEtb) || 0
        }]
      });
      setResult(res);
    } catch (err) {
      showToast(err.message || 'Calculation failed', 'error');
    }
  };

  const totals = result?.totals;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Customs Tax Estimator</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Search Ethiopian HS Code tariffs and estimate Duty, Excise, Surtax, Social Welfare, VAT &amp; WHT.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3 text-xs">
        <form onSubmit={searchHs} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={hsQuery} onChange={(e) => setHsQuery(e.target.value)} placeholder="Search HS Code or commodity name..." className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:border-[#c28b00]" />
          </div>
          <button type="submit" className="h-10 px-4 rounded-xl bg-[#1e3a5f] text-white font-bold">Search HS</button>
        </form>
        {hsResults.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2">
            {hsResults.slice(0, 6).map((h) => (
              <button key={h.hsCode} type="button" onClick={() => applyHs(h)} className="text-left p-3 rounded-xl border border-slate-200 hover:border-[#c28b00] bg-slate-50">
                <div className="font-mono font-bold text-slate-900">{h.hsCode}</div>
                <div className="text-[11px] text-slate-600 truncate">{h.descriptionEn}</div>
                <div className="text-[10px] text-amber-700 font-bold mt-1">Duty {h.duty}% · Sur {h.surtax}% · VAT {h.vat}%</div>
              </button>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={calculate} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Exchange Rate</label>
            <input type="number" step="0.01" value={exchangeRate} onChange={(e) => setExchangeRate(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">HS Code</label>
            <input value={item.hsCode} onChange={(e) => setItem({ ...item, hsCode: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Qty</label>
            <input type="number" value={item.qty} onChange={(e) => setItem({ ...item, qty: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Unit Price (USD)</label>
            <input type="number" step="0.01" value={item.unitPriceUsd} onChange={(e) => setItem({ ...item, unitPriceUsd: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono font-bold" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Freight (ETB)</label>
            <input type="number" value={item.freightEtb} onChange={(e) => setItem({ ...item, freightEtb: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Insurance (ETB)</label>
            <input type="number" value={item.insuranceEtb} onChange={(e) => setItem({ ...item, insuranceEtb: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Other (ETB)</label>
            <input type="number" value={item.otherEtb} onChange={(e) => setItem({ ...item, otherEtb: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
          </div>
          <div className="flex items-end">
            <button type="submit" className="w-full h-10 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white font-bold inline-flex items-center justify-center gap-1.5">
              <Calculator className="w-4 h-4" />
              <span>Calculate Tax</span>
            </button>
          </div>
        </div>
      </form>

      {totals && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            ['Total DPV', totals.totalDpvEtb],
            ['Import Duty', totals.totalDutyEtb],
            ['Excise Tax', totals.totalExciseEtb],
            ['Surtax', totals.totalSurtaxEtb],
            ['Social Welfare', totals.totalSocialEtb],
            ['VAT (15%)', totals.totalVatEtb],
            ['Withholding (3%)', totals.totalWhtEtb],
            ['GRAND TOTAL TAX', totals.grandTotalTaxEtb]
          ].map(([label, val]) => (
            <div key={label} className={`rounded-2xl border p-4 ${label === 'GRAND TOTAL TAX' ? 'bg-[#0F2C59] text-white border-[#c28b00]' : 'bg-white border-slate-200'}`}>
              <div className={`text-[10px] font-bold uppercase ${label === 'GRAND TOTAL TAX' ? 'text-[#e5a93c]' : 'text-slate-500'}`}>{label}</div>
              <div className="text-lg font-extrabold font-mono mt-1">{Number(val || 0).toLocaleString()} ETB</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
