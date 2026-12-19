import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  badgeText?: string;
  badgeTone?: 'emerald' | 'sky' | 'amber' | 'rose' | 'slate';
}

const badgeStyles: Record<NonNullable<KpiCardProps['badgeTone']>, string> = {
  emerald: 'border-emerald-300 bg-emerald-50 text-emerald-700',
  sky: 'border-sky-300 bg-sky-50 text-sky-700',
  amber: 'border-amber-300 bg-amber-50 text-amber-700',
  rose: 'border-rose-300 bg-rose-50 text-rose-700',
  slate: 'border-slate-300 bg-slate-50 text-slate-700'
};

export function KpiCard({ label, value, icon: Icon, badgeText, badgeTone = 'emerald' }: KpiCardProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <div className="w-8 h-8 rounded-lg bg-[#fef9ec] border border-amber-200/70 text-[#c68a00] flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">{value}</div>
        {badgeText && (
          <span className={`px-2 py-0.5 rounded border font-bold text-[10px] shrink-0 ${badgeStyles[badgeTone]}`}>
            {badgeText}
          </span>
        )}
      </div>
    </div>
  );
}
