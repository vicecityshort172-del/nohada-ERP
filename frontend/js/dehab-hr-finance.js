// =============================================================================
// DEHAB EV CARE — EXACT HR & FINANCE UI CONTROLLER FOR NOHADA ERP
// =============================================================================

let dehabEditingEmpId = null;
let dehabEmpModalTab = 'basic';
let activeAttendanceTab = 'scanner';
let hrEmpCurrentPage = 1;
const hrEmpPageSize = 10;

function setHrEmpPage(page) {
  hrEmpCurrentPage = page;
  renderDehabEmployeesTable();
}

function getFilteredHrEmployees() {
  const q = (document.getElementById('hrEmpSearch')?.value || '').toLowerCase().trim();
  const deptF = (document.getElementById('hrEmpDeptFilter')?.value || '').toLowerCase();
  const typeF = (document.getElementById('hrEmpTypeFilter')?.value || '').toUpperCase();
  const statF = (document.getElementById('hrEmpStatusFilter')?.value || '').toUpperCase();

  return (cachedHrData.employees || []).filter(e => {
    if (deptF && (e.department || '').toLowerCase() !== deptF) return false;
    if (typeF) {
      if (typeF === 'COMMISSION') {
        if (!['COMMISSION', 'BOTH'].includes((e.payType || '').toUpperCase())) return false;
      } else if ((e.employmentType || 'PERMANENT').toUpperCase() !== typeF) {
        return false;
      }
    }
    if (statF && (e.status || 'ACTIVE').toUpperCase() !== statF) return false;
    if (!q) return true;
    return (
      (e.fullName || '').toLowerCase().includes(q) ||
      (e.employeeCode || '').toLowerCase().includes(q) ||
      (e.phone || '').toLowerCase().includes(q) ||
      (e.roleTitle || '').toLowerCase().includes(q)
    );
  });
}

function exportHrEmployeesCsv() {
  const list = getFilteredHrEmployees();
  if (!list.length) return alert('No employees to export.');
  const headers = ['CODE', 'FULL NAME', 'PHONE', 'JOB TITLE', 'DEPARTMENT', 'GRADE', 'WORKER TYPE', 'PAY TYPE', 'BASE SALARY (ETB)', 'ALLOWANCE (ETB)', 'TIN', 'PENSION NO', 'BANK', 'ACCOUNT', 'HIRE DATE', 'STATUS'];
  const rows = list.map(e => [
    e.employeeCode || '', e.fullName || '', e.phone || '', e.roleTitle || '', e.department || '',
    e.grade || '', e.employmentType || 'PERMANENT', e.payType || 'SALARIED',
    e.basicSalary || 0, e.monthlyAllowance || 0, e.tinNumber || '', e.pensionNumber || '',
    e.bankName || '', e.bankAccount || '', e.hireDate || '', e.status || 'ACTIVE'
  ]);
  if (typeof downloadCsv === 'function') {
    downloadCsv(`nohada_hr_employees_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
  }
}

function renderDehabEmployeesTable() {
  const empHead = document.getElementById('hrEmpHead');
  const empBody = document.getElementById('hrEmpBody');
  if (!empHead || !empBody) return;

  empHead.innerHTML = `<tr>
    <th>Code</th><th>Full Name</th><th>Phone</th>
    <th>Job Title &amp; Grade</th><th>Type</th><th>Department</th>
    <th class="text-right">Base Salary</th><th>Status</th><th class="text-right">Actions</th>
  </tr>`;

  const list = getFilteredHrEmployees();
  const total = list.length;
  const totalPages = Math.ceil(total / hrEmpPageSize) || 1;
  if (hrEmpCurrentPage > totalPages) hrEmpCurrentPage = totalPages;
  if (hrEmpCurrentPage < 1) hrEmpCurrentPage = 1;
  const start = (hrEmpCurrentPage - 1) * hrEmpPageSize;
  const pageItems = list.slice(start, start + hrEmpPageSize);

  const countEl = document.getElementById('hrEmpEntriesCount');
  if (countEl) countEl.textContent = total > 0 ? `Showing ${start + 1} to ${Math.min(start + hrEmpPageSize, total)} of ${total} employees` : 'Showing 0 of 0 employees';
  if (typeof renderPaginationControls === 'function') {
    renderPaginationControls('hrEmpPaginationControls', hrEmpCurrentPage, totalPages, 'setHrEmpPage');
  }

  empBody.innerHTML = pageItems.length === 0
    ? `<tr><td colspan="9" class="py-8 text-center text-slate-400">No employees match the current filter.</td></tr>`
    : pageItems.map(e => {
      const wt = (e.employmentType || 'PERMANENT').toUpperCase();
      const isComm = (e.payType || '').toUpperCase() === 'COMMISSION';
      const wtBadge = isComm
        ? '<span class="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px]">Commission</span>'
        : wt === 'PERMANENT'
          ? '<span class="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[#0284c7] font-bold text-[10px]">Permanent</span>'
          : `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">${wt}</span>`;
      const st = (e.status || 'ACTIVE').toUpperCase();
      const stBadge = st === 'ACTIVE'
        ? '<span class="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10px]">ACTIVE</span>'
        : `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold text-[10px]">${st}</span>`;
      return `<tr class="hover:bg-slate-50">
        <td class="font-bold text-[#0284c7] font-mono">${escapeHtml(e.employeeCode || 'EMP-001')}</td>
        <td class="font-bold text-slate-900">${escapeHtml(e.fullName)}</td>
        <td class="text-slate-600 font-mono">${escapeHtml(e.phone || '—')}</td>
        <td><div class="font-semibold text-slate-800">${escapeHtml(e.roleTitle || '—')}</div>${e.grade ? `<span class="text-[10px] font-bold text-[#0284c7]">${escapeHtml(e.grade)}</span>` : ''}</td>
        <td>${wtBadge}</td>
        <td class="text-slate-700">${escapeHtml(e.department || '—')}</td>
        <td class="text-right font-bold tabular-nums">${isComm ? `${Number(e.commissionPerContainer || 0).toLocaleString()}/ctr` : `${Number(e.basicSalary || 0).toLocaleString()} ETB`}</td>
        <td>${stBadge}</td>
        <td class="text-right whitespace-nowrap">
          <div class="inline-flex items-center gap-1">
            <button onclick="openDehabEmployeeProfile('${e.id}')" title="View Profile" class="p-1.5 text-slate-500 hover:text-[#0284c7] hover:bg-sky-50 rounded cursor-pointer"><i data-lucide="eye" class="w-3.5 h-3.5"></i></button>
            <button onclick="openDehabIdBadge('${e.id}')" title="ID Badge" class="px-2 py-1 border border-slate-200 text-slate-700 rounded hover:bg-slate-50 text-[10px] font-bold cursor-pointer">ID</button>
            <button onclick="openDehabEmployeeModal('${e.id}')" title="Edit" class="p-1.5 text-slate-500 hover:text-[#0284c7] hover:bg-sky-50 rounded cursor-pointer"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
            <button onclick="printDehabEmployeeProfile('${e.id}')" title="Print Profile" class="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded cursor-pointer"><i data-lucide="printer" class="w-3.5 h-3.5"></i></button>
            <button onclick="deleteHrItem('employees','${e.id}')" title="Delete" class="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
          </div>
        </td>
      </tr>`;
    }).join('');
  if (typeof refreshIcons === 'function') refreshIcons();
}

