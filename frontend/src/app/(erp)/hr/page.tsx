'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Users, CalendarCheck, Clock, Banknote } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { KpiCard } from '@/components/ui/KpiCard';

interface HrOverview {
  totalEmployees?: number;
  activeEmployees?: number;
  todayPresent?: number;
  pendingLeaves?: number;
}

export default function HrOverviewPage() {
  const [data, setData] = useState<HrOverview>({});

  useEffect(() => {
    apiFetch<HrOverview>('/api/hr/overview').then(setData).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">HR &amp; Workforce Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">Employee records, attendance barcode terminal, leave &amp; Ethiopian tax/pension</p>
        </div>
        <Link href="/hr/employees" className="px-4 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white text-xs font-bold">
          Manage Employees
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Employees" value={data.totalEmployees ?? 0} icon={Users} badgeText="Staff" badgeTone="slate" />
        <KpiCard label="Active Staff" value={data.activeEmployees ?? 0} icon={Users} badgeText="Active" badgeTone="emerald" />
        <KpiCard label="Present Today" value={data.todayPresent ?? 0} icon={CalendarCheck} badgeText="Kiosk" badgeTone="sky" />
        <KpiCard label="Pending Leave Requests" value={data.pendingLeaves ?? 0} icon={Clock} badgeText="Review" badgeTone="amber" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {[
          { label: 'Employees', href: '/hr/employees' },
          { label: 'Contracts', href: '/hr/contracts' },
          { label: 'Grade & Level', href: '/hr/grades' },
          { label: 'Departments', href: '/hr/departments' }
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="bg-white border border-slate-200 hover:border-[#c68a00] rounded-xl p-4 font-bold text-slate-800 flex items-center justify-between transition"
          >
            <span>{item.label}</span>
            <Banknote className="w-4 h-4 text-[#c68a00]" />
          </Link>
        ))}
      </div>
    </div>
  );
}
