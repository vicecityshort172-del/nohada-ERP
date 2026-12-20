const { readDB, writeDB } = require('../config/db');
const { ensureHrCollections } = require('../services/hr.service');
const { calcEthiopianIncomeTax } = require('../lib/tax');

function getHrData(req, res) {
  const db = readDB();
  ensureHrCollections(db);

  const today = new Date().toISOString().split('T')[0];
  const todayMs = new Date(today + 'T00:00:00').getTime();
  const in30Days = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
  const activeEmployees = db.hr.employees.filter(e => (e.status || 'ACTIVE').toUpperCase() === 'ACTIVE');
  const salariedList = activeEmployees.filter(e => (e.payType || 'SALARIED').toUpperCase() !== 'COMMISSION');
  const salariedEmployees = salariedList.length;
  const commissionEmployees = activeEmployees.filter(e => ['COMMISSION', 'BOTH'].includes((e.payType || '').toUpperCase())).length;

  const enrichedContracts = db.hr.contracts.map(c => {
    const rawStatus = (c.status || 'ACTIVE').toUpperCase();
    let daysRemaining = null;
    let expiryStatus = rawStatus;
    if (c.endDate) {
      const endParts = String(c.endDate).slice(0, 10).split('-').map(Number);
      if (endParts.length === 3) {
        const endMs = new Date(endParts[0], endParts[1] - 1, endParts[2]).getTime();
        daysRemaining = Math.ceil((endMs - todayMs) / 86400000);
        if (rawStatus !== 'TERMINATED') {
          if (daysRemaining < 0) expiryStatus = 'EXPIRED';
          else if (daysRemaining <= 30) expiryStatus = 'EXPIRING';
          else expiryStatus = 'ACTIVE';
        }
      }
    }
    return { ...c, daysRemaining, expiryStatus };
  });

  const activeContracts = enrichedContracts.filter(c => c.expiryStatus === 'ACTIVE' || c.expiryStatus === 'EXPIRING');
  const expiringContracts = enrichedContracts.filter(c => c.expiryStatus === 'EXPIRING').sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999));
  const expiredContractsCount = enrichedContracts.filter(c => c.expiryStatus === 'EXPIRED' || c.expiryStatus === 'TERMINATED').length;

  const totalMonthlyPayroll = salariedList.reduce((s, e) => s + Number(e.basicSalary || 0) + Number(e.monthlyAllowance || 0), 0);
  const employerPensionTotal = salariedList.reduce((s, e) => s + (e.pensionExempt ? 0 : Math.round(Number(e.basicSalary || 0) * 0.11 * 100) / 100), 0);

  const workforceMix = {
    permanent: activeEmployees.filter(e => (e.employmentType || 'PERMANENT').toUpperCase() === 'PERMANENT' && (e.payType || 'SALARIED').toUpperCase() !== 'COMMISSION').length,
    contract: activeEmployees.filter(e => (e.employmentType || '').toUpperCase() === 'CONTRACT').length,
    daily: activeEmployees.filter(e => (e.employmentType || '').toUpperCase() === 'DAILY_WORKER').length,
    commission: commissionEmployees,
    male: activeEmployees.filter(e => String(e.gender || '').toLowerCase().startsWith('m')).length,
    female: activeEmployees.filter(e => String(e.gender || '').toLowerCase().startsWith('f')).length
  };

  const totalBatchPaid = db.hr.payrollRuns.reduce((s, r) => s + Number(r.totalNetPay || 0), 0);
  const totalIndividualPaid = db.hr.individualPayouts.reduce((s, p) => s + Number(p.amountEtb ?? p.totalPay ?? 0), 0);
  const presentToday = db.hr.attendance.filter(a => a.date === today && ['PRESENT_OFFICE', 'FIELD_PORT'].includes((a.status || '').toUpperCase())).length;
  const lateToday = db.hr.attendance.filter(a => a.date === today && (a.status || '').toUpperCase() === 'LATE').length;
  const absentToday = db.hr.attendance.filter(a => a.date === today && (a.status || '').toUpperCase() === 'ABSENT').length;
  const onLeaveToday = db.hr.attendance.filter(a => a.date === today && (a.status || '').toUpperCase() === 'ON_LEAVE').length;
  const pendingLeaves = db.hr.leaveRequests.filter(l => (l.status || 'PENDING').toUpperCase() === 'PENDING').length;
  const totalOtPay = db.hr.overtime.reduce((s, o) => s + Number(o.otPayEtb || 0), 0);
  const activeAdvancesBalance = db.hr.advances.filter(a => a.status === 'ACTIVE').reduce((s, a) => s + Number(a.remainingBalanceEtb || 0), 0);

  const departmentBreakdown = db.hr.departments.map(d => {
    const deptStaff = activeEmployees.filter(e => (e.department || '').toLowerCase() === (d.name || '').toLowerCase());
    const monthlyPayrollCost = deptStaff.reduce((s, e) => s + Number(e.basicSalary || 0) + Number(e.monthlyAllowance || 0), 0);
    return {
      ...d,
      employeeCount: deptStaff.length,
      monthlyPayrollCost
    };
  });
  const gradesWithCount = db.hr.grades.map(g => ({
    ...g,
    employeeCount: activeEmployees.filter(e => (e.grade || '').toLowerCase() === (g.code || '').toLowerCase() || (e.grade || '').toLowerCase() === (g.title || '').toLowerCase()).length
  }));

  res.json({
    overview: {
      totalEmployees: db.hr.employees.length,
      activeEmployees: activeEmployees.length,
      salariedEmployees,
      commissionEmployees,
      salariedCount: salariedEmployees,
      commissionCount: commissionEmployees,
      activeContracts: activeContracts.length,
      expiringContractsCount: expiringContracts.length,
      expiredContractsCount,
      expiringContracts,
      departmentCount: db.hr.departments.length,
      presentToday,
      lateToday,
      absentToday,
      onLeaveToday,
      attendanceCount: db.hr.attendance.length,
      pendingLeaves,
      pendingLeaveCount: pendingLeaves,
      totalMonthlyPayroll,
      employerPensionTotal,
      workforceMix,
      totalBatchPaid,
      totalIndividualPaid,
      totalPayrollPaid: totalBatchPaid + totalIndividualPaid,
      totalOtPay,
      activeAdvancesBalance,
      departmentBreakdown
    },
    employees: db.hr.employees,
    contracts: enrichedContracts,
    departments: departmentBreakdown,
    grades: gradesWithCount,
    allowances: db.hr.allowances,
    attendance: db.hr.attendance,
    overtime: db.hr.overtime,
    absences: db.hr.absences,
    leaveRequests: db.hr.leaveRequests,
    advances: db.hr.advances,
    bonuses: db.hr.bonuses,
    commissions: db.hr.commissions,
    loans: db.hr.loans,
    promotions: db.hr.promotions,
    disciplinary: db.hr.disciplinary,
    resignations: db.hr.resignations,
    severance: db.hr.severance,
    manpower: db.hr.manpower,
    recruitment: db.hr.recruitment,
    payrollRuns: db.hr.payrollRuns,
    individualPayouts: db.hr.individualPayouts
  });
}

