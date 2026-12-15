// =============================================================================
// DEHAB EV CARE — FULL HR & FINANCE MODULE EXTENSION FOR NOHADA ERP
// Includes: 3-Tab Employee Profile & Filters, Bonuses, Commissions, Loans,
// Promotions, Disciplinary & Docs, Resignations, Severance, Manpower,
// Recruitment (Hire -> Employee), and Printable Payroll Sheet & Payslips.
// =============================================================================

function renderDehabExtendedHrPages() {
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // 14. Bonuses
  const bonHead = document.getElementById('hrBonusHead');
  const bonBody = document.getElementById('hrBonusBody');
  if (bonHead && bonBody) {
    bonHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
      <th class="py-3 px-4">Employee</th><th class="py-3 px-4">Type</th><th class="py-3 px-4">Month</th><th class="py-3 px-4 text-right">Amount (ETB)</th><th class="py-3 px-4">Reason</th><th class="py-3 px-4 text-center">Status</th><th class="py-3 px-4 text-right">Action</th>
    </tr>`;
    const list = cachedHrData.bonuses || [];
    bonBody.innerHTML = list.length === 0
      ? `<tr><td colspan="7" class="py-8 text-center text-slate-400">No bonuses recorded yet.</td></tr>`
      : list.map(b => `<tr class="hover:bg-slate-50">
        <td class="py-3 px-4 font-bold text-slate-900">${b.employeeName}</td>
        <td class="py-3 px-4">${b.bonusType}</td>
        <td class="py-3 px-4">${b.payrollMonth}</td>
        <td class="py-3 px-4 text-right font-bold text-emerald-700 tabular-nums">${fmt(b.amount)} ETB</td>
        <td class="py-3 px-4 text-slate-600">${b.reason || '—'}</td>
        <td class="py-3 px-4 text-center"><span class="badge-pill ${b.status === 'APPROVED' ? 'badge-paid' : 'badge-held'}">${b.status}</span></td>
        <td class="py-3 px-4 text-right space-x-2">
          ${b.status === 'PENDING' ? `<button onclick="updateDehabHrStatus('bonuses','${b.id}','APPROVED')" class="text-emerald-600 hover:underline font-bold cursor-pointer">Approve</button>` : ''}
          <button onclick="deleteHrItem('bonuses','${b.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
        </td>
      </tr>`).join('');
  }

  // 15. Collection & Container Commissions
  const comHead = document.getElementById('hrCommHead');
  const comBody = document.getElementById('hrCommBody');
  if (comHead && comBody) {
    comHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
      <th class="py-3 px-4">Date</th><th class="py-3 px-4">Employee</th><th class="py-3 px-4">Reference</th><th class="py-3 px-4 text-right">Collected</th><th class="py-3 px-4 text-center">Rate</th><th class="py-3 px-4 text-right">Commission</th><th class="py-3 px-4 text-center">Status</th><th class="py-3 px-4 text-right">Action</th>
    </tr>`;
    const list = cachedHrData.commissions || [];
    comBody.innerHTML = list.length === 0
      ? `<tr><td colspan="8" class="py-8 text-center text-slate-400">No collection commissions recorded yet.</td></tr>`
      : list.map(c => `<tr class="hover:bg-slate-50">
        <td class="py-3 px-4 text-slate-600">${c.date}</td>
        <td class="py-3 px-4 font-bold text-slate-900">${c.employeeName}</td>
        <td class="py-3 px-4">${c.reference || '—'}</td>
        <td class="py-3 px-4 text-right tabular-nums">${fmt(c.collectedAmount)} ETB</td>
        <td class="py-3 px-4 text-center">${c.commissionRate}%</td>
        <td class="py-3 px-4 text-right font-bold text-emerald-700 tabular-nums">${fmt(c.commissionAmount)} ETB</td>
        <td class="py-3 px-4 text-center"><span class="badge-pill ${c.status === 'APPROVED' ? 'badge-paid' : 'badge-held'}">${c.status}</span></td>
        <td class="py-3 px-4 text-right space-x-2">
          ${c.status === 'PENDING' ? `<button onclick="updateDehabHrStatus('commissions','${c.id}','APPROVED')" class="text-emerald-600 hover:underline font-bold cursor-pointer">Approve</button>` : ''}
          <button onclick="deleteHrItem('commissions','${c.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
        </td>
      </tr>`).join('');
  }

  // 16. Staff Loans
  const lnHead = document.getElementById('hrLoanHead');
  const lnBody = document.getElementById('hrLoanBody');
  if (lnHead && lnBody) {
    lnHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
      <th class="py-3 px-4">Loan #</th><th class="py-3 px-4">Employee</th><th class="py-3 px-4 text-right">Principal</th><th class="py-3 px-4 text-right">Monthly Ded.</th><th class="py-3 px-4 text-right">Remaining</th><th class="py-3 px-4 text-center">Status</th><th class="py-3 px-4 text-right">Action</th>
    </tr>`;
    const list = cachedHrData.loans || [];
    lnBody.innerHTML = list.length === 0
      ? `<tr><td colspan="7" class="py-8 text-center text-slate-400">No staff loans recorded yet.</td></tr>`
      : list.map(l => `<tr class="hover:bg-slate-50">
        <td class="py-3 px-4 font-bold text-indigo-700">${l.loanNumber}</td>
        <td class="py-3 px-4 font-bold text-slate-900">${l.employeeName}</td>
        <td class="py-3 px-4 text-right tabular-nums">${fmt(l.principalAmount)} ETB</td>
        <td class="py-3 px-4 text-right tabular-nums">${fmt(l.monthlyDeduction)} ETB</td>
        <td class="py-3 px-4 text-right font-bold text-rose-700 tabular-nums">${fmt(l.remainingBalance)} ETB</td>
        <td class="py-3 px-4 text-center"><span class="badge-pill ${l.status === 'PAID' || l.status === 'ACTIVE' ? 'badge-paid' : 'badge-held'}">${l.status}</span></td>
        <td class="py-3 px-4 text-right space-x-2">
          ${l.status === 'PENDING' ? `<button onclick="updateDehabHrStatus('loans','${l.id}','ACTIVE')" class="text-emerald-600 hover:underline font-bold cursor-pointer">Approve</button>` : ''}
          ${l.status === 'ACTIVE' ? `<button onclick="recordDehabLoanPayment('${l.id}','${l.loanNumber}',${l.remainingBalance},${l.monthlyDeduction})" class="text-sky-600 hover:underline font-bold cursor-pointer">Pay</button>` : ''}
          <button onclick="deleteHrItem('loans','${l.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
        </td>
      </tr>`).join('');
  }

  // 17. Promotions & Demotions
  const proHead = document.getElementById('hrPromoHead');
  const proBody = document.getElementById('hrPromoBody');
  if (proHead && proBody) {
    proHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
      <th class="py-3 px-4">Date</th><th class="py-3 px-4">Employee</th><th class="py-3 px-4">Change Type</th><th class="py-3 px-4">Title Change</th><th class="py-3 px-4 text-right">Salary Change</th><th class="py-3 px-4 text-right">Action</th>
    </tr>`;
    const list = cachedHrData.promotions || [];
    proBody.innerHTML = list.length === 0
      ? `<tr><td colspan="6" class="py-8 text-center text-slate-400">No promotion or demotion records yet.</td></tr>`
      : list.map(p => `<tr class="hover:bg-slate-50">
        <td class="py-3 px-4 text-slate-600">${p.effectiveDate}</td>
        <td class="py-3 px-4 font-bold text-slate-900">${p.employeeName}</td>
        <td class="py-3 px-4"><span class="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px]">${p.changeType}</span></td>
        <td class="py-3 px-4">${p.oldTitle || '—'} ➔ <strong>${p.newTitle || '—'}</strong></td>
        <td class="py-3 px-4 text-right tabular-nums">${fmt(p.oldSalary)} ➔ <strong class="text-emerald-700">${fmt(p.newSalary)} ETB</strong></td>
        <td class="py-3 px-4 text-right"><button onclick="deleteHrItem('promotions','${p.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button></td>
      </tr>`).join('');
  }

  // 18. Disciplinary & Employee Docs
  const discHead = document.getElementById('hrDiscHead');
  const discBody = document.getElementById('hrDiscBody');
  if (discHead && discBody) {
    discHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
      <th class="py-3 px-4">Date</th><th class="py-3 px-4">Employee</th><th class="py-3 px-4">Type / Severity</th><th class="py-3 px-4">Title</th><th class="py-3 px-4">Action / Expiry</th><th class="py-3 px-4 text-right">Action</th>
    </tr>`;
    const list = cachedHrData.disciplinary || [];
    discBody.innerHTML = list.length === 0
      ? `<tr><td colspan="6" class="py-8 text-center text-slate-400">No disciplinary or document records yet.</td></tr>`
      : list.map(d => `<tr class="hover:bg-slate-50">
        <td class="py-3 px-4 text-slate-600">${d.incidentDate}</td>
        <td class="py-3 px-4 font-bold text-slate-900">${d.employeeName}</td>
        <td class="py-3 px-4"><span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">${d.recordType}</span> ${d.severity ? `· ${d.severity}` : ''}</td>
        <td class="py-3 px-4 font-semibold">${d.title}</td>
        <td class="py-3 px-4 text-slate-600">${d.actionTaken || d.expiryDate || '—'}</td>
        <td class="py-3 px-4 text-right"><button onclick="deleteHrItem('disciplinary','${d.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button></td>
      </tr>`).join('');
  }

  // 19. Resignations
  const resHead = document.getElementById('hrResHead');
  const resBody = document.getElementById('hrResBody');
  if (resHead && resBody) {
    resHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
      <th class="py-3 px-4">Employee</th><th class="py-3 px-4">Submitted</th><th class="py-3 px-4">Last Day (Notice)</th><th class="py-3 px-4">Reason</th><th class="py-3 px-4 text-center">Status</th><th class="py-3 px-4 text-right">Action</th>
    </tr>`;
    const list = cachedHrData.resignations || [];
    resBody.innerHTML = list.length === 0
      ? `<tr><td colspan="6" class="py-8 text-center text-slate-400">No resignation records yet.</td></tr>`
      : list.map(r => `<tr class="hover:bg-slate-50">
        <td class="py-3 px-4 font-bold text-slate-900">${r.employeeName}</td>
        <td class="py-3 px-4">${r.submittedDate}</td>
        <td class="py-3 px-4">${r.lastWorkingDay || '—'} (${r.noticeDays}d)</td>
        <td class="py-3 px-4 text-slate-600">${r.reason || '—'}</td>
        <td class="py-3 px-4 text-center"><span class="badge-pill ${r.status === 'COMPLETED' ? 'badge-paid' : 'badge-held'}">${r.status}</span></td>
        <td class="py-3 px-4 text-right space-x-2">
          ${r.status === 'PENDING' ? `<button onclick="updateDehabHrStatus('resignations','${r.id}','ACCEPTED')" class="text-emerald-600 hover:underline font-bold cursor-pointer">Accept</button>` : ''}
          ${r.status === 'ACCEPTED' ? `<button onclick="updateDehabHrStatus('resignations','${r.id}','COMPLETED')" class="text-sky-600 hover:underline font-bold cursor-pointer">Complete Exit</button>` : ''}
          <button onclick="deleteHrItem('resignations','${r.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
        </td>
      </tr>`).join('');
  }

  // 20. Severance
  const sevHead = document.getElementById('hrSevHead');
  const sevBody = document.getElementById('hrSevBody');
  if (sevHead && sevBody) {
    sevHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
      <th class="py-3 px-4">Exit Date</th><th class="py-3 px-4">Employee</th><th class="py-3 px-4 text-right">Severance (ETB)</th><th class="py-3 px-4">Notes</th><th class="py-3 px-4 text-center">Status</th><th class="py-3 px-4 text-right">Action</th>
    </tr>`;
    const list = cachedHrData.severance || [];
    sevBody.innerHTML = list.length === 0
      ? `<tr><td colspan="6" class="py-8 text-center text-slate-400">No severance payments recorded yet.</td></tr>`
      : list.map(s => `<tr class="hover:bg-slate-50">
        <td class="py-3 px-4">${s.exitDate}</td>
        <td class="py-3 px-4 font-bold text-slate-900">${s.employeeName}</td>
        <td class="py-3 px-4 text-right font-bold text-emerald-700 tabular-nums">${fmt(s.amount)} ETB</td>
        <td class="py-3 px-4 text-slate-600">${s.notes || '—'}</td>
        <td class="py-3 px-4 text-center"><span class="badge-pill ${s.status === 'PAID' ? 'badge-paid' : 'badge-held'}">${s.status}</span></td>
        <td class="py-3 px-4 text-right space-x-2">
          ${s.status === 'PENDING' ? `<button onclick="updateDehabHrStatus('severance','${s.id}','PAID')" class="text-emerald-600 hover:underline font-bold cursor-pointer">Mark Paid</button>` : ''}
          <button onclick="deleteHrItem('severance','${s.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
        </td>
      </tr>`).join('');
  }

  // 21. Manpower Requisitions
  const mprHead = document.getElementById('hrManHead');
  const mprBody = document.getElementById('hrManBody');
  if (mprHead && mprBody) {
    mprHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
      <th class="py-3 px-4">Department</th><th class="py-3 px-4">Job Title</th><th class="py-3 px-4 text-center">Count</th><th class="py-3 px-4">Priority</th><th class="py-3 px-4 text-center">Status</th><th class="py-3 px-4 text-right">Action</th>
    </tr>`;
    const list = cachedHrData.manpower || [];
    mprBody.innerHTML = list.length === 0
      ? `<tr><td colspan="6" class="py-8 text-center text-slate-400">No manpower requisitions submitted yet.</td></tr>`
      : list.map(m => `<tr class="hover:bg-slate-50">
        <td class="py-3 px-4 font-semibold">${m.departmentName || '—'}</td>
        <td class="py-3 px-4 font-bold text-slate-900">${m.jobTitle}</td>
        <td class="py-3 px-4 text-center font-bold">${m.requestedCount}</td>
        <td class="py-3 px-4">${m.priority}</td>
        <td class="py-3 px-4 text-center"><span class="badge-pill ${m.status === 'APPROVED' ? 'badge-paid' : 'badge-held'}">${m.status}</span></td>
        <td class="py-3 px-4 text-right space-x-2">
          ${m.status === 'PENDING' ? `<button onclick="updateDehabHrStatus('manpower','${m.id}','APPROVED')" class="text-emerald-600 hover:underline font-bold cursor-pointer">Approve</button>` : ''}
          <button onclick="deleteHrItem('manpower','${m.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
        </td>
      </tr>`).join('');
  }

  // 22. Recruitment (Postings & Applicants)
  const recHead = document.getElementById('hrRecHead');
  const recBody = document.getElementById('hrRecBody');
  if (recHead && recBody) {
    recHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
      <th class="py-3 px-4">Type</th><th class="py-3 px-4">Title / Applicant</th><th class="py-3 px-4">Dept / Role</th><th class="py-3 px-4">Contact / Deadline</th><th class="py-3 px-4 text-center">Stage</th><th class="py-3 px-4 text-right">Action</th>
    </tr>`;
    const list = cachedHrData.recruitment || [];
    recBody.innerHTML = list.length === 0
      ? `<tr><td colspan="6" class="py-8 text-center text-slate-400">No job postings or applicants yet.</td></tr>`
      : list.map(r => `<tr class="hover:bg-slate-50">
        <td class="py-3 px-4"><span class="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-bold text-[10px]">${r.recType}</span></td>
        <td class="py-3 px-4 font-bold text-slate-900">${r.title}</td>
        <td class="py-3 px-4">${r.department || '—'}</td>
        <td class="py-3 px-4 text-slate-600">${r.phone || r.deadline || '—'}</td>
        <td class="py-3 px-4 text-center"><span class="badge-pill ${r.stage === 'HIRED' ? 'badge-paid' : 'badge-held'}">${r.stage}</span></td>
        <td class="py-3 px-4 text-right space-x-2">
          ${r.recType === 'APPLICANT' && r.stage !== 'HIRED' ? `<button onclick="hireDehabApplicant('${r.id}')" class="text-emerald-600 hover:underline font-bold cursor-pointer">Hire ➔ Employee</button>` : ''}
          <button onclick="deleteHrItem('recruitment','${r.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
        </td>
      </tr>`).join('');
  }
}

async function updateDehabHrStatus(resource, id, status) {
  try {
    const res = await fetch(`/api/hr/${resource}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    if (res.ok) await loadHrData();
  } catch (err) {
    console.error(err);
  }
}

