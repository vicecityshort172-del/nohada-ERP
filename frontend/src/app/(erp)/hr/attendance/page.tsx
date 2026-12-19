'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

interface AttendanceLog {
  id: string;
  date: string;
  employeeCode: string;
  employeeName: string;
  department?: string;
  checkIn?: string;
  checkOut?: string;
  status: string;
}

export default function AttendancePage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'scanner' | 'rollcall' | 'summary'>('scanner');
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [scanCode, setScanCode] = useState('');
  const [search, setSearch] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [manualStatus, setManualStatus] = useState('PRESENT');

  const load = () => {
    apiFetch<AttendanceLog[]>('/api/hr/attendance').then((d) => setLogs(Array.isArray(d) ? d : [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleScan = async () => {
    if (!scanCode.trim()) return;
    try {
      await apiFetch('/api/hr/attendance/scan', {
        method: 'POST',
        body: JSON.stringify({ code: scanCode.trim() })
      });
      showToast(`Attendance logged for ${scanCode.trim()}`, 'success');
      setScanCode('');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleManual = async () => {
    if (!manualCode.trim()) return;
    try {
      await apiFetch('/api/hr/attendance', {
        method: 'POST',
        body: JSON.stringify({ employeeCode: manualCode.trim(), status: manualStatus, date: new Date().toISOString().slice(0, 10) })
      });
      setManualOpen(false);
      setManualCode('');
      showToast('Manual attendance recorded!', 'success');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const filtered = logs.filter((l) => {
    const q = search.toLowerCase().trim();
    return !q || (l.employeeName || '').toLowerCase().includes(q) || (l.employeeCode || '').toLowerCase().includes(q) || (l.department || '').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Attendance Terminal</h1>
        <button
          type="button"
          onClick={() => setManualOpen(true)}
          className="px-3.5 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white text-xs font-bold cursor-pointer"
        >
          + Manual Entry
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
          <div className="flex items-center gap-1 text-xs">
            {([
              ['scanner', 'Barcode Scanner Terminal'],
              ['rollcall', 'Daily Roll-Call'],
              ['summary', 'Monthly Summary']
            ] as const).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`px-3 py-1.5 font-bold rounded-t-lg border cursor-pointer ${
                  tab === k ? 'border-slate-200 border-b-0 text-[#c68a00] bg-white' : 'border-transparent text-slate-500'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee / dept..."
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs w-52"
          />
        </div>

        {tab === 'scanner' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-xl border border-slate-200 overflow-hidden">
              <div className="bg-[#18181b] text-white p-3.5">
                <div className="font-bold text-xs">Barcode Scanner Terminal (Check-In / Check-Out)</div>
                <div className="text-[11px] text-amber-400 mt-1">Check-In: 08:00–09:00 AM · Check-Out: After 04:30 PM</div>
              </div>
              <div className="p-4 space-y-3 text-xs">
                <label className="block font-semibold text-slate-700">Scan Barcode / Enter Employee Code:</label>
                <div className="flex gap-2">
                  <input
                    value={scanCode}
                    onChange={(e) => setScanCode(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleScan()}
                    placeholder="EMP-001 or Full Name"
                    className="flex-1 border border-slate-300 rounded-lg px-3 py-2"
                  />
                  <button type="button" onClick={handleScan} className="bg-[#c68a00] hover:bg-[#a87400] text-white px-4 py-2 rounded-lg font-bold cursor-pointer">
                    Scan / Log
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 overflow-hidden text-xs">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-bold text-slate-800">
                Today Kiosk Scan Logs ({filtered.length})
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b text-[11px] text-slate-500">
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Employee</th>
                    <th className="py-2.5 px-3">Check-In</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 px-3 font-mono font-bold text-[#c68a00]">{l.employeeCode}</td>
                      <td className="py-2.5 px-3 font-semibold">{l.employeeName}</td>
                      <td className="py-2.5 px-3">{l.checkIn || '—'}</td>
                      <td className="py-2.5 px-3 font-bold">{l.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab !== 'scanner' && (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b text-[11px] text-slate-500">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Employee</th>
                  <th className="py-2.5 px-3">Check-In</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 px-3">{l.date}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#c68a00]">{l.employeeCode}</td>
                    <td className="py-2.5 px-3 font-semibold">{l.employeeName}</td>
                    <td className="py-2.5 px-3">{l.checkIn || '—'}</td>
                    <td className="py-2.5 px-3 font-bold">{l.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={manualOpen} title="Manual Attendance Entry" onClose={() => setManualOpen(false)} onSubmit={handleManual}>
        <div className="space-y-3">
          <div><label className="block font-bold mb-1">Employee Code *</label><input value={manualCode} onChange={(e) => setManualCode(e.target.value)} placeholder="EMP-001" className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div>
            <label className="block font-bold mb-1">Status</label>
            <select value={manualStatus} onChange={(e) => setManualStatus(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="PRESENT">Present</option>
              <option value="LATE">Late</option>
              <option value="ABSENT">Absent</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