// Employees CRUD
function createEmployee(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.fullName) return res.status(400).json({ error: 'Employee full name is required' });

  const codeNum = (db.hr.employees.length + 1).toString().padStart(3, '0');
  const emp = {
    id: `emp-${Date.now()}`,
    employeeCode: String(b.employeeCode || `EMP-${codeNum}`).trim(),
    fullName: String(b.fullName).trim(),
    department: String(b.department || 'Operations & Customs').trim(),
    roleTitle: String(b.roleTitle || b.jobTitle || 'Clearing Officer').trim(),
    grade: String(b.grade || 'G-3').trim(),
    employmentType: String(b.employmentType || 'PERMANENT').toUpperCase(),
    payType: String(b.payType || 'SALARIED').toUpperCase(),
    phone: String(b.phone || '').trim(),
    gender: String(b.gender || '').trim(),
    dateOfBirth: String(b.dateOfBirth || '').trim(),
    address: String(b.address || '').trim(),
    nationalId: String(b.nationalId || '').trim(),
    tinNumber: String(b.tinNumber || '').trim(),
    pensionNumber: String(b.pensionNumber || '').trim(),
    annualLeaveEntitlement: Number(b.annualLeaveEntitlement ?? 25),
    taxExempt: Boolean(b.taxExempt),
    pensionExempt: Boolean(b.pensionExempt),
    bankName: String(b.bankName || '').trim(),
    bankAccount: String(b.bankAccount || '').trim(),
    emergencyContact: String(b.emergencyContact || '').trim(),
    emergencyPhone: String(b.emergencyPhone || '').trim(),
    hireDate: b.hireDate || new Date().toISOString().split('T')[0],
    basicSalary: Number(b.basicSalary || 0),
    monthlyAllowance: Number(b.monthlyAllowance || 0),
    commissionPerContainer: Number(b.commissionPerContainer || 0),
    status: String(b.status || 'ACTIVE').toUpperCase()
  };
  db.hr.employees.unshift(emp);
  writeDB(db);
  res.status(201).json({ success: true, employee: emp });
}

function updateEmployee(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const emp = db.hr.employees.find(e => e.id === req.params.id);
  if (!emp) return res.status(404).json({ error: 'Employee not found' });
  const b = req.body || {};
  Object.assign(emp, {
    fullName: b.fullName !== undefined ? String(b.fullName).trim() : emp.fullName,
    department: b.department !== undefined ? String(b.department).trim() : emp.department,
    roleTitle: (b.roleTitle ?? b.jobTitle) !== undefined ? String(b.roleTitle ?? b.jobTitle).trim() : emp.roleTitle,
    grade: b.grade !== undefined ? String(b.grade).trim() : emp.grade,
    employmentType: b.employmentType !== undefined ? String(b.employmentType).toUpperCase() : emp.employmentType,
    payType: b.payType !== undefined ? String(b.payType).toUpperCase() : emp.payType,
    phone: b.phone !== undefined ? String(b.phone).trim() : emp.phone,
    gender: b.gender !== undefined ? String(b.gender).trim() : emp.gender,
    dateOfBirth: b.dateOfBirth !== undefined ? String(b.dateOfBirth).trim() : emp.dateOfBirth,
    address: b.address !== undefined ? String(b.address).trim() : emp.address,
    nationalId: b.nationalId !== undefined ? String(b.nationalId).trim() : emp.nationalId,
    tinNumber: b.tinNumber !== undefined ? String(b.tinNumber).trim() : emp.tinNumber,
    pensionNumber: b.pensionNumber !== undefined ? String(b.pensionNumber).trim() : emp.pensionNumber,
    annualLeaveEntitlement: b.annualLeaveEntitlement !== undefined ? Number(b.annualLeaveEntitlement) : emp.annualLeaveEntitlement,
    taxExempt: b.taxExempt !== undefined ? Boolean(b.taxExempt) : emp.taxExempt,
    pensionExempt: b.pensionExempt !== undefined ? Boolean(b.pensionExempt) : emp.pensionExempt,
    bankName: b.bankName !== undefined ? String(b.bankName).trim() : emp.bankName,
    bankAccount: b.bankAccount !== undefined ? String(b.bankAccount).trim() : emp.bankAccount,
    emergencyContact: b.emergencyContact !== undefined ? String(b.emergencyContact).trim() : emp.emergencyContact,
    emergencyPhone: b.emergencyPhone !== undefined ? String(b.emergencyPhone).trim() : emp.emergencyPhone,
    hireDate: b.hireDate !== undefined ? b.hireDate : emp.hireDate,
    basicSalary: b.basicSalary !== undefined ? Number(b.basicSalary) : emp.basicSalary,
    monthlyAllowance: b.monthlyAllowance !== undefined ? Number(b.monthlyAllowance) : emp.monthlyAllowance,
    commissionPerContainer: b.commissionPerContainer !== undefined ? Number(b.commissionPerContainer) : emp.commissionPerContainer,
    status: b.status !== undefined ? String(b.status).toUpperCase() : emp.status
  });
  writeDB(db);
  res.json({ success: true, employee: emp });
}

