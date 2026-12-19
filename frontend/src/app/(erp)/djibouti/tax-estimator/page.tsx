'use client';

import React, { useState } from 'react';
import { formatEtb } from '@/lib/api';

export default function TaxEstimatorPage() {
  const [fobUsd, setFobUsd] = useState(10000);
  const [rate, setRate] = useState(161.5);
  const [freightEtb, setFreightEtb] = useState(50000);
  const [dutyPct, setDutyPct] = useState(35);
  const [excisePct, setExcisePct] = useState(0);
  const [surtaxPct, setSurtaxPct] = useState(10);
  const [vatPct, setVatPct] = useState(15);

  const dpv = fobUsd * rate + freightEtb;
  const duty = dpv * (dutyPct / 100);
  const excise = (dpv + duty) * (excisePct / 100);
  const vat = (dpv + duty + excise) * (vatPct / 100);
  const surtax = (dpv + duty + excise + vat) * (surtaxPct / 100);
  const social = dpv * 0.03;
  const wht = dpv * 0.03;
  const totalTax = duty + excise + vat + surtax + social + wht;

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Customs Tax &amp; Duty Estimator</h1>
        <p className="text-xs text-slate-500 mt-0.5">Ethiopian Customs Commission cascading Duty, Excise, VAT, Surtax, Social &amp; WHT calculator</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div>
            <label className="block font-bold mb-1">FOB Value (USD)</label>
            <input type="number" value={fobUsd} onChange={(e) => setFobUsd(Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold mb-1">Exchange Rate (ETB/USD)</label>
            <input type="number" step="0.01" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold mb-1">Freight &amp; Insurance (ETB)</label>
            <input type="number" value={freightEtb} onChange={(e) => setFreightEtb(Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-bold mb-1">Duty %</label>
              <input type="number" value={dutyPct} onChange={(e) => setDutyPct(Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block font-bold mb-1">Excise %</label>
              <input type="number" value={excisePct} onChange={(e) => setExcisePct(Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block font-bold mb-1">VAT %</label>
              <input type="number" value={vatPct} onChange={(e) => setVatPct(Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block font-bold mb-1">Surtax %</label>
              <input type="number" value={surtaxPct} onChange={(e) => setSurtaxPct(Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
          <div className="font-bold text-sm text-slate-900 border-b pb-2">Calculated Tax Breakdown</div>
          <div className="flex justify-between"><span>DPV (CIF ETB):</span><strong>{formatEtb(dpv)}</strong></div>
          <div className="flex justify-between"><span>Customs Duty:</span><strong>{formatEtb(duty)}</strong></div>
          <div className="flex justify-between"><span>Excise Tax:</span><strong>{formatEtb(excise)}</strong></div>
          <div className="flex justify-between"><span>VAT ({vatPct}%):</span><strong>{formatEtb(vat)}</strong></div>
          <div className="flex justify-between"><span>Surtax ({surtaxPct}%):</span><strong>{formatEtb(surtax)}</strong></div>
          <div className="flex justify-between"><span>Social Welfare (3%):</span><strong>{formatEtb(social)}</strong></div>
          <div className="flex justify-between"><span>Withholding (3%):</span><strong>{formatEtb(wht)}</strong></div>
          <div className="flex justify-between pt-3 border-t text-sm font-extrabold text-[#c68a00]">
            <span>Total Customs Tax:</span>
            <span>{formatEtb(totalTax)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
