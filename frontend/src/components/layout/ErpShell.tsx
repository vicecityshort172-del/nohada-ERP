'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FolderPlus,
  FolderKanban,
  Ship,
  PackageSearch,
  Calculator,
  Inbox,
  Users,
  FileText,
  Award,
  Layers,
  Network,
  CalendarCheck,
  Clock,
  UserX,
  CalendarDays,
  PieChart,
  Banknote,
  Wallet,
  ShieldCheck,
  Receipt,
  Truck,
  MessageSquare,
  BarChart3,
  UsersRound,
  Menu,
  ChevronDown,
  Mail,
  KeyRound,
  LogOut
} from 'lucide-react';
import { apiFetch, clearSession, getStoredUser, type StaffUser } from '@/lib/api';

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  section: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'nav-dashboard', label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, section: 'CORE' },
  { id: 'nav-rec-overview', label: 'Reception Overview', href: '/reception', icon: Inbox, section: 'RECEPTION' },
  { id: 'nav-jobs', label: 'Job Files Registry', href: '/jobs', icon: FolderKanban, section: 'OPERATIONS' },
  { id: 'nav-newjob', label: 'New Job File', href: '/jobs/new', icon: FolderPlus, section: 'OPERATIONS' },
  { id: 'nav-shipment', label: 'Shipment & Cargo', href: '/djibouti/shipment', icon: PackageSearch, section: 'OPERATIONS' },
  { id: 'nav-dj', label: 'Djibouti Cost Sheet (ONLY DJ)', href: '/djibouti/cost-sheet', icon: Ship, section: 'OPERATIONS' },
  { id: 'nav-tax', label: 'Customs Tax Estimator', href: '/djibouti/tax-estimator', icon: Calculator, section: 'OPERATIONS' },
  { id: 'nav-hr-overview', label: 'HR Overview', href: '/hr', icon: Users, section: 'HR' },
  { id: 'nav-hr-employees', label: 'Employees', href: '/hr/employees', icon: Users, section: 'HR' },
  { id: 'nav-hr-contracts', label: 'Contracts', href: '/hr/contracts', icon: FileText, section: 'HR' },
  { id: 'nav-hr-grades', label: 'Grade & Level', href: '/hr/grades', icon: Award, section: 'HR' },
  { id: 'nav-hr-allowances', label: 'Allowance Types', href: '/hr/allowances', icon: Layers, section: 'HR' },
  { id: 'nav-hr-departments', label: 'Departments', href: '/hr/departments', icon: Network, section: 'HR' },
  { id: 'nav-hr-attendance', label: 'Attendance', href: '/hr/attendance', icon: CalendarCheck, section: 'HR' },
  { id: 'nav-hr-overtime', label: 'Overtime (OT)', href: '/hr/overtime', icon: Clock, section: 'HR' },
  { id: 'nav-hr-absences', label: 'Absence Tracking', href: '/hr/absences', icon: UserX, section: 'HR' },
  { id: 'nav-hr-leave', label: 'Leave Management', href: '/hr/leave', icon: CalendarDays, section: 'HR' },
  { id: 'nav-finance-overview', label: 'Finance Overview', href: '/finance', icon: PieChart, section: 'FINANCE' },
  { id: 'nav-finance-desk', label: 'File Ref Finance Desk', href: '/finance/desk', icon: FolderKanban, section: 'FINANCE' },
  { id: 'nav-hr-payroll-batch', label: 'Payroll (Batch / Ind.)', href: '/finance/payroll', icon: Banknote, section: 'FINANCE' },
  { id: 'nav-pettycash', label: 'Petty Cash (GEBI/WOCHI)', href: '/finance/petty-cash', icon: Wallet, section: 'FINANCE' },
  { id: 'nav-cpo', label: 'CPO Guarantees', href: '/finance/cpo', icon: ShieldCheck, section: 'FINANCE' },
  { id: 'nav-clients', label: 'Client Accounts', href: '/finance/clients', icon: Users, section: 'FINANCE' },
  { id: 'nav-invoices', label: 'Client Invoices', href: '/finance/invoices', icon: Receipt, section: 'FINANCE' },
  { id: 'nav-transport', label: 'Fleet & Waybills', href: '/transport', icon: Truck, section: 'TRANSPORT' },
  { id: 'nav-chat', label: 'Internal Staff Chat', href: '/chat', icon: MessageSquare, section: 'ADMIN' },
  { id: 'nav-reports', label: 'Reports & Analytics', href: '/reports', icon: BarChart3, section: 'ADMIN' },
  { id: 'nav-roles', label: 'Staff Accounts & Roles', href: '/roles', icon: UsersRound, section: 'ADMIN' }
];