function deleteEmployee(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.employees = db.hr.employees.filter(e => e.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Contracts CRUD
function createContract(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { contractNumber, employeeId, employeeName, contractType, startDate, endDate, probationDays, salaryEtb, status, notes, syncSalaryToEmployee } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee name is required' });

  const c = {
    id: `ctr-hr-${Date.now()}`,
    contractNumber: String(contractNumber || `CTR-${String(db.hr.contracts.length + 1).padStart(3, '0')}`).trim(),
    employeeId: String(employeeId || '').trim(),
    employeeName: String(employeeName).trim(),
    contractType: String(contractType || 'Permanent').trim(),
    startDate: startDate || new Date().toISOString().split('T')[0],
    endDate: endDate || '',
    probationDays: Number(probationDays ?? 60),
    salaryEtb: Number(salaryEtb || 0),
    status: String(status || 'ACTIVE').toUpperCase(),
    notes: String(notes || '').trim()
  };
  db.hr.contracts.unshift(c);

  if (syncSalaryToEmployee && c.salaryEtb > 0) {
    const emp = db.hr.employees.find(e => (c.employeeId && e.id === c.employeeId) || (e.fullName || '').toLowerCase() === c.employeeName.toLowerCase());
    if (emp) emp.basicSalary = c.salaryEtb;
  }

  writeDB(db);
  res.status(201).json({ success: true, contract: c });
}

function updateContract(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const c = db.hr.contracts.find(x => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'Contract not found' });
  const b = req.body || {};
  Object.assign(c, {
    contractNumber: b.contractNumber !== undefined ? String(b.contractNumber).trim() : c.contractNumber,
    employeeId: b.employeeId !== undefined ? String(b.employeeId).trim() : c.employeeId,
    employeeName: b.employeeName !== undefined ? String(b.employeeName).trim() : c.employeeName,
    contractType: b.contractType !== undefined ? String(b.contractType).trim() : c.contractType,
    startDate: b.startDate !== undefined ? b.startDate : c.startDate,
    endDate: b.endDate !== undefined ? b.endDate : c.endDate,
    probationDays: b.probationDays !== undefined ? Number(b.probationDays) : (c.probationDays ?? 60),
    salaryEtb: b.salaryEtb !== undefined ? Number(b.salaryEtb) : c.salaryEtb,
    status: b.status !== undefined ? String(b.status).toUpperCase() : c.status,
    notes: b.notes !== undefined ? String(b.notes).trim() : c.notes
  });

  if (b.syncSalaryToEmployee && c.salaryEtb > 0) {
    const emp = db.hr.employees.find(e => (c.employeeId && e.id === c.employeeId) || (e.fullName || '').toLowerCase() === c.employeeName.toLowerCase());
    if (emp) emp.basicSalary = c.salaryEtb;
  }

  writeDB(db);
  res.json({ success: true, contract: c });
}

function deleteContract(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.contracts = db.hr.contracts.filter(c => c.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Grades CRUD
function seedDefaultGrades(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const defaults = [
    { id: 'grd-1', code: 'G-1', title: 'Director / Department Head', level: '1', minSalary: 35000, maxSalary: 80000, annualLeaveDays: 30, probationDays: 60, description: 'Executive leadership & department heads' },
    { id: 'grd-2', code: 'G-2', title: 'Senior Officer / Team Lead', level: '2', minSalary: 20000, maxSalary: 35000, annualLeaveDays: 25, probationDays: 60, description: 'Senior customs, finance & operations leads' },
    { id: 'grd-3', code: 'G-3', title: 'Clearing / Operations Officer', level: '3', minSalary: 12000, maxSalary: 22000, annualLeaveDays: 20, probationDays: 60, description: 'Declarants, accountants & transit officers' },
    { id: 'grd-4', code: 'G-4', title: 'Junior / Admin Staff', level: '4', minSalary: 7000, maxSalary: 14000, annualLeaveDays: 16, probationDays: 60, description: 'Reception, clerks & office support' },
    { id: 'grd-5', code: 'G-5', title: 'Field / Commission Agent', level: '5', minSalary: 0, maxSalary: 15000, annualLeaveDays: 16, probationDays: 45, description: 'Per-container port runners & field staff' }
  ];
  defaults.forEach(g => {
    if (!db.hr.grades.some(x => (x.code || '').toLowerCase() === g.code.toLowerCase())) {
      db.hr.grades.push(g);
    }
  });
  writeDB(db);
  res.json({ success: true, grades: db.hr.grades });
}

function createGrade(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { code, title, level, minSalary, maxSalary, annualLeaveDays, probationDays, description } = req.body || {};
  if (!code || !title) return res.status(400).json({ error: 'Grade code and title are required' });
  const minS = Number(minSalary || 0);
  const maxS = Number(maxSalary || 0);
  if (maxS > 0 && maxS < minS) return res.status(400).json({ error: 'Max Salary must be greater than or equal to Min Salary.' });

  const g = {
    id: `grd-${Date.now()}`,
    code: String(code).trim(),
    title: String(title).trim(),
    level: String(level || '1').trim(),
    minSalary: minS,
    maxSalary: maxS,
    annualLeaveDays: Number(annualLeaveDays || 25),
    probationDays: Number(probationDays ?? 60),
    description: String(description || '').trim()
  };
  db.hr.grades.push(g);
  writeDB(db);
  res.status(201).json({ success: true, grade: g });
}

function updateGrade(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const g = db.hr.grades.find(x => x.id === req.params.id);
  if (!g) return res.status(404).json({ error: 'Grade not found' });
  const b = req.body || {};
  const minS = b.minSalary !== undefined ? Number(b.minSalary) : Number(g.minSalary || 0);
  const maxS = b.maxSalary !== undefined ? Number(b.maxSalary) : Number(g.maxSalary || 0);
  if (maxS > 0 && maxS < minS) return res.status(400).json({ error: 'Max Salary must be greater than or equal to Min Salary.' });

  Object.assign(g, {
    code: b.code !== undefined ? String(b.code).trim() : g.code,
    title: b.title !== undefined ? String(b.title).trim() : g.title,
    level: b.level !== undefined ? String(b.level).trim() : g.level,
    minSalary: minS,
    maxSalary: maxS,
    annualLeaveDays: b.annualLeaveDays !== undefined ? Number(b.annualLeaveDays) : g.annualLeaveDays,
    probationDays: b.probationDays !== undefined ? Number(b.probationDays) : (g.probationDays ?? 60),
    description: b.description !== undefined ? String(b.description).trim() : g.description
  });
  writeDB(db);
  res.json({ success: true, grade: g });
}

function deleteGrade(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.grades = db.hr.grades.filter(g => g.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Allowances CRUD
function createAllowance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { code, name, calculationType, defaultAmount, frequency, exemptLimitEtb, appliesTo, departmentName, customerName, employeeName, taxable, active, description } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Allowance name is required' });

  const a = {
    id: `alw-${Date.now()}`,
    code: String(code || String(name).trim().slice(0, 3).toUpperCase()).trim(),
    name: String(name).trim(),
    calculationType: String(calculationType || 'FIXED').toUpperCase(),
    defaultAmount: Number(defaultAmount || 0),
    frequency: String(frequency || 'MONTHLY').toUpperCase(),
    exemptLimitEtb: Number(exemptLimitEtb || 0),
    appliesTo: String(appliesTo || (customerName ? 'CUSTOMER' : employeeName ? 'EMPLOYEE' : departmentName ? 'DEPARTMENT' : 'ALL')).toUpperCase(),
    departmentName: String(departmentName || '').trim(),
    customerName: String(customerName || '').trim(),
    employeeName: String(employeeName || '').trim(),
    taxable: taxable !== undefined ? Boolean(taxable) : true,
    active: active !== undefined ? Boolean(active) : true,
    description: String(description || '').trim()
  };
  db.hr.allowances.push(a);
  writeDB(db);
  res.status(201).json({ success: true, allowance: a });
}

function updateAllowance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const a = db.hr.allowances.find(x => x.id === req.params.id);
  if (!a) return res.status(404).json({ error: 'Allowance not found' });
  const b = req.body || {};
  Object.assign(a, {
    code: b.code !== undefined ? String(b.code).trim() : a.code,
    name: b.name !== undefined ? String(b.name).trim() : a.name,
    calculationType: b.calculationType !== undefined ? String(b.calculationType).toUpperCase() : a.calculationType,
    defaultAmount: b.defaultAmount !== undefined ? Number(b.defaultAmount) : a.defaultAmount,
    frequency: b.frequency !== undefined ? String(b.frequency).toUpperCase() : (a.frequency || 'MONTHLY'),
    exemptLimitEtb: b.exemptLimitEtb !== undefined ? Number(b.exemptLimitEtb) : Number(a.exemptLimitEtb || 0),
    appliesTo: b.appliesTo !== undefined ? String(b.appliesTo).toUpperCase() : (a.appliesTo || 'ALL'),
    departmentName: b.departmentName !== undefined ? String(b.departmentName).trim() : (a.departmentName || ''),
    customerName: b.customerName !== undefined ? String(b.customerName).trim() : (a.customerName || ''),
    employeeName: b.employeeName !== undefined ? String(b.employeeName).trim() : (a.employeeName || ''),
    taxable: b.taxable !== undefined ? Boolean(b.taxable) : a.taxable,
    active: b.active !== undefined ? Boolean(b.active) : (a.active !== false),
    description: b.description !== undefined ? String(b.description).trim() : (a.description || '')
  });
  writeDB(db);
  res.json({ success: true, allowance: a });
}

function deleteAllowance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.allowances = db.hr.allowances.filter(a => a.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Attendance + Barcode Scanner Terminal
function scanAttendance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const code = String(req.body?.code || '').trim();
  if (!code) return res.status(400).json({ error: 'Scan code or Employee Code is required' });

  const emp = db.hr.employees.find(e =>
    (e.employeeCode || '').toLowerCase() === code.toLowerCase() ||
    (e.fullName || '').toLowerCase() === code.toLowerCase() ||
    e.id === code
  );
  if (!emp) return res.status(404).json({ error: `No employee found matching code "${code}"` });

  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().slice(0, 5);
  const existing = db.hr.attendance.find(a => a.date === today && (a.employeeId === emp.id || a.employeeName === emp.fullName));

  let action = 'CHECK_IN';
  if (!existing) {
    const isLate = now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 0);
    const rec = {
      id: `att-${Date.now()}`,
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullName,
      date: today,
      status: isLate ? 'LATE' : 'PRESENT_OFFICE',
      checkIn: timeStr,
      checkOut: '',
      portLocation: emp.department || 'Office',
      notes: 'Barcode Scanner Check-In'
    };
    db.hr.attendance.unshift(rec);
  } else {
    action = 'CHECK_OUT';
    existing.checkOut = timeStr;
  }

  writeDB(db);
  res.json({ success: true, action, time: timeStr, employee: emp });
}

function recordAttendance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeId, employeeName, date, status, checkIn, checkOut, location, portLocation, notes } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee name is required' });

  const attDate = date || new Date().toISOString().split('T')[0];
  const existingIdx = db.hr.attendance.findIndex(a => a.date === attDate && a.employeeName.toLowerCase() === employeeName.trim().toLowerCase());

  const rec = {
    id: existingIdx >= 0 ? db.hr.attendance[existingIdx].id : `att-${Date.now()}`,
    employeeId: employeeId || '',
    employeeName: String(employeeName).trim(),
    date: attDate,
    status: String(status || 'PRESENT_OFFICE').toUpperCase(),
    checkIn: checkIn || '08:30',
    checkOut: checkOut || '17:30',
    location: String(location || portLocation || 'Addis Office').trim(),
    portLocation: String(location || portLocation || 'Addis Office').trim(),
    notes: String(notes || '').trim()
  };

  if (existingIdx >= 0) db.hr.attendance[existingIdx] = rec;
  else db.hr.attendance.unshift(rec);

  writeDB(db);
  res.status(201).json({ success: true, record: rec });
}