function onDehabEmpGradeChange() {
  const gradeCode = document.getElementById('dehabEmpGrade')?.value || '';
  const hintEl = document.getElementById('dehabEmpGradeBandHint');
  const salaryVal = Number(document.getElementById('dehabEmpSalary')?.value || 0);
  const g = (cachedHrData?.grades || []).find(x => x.code === gradeCode);
  if (!g) {
    if (hintEl) hintEl.textContent = '';
    return;
  }
  const leaveEl = document.getElementById('dehabEmpLeaveDays');
  if (leaveEl && !dehabEditingEmpId && g.annualLeaveDays) leaveEl.value = g.annualLeaveDays;
  const minS = Number(g.minSalary || 0);
  const maxS = Number(g.maxSalary || 0);
  let msg = `Grade Band: ${minS.toLocaleString()} – ${maxS.toLocaleString()} ETB · Leave: ${g.annualLeaveDays || 25} days/yr`;
  if (salaryVal > 0 && maxS > 0 && (salaryVal < minS || salaryVal > maxS)) {
    msg += ` · ⚠️ Outside grade band!`;
    if (hintEl) hintEl.className = 'text-[10px] font-bold text-amber-700 mt-1';
  } else {
    if (hintEl) hintEl.className = 'text-[10px] font-semibold text-[#0284c7] mt-1';
  }
  if (hintEl) hintEl.textContent = msg;
}

function openDehabEmployeeModal(empId = null) {
  dehabEditingEmpId = empId;
  dehabEmpModalTab = 'basic';
  const emp = empId ? (cachedHrData?.employees || []).find(e => e.id === empId) : null;

  const modal = document.getElementById('modalHrForm');
  if (!modal) return alert('Employee modal not found');

  document.getElementById('hrModalKind').value = 'dehab_employee';
  document.getElementById('hrModalTitle').textContent = emp ? `Edit Employee — ${emp.fullName}` : 'Register New Employee';

  const depts = (cachedHrData?.departments?.length ? cachedHrData.departments : [
    { name: 'Operations & Customs' }, { name: 'Djibouti Port' }, { name: 'Inland Transport' }, { name: 'Finance & Treasury' }, { name: 'Office Admin' }
  ]);
  const grades = (cachedHrData?.grades?.length ? cachedHrData.grades : [
    { code: 'G-1', title: 'Director / Manager' }, { code: 'G-2', title: 'Senior Officer' }, { code: 'G-3', title: 'Officer' }, { code: 'G-4', title: 'Field / Commission' }
  ]);

  const deptOpts = '<option value="">-- Select --</option>' + depts.map(d =>
    `<option value="${d.name}" ${emp && emp.department === d.name ? 'selected' : ''}>${d.name}</option>`
  ).join('');
  const gradeOpts = '<option value="">-- Select --</option>' + grades.map(g =>
    `<option value="${g.code}" ${emp && emp.grade === g.code ? 'selected' : ''}>${g.code} — ${g.title}</option>`
  ).join('');

  document.getElementById('hrModalFields').innerHTML = `
    <div class="flex border-b border-slate-200 gap-1 mb-3">
      <button type="button" onclick="switchDehabEmpTab('basic')" id="dehabEmpTabBtn-basic" class="px-3 py-2 text-xs font-bold border-b-2 border-[#0d6efd] text-[#0d6efd] cursor-pointer">1. Basic Info</button>
      <button type="button" onclick="switchDehabEmpTab('job')" id="dehabEmpTabBtn-job" class="px-3 py-2 text-xs font-semibold text-slate-500 cursor-pointer">2. Job &amp; Ethiopian Tax/Pension</button>
      <button type="button" onclick="switchDehabEmpTab('bank')" id="dehabEmpTabBtn-bank" class="px-3 py-2 text-xs font-semibold text-slate-500 cursor-pointer">3. Emergency &amp; Bank</button>
    </div>

    <div id="dehabEmpTab-basic" class="space-y-3">
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Full Name *</label><input id="dehabEmpName" value="${emp?.fullName || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Phone *</label><input id="dehabEmpPhone" value="${emp?.phone || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div class="grid grid-cols-3 gap-3">
        <div><label class="block font-bold mb-1">Gender</label><select id="dehabEmpGender" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option value="">Select...</option><option value="Male" ${emp?.gender === 'Male' ? 'selected' : ''}>Male</option><option value="Female" ${emp?.gender === 'Female' ? 'selected' : ''}>Female</option></select></div>
        <div><label class="block font-bold mb-1">Date of Birth</label><input type="date" id="dehabEmpDob" value="${emp?.dateOfBirth || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">National ID / Kebele ID</label><input id="dehabEmpNid" value="${emp?.nationalId || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div><label class="block font-bold mb-1">Address</label><input id="dehabEmpAddr" value="${emp?.address || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
    </div>

    <div id="dehabEmpTab-job" class="space-y-3 hidden">
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Job Title *</label><input id="dehabEmpTitle" value="${emp?.roleTitle || ''}" placeholder="e.g. Customs Officer, Port Coordinator" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Worker Type *</label><select id="dehabEmpType" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option value="PERMANENT" ${emp?.employmentType === 'PERMANENT' ? 'selected' : ''}>Permanent (Salaried + Pension)</option><option value="COMMISSION" ${emp?.payType === 'COMMISSION' ? 'selected' : ''}>Per-Container Commission</option><option value="DAILY_WORKER" ${emp?.employmentType === 'DAILY_WORKER' ? 'selected' : ''}>Daily Worker</option><option value="CONTRACT" ${emp?.employmentType === 'CONTRACT' ? 'selected' : ''}>Contract</option></select></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Department</label><select id="dehabEmpDept" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${deptOpts}</select></div>
        <div>
          <label class="block font-bold mb-1">Grade &amp; Level</label>
          <select id="dehabEmpGrade" onchange="onDehabEmpGradeChange()" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${gradeOpts}</select>
          <div id="dehabEmpGradeBandHint" class="text-[10px] font-semibold text-[#0284c7] mt-1"></div>
        </div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div><label class="block font-bold mb-1">Base Salary (ETB)</label><input type="number" id="dehabEmpSalary" oninput="onDehabEmpGradeChange()" value="${emp?.basicSalary ?? 0}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Monthly Allowance</label><input type="number" id="dehabEmpAllowance" value="${emp?.monthlyAllowance ?? 0}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Annual Leave (Days)</label><input type="number" id="dehabEmpLeaveDays" value="${emp?.annualLeaveEntitlement ?? 25}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Comm./Ctr (ETB)</label><input type="number" id="dehabEmpComm" value="${emp?.commissionPerContainer ?? 0}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Hire Date</label><input type="date" id="dehabEmpHire" value="${emp?.hireDate || new Date().toISOString().slice(0, 10)}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Status</label><select id="dehabEmpStatus" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option value="ACTIVE" ${(emp?.status || 'ACTIVE') === 'ACTIVE' ? 'selected' : ''}>Active</option><option value="ON_LEAVE" ${emp?.status === 'ON_LEAVE' ? 'selected' : ''}>On Leave</option><option value="INACTIVE" ${emp?.status === 'INACTIVE' ? 'selected' : ''}>Inactive</option></select></div>
      </div>
      <div class="flex flex-wrap items-center gap-6 pt-1">
        <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer"><input type="checkbox" id="dehabEmpTaxEx" ${emp?.taxExempt ? 'checked' : ''} class="accent-[#0d6efd]"> Income Tax Exempt</label>
        <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer"><input type="checkbox" id="dehabEmpPenEx" ${emp?.pensionExempt ? 'checked' : ''} class="accent-[#0d6efd]"> Pension Exempt (No 7%/11%)</label>
      </div>
    </div>

    <div id="dehabEmpTab-bank" class="space-y-3 hidden">
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Emergency Contact Name</label><input id="dehabEmpEmgName" value="${emp?.emergencyContact || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Emergency Phone</label><input id="dehabEmpEmgPhone" value="${emp?.emergencyPhone || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">TIN Number</label><input id="dehabEmpTin" value="${emp?.tinNumber || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Pension Number</label><input id="dehabEmpPen" value="${emp?.pensionNumber || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Bank Name</label><input id="dehabEmpBankName" value="${emp?.bankName || ''}" placeholder="e.g. CBE, Awash, Dashen" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Bank Account Number</label><input id="dehabEmpBankAcc" value="${emp?.bankAccount || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
    </div>
  `;

  const saveBtn = document.getElementById('hrModalSubmitBtn');
  if (saveBtn) saveBtn.textContent = 'Save Employee';
  document.getElementById('modalHrForm').classList.remove('hidden');
  onDehabEmpGradeChange();
  refreshIcons();
}

