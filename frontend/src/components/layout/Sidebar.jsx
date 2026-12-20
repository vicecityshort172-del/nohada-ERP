'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutGrid, Inbox, LayoutDashboard, PlusCircle, FileText, ClipboardList, FilePlus2, History,
  Ship, PackageSearch, FileSpreadsheet, Calculator, SlidersHorizontal, UserCog, Users, Award,
  Layers, Network, CalendarCheck, Clock, UserX, CalendarDays, PieChart, FolderKanban, Banknote,
  Wallet, ShieldCheck, Receipt, Truck, MessageSquare, BarChart3, UsersRound, X
} from 'lucide-react';
import { SIDEBAR_SECTIONS } from '../../lib/navigation';
import { useAuth } from '../../context/AuthContext';

const ICONS = {
  LayoutGrid, Inbox, LayoutDashboard, PlusCircle, FileText, ClipboardList, FilePlus2, History,
  Ship, PackageSearch, FileSpreadsheet, Calculator, SlidersHorizontal, UserCog, Users, Award,
  Layers, Network, CalendarCheck, Clock, UserX, CalendarDays, PieChart, FolderKanban, Banknote,
  Wallet, ShieldCheck, Receipt, Truck, MessageSquare, BarChart3, UsersRound
};

function NavItem({ item, pathname, unreadCount, onNavigate }) {
  const Icon = ICONS[item.icon] || LayoutGrid;
  const active = item.href === '/erp' ? pathname === '/erp' : pathname === item.href || pathname.startsWith(item.href + '/');

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`erp-sidebar-nav-item ${active ? 'active' : ''}`}
    >
      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.7} />
      <span className="truncate">{item.label}</span>
      {item.showUnread && unreadCount > 0 && (
        <span className="ml-auto min-w-[18px] h-[18px] px-1.5 rounded-full bg-red-600 text-white font-extrabold text-[10px] inline-flex items-center justify-center">
          {unreadCount}
        </span>
      )}
    </Link>
  );
}

export default function Sidebar({ mobileOpen, onCloseMobile, desktopCollapsed }) {
  const pathname = usePathname() || '/erp';
  const { unreadCount } = useAuth();

  return (
    <>
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`erp-sidebar no-print fixed lg:sticky top-0 left-0 z-50 flex flex-col justify-between ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${desktopCollapsed ? 'lg:w-0 lg:min-w-0 lg:border-none lg:overflow-hidden' : ''}`}
      >
        <div>
          {/* Brand */}
          <div className="px-4 py-4 border-b border-[#27272a] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-[36px] h-[34px] min-w-[36px] rounded-[6px] bg-white p-1 flex items-center justify-center shadow-xs shrink-0">
                <img src="/assets/logo.png" alt="Nohada Logistics" className="w-full h-full object-contain" />
              </div>
              <div className="flex flex-col leading-tight min-w-0">
                <span className="text-white font-semibold text-[0.88rem] tracking-tight truncate">Nohada Logistics</span>
                <span className="text-[#71717a] font-medium text-[0.7rem] truncate">Clearing &amp; Freight ERP</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden text-[#a1a1aa] hover:text-white p-1 rounded-md"
              title="Close Menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Menu */}
          <nav className="py-2 px-1.5 space-y-0.5 pb-8">
            {SIDEBAR_SECTIONS.map((sec) => (
              <div key={sec.id}>
                {sec.heading && <div className="erp-sidebar-subhead">{sec.heading}</div>}

                {sec.group && (
                  <>
                    <div className="erp-sidebar-group-header">
                      {(() => {
                        const GIcon = ICONS[sec.group.icon] || Inbox;
                        return <GIcon className="w-4 h-4 text-[#a1a1aa] shrink-0" strokeWidth={1.65} />;
                      })()}
                      <span>{sec.group.label}</span>
                    </div>
                    <div className="erp-sidebar-tree">
                      {sec.tree.map((item) => (
                        <NavItem key={item.id} item={item} pathname={pathname} unreadCount={unreadCount} onNavigate={onCloseMobile} />
                      ))}
                    </div>
                  </>
                )}

                {sec.groups && sec.groups.map((grp) => {
                  const GIcon = ICONS[grp.icon] || ClipboardList;
                  return (
                    <div key={grp.label}>
                      <div className="erp-sidebar-group-header">
                        <GIcon className="w-4 h-4 text-[#a1a1aa] shrink-0" strokeWidth={1.65} />
                        <span>{grp.label}</span>
                      </div>
                      <div className="erp-sidebar-tree">
                        {grp.tree.map((item) => (
                          <NavItem key={item.id} item={item} pathname={pathname} unreadCount={unreadCount} onNavigate={onCloseMobile} />
                        ))}
                      </div>
                    </div>
                  );
                })}

                {!sec.group && sec.tree && (
                  <div className="erp-sidebar-tree">
                    {sec.tree.map((item) => (
                      <NavItem key={item.id} item={item} pathname={pathname} unreadCount={unreadCount} onNavigate={onCloseMobile} />
                    ))}
                  </div>
                )}

                {sec.items && sec.items.map((item) => (
                  <NavItem key={item.id} item={item} pathname={pathname} unreadCount={unreadCount} onNavigate={onCloseMobile} />
                ))}
              </div>
            ))}
          </nav>
        </div>
      </aside>
    </>
  );
}