function deleteAttendance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.attendance = db.hr.attendance.filter(a => a.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Leave Management
function createLeave(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeName, leaveType, startDate, endDate, days, reason } = req.body || {};
  if (!employeeName || !startDate) return res.status(400).json({ error: 'Employee name and start date are required' });

  const lv = {
    id: `lv-${Date.now()}`,
    employeeName: String(employeeName).trim(),
    leaveType: String(leaveType || 'Annual Leave').trim(),
    startDate,
    endDate: endDate || startDate,
    days: Number(days || 1),
    reason: String(reason || '').trim(),
    status: 'PENDING',
    createdAt: new Date().toISOString()
  };
  db.hr.leaveRequests.unshift(lv);
  writeDB(db);
  res.status(201).json({ success: true, leave: lv });
}

function updateLeave(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const lv = db.hr.leaveRequests.find(l => l.id === req.params.id);
  if (!lv) return res.status(404).json({ error: 'Leave request not found' });
  lv.status = String(req.body?.status || 'APPROVED').toUpperCase();
  writeDB(db);
  res.json({ success: true, leave: lv });
}

function deleteLeave(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.leaveRequests = db.hr.leaveRequests.filter(l => l.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Departments CRUD
function seedDefaultDepartments(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const defaults = [
    { id: 'dep-1', code: 'OPS', name: 'Operations & Customs', headName: '', description: 'Addis / Mojo / Kaliti Customs Clearance' },
    { id: 'dep-2', code: 'DJB', name: 'Djibouti Port', headName: '', description: 'Djibouti Port Transit & Loading' },
    { id: 'dep-3', code: 'TRN', name: 'Inland Transport', headName: '', description: 'Fleet Dispatch & Waybills' },
    { id: 'dep-4', code: 'FIN', name: 'Finance & Treasury', headName: '', description: 'Petty Cash, CPO, Invoicing & Payroll' },
    { id: 'dep-5', code: 'ADM', name: 'Office Admin', headName: '', description: 'Reception & Administration' }
  ];
  defaults.forEach(d => {
    if (!db.hr.departments.some(x => (x.name || '').toLowerCase() === d.name.toLowerCase())) {
      db.hr.departments.push(d);
    }
  });
  writeDB(db);
  res.json({ success: true, departments: db.hr.departments });
}

function createDepartment(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { code, name, headName, location, description } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Department name is required' });
  const dep = {
    id: `dep-${Date.now()}`,
    code: String(code || String(name).trim().slice(0, 4).toUpperCase()).trim(),
    name: String(name).trim(),
    headName: String(headName || '').trim(),
    location: String(location || 'Addis Head Office').trim(),
    description: String(description || '').trim()
  };
  db.hr.departments.unshift(dep);
  writeDB(db);
  res.status(201).json({ success: true, department: dep });
}

function updateDepartment(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const d = db.hr.departments.find(x => x.id === req.params.id);
  if (!d) return res.status(404).json({ error: 'Department not found' });
  const b = req.body || {};
  Object.assign(d, {
    code: b.code !== undefined ? String(b.code).trim() : d.code,
    name: b.name !== undefined ? String(b.name).trim() : d.name,
    headName: b.headName !== undefined ? String(b.headName).trim() : d.headName,
    location: b.location !== undefined ? String(b.location).trim() : (d.location || 'Addis Head Office'),
    description: b.description !== undefined ? String(b.description).trim() : d.description
  });
  writeDB(db);
  res.json({ success: true, department: d });
}

function deleteDepartment(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.departments = db.hr.departments.filter(d => d.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Overtime CRUD
function createOvertime(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeId, employeeName, date, hours, multiplier, hourlyRate, reason } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee is required' });
  const emp = db.hr.employees.find(e => e.id === employeeId || e.fullName === employeeName);
  const baseHourly = Number(hourlyRate || 0) > 0 ? Number(hourlyRate) : ((Number(emp?.basicSalary || 0) / 176) || 100);
  const hrs = Number(hours || 0);
  const mult = Number(multiplier || 1.5);
  const otPayEtb = Math.round(hrs * baseHourly * mult * 100) / 100;
  const ot = {
    id: `ot-${Date.now()}`,
    employeeId: employeeId || emp?.id || '',
    employeeName: String(employeeName).trim(),
    date: date || new Date().toISOString().split('T')[0],
    hours: hrs,
    multiplier: mult,
    hourlyRate: Math.round(baseHourly * 100) / 100,
    otPayEtb,
    status: 'APPROVED',
    reason: String(reason || '').trim()
  };
  db.hr.overtime.unshift(ot);
  writeDB(db);
  res.status(201).json({ success: true, overtime: ot });
}

function deleteOvertime(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.overtime = db.hr.overtime.filter(o => o.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Absences CRUD
function createAbsence(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeId, employeeName, date, absenceType, days, deductible, reason } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee is required' });
  const abs = {
    id: `abs-${Date.now()}`,
    employeeId: employeeId || '',
    employeeName: String(employeeName).trim(),
    date: date || new Date().toISOString().split('T')[0],
    absenceType: String(absenceType || 'UNEXCUSED').toUpperCase(),
    days: Number(days || 1),
    deductible: deductible !== false,
    reason: String(reason || '').trim()
  };
  db.hr.absences.unshift(abs);
  writeDB(db);
  res.status(201).json({ success: true, absence: abs });
}

function deleteAbsence(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.absences = db.hr.absences.filter(a => a.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Advances CRUD
function createAdvance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeId, employeeName, date, amountEtb, monthlyDeductionEtb, accountSource, syncToFinance, reason } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee is required' });
  const amt = Number(amountEtb || 0);
  if (amt <= 0) return res.status(400).json({ error: 'Advance amount must be greater than 0' });
  const adv = {
    id: `adv-${Date.now()}`,
    employeeId: employeeId || '',
    employeeName: String(employeeName).trim(),
    date: date || new Date().toISOString().split('T')[0],
    amountEtb: amt,
    monthlyDeductionEtb: Number(monthlyDeductionEtb || amt),
    remainingBalanceEtb: amt,
    status: 'ACTIVE',
    accountSource: accountSource || 'Company Bank / Telebirr',
    syncedToFinance: Boolean(syncToFinance),
    reason: String(reason || '').trim()
  };
  db.hr.advances.unshift(adv);
  if (syncToFinance) {
    if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
    db.pettyCash.unshift({
      id: `pc-adv-${adv.id}`,
      date: adv.date,
      entryType: 'WOCHI',
      accountSource: adv.accountSource,
      fromPerson: '',
      category: 'Staff Salary Advance',
      description: `Salary Advance — ${adv.employeeName}`,
      qty: 1,
      amount: amt,
      linkedJobRef: '',
      nbNote: adv.reason || 'Auto-synced from HR Salary Advance',
      createdAt: new Date().toISOString()
    });
  }
  writeDB(db);
  res.status(201).json({ success: true, advance: adv });
}

function deleteAdvance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.advances = db.hr.advances.filter(a => a.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Bonuses CRUD
function createBonus(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName) return res.status(400).json({ error: 'Employee is required' });
  const item = {
    id: `bon-${Date.now()}`,
    employeeId: b.employeeId || '',
    employeeName: String(b.employeeName).trim(),
    bonusType: String(b.bonusType || 'PERFORMANCE').toUpperCase(),
    amount: Number(b.amount || 0),
    payrollMonth: b.payrollMonth || new Date().toISOString().slice(0, 7),
    reason: String(b.reason || '').trim(),
    status: 'PENDING'
  };
  db.hr.bonuses.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, bonus: item });
}

function updateBonus(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.bonuses.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = String(req.body?.status || 'APPROVED').toUpperCase();
  writeDB(db);
  res.json({ success: true, bonus: item });
}

function deleteBonus(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.bonuses = db.hr.bonuses.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Commissions CRUD
function createCommission(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName) return res.status(400).json({ error: 'Employee is required' });
  const collected = Number(b.collectedAmount || 0);
  const rate = Number(b.commissionRate || 0);
  const commissionAmount = b.commissionAmount !== undefined ? Number(b.commissionAmount) : Math.round((collected * (rate / 100)) * 100) / 100;
  const item = {
    id: `com-${Date.now()}`,
    employeeId: b.employeeId || '',
    employeeName: String(b.employeeName).trim(),
    date: b.date || new Date().toISOString().split('T')[0],
    reference: String(b.reference || '').trim(),
    collectedAmount: collected,
    commissionRate: rate,
    commissionAmount,
    payrollMonth: b.payrollMonth || new Date().toISOString().slice(0, 7),
    notes: String(b.notes || '').trim(),
    status: 'PENDING'
  };
  db.hr.commissions.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, commission: item });
}