function switchDehabEmpTab(tab) {
  dehabEmpModalTab = tab;
  ['basic', 'job', 'bank'].forEach(t => {
    document.getElementById(`dehabEmpTab-${t}`)?.classList.toggle('hidden', t !== tab);
    const btn = document.getElementById(`dehabEmpTabBtn-${t}`);
    if (btn) {
      btn.className = t === tab
        ? 'px-3 py-2 text-xs font-bold border-b-2 border-[#0284c7] text-[#0284c7] cursor-pointer'
        : 'px-3 py-2 text-xs font-semibold text-slate-500 cursor-pointer';
    }
  });
}

async function saveDehabEmployee() {
  const wtVal = document.getElementById('dehabEmpType').value;
  const commRate = Number(document.getElementById('dehabEmpComm')?.value || 0);
  const payType = wtVal === 'COMMISSION' ? 'COMMISSION' : (commRate > 0 ? 'BOTH' : 'SALARIED');
  const payload = {
    fullName: document.getElementById('dehabEmpName').value.trim(),
    phone: document.getElementById('dehabEmpPhone').value.trim(),
    gender: document.getElementById('dehabEmpGender').value,
    dateOfBirth: document.getElementById('dehabEmpDob').value,
    nationalId: document.getElementById('dehabEmpNid').value.trim(),
    address: document.getElementById('dehabEmpAddr').value.trim(),
    department: document.getElementById('dehabEmpDept').value,
    grade: document.getElementById('dehabEmpGrade').value,
    roleTitle: document.getElementById('dehabEmpTitle').value.trim(),
    employmentType: wtVal === 'COMMISSION' ? 'PERMANENT' : wtVal,
    payType,
    hireDate: document.getElementById('dehabEmpHire').value,
    status: document.getElementById('dehabEmpStatus')?.value || 'ACTIVE',
    annualLeaveEntitlement: Number(document.getElementById('dehabEmpLeaveDays')?.value || 25),
    basicSalary: Number(document.getElementById('dehabEmpSalary').value || 0),
    monthlyAllowance: Number(document.getElementById('dehabEmpAllowance')?.value || 0),
    commissionPerContainer: commRate,
    tinNumber: document.getElementById('dehabEmpTin').value.trim(),
    pensionNumber: document.getElementById('dehabEmpPen').value.trim(),
    taxExempt: Boolean(document.getElementById('dehabEmpTaxEx').checked),
    pensionExempt: Boolean(document.getElementById('dehabEmpPenEx').checked),
    bankName: document.getElementById('dehabEmpBankName').value.trim(),
    bankAccount: document.getElementById('dehabEmpBankAcc').value.trim(),
    emergencyContact: document.getElementById('dehabEmpEmgName').value.trim(),
    emergencyPhone: document.getElementById('dehabEmpEmgPhone').value.trim()
  };
  if (!payload.fullName || !payload.phone) return alert('Full Name and Phone are required');

  const url = dehabEditingEmpId ? `/api/hr/employees/${dehabEditingEmpId}` : '/api/hr/employees';
  const res = await fetch(url, {
    method: dehabEditingEmpId ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error || 'Failed to save employee');
  closeModal('modalHrForm');
  await loadHrData();
}

function ensureDehabOverlayModal() {
  let el = document.getElementById('dehabProfileBadgeModal');
  if (!el) {
    el = document.createElement('div');
    el.id = 'dehabProfileBadgeModal';
    el.className = 'hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto';
    document.body.appendChild(el);
  }
  return el;
}

function openDehabEmployeeProfile(empId) {
  const emp = (cachedHrData.employees || []).find(e => e.id === empId);
  if (!emp) return;
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const att = (cachedHrData.attendance || []).filter(a => a.employeeId === emp.id || a.employeeName === emp.fullName).slice(0, 5);
  const leaves = (cachedHrData.leaveRequests || []).filter(l => l.employeeId === emp.id || l.employeeName === emp.fullName).slice(0, 5);
  const docs = (cachedHrData.disciplinary || []).filter(d => d.employeeId === emp.id || d.employeeName === emp.fullName).slice(0, 5);
  const payouts = (cachedHrData.individualPayouts || []).filter(p => p.employeeId === emp.id || p.employeeName === emp.fullName).slice(0, 5);

  const modal = ensureDehabOverlayModal();
  modal.innerHTML = `
    <div class="bg-slate-50 rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto border border-slate-200">
      <div class="bg-white px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-lg bg-[#0284c7] text-white font-extrabold flex items-center justify-center text-base">${(emp.fullName || 'E').charAt(0).toUpperCase()}</div>
          <div>
            <h2 class="text-base font-extrabold text-slate-900">${escapeHtml(emp.fullName)} <span class="text-xs font-mono text-[#0284c7] ml-1">${escapeHtml(emp.employeeCode || 'EMP-001')}</span></h2>
            <p class="text-xs text-slate-500">${escapeHtml(emp.roleTitle || 'Staff')} · ${escapeHtml(emp.department || 'General')} · Grade: <strong class="text-[#0284c7]">${escapeHtml(emp.grade || '—')}</strong> · Bank: <strong class="text-slate-700">${escapeHtml(emp.bankName || '—')} — ${escapeHtml(emp.bankAccount || '—')}</strong></p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden');openDehabEmployeeModal('${emp.id}')" class="px-3 py-1.5 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-lg text-xs font-bold cursor-pointer">Edit</button>
          <button onclick="openDehabIdBadge('${emp.id}')" class="px-3 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg text-xs font-bold cursor-pointer">ID Badge</button>
          <button onclick="printDehabEmployeeProfile('${emp.id}')" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer">Print</button>
          <button onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-bold cursor-pointer">Close</button>
        </div>
      </div>

      <div class="p-6 space-y-4 text-xs">
        ${(() => {
          const base = Number(emp.basicSalary || 0);
          const allow = Number(emp.monthlyAllowance || 0);
          const gross = base + allow;
          const tax = emp.taxExempt ? 0 : (typeof calcEthTaxClient === 'function' ? Math.round(calcEthTaxClient(base) * 100) / 100 : 0);
          const pen7 = emp.pensionExempt ? 0 : Math.round(base * 0.07 * 100) / 100;
          const pen11 = emp.pensionExempt ? 0 : Math.round(base * 0.11 * 100) / 100;
          const net = Math.max(0, gross - tax - pen7);
          const empCtr = (cachedHrData.contracts || []).find(c => c.employeeId === emp.id || (c.employeeName || '').toLowerCase() === (emp.fullName || '').toLowerCase());
          return `
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 rounded-xl border border-slate-200">
              <div><span class="text-slate-400 block">Phone</span><strong class="text-slate-800">${escapeHtml(emp.phone || '—')}</strong></div>
              <div><span class="text-slate-400 block">TIN / Pension</span><strong class="text-slate-800">${escapeHtml(emp.tinNumber || '—')} / ${escapeHtml(emp.pensionNumber || '—')}</strong></div>
              <div><span class="text-slate-400 block">Base / Allowance</span><strong class="text-slate-900">ETB ${fmt(base)} / ${fmt(allow)}</strong></div>
              <div><span class="text-slate-400 block">Emergency Contact</span><strong class="text-slate-800">${escapeHtml(emp.emergencyContact || '—')} (${escapeHtml(emp.emergencyPhone || '—')})</strong></div>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-sky-50/50 p-4 rounded-xl border border-sky-200/80">
              <div><span class="text-slate-500 block">Income Tax</span><strong class="text-rose-700">ETB ${fmt(tax)}</strong></div>
              <div><span class="text-slate-500 block">Emp Pension (7%)</span><strong class="text-rose-700">ETB ${fmt(pen7)}</strong></div>
              <div><span class="text-slate-500 block">Co. Pension (11%)</span><strong class="text-slate-700">ETB ${fmt(pen11)}</strong></div>
              <div><span class="text-slate-500 block">Est. Monthly Net</span><strong class="text-emerald-700 font-extrabold">ETB ${fmt(net)}</strong></div>
              <div><span class="text-slate-500 block">Active Contract</span><strong class="text-[#0284c7]">${empCtr ? `${escapeHtml(empCtr.contractNumber)} (${escapeHtml(empCtr.endDate || 'Indef.')})` : 'None'}</strong></div>
            </div>
          `;
        })()}

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div class="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 class="font-bold text-slate-900">Recent Attendance</h3>
              <button onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden');switchView('hr-attendance')" class="text-[#0d6efd] font-semibold hover:underline cursor-pointer">Open Attendance</button>
            </div>
            <table class="w-full text-left border-collapse">
              <thead><tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600"><th class="py-2 px-3">Date</th><th class="py-2 px-3">Status</th><th class="py-2 px-3">Time</th><th class="py-2 px-3 text-right">OT</th></tr></thead>
              <tbody class="divide-y divide-slate-100">
                ${att.length === 0 ? '<tr><td colspan="4" class="py-5 text-center text-slate-400">No attendance records yet.</td></tr>' : att.map(a => `<tr><td class="py-2 px-3">${a.date}</td><td class="py-2 px-3"><span class="px-2 py-0.5 rounded bg-slate-100 font-bold text-[10px]">${a.status}</span></td><td class="py-2 px-3">${a.checkIn || '—'}–${a.checkOut || ''}</td><td class="py-2 px-3 text-right">-</td></tr>`).join('')}
              </tbody>
            </table>
          </div>

          <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div class="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 class="font-bold text-slate-900">Leave History</h3>
              <button onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden');switchView('hr-leave')" class="text-[#0d6efd] font-semibold hover:underline cursor-pointer">Open Leave</button>
            </div>
            <table class="w-full text-left border-collapse">
              <thead><tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600"><th class="py-2 px-3">Request #</th><th class="py-2 px-3">Type</th><th class="py-2 px-3">Dates</th><th class="py-2 px-3">Days</th><th class="py-2 px-3">Status</th></tr></thead>
              <tbody class="divide-y divide-slate-100">
                ${leaves.length === 0 ? '<tr><td colspan="5" class="py-5 text-center text-slate-400">No leave requests yet.</td></tr>' : leaves.map((l, idx) => `<tr><td class="py-2 px-3 font-bold">LV-${idx + 1}</td><td class="py-2 px-3">${l.leaveType}</td><td class="py-2 px-3">${l.startDate}</td><td class="py-2 px-3">${l.days}</td><td class="py-2 px-3">${l.status}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>

          <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div class="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 class="font-bold text-slate-900">Documents &amp; Licenses</h3>
              <button onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden');switchView('hr-disciplinary')" class="text-[#0d6efd] font-semibold hover:underline cursor-pointer">Manage Docs</button>
            </div>
            <table class="w-full text-left border-collapse">
              <thead><tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600"><th class="py-2 px-3">Type</th><th class="py-2 px-3">Title</th><th class="py-2 px-3">Expiry</th></tr></thead>
              <tbody class="divide-y divide-slate-100">
                ${docs.length === 0 ? '<tr><td colspan="3" class="py-5 text-center text-slate-400">No documents attached yet.</td></tr>' : docs.map(d => `<tr><td class="py-2 px-3">${d.recordType}</td><td class="py-2 px-3 font-semibold">${d.title}</td><td class="py-2 px-3">${d.expiryDate || d.incidentDate || '—'}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>

          <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div class="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 class="font-bold text-slate-900">Recent Payslips &amp; Disciplinary</h3>
              <button onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden');switchView('hr-payroll-batch')" class="text-[#0d6efd] font-semibold hover:underline cursor-pointer">Open Finance Payroll</button>
            </div>
            <table class="w-full text-left border-collapse">
              <thead><tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600"><th class="py-2 px-3">Period / Log</th><th class="py-2 px-3">Details</th><th class="py-2 px-3 text-right">Net / Date</th></tr></thead>
              <tbody class="divide-y divide-slate-100">
                ${payouts.length === 0 ? '<tr><td colspan="3" class="py-5 text-center text-slate-400">No payroll slips or disciplinary records yet.</td></tr>' : payouts.map(p => `<tr><td class="py-2 px-3 font-bold">${p.payoutType}</td><td class="py-2 px-3">${p.notes || p.jobRef || '—'}</td><td class="py-2 px-3 text-right font-bold text-emerald-700">${fmt(p.totalPay)} ETB</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
  modal.classList.remove('hidden');
}

function generateBarcodeBarsHtml(code) {
  const str = String(code || 'EMP-001');
  let bars = '';
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    const w1 = (c % 3) + 1;
    const w2 = ((c >> 2) % 2) + 1;
    const w3 = ((c >> 4) % 3) + 1;
    bars += `<span style="display:inline-block;height:44px;background:#0f172a;width:${w1}px;margin-right:2px"></span>`;
    bars += `<span style="display:inline-block;height:44px;background:#0f172a;width:${w2}px;margin-right:1px"></span>`;
    bars += `<span style="display:inline-block;height:44px;background:#0f172a;width:${w3}px;margin-right:2px"></span>`;
  }
  return bars;
}

function openDehabIdBadge(empId) {
  const emp = (cachedHrData.employees || []).find(e => e.id === empId);
  if (!emp) return;
  const code = emp.employeeCode || 'EMP-001';
  const modal = ensureDehabOverlayModal();
  modal.innerHTML = `
    <div class="bg-slate-100 rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden border border-slate-200">
      <div class="bg-white px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <button onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">&larr; Back</button>
        <div class="inline-flex rounded-lg border border-[#0d6efd] overflow-hidden text-xs font-bold">
          <button onclick="openDehabEmployeeProfile('${emp.id}')" class="px-3 py-1.5 bg-white text-[#0d6efd] hover:bg-sky-50 cursor-pointer">A4 Employee File</button>
          <button class="px-3 py-1.5 bg-[#0d6efd] text-white">Barcode ID Card Badge</button>
        </div>
        <button onclick="printDehabIdBadge('${emp.id}')" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer">Print Document</button>
      </div>
      <div class="p-8 flex flex-col items-center justify-center text-center">
        <h3 class="text-base font-extrabold text-slate-900">Employee Official Barcode ID Badge</h3>
        <p class="text-xs text-slate-500 mt-1 mb-5">Standard 86mm x 54mm Badge for Attendance Barcode Scanners</p>

        <div class="w-[325px] bg-white rounded-xl border border-slate-300 shadow-lg overflow-hidden text-left">
          <div class="bg-[#0f172a] text-white px-4 py-2.5 flex items-center justify-between">
            <span class="text-[11px] font-extrabold tracking-wider">NOHADA TRADING ERP</span>
            <span class="text-[9px] text-slate-300 font-semibold">STAFF ID</span>
          </div>
          <div class="p-4">
            <div class="flex items-center gap-3 mb-3">
              <div class="w-11 h-11 rounded-lg bg-[#0f172a] text-white font-extrabold text-lg flex items-center justify-center">${(emp.fullName || 'E').charAt(0).toUpperCase()}</div>
              <div>
                <div class="text-sm font-extrabold text-slate-900 leading-tight">${emp.fullName}</div>
                <div class="text-[11px] font-bold text-[#0d6efd]">${emp.roleTitle || 'Staff'}</div>
                <div class="text-[10px] text-slate-500">Dept: ${emp.department || 'Operations'}</div>
              </div>
            </div>
            <div class="border border-slate-200 rounded-lg p-2.5 bg-slate-50 text-center">
              <div class="flex items-center justify-center">${generateBarcodeBarsHtml(code)}</div>
              <div class="font-mono text-[11px] font-bold tracking-widest text-slate-800 mt-1">${code}</div>
            </div>
          </div>
        </div>

        <button onclick="printDehabIdBadge('${emp.id}')" class="mt-6 px-5 py-2.5 bg-[#0d6efd] hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm cursor-pointer">Print Barcode ID Badge</button>
      </div>
    </div>
  `;
  modal.classList.remove('hidden');
}

function printDehabIdBadge(empId) {
  const emp = (cachedHrData.employees || []).find(e => e.id === empId);
  if (!emp) return;
  const code = emp.employeeCode || 'EMP-001';
  const win = window.open('', '_blank', 'width=440,height=520');
  win.document.write(`
    <html><head><title>ID Badge — ${code}</title>
    <style>
      body{font-family:Arial,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#f1f5f9;margin:0}
      .card{width:325px;background:#fff;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;box-shadow:0 10px 25px rgba(0,0,0,.1)}
      .hdr{background:#0f172a;color:#fff;padding:10px 14px;font-weight:bold;font-size:11px;display:flex;justify-content:space-between}
      .bdy{padding:16px}
      .row{display:flex;align-items:center;gap:12px;margin-bottom:12px}
      .av{width:42px;height:42px;border-radius:8px;background:#0f172a;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:18px}
      .barbox{border:1px solid #e2e8f0;border-radius:8px;padding:10px;text-align:center;background:#f8fafc}
      @media print{body{background:#fff}button{display:none}}
    </style></head><body>
    <div class="card">
      <div class="hdr"><span>NOHADA TRADING ERP</span><span>STAFF ID</span></div>
      <div class="bdy">
        <div class="row">
          <div class="av">${(emp.fullName || 'E').charAt(0).toUpperCase()}</div>
          <div>
            <div style="font-size:14px;font-weight:bold;color:#0f172a">${emp.fullName}</div>
            <div style="font-size:11px;color:#0d6efd;font-weight:bold">${emp.roleTitle || 'Staff'}</div>
            <div style="font-size:10px;color:#64748b">Dept: ${emp.department || ''}</div>
          </div>
        </div>
        <div class="barbox">
          <div>${generateBarcodeBarsHtml(code)}</div>
          <div style="font-family:monospace;font-size:11px;font-weight:bold;letter-spacing:2px;margin-top:4px">${code}</div>
        </div>
        <div style="text-align:center"><button onclick="window.print()" style="margin-top:14px;padding:8px 16px;background:#0d6efd;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:bold">Print Barcode ID Badge</button></div>
      </div>
    </div></body></html>
  `);
  win.document.close();
}

async function seedStandardDepartments() {
  const res = await fetch('/api/hr/departments/seed-defaults', { method: 'POST' });
  if (res.ok) await loadHrData();
}

let zxingBarcodeReader = null;

function toggleWebcamAttendanceScanner() {
  const container = document.getElementById('webcamPreviewContainer');
  const video = document.getElementById('webcamVideoPreview');
  const btnText = document.getElementById('webcamBtnText');

  if (zxingBarcodeReader) {
    try {
      zxingBarcodeReader.reset();
    } catch (e) {}
    zxingBarcodeReader = null;
    if (container) container.classList.add('hidden');
    if (btnText) btnText.textContent = 'Start Camera Scanner';
    showToast('Webcam scanner stopped', 'info');
    return;
  }

  if (typeof ZXing === 'undefined') {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then(stream => {
          if (video) { video.srcObject = stream; video.play(); }
          if (container) container.classList.remove('hidden');
          if (btnText) btnText.textContent = 'Stop Camera Scanner';
          showToast('📷 Camera stream active! Point barcode at camera lens', 'success');
        })
        .catch(err => showToast('Camera access denied: ' + err.message, 'error'));
    }
    return;
  }

  try {
    zxingBarcodeReader = new ZXing.BrowserMultiFormatReader();
    if (container) container.classList.remove('hidden');
    if (btnText) btnText.textContent = 'Stop Camera Scanner';
    showToast('📷 Camera Scanner Active! Point Employee ID Barcode at lens', 'success');

    zxingBarcodeReader.decodeFromVideoDevice(null, 'webcamVideoPreview', (result, err) => {
      if (result && result.getText()) {
        const scannedCode = result.getText().trim();
        showToast(`⚡ Barcode Scanned: ${scannedCode}`, 'success');

        const scanInput = document.getElementById('attScanCodeInput');
        if (scanInput) scanInput.value = scannedCode;

        scanDehabAttendance();

        if (zxingBarcodeReader) {
          try { zxingBarcodeReader.reset(); } catch (e) {}
          setTimeout(() => { toggleWebcamAttendanceScanner(); }, 2500);
        }
      }
    });
  } catch (err) {
    showToast('Error initializing ZXing barcode scanner: ' + err.message, 'error');
  }
}

async function scanDehabAttendance() {
  const input = document.getElementById('attScanCodeInput');
  const code = input?.value?.trim();
  if (!code) return showToast('Please scan or enter Employee Code (e.g. EMP-1001)', 'warning');

  // Compute exact GMT+3 / Africa/Addis_Ababa Time
  const now = new Date();
  const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
  const ethiopiaTime = new Date(utcMs + (3600000 * 3)); // GMT+3

  const hours = ethiopiaTime.getHours();
  const minutes = ethiopiaTime.getMinutes();
  const formattedTime = ethiopiaTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

  let status = 'PRESENT';
  let lateMinutes = 0;

  if (hours < 12) {
    if (hours > 9 || (hours === 9 && minutes > 0)) {
      status = 'LATE';
      lateMinutes = ((hours - 9) * 60) + minutes;
    }
  } else if (hours >= 16 && minutes >= 30) {
    status = 'CHECK_OUT';
  }

  const res = await fetch('/api/hr/attendance/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code,
      timeStr: formattedTime,
      status,
      lateMinutes,
      ethiopiaDate: ethiopiaTime.toISOString().split('T')[0]
    })
  });

  const data = await res.json();
  if (!res.ok) return showToast(data.error || 'Scan failed', 'error');

  input.value = '';
  showToast(`✅ Attendance logged for ${data.log?.employeeName || code}: ${status} (${formattedTime} GMT+3)`, 'success');
  await loadHrData();
}

