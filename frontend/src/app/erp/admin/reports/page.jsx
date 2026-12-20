'use client';

import { useEffect, useState } from 'react';
import { BarChart3, Download, Upload, RefreshCw } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function AdminReportsPage() {
  const { showToast } = useToast();
  const [report, setReport] = useState(null);
  const [targetType, setTargetType] = useState('JOBS');
  const [rawJson, setRawJson] = useState('');
  const [importing, setImporting] = useState(false);

  const loadReport = async () => {
    try {
      const res = await api.get('/api/admin/reports');
      setReport(res);
    } catch {}
  };

  useEffect(() => { loadReport(); }, []);

  const exportCsv = async () => {
    try {
      const jobs = await api.get('/api/jobs');
      const header = ['FileRef', 'Consignee', 'Port', 'BL', 'Container', 'Status', 'Deposits', 'Expenses', 'NetBalance'];
      const rows = (Array.isArray(jobs) ? jobs : []).map((j) => [
        j.fileRefNumber,
        `"${String(j.consignee?.name || '').replace(/"/g, '""')}"`,
        j.operationPort || '',
        j.blNumber || '',
        j.containerNumber || '',
        j.status || '',
        j.totalDeposits || 0,
        j.totalExpenses || 0,
        j.netBalance || 0
      ]);
      const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nohada-jobs-report-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('CSV report exported', 'success');
    } catch (err) {
      showToast(err.message || 'Export failed', 'error');
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    setImporting(true);
    try {
      const rows = JSON.parse(rawJson);
      if (!Array.isArray(rows)) throw new Error('Input must be a JSON array of row objects.');
      const res = await api.post('/api/admin/import', { targetType, rows });
      showToast(`Imported ${res.importedCount} row(s), skipped ${res.skippedCount}`, 'success');
      setRawJson('');
      loadReport();
    } catch (err) {
      showToast(err.message || 'Import failed', 'error');
    } finally {
      setImporting(false);
    }
  };

  const cards = [
    ['Total Jobs', report?.totalJobs ?? 0, ''],
    ['Service Revenue', fmt(report?.totalServiceRevenue), 'ETB'],
    ['Client Deposits', fmt(report?.totalClientDeposits), 'ETB'],
    ['Job Expenses', fmt(report?.totalJobExpenses), 'ETB'],
    ['Client Outstanding', fmt(report?.totalClientOutstanding), 'ETB'],
    ['Held CPO', fmt(report?.totalCpoHeld), 'ETB'],
    ['Petty Cash Balance', fmt(report?.pettyBalance), 'ETB'],
    ['Est. Net Profit', fmt(report?.estimatedNetProfit), 'ETB']
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-[#c28b00]" />
            <span>Reports, Export &amp; Import</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Executive financial snapshot, CSV export &amp; bulk data importer.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={loadReport} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50">
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white text-xs font-bold">
            <Download className="w-4 h-4" />
            <span>Export Jobs CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(([label, val, unit]) => (
          <div key={label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="text-xs font-semibold text-slate-500">{label}</div>
            <div className="text-xl font-extrabold font-mono text-slate-900 mt-2">
              {val} {unit && <span className="text-[10px] text-slate-400">{unit}</span>}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleImport} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs">
        <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
          <Upload className="w-4 h-4 text-[#c28b00]" />
          <span>Bulk Data Importer (JSON Array)</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <select value={targetType} onChange={(e) => setTargetType(e.target.value)} className="h-10 px-3 rounded-lg border border-slate-300 font-bold sm:w-48">
            <option value="JOBS">Job Files (JOBS)</option>
            <option value="PETTY_CASH">Petty Cash (PETTY_CASH)</option>
            <option value="TRANSPORT">Transport (TRANSPORT)</option>
          </select>
        </div>
        <textarea
          rows={5}
          required
          value={rawJson}
          onChange={(e) => setRawJson(e.target.value)}
          placeholder='[{"fileRefNumber":"ABM00999/26","Consignee (Client) Name":"Sample Client","PORT":"MOJ"}]'
          className="w-full p-3 rounded-xl border border-slate-300 font-mono text-[11px] outline-none focus:border-[#c28b00]"
        />
        <div className="flex justify-end">
          <button type="submit" disabled={importing} className="px-5 h-10 rounded-xl bg-[#1e3a5f] hover:bg-[#0F2C59] text-white font-bold">
            {importing ? 'Importing...' : 'Run Bulk Import'}
          </button>
        </div>
      </form>
    </div>
  );
}