function updateCommission(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.commissions.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = String(req.body?.status || 'APPROVED').toUpperCase();
  writeDB(db);
  res.json({ success: true, commission: item });
}

function deleteCommission(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.commissions = db.hr.commissions.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Loans CRUD
function createLoan(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName) return res.status(400).json({ error: 'Employee is required' });
  const principal = Number(b.principalAmount || 0);
  const item = {
    id: `loan-${Date.now()}`,
    loanNumber: `LN-${String(db.hr.loans.length + 1).padStart(4, '0')}`,
    employeeId: b.employeeId || '',
    employeeName: String(b.employeeName).trim(),
    principalAmount: principal,
    monthlyDeduction: Number(b.monthlyDeduction || principal),
    remainingBalance: principal,
    startMonth: b.startMonth || new Date().toISOString().slice(0, 7),
    reason: String(b.reason || '').trim(),
    status: 'PENDING'
  };
  db.hr.loans.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, loan: item });
}

function updateLoan(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.loans.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  if (req.body?.paymentAmount) {
    const pay = Number(req.body.paymentAmount);
    item.remainingBalance = Math.max(0, Number(item.remainingBalance || 0) - pay);
    if (item.remainingBalance <= 0) item.status = 'PAID';
  }
  if (req.body?.status) item.status = String(req.body.status).toUpperCase();
  writeDB(db);
  res.json({ success: true, loan: item });
}