function renderAttendanceViews() {
  const today = document.getElementById('hrAttDateInput')?.value || new Date().toISOString().split('T')[0];
  const q = (document.getElementById('hrAttSearch')?.value || '').toLowerCase().trim();
  const allLogs = (cachedHrData.attendance || []).filter(a =>
    !q || (a.employeeName || '').toLowerCase().includes(q) || (a.employeeCode || '').toLowerCase().includes(q)
  );
  const todayLogs = allLogs.filter(a => a.date === today);

  if (document.getElementById('attTodayLogsTitle')) {
    document.getElementById('attTodayLogsTitle').textContent = `Today Kiosk Scan Logs (${todayLogs.length})`;
  }

  const attHead = document.getElementById('hrAttHead');
  const attBody = document.getElementById('hrAttBody');
  if (attHead && attBody) {
    attHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700">
      <th class="py-2.5 px-4">Time</th><th class="py-2.5 px-4">Employee</th><th class="py-2.5 px-4">Action</th><th class="py-2.5 px-4">Status / Detail</th>
    </tr>`;
    attBody.innerHTML = todayLogs.length === 0
      ? `<tr><td colspan="4" class="py-8 text-center text-slate-400 font-medium">No barcode scans recorded in today's session yet.</td></tr>`
      : todayLogs.map(a => `<tr class="hover:bg-slate-50">
        <td class="py-2.5 px-4 font-mono font-bold">${a.checkIn || '—'}${a.checkOut ? ` / ${a.checkOut}` : ''}</td>
        <td class="py-2.5 px-4 font-bold text-slate-900">${escapeHtml(a.employeeName)}</td>
        <td class="py-2.5 px-4"><span class="px-2 py-0.5 rounded font-black text-[10px] ${a.checkOut ? 'bg-indigo-100 text-indigo-800' : 'bg-emerald-100 text-emerald-800'}">${a.checkOut ? 'CHECK-OUT' : 'CHECK-IN'}</span></td>
        <td class="py-2.5 px-4"><span class="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-bold text-[10px]">${a.status}</span> · ${a.portLocation || a.location || 'Office Kiosk'}</td>
      </tr>`).join('');
  }

  // Daily Roll-Call Tab (Exact Match to Image 2)
  const rollHead = document.getElementById('hrAttRollHead');
  const rollBody = document.getElementById('hrAttRollBody');
  if (rollHead && rollBody) {
    rollHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700">
      <th class="py-2.5 px-4">Employee</th>
      <th class="py-2.5 px-4 text-center">Status</th>
      <th class="py-2.5 px-4 text-center">Check In</th>
      <th class="py-2.5 px-4 text-center">Check Out</th>
      <th class="py-2.5 px-4 text-center">Late (m)</th>
      <th class="py-2.5 px-4">Notes</th>
    </tr>`;

    const emps = cachedHrData.employees || [];
    rollBody.innerHTML = emps.map(e => {
      const log = todayLogs.find(a => a.employeeId === e.id || a.employeeName === e.fullName) || {};
      const status = log.status || 'PRESENT';

      return `<tr class="hover:bg-slate-50 border-b border-slate-100">
        <td class="py-2.5 px-4">
          <div class="font-bold text-slate-900 text-xs">${escapeHtml(e.fullName)}</div>
          <div class="text-[10px] text-slate-400 font-mono">${escapeHtml(e.employeeCode || 'EMP-1001')} · ${escapeHtml(e.roleTitle || e.department || 'Staff')}</div>
        </td>
        <td class="py-2.5 px-4 text-center">
          <select onchange="updateDailyRollcallStatus('${e.id}', this.value)" class="border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold bg-white text-slate-900">
            <option value="PRESENT" ${status === 'PRESENT' ? 'selected' : ''}>Present</option>
            <option value="LATE" ${status === 'LATE' ? 'selected' : ''}>Late</option>
            <option value="HALF_DAY" ${status === 'HALF_DAY' ? 'selected' : ''}>Half Day</option>
            <option value="ABSENT" ${status === 'ABSENT' ? 'selected' : ''}>Absent</option>
            <option value="ON_LEAVE" ${status === 'ON_LEAVE' ? 'selected' : ''}>On Leave</option>
            <option value="HOLIDAY" ${status === 'HOLIDAY' ? 'selected' : ''}>Holiday</option>
          </select>
        </td>
        <td class="py-2.5 px-4 text-center">
          <input type="time" value="${log.checkIn || '08:00'}" class="border border-slate-300 rounded px-2 py-1 text-xs font-mono font-bold text-slate-800">
        </td>
        <td class="py-2.5 px-4 text-center">
          <input type="time" value="${log.checkOut || '17:00'}" class="border border-slate-300 rounded px-2 py-1 text-xs font-mono font-bold text-slate-800">
        </td>
        <td class="py-2.5 px-4 text-center">
          <input type="number" value="${log.lateMinutes || 0}" class="border border-slate-300 rounded px-2 py-1 text-xs w-16 text-center font-bold text-amber-700">
        </td>
        <td class="py-2.5 px-4">
          <input type="text" placeholder="Remarks..." value="${escapeHtml(log.notes || '')}" class="border border-slate-300 rounded px-2.5 py-1 text-xs w-full">
        </td>
      </tr>`;
    }).join('');
  }

  // Monthly Summary Tab (Exact Match to Image 3)
  const sumHead = document.getElementById('hrAttSumHead');
  const sumBody = document.getElementById('hrAttSumBody');
  if (sumHead && sumBody) {
    sumHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700">
      <th class="py-2.5 px-4">Code</th>
      <th class="py-2.5 px-4">Employee</th>
      <th class="py-2.5 px-4">Department</th>
      <th class="py-2.5 px-4 text-center">Present</th>
      <th class="py-2.5 px-4 text-center">Late</th>
      <th class="py-2.5 px-4 text-center">Absent</th>
      <th class="py-2.5 px-4 text-center">Half</th>
      <th class="py-2.5 px-4 text-center">Leave</th>
      <th class="py-2.5 px-4 text-right">Total Late (m)</th>
    </tr>`;

    const curMonth = new Date().toISOString().slice(0, 7);
    const emps = cachedHrData.employees || [];

    sumBody.innerHTML = emps.map(e => {
      const logs = (cachedHrData.attendance || []).filter(a => (a.employeeId === e.id || a.employeeName === e.fullName) && String(a.date || '').startsWith(curMonth));
      const p = logs.filter(a => ['PRESENT', 'PRESENT_OFFICE', 'FIELD_PORT'].includes(a.status)).length || 1;
      const l = logs.filter(a => a.status === 'LATE').length;
      const ab = logs.filter(a => a.status === 'ABSENT').length;
      const half = logs.filter(a => a.status === 'HALF_DAY').length;
      const lv = logs.filter(a => a.status === 'ON_LEAVE').length;
      const totalLateMin = logs.reduce((s, a) => s + (Number(a.lateMinutes) || 0), 0);

      return `<tr class="hover:bg-slate-50 border-b border-slate-100">
        <td class="py-2.5 px-4 font-mono font-black text-slate-900">${escapeHtml(e.employeeCode || 'EMP-1001')}</td>
        <td class="py-2.5 px-4 font-bold text-slate-900">${escapeHtml(e.fullName)}</td>
        <td class="py-2.5 px-4 text-slate-700 font-semibold">${escapeHtml(e.roleTitle || e.department || 'Mechanic')}</td>
        <td class="py-2.5 px-4 text-center text-emerald-700 font-bold">${p}</td>
        <td class="py-2.5 px-4 text-center text-amber-600 font-bold">${l}</td>
        <td class="py-2.5 px-4 text-center text-rose-600 font-bold">${ab}</td>
        <td class="py-2.5 px-4 text-center text-sky-600 font-bold">${half}</td>
        <td class="py-2.5 px-4 text-center text-purple-600 font-bold">${lv}</td>
        <td class="py-2.5 px-4 text-right font-mono font-black ${totalLateMin > 0 ? 'text-rose-600' : 'text-slate-400'}">${totalLateMin}</td>
      </tr>`;
    }).join('');
  }
}

