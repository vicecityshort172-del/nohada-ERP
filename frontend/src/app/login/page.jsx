'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Lock, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast } = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      showToast('Signed in successfully', 'success');
      router.push('/erp');
    } catch (err) {
      showToast(err.message || 'Invalid username or password', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#18181b] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-[#0F2C59] px-7 py-7 text-center border-b-4 border-[#c28b00]">
          <div className="w-14 h-14 rounded-xl bg-white p-2 mx-auto shadow-md flex items-center justify-center mb-3">
            <img src="/assets/logo.png" alt="Nohada Logistics" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-xl font-extrabold text-white tracking-tight">Nohada Logistics ERP</h1>
          <p className="text-xs text-slate-300 font-medium mt-1">Customs Clearing, Freight, HR &amp; Finance Portal</p>
        </div>

        <form onSubmit={handleSubmit} className="p-7 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Username</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin, operations, finance, hr..."
                className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-300 focus:border-[#c28b00] outline-none text-sm font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-300 focus:border-[#c28b00] outline-none text-sm font-semibold"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{submitting ? 'Signing in...' : 'Sign In to ERP'}</span>
          </button>

          <p className="text-[11px] text-center text-slate-400 pt-2">
            © 2026 Nohada Trading PLC • Internal Staff Access Only
          </p>
        </form>
      </div>
    </div>
  );
}