function deleteLoan(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.loans = db.hr.loans.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Promotions & Demotions
function createPromotion(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName) return res.status(400).json({ error: 'Employee is required' });
  const emp = db.hr.employees.find(e => e.id === b.employeeId || e.fullName === b.employeeName);
  const item = {
    id: `pro-${Date.now()}`,
    employeeId: b.employeeId || emp?.id || '',
    employeeName: String(b.employeeName).trim(),
    changeType: String(b.changeType || 'PROMOTION').toUpperCase(),
    oldTitle: emp?.roleTitle || '',
    newTitle: String(b.newTitle || '').trim(),
    oldSalary: Number(emp?.basicSalary || 0),
    newSalary: Number(b.newSalary || 0),
    effectiveDate: b.effectiveDate || new Date().toISOString().split('T')[0],
    reason: String(b.reason || '').trim()
  };
  if (emp) {
    if (item.newTitle) emp.roleTitle = item.newTitle;
    if (item.newSalary > 0) emp.basicSalary = item.newSalary;
  }
  db.hr.promotions.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, promotion: item });
}

function deletePromotion(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.promotions = db.hr.promotions.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Disciplinary & Employee Documents
function createDisciplinary(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName || !b.title) return res.status(400).json({ error: 'Employee and title are required' });
  const item = {
    id: `disc-${Date.now()}`,
    kind: String(b.kind || 'DISCIPLINARY').toUpperCase(),
    employeeId: b.employeeId || '',
    employeeName: String(b.employeeName).trim(),
    recordType: String(b.recordType || 'WARNING').toUpperCase(),
    severity: String(b.severity || 'VERBAL').toUpperCase(),
    incidentDate: b.incidentDate || new Date().toISOString().split('T')[0],
    title: String(b.title).trim(),
    referenceNumber: String(b.referenceNumber || '').trim(),
    expiryDate: b.expiryDate || '',
    actionTaken: String(b.actionTaken || '').trim(),
    description: String(b.description || '').trim()
  };
  db.hr.disciplinary.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, record: item });
}

function deleteDisciplinary(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.disciplinary = db.hr.disciplinary.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Resignations CRUD
function createResignation(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName) return res.status(400).json({ error: 'Employee is required' });
  const item = {
    id: `res-${Date.now()}`,
    employeeId: b.employeeId || '',
    employeeName: String(b.employeeName).trim(),
    submittedDate: b.submittedDate || new Date().toISOString().split('T')[0],
    lastWorkingDay: b.lastWorkingDay || '',
    noticeDays: Number(b.noticeDays || 30),
    reason: String(b.reason || '').trim(),
    handoverNotes: String(b.handoverNotes || '').trim(),
    status: 'PENDING'
  };
  db.hr.resignations.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, resignation: item });
}

function updateResignation(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.resignations.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = String(req.body?.status || 'ACCEPTED').toUpperCase();
  if (item.status === 'ACCEPTED' || item.status === 'COMPLETED') {
    const emp = db.hr.employees.find(e => e.id === item.employeeId || e.fullName === item.employeeName);
    if (emp && item.status === 'COMPLETED') emp.status = 'TERMINATED';
  }
  writeDB(db);
  res.json({ success: true, resignation: item });
}

function deleteResignation(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.resignations = db.hr.resignations.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Severance CRUD
function createSeverance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName) return res.status(400).json({ error: 'Employee is required' });
  const item = {
    id: `sev-${Date.now()}`,
    employeeId: b.employeeId || '',
    employeeName: String(b.employeeName).trim(),
    exitDate: b.exitDate || new Date().toISOString().split('T')[0],
    amount: Number(b.amount || 0),
    notes: String(b.notes || '').trim(),
    status: 'PENDING'
  };
  db.hr.severance.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, severance: item });
}

function updateSeverance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.severance.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = String(req.body?.status || 'PAID').toUpperCase();
  writeDB(db);
  res.json({ success: true, severance: item });
}

function deleteSeverance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.severance = db.hr.severance.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Manpower Requisitions CRUD
function createManpower(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.jobTitle) return res.status(400).json({ error: 'Job title is required' });
  const item = {
    id: `mpr-${Date.now()}`,
    departmentName: String(b.departmentName || '').trim(),
    jobTitle: String(b.jobTitle).trim(),
    requestedCount: Number(b.requestedCount || 1),
    targetDate: b.targetDate || '',
    priority: String(b.priority || 'NORMAL').toUpperCase(),
    justification: String(b.justification || '').trim(),
    status: 'PENDING'
  };
  db.hr.manpower.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, requisition: item });
}