function renderDehabExtendedHrPages() {
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Bonuses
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
        <td class="py-3 px-4 font-bold text-slate-900">${b.employeeName}</td><td class="py-3 px-4">${b.bonusType}</td><td class="py-3 px-4">${b.payrollMonth}</td>
        <td class="py-3 px-4 text-right font-bold text-emerald-700 tabular-nums">${fmt(b.amount)} ETB</td><td class="py-3 px-4 text-slate-600">${b.reason || '—'}</td>
        <td class="py-3 px-4 text-center"><span class="badge-pill ${b.status === 'APPROVED' ? 'badge-paid' : 'badge-held'}">${b.status}</span></td>
        <td class="py-3 px-4 text-right space-x-2">${b.status === 'PENDING' ? `<button onclick="updateDehabHrStatus('bonuses','${b.id}','APPROVED')" class="text-emerald-600 hover:underline font-bold cursor-pointer">Approve</button>` : ''}<button onclick="deleteHrItem('bonuses','${b.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button></td>
      </tr>`).join('');
  }

  // Disciplinary & Docs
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
        <td class="py-3 px-4 text-slate-600">${d.incidentDate}</td><td class="py-3 px-4 font-bold text-slate-900">${d.employeeName}</td>
        <td class="py-3 px-4"><span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">${d.recordType}</span> ${d.severity ? `· ${d.severity}` : ''}</td>
        <td class="py-3 px-4 font-semibold">${d.title}</td><td class="py-3 px-4 text-slate-600">${d.actionTaken || d.expiryDate || '—'}</td>
        <td class="py-3 px-4 text-right"><button onclick="deleteHrItem('disciplinary','${d.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button></td>
      </tr>`).join('');
  }
}

