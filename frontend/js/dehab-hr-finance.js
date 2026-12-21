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
            <button onclick="openCreateEmployeeLoginModal('${e.id}')" title="${e.username ? `Login: ${escapeHtml(e.username)}` : 'Create Login Account'}" class="px-2 py-1 border ${e.username ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600'} rounded hover:bg-sky-50 text-[10px] font-bold cursor-pointer">${e.username ? '🔑 ' + escapeHtml(e.username) : '🔑 Login'}</button>
            ${e.registeredDevice?.deviceId ? `<button onclick="resetEmployeeDeviceLock('${e.id}','${escapeHtml(e.fullName || '').replace(/'/g, "\\'")}')" title="Bound to ${escapeHtml(e.registeredDevice.deviceId)} (${escapeHtml(e.registeredDevice.deviceLabel || '')}) — Click to reset phone lock" class="px-2 py-1 border border-amber-300 bg-amber-50 text-amber-800 rounded hover:bg-amber-100 text-[10px] font-bold cursor-pointer">📱 Reset</button>` : ''}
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

  const depts = cachedHrData?.departments || [];
  const grades = cachedHrData?.grades || [];

  const deptOpts = '<option value="">-- Select --</option>' + depts.map(d =>
    `<option value="${d.name}" ${emp && emp.department === d.name ? 'selected' : ''}>${d.name}</option>`
  ).join('');
  const gradeOpts = '<option value="">-- Select --</option>' + grades.map(g =>
    `<option value="${g.code}" ${emp && emp.grade === g.code ? 'selected' : ''}>${g.code} — ${g.title}</option>`
  ).join('');

  const roleOptionsList = (typeof systemRolesData !== 'undefined' && Array.isArray(systemRolesData) && systemRolesData.length > 0)
    ? systemRolesData.map(r => r.code)
    : ['EMPLOYEE', 'ADMIN', 'RECEPTION', 'OPERATIONS', 'HR', 'FINANCE', 'TRANSPORT'];
  const curLoginRole = (emp?.loginRole || 'EMPLOYEE').toUpperCase();
  const roleOptsHtml = roleOptionsList.map(rc => `<option value="${escapeHtml(rc)}" ${curLoginRole === rc ? 'selected' : ''}>${escapeHtml(rc)}</option>`).join('');

  document.getElementById('hrModalFields').innerHTML = `
    <div class="flex border-b border-slate-200 gap-1 mb-3 overflow-x-auto">
      <button type="button" onclick="switchDehabEmpTab('basic')" id="dehabEmpTabBtn-basic" class="px-3 py-2 text-xs font-bold border-b-2 border-[#0284c7] text-[#0284c7] cursor-pointer whitespace-nowrap">1. Basic Info</button>
      <button type="button" onclick="switchDehabEmpTab('job')" id="dehabEmpTabBtn-job" class="px-3 py-2 text-xs font-semibold text-slate-500 cursor-pointer whitespace-nowrap">2. Job &amp; Tax/Pension</button>
      <button type="button" onclick="switchDehabEmpTab('bank')" id="dehabEmpTabBtn-bank" class="px-3 py-2 text-xs font-semibold text-slate-500 cursor-pointer whitespace-nowrap">3. Emergency &amp; Bank</button>
      <button type="button" onclick="switchDehabEmpTab('login')" id="dehabEmpTabBtn-login" class="px-3 py-2 text-xs font-semibold text-slate-500 cursor-pointer whitespace-nowrap">4. Login &amp; Role</button>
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
        <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer"><input type="checkbox" id="dehabEmpTaxEx" ${emp?.taxExempt ? 'checked' : ''} class="accent-[#0284c7]"> Income Tax Exempt</label>
        <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer"><input type="checkbox" id="dehabEmpPenEx" ${emp?.pensionExempt ? 'checked' : ''} class="accent-[#0284c7]"> Pension Exempt (No 7%/11%)</label>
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

    <div id="dehabEmpTab-login" class="space-y-3 hidden">
      <div class="bg-sky-50 border border-sky-200 rounded-lg p-3 text-sky-900 text-[11px]">
        Create or link an ERP login directly from HR. Accounts created here automatically appear in <strong>Staff Accounts &amp; Roles</strong> for password resets &amp; role audits.
      </div>
      <label class="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
        <input type="checkbox" id="dehabEmpCreateLogin" ${emp?.username ? 'checked' : ''} class="w-4 h-4 accent-[#0284c7]">
        <span>Enable / Link System Login Account</span>
      </label>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Username</label><input id="dehabEmpLoginUser" value="${escapeHtml(emp?.username || '')}" placeholder="e.g. abebe.k" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono font-bold"></div>
        <div><label class="block font-bold mb-1">Password ${emp?.username ? '(leave blank to keep)' : '(min 4 chars)'}</label><input type="text" id="dehabEmpLoginPass" placeholder="${emp?.username ? '••••••••' : 'e.g. 123456'}" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono"></div>
      </div>
      <div>
        <label class="block font-bold mb-1">Access Role (Manage Roles in HR → Roles &amp; Permissions)</label>
        <select id="dehabEmpLoginRole" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white font-semibold">${roleOptsHtml}</select>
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
  ['basic', 'job', 'bank', 'login'].forEach(t => {
    document.getElementById(`dehabEmpTab-${t}`)?.classList.toggle('hidden', t !== tab);
    const btn = document.getElementById(`dehabEmpTabBtn-${t}`);
    if (btn) {
      btn.className = t === tab
        ? 'px-3 py-2 text-xs font-bold border-b-2 border-[#0284c7] text-[#0284c7] cursor-pointer whitespace-nowrap'
        : 'px-3 py-2 text-xs font-semibold text-slate-500 cursor-pointer whitespace-nowrap';
    }
  });
}

async function saveDehabEmployee() {
  const wtVal = document.getElementById('dehabEmpType').value;
  const commRate = Number(document.getElementById('dehabEmpComm')?.value || 0);
  const payType = wtVal === 'COMMISSION' ? 'COMMISSION' : (commRate > 0 ? 'BOTH' : 'SALARIED');
  const wantLogin = Boolean(document.getElementById('dehabEmpCreateLogin')?.checked);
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
  if (wantLogin) {
    payload.loginUsername = (document.getElementById('dehabEmpLoginUser')?.value || '').trim();
    payload.loginPassword = (document.getElementById('dehabEmpLoginPass')?.value || '').trim();
    payload.loginRole = document.getElementById('dehabEmpLoginRole')?.value || 'EMPLOYEE';
    if (!payload.loginUsername) return alert('Enter a Login Username in Tab 4 or uncheck Enable System Login.');
  }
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
  showToast(wantLogin ? '✅ Employee & login account saved!' : '✅ Employee saved!', 'success');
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

function getEthTodayClient() {
  const now = new Date();
  const eth = new Date(now.getTime() + 3 * 3600000);
  const pad = (n) => String(n).padStart(2, '0');
  return {
    dateStr: `${eth.getUTCFullYear()}-${pad(eth.getUTCMonth() + 1)}-${pad(eth.getUTCDate())}`,
    time24: `${pad(eth.getUTCHours())}:${pad(eth.getUTCMinutes())}`,
    hours: eth.getUTCHours(),
    minutes: eth.getUTCMinutes()
  };
}

function calcLateMinutesClient(checkIn) {
  if (!checkIn) return 0;
  const m = String(checkIn).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m) return 0;
  const totalIn = Number(m[1]) * 60 + Number(m[2]);
  return totalIn > 540 ? totalIn - 540 : 0; // 09:00 AM = 540 min
}

function calcWorkedHoursClient(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const m1 = String(checkIn).trim().match(/^(\d{1,2}):(\d{2})/);
  const m2 = String(checkOut).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m1 || !m2) return 0;
  const min1 = Number(m1[1]) * 60 + Number(m1[2]);
  const min2 = Number(m2[1]) * 60 + Number(m2[2]);
  if (min2 <= min1) return 0;
  return Math.round(((min2 - min1) / 60) * 100) / 100;
}

function switchAttendanceTab(tab) {
  activeAttendanceTab = tab;
  const tabs = [
    { key: 'scanner', pane: 'attPaneScanner', btn: 'attTabScanner' },
    { key: 'rollcall', pane: 'attPaneRollcall', btn: 'attTabRollcall' },
    { key: 'summary', pane: 'attPaneSummary', btn: 'attTabSummary' }
  ];
  tabs.forEach(t => {
    document.getElementById(t.pane)?.classList.toggle('hidden', t.key !== tab);
    const btn = document.getElementById(t.btn);
    if (btn) {
      btn.className = t.key === tab
        ? 'px-3.5 py-1.5 font-bold rounded-md bg-white text-[#0284c7] shadow-2xs cursor-pointer'
        : 'px-3.5 py-1.5 font-semibold rounded-md text-slate-600 hover:text-slate-900 cursor-pointer';
    }
  });
  renderAttendanceViews();
}

let cachedOfficeStation = null;

function renderOfficeStationCodes(station) {
  if (!station) return;
  cachedOfficeStation = station;
  const code = station.stationCode || '';
  const codeEl = document.getElementById('officeStationCodeText');
  const nameEl = document.getElementById('officeStationNameLabel');
  const lockChk = document.getElementById('officeDeviceLockToggle');
  if (codeEl) codeEl.textContent = code || '—';
  if (nameEl) nameEl.textContent = station.stationName || 'Nohada Trading PLC — Addis Head Office';
  if (lockChk) lockChk.checked = station.requireDeviceLock !== false;

  const qrBox = document.getElementById('officeStationQrBox');
  if (qrBox && code) {
    qrBox.innerHTML = '';
    if (window.QRCode) {
      new QRCode(qrBox, { text: code, width: 112, height: 112, colorDark: '#0f172a', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
    } else {
      qrBox.innerHTML = `<span class="text-[10px] font-mono text-slate-500">${escapeHtml(code)}</span>`;
    }
  }

  const bcSvg = document.getElementById('officeStationBarcodeSvg');
  if (bcSvg && code && window.JsBarcode) {
    try {
      JsBarcode(bcSvg, code, { format: 'CODE128', lineColor: '#0f172a', width: 1.5, height: 42, displayValue: false, margin: 2 });
    } catch (e) {}
  }
}

async function loadOfficeAttendanceStation(force = false) {
  if (!force && cachedOfficeStation && cachedOfficeStation.stationCode) {
    renderOfficeStationCodes(cachedOfficeStation);
    return cachedOfficeStation;
  }
  try {
    const res = await fetch('/api/hr/attendance/station');
    if (!res.ok) return null;
    const data = await res.json();
    if (data.station) renderOfficeStationCodes(data.station);
    return data.station;
  } catch (err) {
    console.warn('Error loading office attendance station:', err);
    return null;
  }
}

async function regenerateOfficeAttendanceCode() {
  if (!confirm('Generate a new Office Attendance QR & Barcode? Any old printed poster will stop working immediately.')) return;
  try {
    const res = await fetch('/api/hr/attendance/station/regenerate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updatedBy: currentStaffUser?.displayName || currentStaffUser?.username || 'HR' })
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || 'Failed to regenerate code', 'error');
    renderOfficeStationCodes(data.station);
    showToast(`✅ New Office Attendance Code generated: ${data.station.stationCode}`, 'success');
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

async function toggleOfficeDeviceLock(checked) {
  try {
    const res = await fetch('/api/hr/attendance/station/regenerate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keepCode: true, requireDeviceLock: Boolean(checked) })
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || 'Failed to update device lock', 'error');
    renderOfficeStationCodes(data.station);
    showToast(checked ? '🔒 1-Phone Device Lock ENABLED' : 'Device Lock disabled', 'info');
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

function printOfficeAttendancePoster() {
  if (!cachedOfficeStation?.stationCode) return showToast('Office Attendance Code not loaded yet.', 'warning');
  const code = cachedOfficeStation.stationCode;
  const stationName = cachedOfficeStation.stationName || 'Nohada Trading PLC — Head Office';
  const qrBox = document.getElementById('officeStationQrBox');
  const qrCanvas = qrBox?.querySelector('canvas');
  const qrImg = qrBox?.querySelector('img');
  const qrSrc = qrCanvas ? qrCanvas.toDataURL('image/png') : (qrImg?.src || '');
  const bcSvg = document.getElementById('officeStationBarcodeSvg')?.outerHTML || '';

  const win = window.open('', '_blank', 'width=820,height=1000');
  if (!win) return alert('Allow pop-ups to print the Office Attendance Poster.');
  win.document.write(`<!DOCTYPE html><html><head><title>Office Attendance Poster — ${escapeHtml(code)}</title>
    <style>body{font-family:Arial,sans-serif;text-align:center;padding:40px;color:#0f172a;margin:0;}
    .card{border:3px solid #0284c7;border-radius:16px;padding:36px;max-width:640px;margin:0 auto;}
    .logo{width:72px;height:72px;object-fit:contain;margin-bottom:8px;}
    h1{margin:6px 0;font-size:26px;color:#0f172a;} .sub{color:#475569;font-size:14px;margin-bottom:24px;}
    .qr-wrap{margin:18px auto;padding:18px;border:2px dashed #cbd5e1;border-radius:12px;display:inline-block;background:#fff;}
    .qr-wrap img{width:240px;height:240px;display:block;}
    .code{font-family:monospace;font-size:20px;font-weight:bold;color:#0284c7;background:#f0f9ff;border:1px solid #bae6fd;padding:8px 20px;border-radius:8px;display:inline-block;margin:14px 0;}
    .steps{text-align:left;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 24px;margin-top:20px;font-size:14px;line-height:1.7;}
    @media print{button{display:none!important;}}</style></head><body>
    <div class="card">
      <img src="/assets/logo.png" class="logo" alt="Nohada" onerror="this.style.display='none'">
      <h1>NOHADA TRADING PLC</h1>
      <div class="sub"><strong>Daily Staff Attendance Check-In / Check-Out</strong><br>${escapeHtml(stationName)}</div>
      <div class="qr-wrap">${qrSrc ? `<img src="${qrSrc}" alt="QR Code">` : ''}</div>
      <div>${bcSvg}</div>
      <div class="code">${escapeHtml(code)}</div>
      <div class="steps">
        <strong>How to Sign Attendance (መመሪያ):</strong>
        <ol style="margin:6px 0 0 18px;padding:0;">
          <li>Log in to the Nohada ERP with <strong>your own account</strong> on <strong>your own phone</strong>.</li>
          <li>Open <strong>My Portal</strong> &rarr; tap <strong>Scan Office Attendance Code</strong>.</li>
          <li>Point your camera at this QR/Barcode (1st scan = Check-In · 2nd scan = Check-Out).</li>
        </ol>
        <div style="margin-top:10px;font-size:12px;color:#b45309;"><strong>Note:</strong> Each employee account is locked to one personal phone (Device ID). Do not scan for another staff member.</div>
      </div>
    </div>
    <script>setTimeout(()=>window.print(),350);</script></body></html>`);
  win.document.close();
}

async function resetEmployeeDeviceLock(empId, empName) {
  if (!confirm(`Reset registered phone lock for ${empName}? They will be able to bind a new phone on their next scan.`)) return;
  try {
    const res = await fetch(`/api/hr/employees/${empId}/device`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || 'Failed to reset device lock', 'error');
    showToast(`✅ ${data.message}`, 'success');
    await loadHrData();
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

function filterHrQuickAttDropdown() {
  const inp = document.getElementById('hrQuickAttInput');
  const dd = document.getElementById('hrQuickAttDropdown');
  if (!inp || !dd) return;
  const q = inp.value.trim().toLowerCase();
  const today = document.getElementById('hrAttDateInput')?.value || getEthTodayClient().dateStr;
  const emps = (cachedHrData.employees || []).filter(e => {
    if ((e.status || 'ACTIVE').toUpperCase() === 'INACTIVE') return false;
    if (!q) return true;
    return (e.fullName || '').toLowerCase().includes(q) || (e.employeeCode || '').toLowerCase().includes(q) || (e.department || '').toLowerCase().includes(q);
  }).slice(0, 12);

  if (emps.length === 0) {
    dd.innerHTML = `<div class="px-3 py-2.5 text-slate-400">No matching employee found.</div>`;
  } else {
    dd.innerHTML = emps.map(e => {
      const log = (cachedHrData.attendance || []).find(a => a.date === today && ((a.employeeId && a.employeeId === e.id) || (a.employeeName || '').toLowerCase() === (e.fullName || '').toLowerCase()));
      const badge = !log ? '<span class="text-[10px] font-bold text-slate-400">Not In</span>'
        : log.checkOut ? `<span class="text-[10px] font-bold text-emerald-700">${log.checkIn}–${log.checkOut}</span>`
        : `<span class="text-[10px] font-bold text-sky-700">In ${log.checkIn}</span>`;
      const label = `${e.employeeCode || 'EMP'} — ${e.fullName}`;
      return `<button type="button" onmousedown="selectHrQuickAttEmployee('${e.id}','${escapeHtml(label).replace(/'/g, "\\'")}')" class="w-full text-left px-3 py-2 hover:bg-sky-50 flex items-center justify-between gap-2 cursor-pointer">
        <div class="min-w-0">
          <div class="font-bold text-slate-900 truncate">${escapeHtml(e.fullName)}</div>
          <div class="text-[10px] text-slate-500 font-mono">${escapeHtml(e.employeeCode || 'EMP')} · ${escapeHtml(e.department || 'Staff')}</div>
        </div>
        <div class="shrink-0">${badge}</div>
      </button>`;
    }).join('');
  }
  dd.classList.remove('hidden');
}

function selectHrQuickAttEmployee(empId, label) {
  const hid = document.getElementById('hrQuickAttSelectedId');
  const inp = document.getElementById('hrQuickAttInput');
  const dd = document.getElementById('hrQuickAttDropdown');
  if (hid) hid.value = empId;
  if (inp) inp.value = label;
  if (dd) dd.classList.add('hidden');
}

async function submitHrQuickAttendance() {
  const inp = document.getElementById('hrQuickAttInput');
  const hid = document.getElementById('hrQuickAttSelectedId');
  const dd = document.getElementById('hrQuickAttDropdown');
  const query = inp?.value?.trim() || '';
  const employeeId = hid?.value?.trim() || '';
  if (!query && !employeeId) return showToast('Enter Employee Name or Employee Number (e.g. EMP-001).', 'warning');

  const eth = getEthTodayClient();
  const res = await fetch('/api/hr/attendance/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employeeId,
      query,
      code: query,
      time24: eth.time24,
      ethiopiaDate: document.getElementById('hrAttDateInput')?.value || eth.dateStr,
      signedBy: currentStaffUser?.displayName || currentStaffUser?.username || 'HR'
    })
  });

  const data = await res.json();
  if (!res.ok) return showToast(data.error || 'Sign-in failed', 'error');

  if (inp) inp.value = '';
  if (hid) hid.value = '';
  if (dd) dd.classList.add('hidden');
  const actionLabel = data.action === 'CHECK_OUT' ? 'CHECK-OUT' : 'CHECK-IN';
  const empName = data.employee?.fullName || data.log?.employeeName || query;
  const st = data.log?.status || 'PRESENT';
  showToast(`✅ ${empName}: ${actionLabel} at ${data.time} GMT+3 (${st})`, 'success');
  await loadHrData();
}

async function scanDehabAttendance() {
  return submitHrQuickAttendance();
}

function onRollcallTimeChange(el) {
  const tr = el?.closest('tr');
  if (!tr) return;
  const stSel = tr.querySelector('.rc-status');
  const inInp = tr.querySelector('.rc-in');
  const outInp = tr.querySelector('.rc-out');
  const lateInp = tr.querySelector('.rc-late');
  const hrsEl = tr.querySelector('.rc-hrs');
  const st = (stSel?.value || 'PRESENT').toUpperCase();
  const isOff = ['ABSENT', 'ON_LEAVE', 'HOLIDAY'].includes(st);
  if (inInp) inInp.disabled = isOff;
  if (outInp) outInp.disabled = isOff;
  if (lateInp) lateInp.disabled = isOff;
  if (isOff) {
    if (lateInp) lateInp.value = 0;
    if (hrsEl) hrsEl.textContent = '0.00 h';
    return;
  }
  const lateMin = calcLateMinutesClient(inInp?.value || '');
  if (el.classList.contains('rc-in') || el.classList.contains('rc-status')) {
    if (lateInp) lateInp.value = lateMin;
    if (st === 'PRESENT' && lateMin > 0 && stSel && el.classList.contains('rc-in')) {
      stSel.value = 'LATE';
    }
  }
  const hrs = calcWorkedHoursClient(inInp?.value || '', outInp?.value || '');
  if (hrsEl) hrsEl.textContent = `${hrs.toFixed(2)} h`;
}

function markAllAttendancePresent() {
  if (activeAttendanceTab !== 'rollcall') switchAttendanceTab('rollcall');
  const rows = document.querySelectorAll('#hrAttRollBody tr[data-emp-id]');
  if (!rows.length) return showToast('No active employees to mark.', 'warning');
  rows.forEach(tr => {
    const stSel = tr.querySelector('.rc-status');
    const inInp = tr.querySelector('.rc-in');
    const outInp = tr.querySelector('.rc-out');
    const lateInp = tr.querySelector('.rc-late');
    const hrsEl = tr.querySelector('.rc-hrs');
    if (stSel) stSel.value = 'PRESENT';
    if (inInp) { inInp.disabled = false; inInp.value = '08:30'; }
    if (outInp) { outInp.disabled = false; outInp.value = '17:30'; }
    if (lateInp) { lateInp.disabled = false; lateInp.value = 0; }
    if (hrsEl) hrsEl.textContent = '9.00 h';
  });
  showToast('All visible employees marked PRESENT (08:30–17:30). Click "Save Attendance" to persist.', 'info');
}

function copyYesterdayAttendance() {
  const dateInp = document.getElementById('hrAttDateInput');
  const curDateStr = dateInp?.value || getEthTodayClient().dateStr;
  const parts = curDateStr.split('-').map(Number);
  if (parts.length !== 3) return;
  const prev = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  prev.setUTCDate(prev.getUTCDate() - 1);
  const pad = (n) => String(n).padStart(2, '0');
  const yestStr = `${prev.getUTCFullYear()}-${pad(prev.getUTCMonth() + 1)}-${pad(prev.getUTCDate())}`;
  const yestLogs = (cachedHrData.attendance || []).filter(a => a.date === yestStr);
  if (!yestLogs.length) return showToast(`No attendance records found for ${yestStr}.`, 'warning');

  if (activeAttendanceTab !== 'rollcall') switchAttendanceTab('rollcall');
  let applied = 0;
  document.querySelectorAll('#hrAttRollBody tr[data-emp-id]').forEach(tr => {
    const empId = tr.dataset.empId;
    const empName = (tr.dataset.empName || '').toLowerCase();
    const match = yestLogs.find(a => (empId && a.employeeId === empId) || (a.employeeName || '').toLowerCase() === empName);
    if (!match) return;
    const stSel = tr.querySelector('.rc-status');
    const inInp = tr.querySelector('.rc-in');
    const outInp = tr.querySelector('.rc-out');
    const lateInp = tr.querySelector('.rc-late');
    const noteInp = tr.querySelector('.rc-notes');
    if (stSel) stSel.value = match.status === 'PRESENT_OFFICE' ? 'PRESENT' : (match.status || 'PRESENT');
    if (inInp) inInp.value = match.checkIn || '';
    if (outInp) outInp.value = match.checkOut || '';
    if (lateInp) lateInp.value = Number(match.lateMinutes || 0);
    if (noteInp) noteInp.value = match.notes || '';
    onRollcallTimeChange(stSel);
    applied++;
  });
  showToast(`Copied ${applied} employee log(s) from ${yestStr}. Click "Save Attendance" to save.`, 'success');
}

async function saveDailyRollcallAttendance() {
  const dateInp = document.getElementById('hrAttDateInput');
  const attDate = dateInp?.value || getEthTodayClient().dateStr;
  const rows = Array.from(document.querySelectorAll('#hrAttRollBody tr[data-emp-id]'));
  if (!rows.length) {
    if (activeAttendanceTab !== 'rollcall') switchAttendanceTab('rollcall');
    return showToast('Open Daily Roll-Call tab and review rows before saving.', 'info');
  }
  const records = rows.map(tr => ({
    employeeId: tr.dataset.empId || '',
    employeeName: tr.dataset.empName || '',
    status: tr.querySelector('.rc-status')?.value || 'PRESENT',
    checkIn: tr.querySelector('.rc-in')?.value || '',
    checkOut: tr.querySelector('.rc-out')?.value || '',
    lateMinutes: Number(tr.querySelector('.rc-late')?.value || 0),
    notes: tr.querySelector('.rc-notes')?.value?.trim() || ''
  }));
  const syncAbsents = Boolean(document.getElementById('attSyncAbsentsChk')?.checked);

  try {
    const res = await fetch('/api/hr/attendance/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: attDate, records, syncAbsents })
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || 'Failed to save attendance', 'error');
    const syncMsg = data.syncedAbsences > 0 ? ` (${data.syncedAbsences} absent synced to Absence Tracking)` : '';
    showToast(`✅ Saved attendance for ${data.count} employee(s) on ${attDate}${syncMsg}`, 'success');
    await loadHrData();
  } catch (err) {
    showToast('Error saving attendance: ' + err.message, 'error');
  }
}

function exportHrAttendanceCsv() {
  if (typeof downloadCsv !== 'function') return;
  const eth = getEthTodayClient();
  if (activeAttendanceTab === 'summary') {
    const month = document.getElementById('hrAttSumMonth')?.value || eth.dateStr.slice(0, 7);
    const deptF = (document.getElementById('hrAttSumDept')?.value || '').toLowerCase();
    const emps = (cachedHrData.employees || []).filter(e => !deptF || (e.department || '').toLowerCase() === deptF);
    const headers = ['CODE', 'EMPLOYEE', 'DEPARTMENT', 'PRESENT', 'LATE', 'ABSENT', 'HALF DAY', 'ON LEAVE', 'TOTAL LATE (MIN)', 'TOTAL WORKED HRS'];
    const rows = emps.map(e => {
      const logs = (cachedHrData.attendance || []).filter(a => ((a.employeeId && a.employeeId === e.id) || (a.employeeName || '').toLowerCase() === (e.fullName || '').toLowerCase()) && String(a.date || '').startsWith(month));
      return [
        e.employeeCode || '', e.fullName || '', e.department || '',
        logs.filter(a => ['PRESENT', 'PRESENT_OFFICE', 'FIELD_PORT'].includes((a.status || '').toUpperCase())).length,
        logs.filter(a => (a.status || '').toUpperCase() === 'LATE').length,
        logs.filter(a => (a.status || '').toUpperCase() === 'ABSENT').length,
        logs.filter(a => (a.status || '').toUpperCase() === 'HALF_DAY').length,
        logs.filter(a => (a.status || '').toUpperCase() === 'ON_LEAVE').length,
        logs.reduce((s, a) => s + Number(a.lateMinutes || 0), 0),
        logs.reduce((s, a) => s + Number(a.workedHours || 0), 0).toFixed(2)
      ];
    });
    return downloadCsv(`nohada_hr_attendance_summary_${month}.csv`, headers, rows);
  }
  const attDate = document.getElementById('hrAttDateInput')?.value || eth.dateStr;
  const list = (cachedHrData.attendance || []).filter(a => a.date === attDate);
  const headers = ['DATE', 'CODE', 'EMPLOYEE', 'STATUS', 'CHECK IN', 'CHECK OUT', 'LATE (MIN)', 'WORKED HRS', 'LOCATION', 'NOTES'];
  const rows = list.map(a => [a.date, a.employeeCode || '', a.employeeName || '', a.status || '', a.checkIn || '', a.checkOut || '', a.lateMinutes || 0, a.workedHours || 0, a.location || a.portLocation || '', a.notes || '']);
  downloadCsv(`nohada_hr_attendance_${attDate}.csv`, headers, rows);
}

function renderAttendanceViews() {
  const eth = getEthTodayClient();
  const dateInp = document.getElementById('hrAttDateInput');
  if (dateInp && !dateInp.value) dateInp.value = eth.dateStr;
  const today = dateInp?.value || eth.dateStr;

  const monthInp = document.getElementById('hrAttSumMonth');
  if (monthInp && !monthInp.value) monthInp.value = eth.dateStr.slice(0, 7);

  const deptSel = document.getElementById('hrAttSumDept');
  if (deptSel) {
    const curD = deptSel.value;
    deptSel.innerHTML = `<option value="">All Departments</option>` + (cachedHrData.departments || []).map(d => `<option value="${escapeHtml(d.name)}">${escapeHtml(d.name)}</option>`).join('');
    deptSel.value = curD;
  }

  const q = (document.getElementById('hrAttSearch')?.value || '').toLowerCase().trim();
  const allDateLogs = (cachedHrData.attendance || []).filter(a => a.date === today);

  // KPI Cards for selected date
  const presentCnt = allDateLogs.filter(a => ['PRESENT', 'PRESENT_OFFICE', 'FIELD_PORT'].includes((a.status || '').toUpperCase())).length;
  const lateLogs = allDateLogs.filter(a => (a.status || '').toUpperCase() === 'LATE');
  const totalLateDay = allDateLogs.reduce((s, a) => s + Number(a.lateMinutes || 0), 0);
  const absentCnt = allDateLogs.filter(a => (a.status || '').toUpperCase() === 'ABSENT').length;
  const leaveCnt = allDateLogs.filter(a => (a.status || '').toUpperCase() === 'ON_LEAVE').length;
  if (document.getElementById('attKpiPresent')) document.getElementById('attKpiPresent').textContent = presentCnt;
  if (document.getElementById('attKpiLate')) document.getElementById('attKpiLate').textContent = lateLogs.length;
  if (document.getElementById('attKpiLateSub')) document.getElementById('attKpiLateSub').textContent = `${totalLateDay} min total late`;
  if (document.getElementById('attKpiAbsent')) document.getElementById('attKpiAbsent').textContent = absentCnt;
  if (document.getElementById('attKpiLeave')) document.getElementById('attKpiLeave').textContent = leaveCnt;

  const todayLogs = allDateLogs.filter(a =>
    !q || (a.employeeName || '').toLowerCase().includes(q) || (a.employeeCode || '').toLowerCase().includes(q) || (a.location || a.portLocation || '').toLowerCase().includes(q)
  );

  if (document.getElementById('attTodayLogsTitle')) {
    document.getElementById('attTodayLogsTitle').textContent = `Attendance Logs — ${today} (${todayLogs.length})`;
  }

  const attHead = document.getElementById('hrAttHead');
  const attBody = document.getElementById('hrAttBody');
  loadOfficeAttendanceStation(false);
  if (attHead && attBody) {
    attHead.innerHTML = `<tr>
      <th>Employee</th><th>Check In / Out</th><th class="text-center">Late (m)</th><th class="text-center">Worked</th><th>Status</th><th>Device / Method</th><th class="text-right">Actions</th>
    </tr>`;
    attBody.innerHTML = todayLogs.length === 0
      ? `<tr><td colspan="7" class="py-8 text-center text-slate-400">No attendance logs recorded for ${today}.</td></tr>`
      : todayLogs.map(a => {
        const st = (a.status || 'PRESENT').toUpperCase();
        const stCls = ['PRESENT', 'PRESENT_OFFICE', 'FIELD_PORT'].includes(st) ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
          : st === 'LATE' ? 'bg-amber-50 border-amber-200 text-amber-800'
          : st === 'ABSENT' ? 'bg-rose-50 border-rose-200 text-rose-700'
          : st === 'ON_LEAVE' ? 'bg-sky-50 border-sky-200 text-[#0284c7]'
          : 'bg-slate-100 border-slate-200 text-slate-700';
        const hrs = a.workedHours !== undefined ? Number(a.workedHours) : calcWorkedHoursClient(a.checkIn, a.checkOut);
        const methodHtml = a.checkInMethod === 'SELF_SCAN' && a.deviceId
          ? `<div class="text-[10px] font-bold text-[#0284c7]">📱 Self Scan</div><div class="text-[10px] font-mono text-slate-600">${escapeHtml(a.deviceId)}</div><div class="text-[9px] text-slate-400">${escapeHtml(a.deviceLabel || '')}</div>`
          : `<div class="text-[10px] font-bold text-slate-700">👤 HR Signed</div><div class="text-[10px] text-slate-400">${escapeHtml(a.signedBy || a.location || 'Office')}</div>`;
        return `<tr class="hover:bg-slate-50">
          <td><div class="font-bold text-slate-900">${escapeHtml(a.employeeName)}</div><div class="text-[10px] font-mono text-slate-400">${escapeHtml(a.employeeCode || '')}</div></td>
          <td class="font-mono font-semibold whitespace-nowrap">${escapeHtml(a.checkIn || '—')} ${a.checkOut ? `→ ${escapeHtml(a.checkOut)}` : ''}</td>
          <td class="text-center font-bold ${Number(a.lateMinutes || 0) > 0 ? 'text-amber-700' : 'text-slate-400'}">${Number(a.lateMinutes || 0)}</td>
          <td class="text-center font-mono text-slate-700">${hrs > 0 ? `${hrs.toFixed(2)}h` : '—'}</td>
          <td><span class="px-2 py-0.5 rounded border text-[10px] font-bold ${stCls}">${st}</span></td>
          <td>${methodHtml}</td>
          <td class="text-right whitespace-nowrap space-x-2">
            <button type="button" onclick="openHrModal('attendance','${a.id}')" class="text-[#0284c7] hover:underline font-bold cursor-pointer">Edit</button>
            <button type="button" onclick="deleteHrItem('attendance','${a.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
          </td>
        </tr>`;
      }).join('');
  }

  // Tab 2: Daily Roll-Call (Active employees, searchable)
  const rollHead = document.getElementById('hrAttRollHead');
  const rollBody = document.getElementById('hrAttRollBody');
  if (rollHead && rollBody) {
    rollHead.innerHTML = `<tr>
      <th>Employee</th><th class="text-center">Status</th><th class="text-center">Check In</th><th class="text-center">Check Out</th><th class="text-center">Late (m)</th><th class="text-center">Worked</th><th>Notes</th>
    </tr>`;
    const emps = (cachedHrData.employees || []).filter(e => {
      if ((e.status || 'ACTIVE').toUpperCase() === 'INACTIVE') return false;
      if (!q) return true;
      return (e.fullName || '').toLowerCase().includes(q) || (e.employeeCode || '').toLowerCase().includes(q) || (e.department || '').toLowerCase().includes(q);
    });
    rollBody.innerHTML = emps.length === 0
      ? `<tr><td colspan="7" class="py-8 text-center text-slate-400">No active employees found.</td></tr>`
      : emps.map(e => {
        const log = allDateLogs.find(a => (a.employeeId && a.employeeId === e.id) || (a.employeeName || '').toLowerCase() === (e.fullName || '').toLowerCase()) || {};
        const rawSt = (log.status || 'PRESENT').toUpperCase();
        const status = rawSt === 'PRESENT_OFFICE' ? 'PRESENT' : rawSt;
        const isOff = ['ABSENT', 'ON_LEAVE', 'HOLIDAY'].includes(status);
        const hrs = isOff ? 0 : (log.workedHours !== undefined ? Number(log.workedHours) : calcWorkedHoursClient(log.checkIn || '08:30', log.checkOut || '17:30'));
        return `<tr class="hover:bg-slate-50" data-emp-id="${escapeHtml(e.id)}" data-emp-name="${escapeHtml(e.fullName)}">
          <td>
            <div class="font-bold text-slate-900">${escapeHtml(e.fullName)}</div>
            <div class="text-[10px] text-slate-400 font-mono">${escapeHtml(e.employeeCode || 'EMP')} · ${escapeHtml(e.department || 'Staff')}</div>
          </td>
          <td class="text-center">
            <select onchange="onRollcallTimeChange(this)" class="rc-status border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold bg-white text-slate-900">
              <option value="PRESENT" ${status === 'PRESENT' ? 'selected' : ''}>Present</option>
              <option value="FIELD_PORT" ${status === 'FIELD_PORT' ? 'selected' : ''}>Field / Port</option>
              <option value="LATE" ${status === 'LATE' ? 'selected' : ''}>Late</option>
              <option value="HALF_DAY" ${status === 'HALF_DAY' ? 'selected' : ''}>Half Day</option>
              <option value="ABSENT" ${status === 'ABSENT' ? 'selected' : ''}>Absent</option>
              <option value="ON_LEAVE" ${status === 'ON_LEAVE' ? 'selected' : ''}>On Leave</option>
              <option value="HOLIDAY" ${status === 'HOLIDAY' ? 'selected' : ''}>Holiday</option>
            </select>
          </td>
          <td class="text-center"><input type="time" onchange="onRollcallTimeChange(this)" value="${isOff ? '' : (log.checkIn || '08:30')}" ${isOff ? 'disabled' : ''} class="rc-in border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold text-slate-800"></td>
          <td class="text-center"><input type="time" onchange="onRollcallTimeChange(this)" value="${isOff ? '' : (log.checkOut || '17:30')}" ${isOff ? 'disabled' : ''} class="rc-out border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold text-slate-800"></td>
          <td class="text-center"><input type="number" min="0" value="${Number(log.lateMinutes || 0)}" ${isOff ? 'disabled' : ''} class="rc-late border border-slate-300 rounded px-2 py-1 text-xs w-16 text-center font-bold text-amber-700"></td>
          <td class="text-center font-mono text-[11px] font-semibold text-slate-600 rc-hrs">${hrs.toFixed(2)} h</td>
          <td><input type="text" placeholder="Notes..." value="${escapeHtml(log.notes || '')}" class="rc-notes border border-slate-300 rounded px-2.5 py-1 text-xs w-full"></td>
        </tr>`;
      }).join('');
  }

  // Tab 3: Monthly Summary (Real counts — NO || 1 bug, NO 'Mechanic' fallback)
  const sumHead = document.getElementById('hrAttSumHead');
  const sumBody = document.getElementById('hrAttSumBody');
  if (sumHead && sumBody) {
    sumHead.innerHTML = `<tr>
      <th>Code</th><th>Employee</th><th>Department</th><th class="text-center">Present</th><th class="text-center">Late</th><th class="text-center">Absent</th><th class="text-center">Half-Day</th><th class="text-center">On Leave</th><th class="text-right">Late (m)</th><th class="text-right">Worked Hrs</th>
    </tr>`;
    const curMonth = monthInp?.value || eth.dateStr.slice(0, 7);
    const deptF = (deptSel?.value || '').toLowerCase();
    const emps = (cachedHrData.employees || []).filter(e => {
      if (deptF && (e.department || '').toLowerCase() !== deptF) return false;
      if (!q) return true;
      return (e.fullName || '').toLowerCase().includes(q) || (e.employeeCode || '').toLowerCase().includes(q) || (e.department || '').toLowerCase().includes(q);
    });

    sumBody.innerHTML = emps.length === 0
      ? `<tr><td colspan="10" class="py-8 text-center text-slate-400">No employees match your filter.</td></tr>`
      : emps.map(e => {
        const logs = (cachedHrData.attendance || []).filter(a => ((a.employeeId && a.employeeId === e.id) || (a.employeeName || '').toLowerCase() === (e.fullName || '').toLowerCase()) && String(a.date || '').startsWith(curMonth));
        const p = logs.filter(a => ['PRESENT', 'PRESENT_OFFICE', 'FIELD_PORT'].includes((a.status || '').toUpperCase())).length;
        const l = logs.filter(a => (a.status || '').toUpperCase() === 'LATE').length;
        const ab = logs.filter(a => (a.status || '').toUpperCase() === 'ABSENT').length;
        const half = logs.filter(a => (a.status || '').toUpperCase() === 'HALF_DAY').length;
        const lv = logs.filter(a => (a.status || '').toUpperCase() === 'ON_LEAVE').length;
        const totalLateMin = logs.reduce((s, a) => s + Number(a.lateMinutes || 0), 0);
        const totalHrs = logs.reduce((s, a) => s + Number(a.workedHours || 0), 0);

        return `<tr class="hover:bg-slate-50">
          <td class="font-mono font-bold text-[#0284c7]">${escapeHtml(e.employeeCode || 'EMP')}</td>
          <td class="font-bold text-slate-900">${escapeHtml(e.fullName)}</td>
          <td class="text-slate-600">${escapeHtml(e.department || '—')}</td>
          <td class="text-center text-emerald-700 font-bold">${p}</td>
          <td class="text-center text-amber-600 font-bold">${l}</td>
          <td class="text-center text-rose-600 font-bold">${ab}</td>
          <td class="text-center text-sky-600 font-bold">${half}</td>
          <td class="text-center text-indigo-600 font-bold">${lv}</td>
          <td class="text-right font-mono font-bold ${totalLateMin > 0 ? 'text-rose-600' : 'text-slate-400'}">${totalLateMin}</td>
          <td class="text-right font-mono font-semibold text-slate-700">${totalHrs.toFixed(1)}h</td>
        </tr>`;
      }).join('');
  }
  if (typeof refreshIcons === 'function') refreshIcons();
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
  const baseSalary = Number(emp?.basicSalary || emp?.baseSalary || 0);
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

// =============================================================================
// EMPLOYEE LOGIN CREATION (Self-Service Linking)
// =============================================================================
function openCreateEmployeeLoginModal(empId) {
  const emp = (cachedHrData.employees || []).find(e => e.id === empId);
  if (!emp) return;
  const suggested = emp.username || (emp.employeeCode || emp.fullName || 'staff').toLowerCase().replace(/[^a-z0-9]/g, '');
  const modal = ensureDehabOverlayModal();
  modal.innerHTML = `
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden">
      <div class="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 class="text-sm font-extrabold text-slate-900">Employee Login Account</h3>
          <p class="text-[11px] text-slate-500">${escapeHtml(emp.fullName)} (${escapeHtml(emp.employeeCode || 'EMP')})</p>
        </div>
        <button type="button" onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer">&times;</button>
      </div>
      <div class="p-5 space-y-3 text-xs">
        <div class="bg-sky-50 border border-sky-200 rounded-lg p-3 text-sky-900">
          Creates/updates a login linked to this employee so they can see <strong>My Portal</strong> (personal attendance, leave request status &amp; payslips).
        </div>
        <div>
          <label class="block font-bold mb-1">Username *</label>
          <input id="empLoginUsername" value="${escapeHtml(suggested)}" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono font-bold">
        </div>
        <div>
          <label class="block font-bold mb-1">Password * (min 4 chars)</label>
          <input id="empLoginPassword" type="text" value="" placeholder="Enter password" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono">
        </div>
        <div>
          <label class="block font-bold mb-1">Portal Role</label>
          <select id="empLoginRole" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white font-semibold">
            <option value="EMPLOYEE">EMPLOYEE (Self-Service &amp; Chat only)</option>
            <option value="OPERATIONS">OPERATIONS (+ My Portal)</option>
            <option value="RECEPTION">RECEPTION (+ My Portal)</option>
            <option value="FINANCE">FINANCE (+ My Portal)</option>
            <option value="HR">HR (+ My Portal)</option>
            <option value="TRANSPORT">TRANSPORT (+ My Portal)</option>
          </select>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="px-4 py-2 rounded-lg border border-slate-300 font-bold text-slate-700 cursor-pointer">Cancel</button>
          <button type="button" onclick="submitCreateEmployeeLogin('${emp.id}')" class="px-4 py-2 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold cursor-pointer">Save Login</button>
        </div>
      </div>
    </div>`;
  modal.classList.remove('hidden');
}

async function submitCreateEmployeeLogin(empId) {
  const username = document.getElementById('empLoginUsername')?.value?.trim();
  const password = document.getElementById('empLoginPassword')?.value || '';
  const role = document.getElementById('empLoginRole')?.value || 'EMPLOYEE';
  if (!username || password.length < 4) return alert('Username and password (min 4 characters) are required.');
  try {
    const res = await fetch(`/api/hr/employees/${empId}/create-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, role })
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || 'Failed to save login');
    document.getElementById('dehabProfileBadgeModal').classList.add('hidden');
    showToast(`✅ Login "${data.username}" (${data.role}) ready!`, 'success');
    await loadHrData();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// =============================================================================
// PAYROLL RUN DETAILS, ERCA/POESSA SUMMARY, BANK CSV & A4 PAYSLIPS
// =============================================================================
function openPayrollRunDetailModal(runId) {
  const run = (cachedHrData.payrollRuns || []).find(r => r.id === runId);
  if (!run) return alert('Payroll run not found');
  const items = run.items || [];
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const rStatus = (run.status || (run.syncedToFinance ? 'POSTED' : 'DRAFT')).toUpperCase();
  const totalPension18 = Number(run.totalEmpPension || 0) + Number(run.totalEmployerPension || 0);

  const modal = ensureDehabOverlayModal();
  modal.innerHTML = `
    <div class="bg-slate-50 rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto border border-slate-200">
      <div class="bg-white px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
        <div>
          <h2 class="text-base font-extrabold text-slate-900">${escapeHtml(run.payrollNumber || run.id)} — ${escapeHtml(run.month)} <span class="ml-2 px-2 py-0.5 rounded text-[10px] font-bold ${rStatus === 'POSTED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-300'}">${rStatus}</span></h2>
          <p class="text-xs text-slate-500">Run Date: ${escapeHtml(run.runDate || '')} · ${run.employeeCount || items.length} Salaried Staff · Account: ${escapeHtml(run.accountSource || '—')}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="exportPayrollBankCsv('${run.id}')" class="px-3 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg text-xs font-bold text-slate-700 cursor-pointer">Export Bank CSV</button>
          <button type="button" onclick="printDehabPayrollSheet('${run.id}')" class="px-3 py-1.5 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-lg text-xs font-bold cursor-pointer">Print Master Sheet</button>
          <button type="button" onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 rounded-lg text-xs font-bold cursor-pointer">Close</button>
        </div>
      </div>

      <div class="p-6 space-y-4 text-xs">
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-white p-4 rounded-xl border border-slate-200">
          <div><span class="text-slate-400 block">Total Gross Pay</span><strong class="text-slate-900 text-sm">${fmt(run.totalGross)} ETB</strong></div>
          <div><span class="text-slate-400 block">ERCA Income Tax</span><strong class="text-rose-700 text-sm">${fmt(run.totalIncomeTax)} ETB</strong></div>
          <div><span class="text-slate-400 block">Emp. Pension (7%)</span><strong class="text-rose-700 text-sm">${fmt(run.totalEmpPension)} ETB</strong></div>
          <div><span class="text-slate-400 block">POESSA Total (18%)</span><strong class="text-[#0284c7] text-sm">${fmt(totalPension18)} ETB</strong><span class="text-[10px] text-slate-400 block">+11% Co.: ${fmt(run.totalEmployerPension)}</span></div>
          <div><span class="text-slate-400 block">Total Net Pay</span><strong class="text-emerald-700 text-sm font-extrabold">${fmt(run.totalNetPay)} ETB</strong></div>
        </div>

        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div class="overflow-x-auto">
            <table class="custom-table text-xs">
              <thead><tr><th>Employee</th><th class="text-right">Basic</th><th class="text-right">Allow.</th><th class="text-right">OT / Bonus</th><th class="text-right">Gross</th><th class="text-right">Tax</th><th class="text-right">Pen 7%</th><th class="text-right">Abs / Adv</th><th class="text-right">Net Pay</th><th class="text-center">Payslip</th></tr></thead>
              <tbody>
                ${items.map(i => `<tr class="hover:bg-slate-50">
                  <td><div class="font-bold text-slate-900">${escapeHtml(i.fullName)}</div><div class="text-[10px] text-slate-400 font-mono">${escapeHtml(i.bankName || '')} ${escapeHtml(i.bankAccount || '')}</div></td>
                  <td class="text-right tabular-nums">${fmt(i.basicSalary)}</td>
                  <td class="text-right tabular-nums">${fmt(i.allowance)}</td>
                  <td class="text-right tabular-nums">${fmt((i.overtimePay || 0) + (i.bonusPay || 0))}</td>
                  <td class="text-right font-semibold tabular-nums">${fmt(i.grossPay)}</td>
                  <td class="text-right text-rose-600 tabular-nums">${fmt(i.incomeTax)}</td>
                  <td class="text-right text-rose-600 tabular-nums">${fmt(i.empPension7)}</td>
                  <td class="text-right text-rose-600 tabular-nums">${fmt((i.advanceAndLoanDed || 0) + (i.absenceDed || 0))}</td>
                  <td class="text-right font-extrabold text-emerald-700 tabular-nums">${fmt(i.netPay)}</td>
                  <td class="text-center"><button type="button" onclick="printEmployeeA4Payslip('${run.id}','${escapeHtml(i.employeeId || '')}','${escapeHtml(i.fullName || '')}')" class="px-2.5 py-1 rounded bg-sky-50 border border-sky-200 text-[#0284c7] hover:bg-sky-100 font-bold text-[10px] cursor-pointer">Print A4</button></td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;
  modal.classList.remove('hidden');
}

function exportPayrollBankCsv(runId) {
  if (typeof downloadCsv !== 'function') return;
  const run = (cachedHrData.payrollRuns || []).find(r => r.id === runId);
  if (!run || !(run.items || []).length) return alert('No employees in this payroll run.');
  const headers = ['EMPLOYEE CODE', 'FULL NAME', 'DEPARTMENT', 'BANK NAME', 'ACCOUNT NUMBER', 'NET PAY (ETB)', 'MONTH', 'PAYROLL REF'];
  const rows = run.items.map(i => [i.employeeCode || '', i.fullName || '', i.department || '', i.bankName || '', i.bankAccount || '', Number(i.netPay || 0).toFixed(2), run.month, run.payrollNumber || run.id]);
  downloadCsv(`nohada_bank_transfer_${run.month}.csv`, headers, rows);
}

function renderPayslipHtmlWindow(slip) {
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const win = window.open('', '_blank', 'width=820,height=920');
  if (!win) return alert('Allow pop-ups to print the payslip.');
  win.document.write(`<!DOCTYPE html><html><head><title>Payslip — ${escapeHtml(slip.fullName)} (${escapeHtml(slip.month)})</title>
    <style>body{font-family:Arial,sans-serif;color:#0f172a;padding:36px;max-width:740px;margin:0 auto;font-size:12.5px;line-height:1.5;}
    .hdr{border-bottom:3px solid #0284c7;padding-bottom:10px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:flex-end;}
    h1{color:#0284c7;margin:0;font-size:20px;} table{width:100%;border-collapse:collapse;margin:14px 0;}
    th,td{border:1px solid #cbd5e1;padding:7px 10px;} th{background:#f1f5f9;text-align:left;font-size:11px;} td.r{text-align:right;font-variant-numeric:tabular-nums;}
    .net{background:#ecfdf5;border:2px solid #059669;border-radius:8px;padding:12px 16px;display:flex;justify-content:space-between;font-size:15px;font-weight:bold;color:#065f46;margin:14px 0;}
    .sig{display:flex;justify-content:space-between;margin-top:56px;} .sig div{width:38%;border-top:1px solid #334155;padding-top:6px;text-align:center;font-size:11px;}</style></head><body>
    <div class="hdr"><div><h1>NOHADA TRADING PLC</h1><div style="color:#475569;">Official Employee Monthly Payslip</div></div>
    <div style="text-align:right;"><strong>${escapeHtml(slip.payrollNumber || '')}</strong><br>Period: ${escapeHtml(slip.month || '')}<br>Date: ${escapeHtml(slip.runDate || '')}</div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:12px 14px;">
      <div><strong>Employee:</strong> ${escapeHtml(slip.fullName)} (${escapeHtml(slip.employeeCode || 'EMP')})<br><strong>Department:</strong> ${escapeHtml(slip.department || '—')}</div>
      <div><strong>Bank:</strong> ${escapeHtml(slip.bankName || '—')}<br><strong>Account #:</strong> ${escapeHtml(slip.bankAccount || '—')}</div>
    </div>
    <table>
      <thead><tr><th>Earnings</th><th style="text-align:right;">Amount (ETB)</th><th>Deductions</th><th style="text-align:right;">Amount (ETB)</th></tr></thead>
      <tbody>
        <tr><td>Basic Salary</td><td class="r">${fmt(slip.basicSalary)}</td><td>Income Tax (ERCA)</td><td class="r">${fmt(slip.incomeTax)}</td></tr>
        <tr><td>Monthly &amp; Recurring Allowances</td><td class="r">${fmt(slip.allowance)}</td><td>Employee Pension (7%)</td><td class="r">${fmt(slip.empPension7)}</td></tr>
        <tr><td>Approved Overtime (OT)</td><td class="r">${fmt(slip.overtimePay)}</td><td>Absence Deduction (${slip.absenceDays || 0}d)</td><td class="r">${fmt(slip.absenceDed)}</td></tr>
        <tr><td>Approved Bonuses</td><td class="r">${fmt(slip.bonusPay)}</td><td>Salary Advance / Loan</td><td class="r">${fmt(slip.advanceAndLoanDed)}</td></tr>
        <tr style="background:#f8fafc;font-weight:bold;"><td>Total Gross Pay</td><td class="r">${fmt(slip.grossPay)}</td><td>Total Deductions</td><td class="r">${fmt(slip.totalDeductions)}</td></tr>
      </tbody>
    </table>
    <div class="net"><span>NET PAY (ETB)</span><span>${fmt(slip.netPay)} ETB</span></div>
    <div style="font-size:11px;color:#475569;">Note: Employer Pension Contribution (11%): <strong>${fmt(slip.employerPension11)} ETB</strong> (paid directly by Nohada Trading PLC to POESSA).</div>
    <div class="sig"><div>HR / Finance Signature</div><div>Employee Signature</div></div>
    <script>setTimeout(()=>window.print(),300);</script></body></html>`);
  win.document.close();
}

function printEmployeeA4Payslip(runId, empId, empName) {
  const run = (cachedHrData.payrollRuns || []).find(r => r.id === runId);
  if (!run) return;
  const item = (run.items || []).find(i => (empId && i.employeeId === empId) || (empName && (i.fullName || '').toLowerCase() === empName.toLowerCase()));
  if (!item) return;
  renderPayslipHtmlWindow({ payrollNumber: run.payrollNumber || run.id, month: run.month, runDate: run.runDate, ...item });
}