function updateManpower(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.manpower.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = String(req.body?.status || 'APPROVED').toUpperCase();
  writeDB(db);
  res.json({ success: true, requisition: item });
}

function deleteManpower(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.manpower = db.hr.manpower.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Recruitment CRUD
function createRecruitment(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  const item = {
    id: `rec-${Date.now()}`,
    recType: String(b.recType || 'POSTING').toUpperCase(),
    title: String(b.title || b.fullName || '').trim(),
    department: String(b.department || b.jobTitle || '').trim(),
    positions: Number(b.positions || 1),
    deadline: b.deadline || '',
    phone: String(b.phone || '').trim(),
    email: String(b.email || '').trim(),
    experience: String(b.experience || '').trim(),
    stage: String(b.stage || (b.recType === 'APPLICANT' ? 'APPLIED' : 'OPEN')).toUpperCase()
  };
  db.hr.recruitment.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, item });
}

function updateRecruitment(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.recruitment.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.stage = String(req.body?.stage || 'HIRED').toUpperCase();
  if (req.body?.convertToEmployee && item.recType === 'APPLICANT') {
    const codeNum = (db.hr.employees.length + 1).toString().padStart(3, '0');
    db.hr.employees.unshift({
      id: `emp-${Date.now()}`,
      employeeCode: `EMP-${codeNum}`,
      fullName: item.title,
      department: 'Operations & Customs',
      roleTitle: item.department || 'New Hire',
      grade: 'G-3',
      employmentType: 'PERMANENT',
      payType: 'SALARIED',
      phone: item.phone || '',
      hireDate: new Date().toISOString().split('T')[0],
      basicSalary: 0,
      monthlyAllowance: 0,
      commissionPerContainer: 0,
      status: 'ACTIVE'
    });
  }
  writeDB(db);
  res.json({ success: true, item });
}