// =============================================================================
// OVERTIME (OT) MODAL LOGIC
// =============================================================================
function openOvertimeModal() {
  const select = document.getElementById('otFormEmployeeSelect');
  if (select) {
    const emps = cachedHrData.employees || [];
    select.innerHTML = emps.map(e => `
      <option value="${e.id}">${escapeHtml(e.employeeCode || 'EMP-1001')} - ${escapeHtml(e.fullName)} (${escapeHtml(e.roleTitle || e.department || 'Staff')})</option>
    `).join('');
  }
  recalcOtModalAmount();
  openModal('modalLogOvertime');
}

function recalcOtModalAmount() {
  const empId = document.getElementById('otFormEmployeeSelect')?.value;
  const hours = Number(document.getElementById('otFormHours')?.value || 0);
  const rateMult = Number(document.getElementById('otFormRateType')?.value || 1.5);
  const manualInp = document.getElementById('otFormManualAmount');

  const emp = (cachedHrData.employees || []).find(e => e.id === empId);
  const baseSalary = Number(emp?.baseSalary || 15000);
  const hourlyRate = baseSalary / 160;
  const calculatedOtAmount = Math.round(hourlyRate * hours * rateMult);

  if (manualInp) manualInp.value = calculatedOtAmount;
}

async function submitOvertimeForm() {
  const empId = document.getElementById('otFormEmployeeSelect')?.value;
  const date = document.getElementById('otFormDate')?.value;
  const hours = Number(document.getElementById('otFormHours')?.value || 0);
  const rateType = document.getElementById('otFormRateType')?.value || '1.5';
  const amount = Number(document.getElementById('otFormManualAmount')?.value || 0);
  const reason = document.getElementById('otFormReason')?.value.trim();

  const emp = (cachedHrData.employees || []).find(e => e.id === empId);
  if (!emp || !date || hours <= 0) {
    showToast('Please select Employee, Date, and valid OT Hours', 'warning');
    return;
  }

  const payload = {
    employeeId: emp.id,
    employeeName: emp.fullName,
    date,
    hours,
    rateType,
    amount,
    reason,
    status: 'APPROVED'
  };

  try {
    const res = await fetch('/api/hr/overtime', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      closeModal('modalLogOvertime');
      await loadHrData();
      showToast(`Overtime logged for ${emp.fullName} (${hours} hrs = ${amount} ETB)`, 'success');
    } else {
      showToast('Failed to log overtime', 'error');
    }
  } catch (err) {
    showToast('Error logging overtime: ' + err.message, 'error');
  }
}

