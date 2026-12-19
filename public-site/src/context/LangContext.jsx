'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info } from 'lucide-react';

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [locale, setLocaleState] = useState('en');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('nohada_site_lang');
      if (saved === 'am' || saved === 'en') {
        setLocaleState(saved);
        document.documentElement.lang = saved;
      }
    } catch {}
  }, []);

  const toggleLocale = () => {
    setLocaleState((prev) => {
      const next = prev === 'am' ? 'en' : 'am';
      try {
        localStorage.setItem('nohada_site_lang', next);
        document.documentElement.lang = next;
      } catch {}
      return next;
    });
  };

  const t = (am, en) => (locale === 'am' ? am : en);

  const showToast = (message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((curr) => (curr && curr.message === message ? null : curr));
    }, 3500);
  };

  const ToastIcon =
    toast?.type === 'success' ? CheckCircle2 :
    toast?.type === 'error' ? AlertCircle :
    toast?.type === 'warning' ? AlertTriangle : Info;

  const iconColor =
    toast?.type === 'success' ? 'text-emerald-400' :
    toast?.type === 'error' ? 'text-red-400' :
    toast?.type === 'warning' ? 'text-amber-400' : 'text-sky-400';

  return (
    <LangContext.Provider value={{ locale, toggleLocale, t, showToast }}>
      {children}
      {toast && (
        <div className="fixed bottom-6 right-4 sm:right-8 z-50 max-w-sm nh-toast-animate">
          <div className="flex items-center gap-3 px-4 py-3 bg-[#0F2C59] text-white rounded-xl shadow-2xl border border-[#E5A93C]/50">
            <ToastIcon className={`w-5 h-5 ${iconColor} shrink-0`} />
            <p className="text-sm font-semibold">{toast.message}</p>
          </div>
        </div>
      )}
    </LangContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) {
    throw new Error('useLang must be used inside LangProvider');
  }
  return ctx;
}
