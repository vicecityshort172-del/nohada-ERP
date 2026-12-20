'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, FilePlus2, Briefcase, CheckCircle2, Container, ShieldCheck, Inbox, Truck, Wallet, Users } from 'lucide-react';
import { api } from '../../lib/api';

function fmt(n, decimals = 0) {
  return Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

export default function ErpDashboardPage() {
  const [stats, setStats] = useState(null);
  const [fx, setFx] = useState({ ETB: 1, USD: 163.201, DJF: 0.916, CNY: 22.48 });
  const [recCount, setRecCount] = useState(0);
  const [clientCount, setClientCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = async () => {
    try {
      const [s, f, r, c] = await Promise.allSettled([
        api.get('/api/stats'),
        api.get('/api/fx/rates'),
        api.get('/api/reception'),
        api.get('/api/clients/summary')
      ]);
      if (s.status === 'fulfilled') setStats(s.value);
      if (f.status === 'fulfilled' && f.value?.rates) setFx(f.value.rates);
      if (r.status === 'fulfilled' && Array.isArray(r.value)) setRecCount(r.value.length);
      if (c.status === 'fulfilled' && Array.isArray(c.value)) setClientCount(c.value.length);
    } catch {}
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRefreshFx = async () => {
    setRefreshing(true);
    try {
      const res = await api.post('/api/fx/refresh');
      if (res?.rates) setFx(res.rates);
    } catch {}
    setRefreshing(false);
  };

  const cards = [
    { label: 'Active Job Files', value: fmt(stats?.activeJobFiles ?? 0), badge: 'Live', badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Briefcase },
    { label: 'Consignments Cleared', value: '5,000+', badge: 'eCMS', badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    { label: 'Transit Containers', value: fmt(stats?.containersInTransit ?? 0), badge: 'Ports', badgeCls: 'bg-sky-50 text-sky-700 border-sky-200', icon: Container },
    { label: 'Total CPO Guarantees', value: fmt(stats?.totalCpoGuarantees ?? 0), unit: 'ETB', badge: `${stats?.cpoHeldCount ?? 0} Held`, badgeCls: 'bg-amber-50 text-amber-800 border-amber-300', icon: ShieldCheck },
    { label: 'Reception Bookings', value: fmt(recCount), badge: 'Pending', badgeCls: 'bg-amber-50 text-amber-800 border-amber-200', icon: Inbox },
    { label: 'Truck Dispatches', value: fmt(stats?.trucksInTransit ?? 0), badge: 'In Transit', badgeCls: 'bg-sky-50 text-sky-700 border-sky-200', icon: Truck },
    { label: 'Petty Cash Balance', value: fmt(stats?.pettyCashBalance ?? 0, 2), unit: 'ETB', badge: 'GEBI/WOCHI', badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Wallet },
    { label: 'Registered Clients', value: fmt(clientCount), badge: 'Accounts', badgeCls: 'bg-amber-50 text-amber-800 border-amber-200', icon: Users }
  ];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Operations &amp; Settlement Overview</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Nohada Trading PLC • Customs Clearing, Inland Freight &amp; Multi-Bank Settlement System</p>
        </div>
        <Link
          href="/erp/jobs/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs sm:text-sm font-bold shadow-sm transition shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Open New Job File</span>
        </Link>
      </div>

      {/* Live 4-Currency Daily Exchange Rates Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600">
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-800">LIVE DAILY EXCHANGE RATES</div>
              <div className="text-[11px] text-slate-500">ETB Base Currency Equivalent</div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRefreshFx}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold hover:bg-emerald-100 transition"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Updated Daily</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-slate-800"><span className="text-slate-400 mr-1">US</span>USD</div>
              <div className="text-[10px] text-slate-400 font-semibold">Dollar ($)</div>
            </div>
            <div className="text-sm sm:text-base font-extrabold text-sky-600 font-mono">{fmt(fx.USD, 3)}</div>
          </div>
          <div className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-slate-800"><span className="text-slate-400 mr-1">DJ</span>DJF</div>
              <div className="text-[10px] text-slate-400 font-semibold">Franc</div>
            </div>
            <div className="text-sm sm:text-base font-extrabold text-sky-600 font-mono">{fmt(fx.DJF, 3)}</div>
          </div>
          <div className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-slate-800"><span className="text-slate-400 mr-1">CN</span>CNY</div>
              <div className="text-[10px] text-slate-400 font-semibold">Yuan (¥)</div>
            </div>
            <div className="text-sm sm:text-base font-extrabold text-sky-600 font-mono">{fmt(fx.CNY, 3)}</div>
          </div>
          <div className="px-4 py-3 rounded-xl border border-emerald-200 bg-emerald-50/60 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-emerald-900"><span className="text-emerald-500 mr-1">ET</span>ETB</div>
              <div className="text-[10px] text-emerald-600 font-semibold">Base</div>
            </div>
            <div className="text-sm sm:text-base font-extrabold text-emerald-700 font-mono">1.000</div>
          </div>
        </div>
      </div>

      {/* 8 KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-[#c28b00]/60 transition flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">{c.label}</span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-[#c28b00] shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span className="text-xl sm:text-2xl font-extrabold text-slate-900 truncate">{c.value}</span>
                  {c.unit && <span className="text-[10px] font-bold text-slate-400">{c.unit}</span>}
                </div>
                <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold whitespace-nowrap ${c.badgeCls}`}>
                  {c.badge}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