async function recordDehabLoanPayment(id, loanNumber, remaining, monthly) {
  const val = prompt(`Enter payment amount for ${loanNumber} (Remaining: ${remaining} ETB):`, String(monthly || remaining));
  if (!val) return;
  const paymentAmount = Number(val);
  if (!(paymentAmount > 0)) return;
  const res = await fetch(`/api/hr/loans/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paymentAmount })
  });
  if (res.ok) await loadHrData();
}

async function hireDehabApplicant(id) {
  if (!confirm('Hire this applicant and add directly to Employees Directory?')) return;
  const res = await fetch(`/api/hr/recruitment/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stage: 'HIRED', convertToEmployee: true })
  });
  if (res.ok) await loadHrData();
}

function printDehabPayrollSheet(runId) {
  const run = (cachedHrData.payrollRuns || []).find(r => r.id === runId);
  if (!run) return alert('Payroll run not found');
  const items = run.items || [];
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const win = window.open('', '_blank', 'width=1050,height=750');
  win.document.write(`
    <html><head><title>Payroll Sheet — ${run.month}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:24px;color:#0f172a;font-size:12px}
      h2{margin:0 0 4px} .sub{color:#64748b;margin-bottom:16px}
      table{width:100%;border-collapse:collapse;margin-top:12px}
      th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:right}
      th{background:#f1f5f9;text-align:center;font-size:11px}
      td.l{text-align:left}
      @media print{button{display:none}}
    </style></head><body>
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div><h2>NOHADA TRADING ERP — MONTHLY PAYROLL SHEET</h2><div class="sub">Payroll #: ${run.payrollNumber || run.id} · Month: ${run.month} · Date: ${run.runDate}</div></div>
      <button onclick="window.print()" style="padding:8px 16px;background:#0284c7;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:bold">Print Sheet</button>
    </div>
    <table>
      <thead><tr><th>Employee</th><th>Dept</th><th>Basic</th><th>Allow.</th><th>OT / Bonus</th><th>Gross</th><th>Income Tax</th><th>Pen (7%)</th><th>Pen (11%)</th><th>Adv/Loan/Abs</th><th>Net Pay</th></tr></thead>
      <tbody>
        ${items.map(i => `<tr>
          <td class="l"><strong>${i.fullName}</strong></td><td class="l">${i.department || ''}</td>
          <td>${fmt(i.basicSalary)}</td><td>${fmt(i.allowance)}</td><td>${fmt((i.overtimePay || 0) + (i.bonusPay || 0))}</td>
          <td><strong>${fmt(i.grossPay)}</strong></td><td>${fmt(i.incomeTax)}</td><td>${fmt(i.empPension7)}</td>
          <td>${fmt(i.employerPension11)}</td><td>${fmt((i.advanceAndLoanDed || 0) + (i.absenceDed || 0))}</td>
          <td><strong>${fmt(i.netPay)}</strong></td>
        </tr>`).join('')}
      </tbody>
      <tfoot><tr style="background:#f8fafc;font-weight:bold">
        <td class="l" colspan="5">TOTAL (${run.employeeCount} Staff)</td>
        <td>${fmt(run.totalGross)}</td><td>${fmt(run.totalIncomeTax)}</td><td>${fmt(run.totalEmpPension)}</td>
        <td>${fmt(run.totalEmployerPension)}</td><td>${fmt(run.deductionsEtb - (run.totalIncomeTax + run.totalEmpPension))}</td>
        <td>${fmt(run.totalNetPay)} ETB</td>
      </tr></tfoot>
    </table>
    <p style="margin-top:20px;font-size:11px;color:#475569">Note: Ethiopian Income Tax &amp; 7%/11% Pension calculated automatically. Click an employee name on the Payroll page for individual Payslips.</p>
    </body></html>
  `);
  win.document.close();
}

