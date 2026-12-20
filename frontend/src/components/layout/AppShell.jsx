'use client';

import { useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

export default function AppShell({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  const handleToggleSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileOpen((v) => !v);
    } else {
      setDesktopCollapsed((v) => !v);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        desktopCollapsed={desktopCollapsed}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto bg-slate-50">
        <Topbar onToggleSidebar={handleToggleSidebar} />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>

        <footer className="no-print border-t border-slate-200 bg-white px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>© 2026 Nohada Trading PLC • Mercato Ras Sosa #304, Addis Ababa</span>
          <span>
            Powered by <strong className="text-[#0284c7]">Mycon Tech Solution</strong> • 2026 E.C.
          </span>
        </footer>
      </div>
    </div>
  );
}