const ROLE_ALLOWED: Record<string, string[] | null> = {
  ADMIN: null,
  RECEPTION: ['nav-dashboard', 'nav-chat', 'nav-rec-overview'],
  OPERATIONS: ['nav-dashboard', 'nav-chat', 'nav-jobs', 'nav-newjob', 'nav-shipment', 'nav-dj', 'nav-tax'],
  HR: ['nav-dashboard', 'nav-chat', 'nav-hr-overview', 'nav-hr-employees', 'nav-hr-contracts', 'nav-hr-grades', 'nav-hr-allowances', 'nav-hr-departments', 'nav-hr-attendance', 'nav-hr-overtime', 'nav-hr-absences', 'nav-hr-leave', 'nav-hr-payroll-batch'],
  FINANCE: ['nav-dashboard', 'nav-chat', 'nav-finance-overview', 'nav-finance-desk', 'nav-hr-payroll-batch', 'nav-pettycash', 'nav-cpo', 'nav-clients', 'nav-invoices'],
  TRANSPORT: ['nav-dashboard', 'nav-chat', 'nav-transport'],
  DJIBOUTI: ['nav-dashboard', 'nav-chat', 'nav-dj', 'nav-shipment', 'nav-transport']
};

export function ErpShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<StaffUser | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const stored = getStoredUser();
    if (!stored) {
      router.replace('/login');
      return;
    }
    setUser(stored);

    const pollUnread = async () => {
      try {
        const res = await apiFetch<{ success: boolean; unreadCount: number }>(
          `/api/chat/unread?user=${encodeURIComponent(stored.username)}&role=${encodeURIComponent(stored.role || '')}`
        );
        if (res.success) setUnreadCount(Number(res.unreadCount || 0));
      } catch {
        // ignore transient network polling errors
      }
    };

    pollUnread();
    const timer = setInterval(pollUnread, 3000);
    return () => clearInterval(timer);
  }, [router]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-xs font-semibold text-slate-500">
        Loading Nohada ERP...
      </div>
    );
  }

  const roleCode = (user.role || 'ADMIN').toUpperCase();
  const allowed = ROLE_ALLOWED[roleCode] !== undefined ? ROLE_ALLOWED[roleCode] : null;
  const visibleItems = NAV_ITEMS.filter((item) => !allowed || allowed.includes(item.id));
  const sections = ['CORE', 'RECEPTION', 'OPERATIONS', 'HR', 'FINANCE', 'TRANSPORT', 'ADMIN'];

  const handleLogout = () => {
    clearSession();
    router.replace('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-800">
      {/* Sidebar */}
      {sidebarOpen && (
        <aside className="w-[260px] bg-[#141416] text-slate-300 flex flex-col shrink-0 border-r border-zinc-800">
          <div className="p-4 flex items-center gap-3 border-b border-zinc-800/80">
            <div className="w-9 h-9 rounded-lg bg-[#c68a00] text-white font-black text-sm flex items-center justify-center shrink-0">
              N
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">Nohada Logistics</div>
              <div className="text-[11px] text-zinc-400 truncate">Clearing &amp; Freight ERP</div>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
            {sections.map((sec) => {
              const items = visibleItems.filter((i) => i.section === sec);
              if (items.length === 0) return null;
              return (
                <div key={sec} className="space-y-1">
                  {sec !== 'CORE' && (
                    <div className="px-3 pt-1 pb-0.5 text-[10px] font-bold tracking-wider uppercase text-zinc-500">
                      {sec}
                    </div>
                  )}
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href + '/'));
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                          active
                            ? 'bg-[#c68a00]/20 text-amber-400 border-l-4 border-[#c68a00] font-bold'
                            : 'text-zinc-300 hover:bg-zinc-800/70 hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                        {item.id === 'nav-chat' && unreadCount > 0 && (
                          <span className="ml-auto min-w-[18px] h-[18px] px-1.5 rounded-full bg-red-600 text-white font-extrabold text-[10px] flex items-center justify-center">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </aside>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto bg-slate-50">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-30 shadow-2xs shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="p-1.5 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Link href="/dashboard" className="hover:text-slate-800">
                Home
              </Link>
              <span>/</span>
              <span className="text-slate-900 font-bold capitalize">
                {pathname.replace(/^\//, '').replace(/\//g, ' / ') || 'Dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/chat"
              className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
              title="Open Internal Staff Messenger"
            >
              <MessageSquare className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white font-black text-[10px] flex items-center justify-center shadow-xs">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2.5 px-2.5 py-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-[#c68a00] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {(user.displayName || user.username || 'A').charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:flex flex-col text-left leading-tight">
                  <span className="text-xs font-bold text-slate-800">{user.displayName}</span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">{roleCode}</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50 text-xs">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2.5 text-slate-700 font-semibold">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">{user.username}@nohada.com</span>
                  </div>
                  <Link
                    href="/roles"
                    onClick={() => setProfileOpen(false)}
                    className="w-full px-4 py-3 text-left flex items-center gap-2.5 text-slate-700 hover:bg-slate-50 font-semibold transition"
                  >
                    <KeyRound className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>Change Password</span>
                  </Link>
                  <div className="border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-4 py-3 text-left flex items-center gap-2.5 text-rose-600 hover:bg-rose-50 font-bold transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">{children}</main>

        <footer className="mt-auto px-4 sm:px-6 py-4 max-w-7xl w-full mx-auto border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2 shrink-0">
          <div>© 2026 Nohada Trading PLC • Mercato Ras Sosa #304, Addis Ababa</div>
          <div className="font-medium text-slate-600">
            Powered by <strong className="text-[#c68a00] font-bold">Mycon Tech Solution</strong> • 2026 E.C.
          </div>
        </footer>
      </div>
    </div>
  );
}
