'use client';

import { useEffect, useState, useCallback } from 'react';
import { QrCode, Plus, Trash2 } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function AttendancePage() {
  const { showToast } = useToast();
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [scanCode, setScanCode] = useState('');
  const [manual, setManual] = useState({
    employeeName: '',
    date: new Date().toISOString().split('T')[0],
    status: 'PRESENT_OFFICE',
    checkIn: '08:30',
    checkOut: '17:30',
    location: 'Addis Office'
  });

  const loadData = useCallback(async () => {
    try {
      const res = await api.get('/api/hr/data');
      setRecords(Array.isArray(res?.attendance) ? res.attendance : []);
      setEmployees(Array.isArray(res?.employees) ? res.employees : []);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!scanCode.trim()) return;
    try {
      const res = await api.post('/api/hr/attendance/scan', { code: scanCode.trim() });
      showToast(`${res.employee?.fullName || 'Employee'}: ${res.action} at ${res.time}`, 'success');
      setScanCode('');
      loadData();
    } catch (err) {
      showToast(err.message || 'Scan failed', 'error');
    }
  };

  const handleManual = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/hr/attendance', manual);
      showToast('Attendance recorded', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Save failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.del(`/api/hr/attendance/${encodeURIComponent(id)}`);
      loadData();
    } catch {}
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Attendance &amp; Barcode Scanner</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Daily check-in/check-out terminal and manual attendance logs.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleScan} className="bg-[#0F2C59] text-white rounded-2xl p-5 border-b-4 border-[#c28b00] space-y-3 text-xs">
          <div className="flex items-center gap-2 font-extrabold text-sm">
            <QrCode className="w-5 h-5 text-[#e5a93c]" />
            <span>Barcode Scanner Terminal</span>
          </div>
          <p className="text-slate-300 text-[11px]">Scan or enter Employee Code (e.g. EMP-001) to check in or check out automatically.</p>
          <div className="flex gap-2">
            <input
              value={scanCode}
              onChange={(e) => setScanCode(e.target.value)}
              placeholder="EMP-001 or Full Name"
              className="flex-1 h-10 px-3 rounded-lg bg-white text-slate-900 font-mono font-bold outline-none"
            />
            <button type="submit" className="h-10 px-5 rounded-lg bg-[#c28b00] hover:bg-[#a67600] text-white font-bold">Scan</button>
          </div>
        </form>

        <form onSubmit={handleManual} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3 text-xs">
          <div className="font-extrabold text-sm text-slate-900">Manual Attendance Entry</div>
          <div className="grid grid-cols-2 gap-2.5">
            <input list="att-emp-list" required value={manual.employeeName} onChange={(e) => setManual({ ...manual, employeeName: e.target.value })} placeholder="Employee Name" className="col-span-2 h-9 px-3 rounded-lg border border-slate-300 outline-none" />
            <datalist id="att-emp-list">{employees.map((e) => <option key={e.id} value={e.fullName} />)}</datalist>
            <input type="date" value={manual.date} onChange={(e) => setManual({ ...manual, date: e.target.value })} className="h-9 px-2.5 rounded-lg border border-slate-300" />
            <select value={manual.status} onChange={(e) => setManual({ ...manual, status: e.target.value })} className="h-9 px-2.5 rounded-lg border border-slate-300 font-bold">
              <option value="PRESENT_OFFICE">Present (Office)</option>
              <option value="FIELD_PORT">Field / Port</option>
              <option value="LATE">Late</option>
              <option value="ABSENT">Absent</option>
              <option value="ON_LEAVE">On Leave</option>
            </select>
            <input type="time" value={manual.checkIn} onChange={(e) => setManual({ ...manual, checkIn: e.target.value })} className="h-9 px-2.5 rounded-lg border border-slate-300" />
            <button type="submit" className="h-9 rounded-lg bg-[#c28b00] text-white font-bold inline-flex items-center justify-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              <span>Record</span>
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Check In / Out</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-slate-600">{r.date}</td>
                  <td className="px-4 py-3 font-bold text-slate-800">{r.employeeName}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">{r.status}</span></td>
                  <td className="px-4 py-3 font-mono text-slate-600">{r.checkIn || '—'} / {r.checkOut || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{r.portLocation || r.location || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => handleDelete(r.id)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
              {records.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">No attendance logs yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