function deleteRecruitment(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.recruitment = db.hr.recruitment.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Batch Payroll
function runBatchPayroll(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { month, accountSource, deductionsEtb, syncToFinance, notes } = req.body || {};
  const salariedActive = db.hr.employees.filter(e =>
    (e.status || 'ACTIVE').toUpperCase() === 'ACTIVE' &&
    (e.payType || 'SALARIED').toUpperCase() !== 'COMMISSION'
  );
  if (salariedActive.length === 0) {
    return res.status(400).json({ error: 'No active Salaried employees found for Batch Payroll' });
  }

  const runMonth = month || new Date().toISOString().slice(0, 7);
  let totalBasic = 0;
  let totalAllowances = 0;
  let totalOt = 0;
  let totalBonuses = 0;
  let totalIncomeTax = 0;
  let totalEmpPension = 0;
  let totalEmployerPension = 0;
  let totalAdvanceDed = 0;
  const items = [];

  salariedActive.forEach(emp => {
    const basic = Number(emp.basicSalary || 0);
    const allow = Number(emp.monthlyAllowance || 0);
    const empOt = db.hr.overtime
      .filter(o => (o.employeeId === emp.id || o.employeeName === emp.fullName) && String(o.date || '').startsWith(runMonth))
      .reduce((s, o) => s + Number(o.otPayEtb || 0), 0);
    const empBonus = db.hr.bonuses
      .filter(b => b.status === 'APPROVED' && (b.employeeId === emp.id || b.employeeName === emp.fullName) && b.payrollMonth === runMonth)
      .reduce((s, b) => s + Number(b.amount || 0), 0);
    const empAbsDays = db.hr.absences
      .filter(a => (a.employeeId === emp.id || a.employeeName === emp.fullName) && a.deductible !== false && String(a.date || '').startsWith(runMonth))
      .reduce((s, a) => s + Number(a.days || 0), 0);
    const absDed = Math.round(((basic / 30) * empAbsDays) * 100) / 100;

    const taxable = Math.max(0, basic + empOt + empBonus - absDed);
    const tax = emp.taxExempt ? 0 : Math.round(calcEthiopianIncomeTax(taxable) * 100) / 100;
    const pen7 = emp.pensionExempt ? 0 : Math.round(basic * 0.07 * 100) / 100;
    const pen11 = emp.pensionExempt ? 0 : Math.round(basic * 0.11 * 100) / 100;

    let advDed = 0;
    db.hr.advances.filter(a => a.status === 'ACTIVE' && (a.employeeId === emp.id || a.employeeName === emp.fullName)).forEach(adv => {
      const take = Math.min(Number(adv.remainingBalanceEtb || 0), Number(adv.monthlyDeductionEtb || 0));
      advDed += take;
      adv.remainingBalanceEtb = Math.max(0, Number(adv.remainingBalanceEtb || 0) - take);
      if (adv.remainingBalanceEtb <= 0) adv.status = 'SETTLED';
    });
    let loanDed = 0;
    db.hr.loans.filter(l => l.status === 'ACTIVE' && (l.employeeId === emp.id || l.employeeName === emp.fullName)).forEach(ln => {
      const take = Math.min(Number(ln.remainingBalance || 0), Number(ln.monthlyDeduction || 0));
      loanDed += take;
      ln.remainingBalance = Math.max(0, Number(ln.remainingBalance || 0) - take);
      if (ln.remainingBalance <= 0) ln.status = 'PAID';
    });

    const empGross = basic + allow + empOt + empBonus;
    const empDed = Math.round((tax + pen7 + advDed + loanDed + absDed) * 100) / 100;
    const empNet = Math.max(0, Math.round((empGross - empDed) * 100) / 100);

    items.push({
      employeeId: emp.id,
      employeeCode: emp.employeeCode || '',
      fullName: emp.fullName,
      department: emp.department,
      basicSalary: basic,
      allowance: allow,
      overtimePay: empOt,
      bonusPay: empBonus,
      grossPay: empGross,
      incomeTax: tax,
      empPension7: pen7,
      employerPension11: pen11,
      advanceAndLoanDed: advDed + loanDed,
      absenceDed: absDed,
      totalDeductions: empDed,
      netPay: empNet,
      bankAccount: emp.bankAccount || ''
    });

    totalBasic += basic;
    totalAllowances += allow;
    totalOt += empOt;
    totalBonuses += empBonus;
    totalIncomeTax += tax;
    totalEmpPension += pen7;
    totalEmployerPension += pen11;
    totalAdvanceDed += (advDed + loanDed + absDed);
  });

  const totalGross = totalBasic + totalAllowances + totalOt + totalBonuses;
  const extraDed = Number(deductionsEtb || 0);
  const totalDeductions = Math.round((totalIncomeTax + totalEmpPension + totalAdvanceDed + extraDed) * 100) / 100;
  const totalNetPay = Math.max(0, Math.round((totalGross - totalDeductions) * 100) / 100);

  const run = {
    id: `pay-${Date.now()}`,
    payrollNumber: `PAY-${runMonth}-${String(db.hr.payrollRuns.length + 1).padStart(2, '0')}`,
    month: runMonth,
    runDate: new Date().toISOString().split('T')[0],
    employeeCount: salariedActive.length,
    totalBasic,
    totalAllowances,
    totalOt,
    totalBonuses,
    totalGross,
    totalIncomeTax,
    totalEmpPension,
    totalEmployerPension,
    deductionsEtb: totalDeductions,
    totalNetPay,
    accountSource: accountSource || 'Company Bank / Telebirr',
    syncedToFinance: Boolean(syncToFinance),
    notes: String(notes || '').trim(),
    items
  };

  db.hr.payrollRuns.unshift(run);

  if (syncToFinance && totalNetPay > 0) {
    if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
    db.pettyCash.unshift({
      id: `pc-pay-${run.id}`,
      date: run.runDate,
      entryType: 'WOCHI',
      accountSource: run.accountSource,
      fromPerson: '',
      category: 'Staff Salaries (Batch Payroll)',
      description: `Batch Payroll (${run.month}) — ${run.employeeCount} Staff (Tax: ${totalIncomeTax.toFixed(0)}, Pen 7%: ${totalEmpPension.toFixed(0)})`,
      qty: run.employeeCount,
      amount: totalNetPay,
      linkedJobRef: '',
      nbNote: run.notes || 'Auto-synced from HR Batch Payroll',
      createdAt: new Date().toISOString()
    });
  }

  writeDB(db);
  res.status(201).json({ success: true, payrollRun: run });
}

// Individual & Per-Container Commission Payout
function runIndividualPayout(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeName, payoutType, jobRef, containerCount, ratePerContainer, amountEtb, totalPay, accountSource, syncToFinance, syncToJobExpenses, notes } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee name is required' });

  const qty = Number(containerCount || 1);
  const rate = Number(ratePerContainer || 0);
  const rawAmt = Number(amountEtb ?? totalPay ?? 0);
  const finalAmount = rawAmt > 0 ? rawAmt : (qty * rate);
  if (finalAmount <= 0) return res.status(400).json({ error: 'Payout amount must be greater than 0' });

  const todayStr = new Date().toISOString().split('T')[0];
  const payout = {
    id: `payind-${Date.now()}`,
    date: todayStr,
    payDate: todayStr,
    employeeName: String(employeeName).trim(),
    payoutType: String(payoutType || 'COMMISSION').toUpperCase(),
    jobRef: String(jobRef || '').trim(),
    containerCount: qty,
    ratePerContainer: rate,
    amountEtb: finalAmount,
    totalPay: finalAmount,
    accountSource: accountSource || 'Abmehut Telebirr',
    syncedToFinance: Boolean(syncToFinance),
    syncedToJobExpenses: Boolean(syncToJobExpenses),
    syncedToJobExpense: Boolean(syncToJobExpenses),
    notes: String(notes || '').trim()
  };

  db.hr.individualPayouts.unshift(payout);

  if (syncToFinance) {
    if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
    db.pettyCash.unshift({
      id: `pc-ind-${payout.id}`,
      date: payout.date,
      entryType: 'WOCHI',
      accountSource: payout.accountSource,
      fromPerson: '',
      category: payout.payoutType === 'COMMISSION' ? 'Container Commission (HR)' : 'Individual Salary / Advance',
      description: `${payout.employeeName} — ${payout.payoutType === 'COMMISSION' ? `${qty} Container(s) Commission` : 'Individual Payout'}`,
      qty,
      amount: finalAmount,
      linkedJobRef: payout.jobRef,
      nbNote: payout.notes || 'Auto-synced from HR Individual/Commission',
      createdAt: new Date().toISOString()
    });
  }

  if (syncToJobExpenses && payout.jobRef) {
    const cleanRef = payout.jobRef.toLowerCase();
    const matchedJob = (db.jobs || []).find(j => j.fileRefNumber && (j.fileRefNumber.toLowerCase() === cleanRef || j.fileRefNumber.replace('/', '-').toLowerCase() === cleanRef));
    if (matchedJob) {
      if (!matchedJob.expenses) matchedJob.expenses = [];
      matchedJob.expenses.push({
        id: `exp-hr-${payout.id}`,
        date: payout.date,
        category: 'Clearing Commission',
        description: `Container Commission — ${payout.employeeName} (${qty} ctr)`,
        currency: 'ETB',
        originalAmount: finalAmount,
        exchangeRate: 1,
        amount: finalAmount,
        paidTo: payout.employeeName,
        receiptNo: payout.id,
        containerRef: null,
        attachment: null
      });
    }
  }

  writeDB(db);
  res.status(201).json({ success: true, payout });
}

module.exports = {
  getHrData,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  createContract,
  updateContract,
  deleteContract,
  seedDefaultGrades,
  createGrade,
  updateGrade,
  deleteGrade,
  createAllowance,
  updateAllowance,
  deleteAllowance,
  scanAttendance,
  recordAttendance,
  deleteAttendance,
  createLeave,
  updateLeave,
  deleteLeave,
  seedDefaultDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  createOvertime,
  deleteOvertime,
  createAbsence,
  deleteAbsence,
  createAdvance,
  deleteAdvance,
  createBonus,
  updateBonus,
  deleteBonus,
  createCommission,
  updateCommission,
  deleteCommission,
  createLoan,
  updateLoan,
  deleteLoan,
  createPromotion,
  deletePromotion,
  createDisciplinary,
  deleteDisciplinary,
  createResignation,
  updateResignation,
  deleteResignation,
  createSeverance,
  updateSeverance,
  deleteSeverance,
  createManpower,
  updateManpower,
  deleteManpower,
  createRecruitment,
  updateRecruitment,
  deleteRecruitment,
  runBatchPayroll,
  runIndividualPayout
};