// =============================================================================
// LEAVE REQUEST & DUAL APPROVAL WORKFLOW LOGIC
// =============================================================================
function openLeaveRequestModal() {
  const select = document.getElementById('leaveFormEmployeeSelect');
  if (select) {
    const emps = cachedHrData.employees || [];
    select.innerHTML = emps.map(e => `
      <option value="${e.id}">${escapeHtml(e.employeeCode || 'EMP-1001')} - ${escapeHtml(e.fullName)}</option>
    `).join('');
  }
  recalcLeaveFormDays();
  openModal('modalRequestLeave');
}

function recalcLeaveFormDays() {
  const start = document.getElementById('leaveFormStartDate')?.value;
  const end = document.getElementById('leaveFormEndDate')?.value;
  const display = document.getElementById('leaveFormTotalDaysDisplay');

  if (start && end) {
    const d1 = new Date(start);
    const d2 = new Date(end);
    const diffTime = Math.abs(d2 - d1);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    if (display) display.textContent = `${diffDays} Days`;
  }
}

async function submitLeaveApplicationForm() {
  const empId = document.getElementById('leaveFormEmployeeSelect')?.value;
  const leaveType = document.getElementById('leaveFormType')?.value;
  const startDate = document.getElementById('leaveFormStartDate')?.value;
  const endDate = document.getElementById('leaveFormEndDate')?.value;
  const reason = document.getElementById('leaveFormReason')?.value.trim();

  const emp = (cachedHrData.employees || []).find(e => e.id === empId);
  if (!emp || !startDate || !endDate || !reason) {
    showToast('Please complete all required fields for leave application', 'warning');
    return;
  }

  const d1 = new Date(startDate);
  const d2 = new Date(endDate);
  const totalDays = Math.max(1, Math.ceil(Math.abs(d2 - d1) / (1000 * 60 * 60 * 24)) + 1);

  const payload = {
    employeeId: emp.id,
    employeeName: emp.fullName,
    leaveType,
    startDate,
    endDate,
    totalDays,
    reason,
    status: 'PENDING'
  };

  try {
    const res = await fetch('/api/hr/leave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      closeModal('modalRequestLeave');
      await loadHrData();
      showToast(`Leave request submitted for ${emp.fullName}. Pending HR & Admin approval.`, 'success');
    } else {
      showToast('Failed to submit leave request', 'error');
    }
  } catch (err) {
    showToast('Error submitting leave request: ' + err.message, 'error');
  }
}

