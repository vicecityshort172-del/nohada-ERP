'use client';

import { createContext, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((curr) => (curr && curr.message === message ? null : curr));
    }, 3500);
  };

  const Icon =
    toast?.type === 'success' ? CheckCircle2 :
    toast?.type === 'error' ? AlertCircle :
    toast?.type === 'warning' ? AlertTriangle : Info;

  const color =
    toast?.type === 'success' ? 'text-emerald-400' :
    toast?.type === 'error' ? 'text-rose-400' :
    toast?.type === 'warning' ? 'text-amber-400' : 'text-sky-400';

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[100] max-w-sm no-print">
          <div className="flex items-center gap-3 px-4 py-3 bg-[#18181b] text-white rounded-xl shadow-2xl border border-zinc-700 text-xs font-semibold">
            <Icon className={`w-4 h-4 ${color} shrink-0`} />
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