function printDehabEmployeeProfile(empId) {
  const emp = (cachedHrData.employees || []).find(e => e.id === empId);
  if (!emp) return;
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const win = window.open('', '_blank', 'width=800,height=650');
  win.document.write(`
    <html><head><title>Employee Profile — ${emp.fullName}</title>
    <style>body{font-family:Arial,sans-serif;padding:28px;color:#0f172a;font-size:13px} h2{margin:0 0 4px} .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px} .box{border:1px solid #cbd5e1;padding:12px;border-radius:8px} @media print{button{display:none}}</style></head><body>
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div><h2>${emp.fullName} (${emp.employeeCode || 'EMP'})</h2><div style="color:#64748b">${emp.department} · ${emp.roleTitle} · ${emp.status}</div></div>
      <button onclick="window.print()" style="padding:8px 16px;background:#0284c7;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:bold">Print Profile</button>
    </div>
    <div class="grid">
      <div class="box"><strong>Personal Information</strong><br><br>Phone: ${emp.phone || '—'}<br>Gender: ${emp.gender || '—'}<br>National ID: ${emp.nationalId || '—'}<br>TIN #: ${emp.tinNumber || '—'}<br>Pension #: ${emp.pensionNumber || '—'}<br>Address: ${emp.address || '—'}</div>
      <div class="box"><strong>Job &amp; Compensation</strong><br><br>Type: ${emp.employmentType || 'PERMANENT'} (${emp.payType || 'SALARIED'})<br>Grade: ${emp.grade || '—'}<br>Hire Date: ${emp.hireDate || '—'}<br>Basic Salary: ${fmt(emp.basicSalary)} ETB<br>Monthly Allowance: ${fmt(emp.monthlyAllowance)} ETB<br>Comm./Container: ${fmt(emp.commissionPerContainer)} ETB</div>
      <div class="box"><strong>Bank &amp; Emergency Contact</strong><br><br>Bank: ${emp.bankName || '—'}<br>Account: ${emp.bankAccount || '—'}<br>Emergency Contact: ${emp.emergencyContact || '—'} (${emp.emergencyPhone || '—'})</div>
    </div></body></html>
  `);
  win.document.close();
}