async function approveLeaveRequest(leaveId) {
  try {
    const res = await fetch(`/api/hr/leave/${leaveId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'APPROVED' })
    });
    if (res.ok) {
      await loadHrData();
      showToast('Leave request approved by HR & Director!', 'success');
    } else {
      showToast('Failed to approve leave request', 'error');
    }
  } catch (err) {
    showToast('Error approving leave request: ' + err.message, 'error');
  }
}

async function updateDehabHrStatus(resource, id, status) {
  const res = await fetch(`/api/hr/${resource}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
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
      <button onclick="window.print()" style="padding:8px 16px;background:#0d6efd;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:bold">Print Sheet</button>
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
    </table></body></html>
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
      <button onclick="window.print()" style="padding:8px 16px;background:#0d6efd;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:bold">Print Profile</button>
    </div>
    <div class="grid">
      <div class="box"><strong>Personal Information</strong><br><br>Phone: ${emp.phone || '—'}<br>Gender: ${emp.gender || '—'}<br>National ID: ${emp.nationalId || '—'}<br>TIN #: ${emp.tinNumber || '—'}<br>Pension #: ${emp.pensionNumber || '—'}<br>Address: ${emp.address || '—'}</div>
      <div class="box"><strong>Job &amp; Compensation</strong><br><br>Type: ${emp.employmentType || 'PERMANENT'} (${emp.payType || 'SALARIED'})<br>Grade: ${emp.grade || '—'}<br>Hire Date: ${emp.hireDate || '—'}<br>Basic Salary: ${fmt(emp.basicSalary)} ETB<br>Monthly Allowance: ${fmt(emp.monthlyAllowance)} ETB<br>Comm./Container: ${fmt(emp.commissionPerContainer)} ETB</div>
      <div class="box"><strong>Bank &amp; Emergency Contact</strong><br><br>Bank: ${emp.bankName || '—'}<br>Account: ${emp.bankAccount || '—'}<br>Emergency Contact: ${emp.emergencyContact || '—'} (${emp.emergencyPhone || '—'})</div>
    </div></body></html>
  `);
  win.document.close();
}
