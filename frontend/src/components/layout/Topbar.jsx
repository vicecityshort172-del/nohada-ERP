'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Menu, MessageSquare, ChevronDown, Mail, KeyRound, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ChangePasswordModal from './ChangePasswordModal';

function getBreadcrumb(pathname) {
  if (!pathname || pathname === '/erp') return 'Dashboard';
  const parts = pathname.replace(/^\/erp\/?/, '').split('/').filter(Boolean);
  return parts.map((p) => p.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())).join(' / ');
}

export default function Topbar({ onToggleSidebar }) {
  const router = useRouter();
  const pathname = usePathname() || '/erp';
  const { user, unreadCount, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const displayName = user?.displayName || 'Imran (Director / Admin)';
  const role = (user?.role || 'ADMIN').toUpperCase();
  const initial = displayName.charAt(0).toUpperCase();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    router.push('/login');
  };

  return (
    <>
      <header className="no-print bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-1.5 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            title="Toggle Navigation Sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Link href="/erp" className="hover:text-slate-800 hidden sm:inline">Home</Link>
            <span className="hidden sm:inline">/</span>
            <span className="text-slate-900 font-bold truncate max-w-[200px] sm:max-w-none">{getBreadcrumb(pathname)}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/erp/chat"
            className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
            title="Open Internal Staff Messenger"
          >
            <MessageSquare className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white font-black text-[10px] inline-flex items-center justify-center shadow-xs">
                {unreadCount}
              </span>
            )}
          </Link>

          <div className="relative" ref={wrapRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2.5 px-2.5 py-1 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-slate-100 transition cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-[#0284c7] text-white font-bold text-xs flex items-center justify-center shrink-0">
                {initial}
              </div>
              <div className="hidden sm:flex flex-col text-left leading-tight">
                <span className="text-xs font-bold text-slate-800">{displayName}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{role}</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50 text-xs">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2.5 text-slate-700 font-semibold">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="truncate">{user?.username || 'admin'}@nohada.com</span>
                </div>
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); setPwOpen(true); }}
                  className="w-full px-4 py-3 text-left flex items-center gap-2.5 text-slate-700 hover:bg-slate-50 font-semibold transition"
                >
                  <KeyRound className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Change Password</span>
                </button>
                <div className="border-t border-slate-100" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full px-4 py-3 text-left flex items-center gap-2.5 text-rose-600 hover:bg-rose-50 font-bold transition"
                >
                  <LogOut className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <ChangePasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
    </>
  );
}
