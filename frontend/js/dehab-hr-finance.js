// =============================================================================
// DEHAB EV CARE — EXACT HR & FINANCE UI CONTROLLER FOR NOHADA ERP
// =============================================================================

let dehabEditingEmpId = null;
let dehabEmpModalTab = 'basic';
let activeAttendanceTab = 'scanner';

function renderDehabEmployeesTable() {
  const empHead = document.getElementById('hrEmpHead');
  const empBody = document.getElementById('hrEmpBody');
  if (!empHead || !empBody) return;

  empHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700">
    <th class="py-3 px-4">Code</th><th class="py-3 px-4">Full Name</th><th class="py-3 px-4">Phone</th>
    <th class="py-3 px-4">Job Title</th><th class="py-3 px-4">Worker Type</th><th class="py-3 px-4">Department</th>
    <th class="py-3 px-4">Status</th><th class="py-3 px-4 text-right">Actions</th>
  </tr>`;

  const q = (document.getElementById('hrEmpSearch')?.value || '').toLowerCase().trim();
  const deptF = (document.getElementById('hrEmpDeptFilter')?.value || '').toLowerCase();
  const typeF = (document.getElementById('hrEmpTypeFilter')?.value || '').toUpperCase();
  const statF = (document.getElementById('hrEmpStatusFilter')?.value || '').toUpperCase();

  const list = (cachedHrData.employees || []).filter(e => {
    if (deptF && (e.department || '').toLowerCase() !== deptF) return false;
    if (typeF && (e.employmentType || 'PERMANENT').toUpperCase() !== typeF) return false;
    if (statF && (e.status || 'ACTIVE').toUpperCase() !== statF) return false;
    if (!q) return true;
    return (
      (e.fullName || '').toLowerCase().includes(q) ||
      (e.employeeCode || '').toLowerCase().includes(q) ||
      (e.phone || '').toLowerCase().includes(q) ||
      (e.roleTitle || '').toLowerCase().includes(q)
    );
  });

  empBody.innerHTML = list.length === 0
    ? `<tr><td colspan="8" class="py-8 text-center text-slate-400">No employees match the current filter.</td></tr>`
    : list.map(e => {
      const wt = (e.employmentType || 'PERMANENT').toUpperCase();
      const wtBadge = wt === 'PERMANENT'
        ? '<span class="px-2 py-0.5 rounded bg-sky-100 text-sky-700 font-bold text-[10px]">Permanent</span>'
        : `<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">${wt}</span>`;
      const st = (e.status || 'ACTIVE').toUpperCase();
      const stBadge = st === 'ACTIVE'
        ? '<span class="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold text-[10px]">ACTIVE</span>'
        : `<span class="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-bold text-[10px]">${st}</span>`;
      return `<tr class="hover:bg-slate-50">
        <td class="py-3 px-4 font-bold text-[#0d6efd]">${e.employeeCode || 'EMP-001'}</td>
        <td class="py-3 px-4 font-semibold text-slate-900">${e.fullName}</td>
        <td class="py-3 px-4 text-slate-600">${e.phone || '—'}</td>
        <td class="py-3 px-4 text-slate-700">${e.roleTitle || '—'}</td>
        <td class="py-3 px-4">${wtBadge}</td>
        <td class="py-3 px-4 text-slate-700">${e.department || '—'}</td>
        <td class="py-3 px-4">${stBadge}</td>
        <td class="py-3 px-4 text-right whitespace-nowrap">
          <div class="inline-flex items-center gap-1.5">
            <button onclick="printDehabEmployeeProfile('${e.id}')" title="View / Print Profile" class="p-1.5 text-slate-500 hover:text-[#0284c7] hover:bg-sky-50 rounded cursor-pointer"><i data-lucide="eye" class="w-3.5 h-3.5"></i></button>
            <button onclick="printDehabIdBadge('${e.id}')" title="ID Badge" class="px-2 py-1 border border-slate-200 text-slate-700 rounded hover:bg-slate-50 text-[11px] font-semibold cursor-pointer">ID Badge</button>
            <button onclick="openDehabEmployeeModal('${e.id}')" title="Edit" class="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded cursor-pointer"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
            <button onclick="deleteHrItem('employees','${e.id}')" title="Delete" class="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
          </div>
        </td>
      </tr>`;
    }).join('');
  if (typeof refreshIcons === 'function') refreshIcons();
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

  const deptOpts = depts.map(d =>
    `<option value="${d.name}" ${emp && emp.department === d.name ? 'selected' : ''}>${d.name}</option>`
  ).join('');
  const gradeOpts = grades.map(g =>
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
      <div class="grid grid-cols-3 gap-2">
        <div><label class="block font-bold mb-1">Department</label><select id="dehabEmpDept" class="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white">${deptOpts}</select></div>
        <div><label class="block font-bold mb-1">Grade</label><select id="dehabEmpGrade" class="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white">${gradeOpts}</select></div>
        <div><label class="block font-bold mb-1">Job Title</label><input id="dehabEmpTitle" value="${emp?.roleTitle || ''}" class="w-full border border-slate-300 rounded-lg px-2.5 py-2"></div>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <div><label class="block font-bold mb-1">Worker Type</label><select id="dehabEmpType" class="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"><option value="PERMANENT" ${emp?.employmentType === 'PERMANENT' ? 'selected' : ''}>Permanent</option><option value="CONTRACT" ${emp?.employmentType === 'CONTRACT' ? 'selected' : ''}>Contract</option><option value="DAILY_WORKER" ${emp?.employmentType === 'DAILY_WORKER' ? 'selected' : ''}>Daily Worker</option><option value="INTERN" ${emp?.employmentType === 'INTERN' ? 'selected' : ''}>Intern</option></select></div>
        <div><label class="block font-bold mb-1">Pay Track</label><select id="dehabEmpPayType" class="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"><option value="SALARIED" ${emp?.payType === 'SALARIED' ? 'selected' : ''}>Salaried (Monthly)</option><option value="COMMISSION" ${emp?.payType === 'COMMISSION' ? 'selected' : ''}>Per-Container Commission</option><option value="BOTH" ${emp?.payType === 'BOTH' ? 'selected' : ''}>Both</option></select></div>
        <div><label class="block font-bold mb-1">Hire Date</label><input type="date" id="dehabEmpHire" value="${emp?.hireDate || new Date().toISOString().slice(0, 10)}" class="w-full border border-slate-300 rounded-lg px-2.5 py-2"></div>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <div><label class="block font-bold mb-1">Basic Salary (ETB)</label><input type="number" id="dehabEmpSalary" value="${emp?.basicSalary ?? 0}" class="w-full border border-slate-300 rounded-lg px-2.5 py-2"></div>
        <div><label class="block font-bold mb-1">Monthly Allowance</label><input type="number" id="dehabEmpAllow" value="${emp?.monthlyAllowance ?? 0}" class="w-full border border-slate-300 rounded-lg px-2.5 py-2"></div>
        <div><label class="block font-bold mb-1">Comm./Container</label><input type="number" id="dehabEmpComm" value="${emp?.commissionPerContainer ?? 0}" class="w-full border border-slate-300 rounded-lg px-2.5 py-2"></div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div><label class="block font-bold mb-1">TIN Number</label><input id="dehabEmpTin" value="${emp?.tinNumber || ''}" class="w-full border border-slate-300 rounded-lg px-2.5 py-2"></div>
        <div><label class="block font-bold mb-1">Pension Number</label><input id="dehabEmpPen" value="${emp?.pensionNumber || ''}" class="w-full border border-slate-300 rounded-lg px-2.5 py-2"></div>
      </div>
      <div class="flex items-center gap-5 pt-1">
        <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer"><input type="checkbox" id="dehabEmpTaxEx" ${emp?.taxExempt ? 'checked' : ''}> Tax Exempt</label>
        <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer"><input type="checkbox" id="dehabEmpPenEx" ${emp?.pensionExempt ? 'checked' : ''}> Pension Exempt</label>
      </div>
    </div>

    <div id="dehabEmpTab-bank" class="space-y-3 hidden">
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Bank Name</label><input id="dehabEmpBankName" value="${emp?.bankName || ''}" placeholder="e.g. CBE / Awash" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Bank Account / Telebirr</label><input id="dehabEmpBankAcc" value="${emp?.bankAccount || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Emergency Contact Name</label><input id="dehabEmpEmgName" value="${emp?.emergencyContact || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Emergency Phone</label><input id="dehabEmpEmgPhone" value="${emp?.emergencyPhone || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
    </div>
  `;

  document.getElementById('modalHrForm').classList.remove('hidden');
  refreshIcons();
}

function switchDehabEmpTab(tab) {
  dehabEmpModalTab = tab;
  ['basic', 'job', 'bank'].forEach(t => {
    document.getElementById(`dehabEmpTab-${t}`)?.classList.toggle('hidden', t !== tab);
    const btn = document.getElementById(`dehabEmpTabBtn-${t}`);
    if (btn) {
      btn.className = t === tab
        ? 'px-3 py-2 text-xs font-bold border-b-2 border-[#0d6efd] text-[#0d6efd] cursor-pointer'
        : 'px-3 py-2 text-xs font-semibold text-slate-500 cursor-pointer';
    }
  });
}

async function saveDehabEmployee() {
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
    employmentType: document.getElementById('dehabEmpType').value,
    payType: document.getElementById('dehabEmpPayType').value,
    hireDate: document.getElementById('dehabEmpHire').value,
    basicSalary: Number(document.getElementById('dehabEmpSalary').value || 0),
    monthlyAllowance: Number(document.getElementById('dehabEmpAllow').value || 0),
    commissionPerContainer: Number(document.getElementById('dehabEmpComm').value || 0),
    tinNumber: document.getElementById('dehabEmpTin').value.trim(),
    pensionNumber: document.getElementById('dehabEmpPen').value.trim(),
    taxExempt: Boolean(document.getElementById('dehabEmpTaxEx').checked),
    pensionExempt: Boolean(document.getElementById('dehabEmpPenEx').checked),
    bankName: document.getElementById('dehabEmpBankName').value.trim(),
    bankAccount: document.getElementById('dehabEmpBankAcc').value.trim(),
    emergencyContact: document.getElementById('dehabEmpEmgName').value.trim(),
    emergencyPhone: document.getElementById('dehabEmpEmgPhone').value.trim()
  };
  if (!payload.fullName) return alert('Full Name is required');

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

function printDehabIdBadge(empId) {
  const emp = (cachedHrData.employees || []).find(e => e.id === empId);
  if (!emp) return;
  const win = window.open('', '_blank', 'width=420,height=520');
  win.document.write(`
    <html><head><title>ID Badge — ${emp.employeeCode || emp.fullName}</title>
    <style>
      body{font-family:Arial,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#f1f5f9;margin:0}
      .card{width:300px;background:#fff;border:2px solid #0d6efd;border-radius:14px;overflow:hidden;text-align:center;box-shadow:0 10px 25px rgba(0,0,0,.1)}
      .hdr{background:#0f172a;color:#fff;padding:14px;font-weight:bold;font-size:14px}
      .bdy{padding:20px}
      .code{font-family:monospace;font-size:20px;letter-spacing:3px;border:1px dashed #94a3b8;padding:8px;margin-top:14px;background:#f8fafc;font-weight:bold}
      @media print{body{background:#fff}button{display:none}}
    </style></head><body>
    <div class="card">
      <div class="hdr">NOHADA TRADING ERP · STAFF ID</div>
      <div class="bdy">
        <div style="font-size:18px;font-weight:bold;color:#0f172a">${emp.fullName}</div>
        <div style="font-size:12px;color:#0d6efd;font-weight:bold;margin-top:4px">${emp.roleTitle || 'Staff'}</div>
        <div style="font-size:12px;color:#64748b;margin-top:2px">${emp.department || ''}</div>
        <div class="code">||| ${emp.employeeCode || 'EMP-001'} |||</div>
        <button onclick="window.print()" style="margin-top:16px;padding:8px 16px;background:#0d6efd;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:bold">Print Badge</button>
      </div>
    </div></body></html>
  `);
  win.document.close();
}

async function seedStandardDepartments() {
  const res = await fetch('/api/hr/departments/seed-defaults', { method: 'POST' });
  if (res.ok) await loadHrData();
}

function switchAttendanceTab(tab) {
  activeAttendanceTab = tab;
  ['scanner', 'rollcall', 'summary'].forEach(t => {
    const cap = t.charAt(0).toUpperCase() + t.slice(1);
    document.getElementById(`attPane${cap}`)?.classList.toggle('hidden', t !== tab);
    const btn = document.getElementById(`attTab${cap}`);
    if (btn) {
      btn.className = t === tab
        ? 'px-3 py-1.5 text-xs font-bold rounded-t-lg border border-b-0 border-slate-200 text-[#0d6efd] bg-white cursor-pointer'
        : 'px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer';
    }
  });
  renderAttendanceViews();
}

async function scanDehabAttendance() {
  const input = document.getElementById('attScanCodeInput');
  const code = input?.value?.trim();
  if (!code) return alert('Please scan or enter Employee Code (e.g. EMP-001)');
  const res = await fetch('/api/hr/attendance/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error || 'Scan failed');
  input.value = '';
  await loadHrData();
}

function renderAttendanceViews() {
  const today = new Date().toISOString().split('T')[0];
  const q = (document.getElementById('hrAttSearch')?.value || '').toLowerCase().trim();
  const allLogs = (cachedHrData.attendance || []).filter(a =>
    !q || (a.employeeName || '').toLowerCase().includes(q) || (a.portLocation || a.location || '').toLowerCase().includes(q)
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
      ? `<tr><td colspan="4" class="py-8 text-center text-slate-400">No barcode scans recorded in today's session yet.</td></tr>`
      : todayLogs.map(a => `<tr class="hover:bg-slate-50">
        <td class="py-2.5 px-4 font-bold">${a.checkIn || '—'}${a.checkOut ? ` / ${a.checkOut}` : ''}</td>
        <td class="py-2.5 px-4 font-semibold text-slate-900">${a.employeeName}</td>
        <td class="py-2.5 px-4">${a.checkOut ? 'CHECK-OUT' : 'CHECK-IN'}</td>
        <td class="py-2.5 px-4"><span class="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-bold text-[10px]">${a.status}</span> · ${a.portLocation || a.location || 'Office'}</td>
      </tr>`).join('');
  }

  const rollHead = document.getElementById('hrAttRollHead');
  const rollBody = document.getElementById('hrAttRollBody');
  if (rollHead && rollBody) {
    rollHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700">
      <th class="py-2.5 px-4">Date</th><th class="py-2.5 px-4">Employee</th><th class="py-2.5 px-4">Status</th><th class="py-2.5 px-4">Location</th><th class="py-2.5 px-4">Check-In/Out</th><th class="py-2.5 px-4 text-right">Action</th>
    </tr>`;
    rollBody.innerHTML = allLogs.length === 0
      ? `<tr><td colspan="6" class="py-8 text-center text-slate-400">No attendance logs recorded yet.</td></tr>`
      : allLogs.map(a => `<tr class="hover:bg-slate-50">
        <td class="py-2.5 px-4">${a.date}</td>
        <td class="py-2.5 px-4 font-bold text-slate-900">${a.employeeName}</td>
        <td class="py-2.5 px-4"><span class="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-bold text-[10px]">${a.status}</span></td>
        <td class="py-2.5 px-4">${a.portLocation || a.location || 'Office'}</td>
        <td class="py-2.5 px-4">${a.checkIn || '08:30'} — ${a.checkOut || '—'}</td>
        <td class="py-2.5 px-4 text-right"><button onclick="deleteHrItem('attendance','${a.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button></td>
      </tr>`).join('');
  }

  const sumHead = document.getElementById('hrAttSumHead');
  const sumBody = document.getElementById('hrAttSumBody');
  if (sumHead && sumBody) {
    sumHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700">
      <th class="py-2.5 px-4">Employee</th><th class="py-2.5 px-4 text-center">Present</th><th class="py-2.5 px-4 text-center">Late</th><th class="py-2.5 px-4 text-center">Absent</th><th class="py-2.5 px-4 text-center">On Leave</th>
    </tr>`;
    const curMonth = new Date().toISOString().slice(0, 7);
    const emps = cachedHrData.employees || [];
    sumBody.innerHTML = emps.map(e => {
      const logs = (cachedHrData.attendance || []).filter(a => (a.employeeId === e.id || a.employeeName === e.fullName) && String(a.date || '').startsWith(curMonth));
      const p = logs.filter(a => ['PRESENT_OFFICE', 'FIELD_PORT'].includes(a.status)).length;
      const l = logs.filter(a => a.status === 'LATE').length;
      const ab = logs.filter(a => a.status === 'ABSENT').length;
      const lv = logs.filter(a => a.status === 'ON_LEAVE').length;
      return `<tr class="hover:bg-slate-50"><td class="py-2.5 px-4 font-bold">${e.fullName}</td><td class="py-2.5 px-4 text-center text-emerald-700 font-bold">${p}</td><td class="py-2.5 px-4 text-center text-amber-600 font-bold">${l}</td><td class="py-2.5 px-4 text-center text-rose-600 font-bold">${ab}</td><td class="py-2.5 px-4 text-center text-sky-600 font-bold">${lv}</td></tr>`;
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
