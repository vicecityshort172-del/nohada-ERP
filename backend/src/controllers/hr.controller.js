const { readDB, writeDB } = require('../config/db');
const { ensureHrCollections, generateStationCode } = require('../services/hr.service');
const { calcEthiopianIncomeTax } = require('../lib/tax');
const { DEFAULT_STAFF_USERS } = require('../lib/constants');

function resolveEmployeeForUser(db, username, displayName, employeeId) {
  const emps = db.hr.employees || [];
  if (employeeId) {
    const byId = emps.find(e => e.id === employeeId);
    if (byId) return byId;
  }
  const cleanUser = String(username || '').trim().toLowerCase();
  if (cleanUser && Array.isArray(db.users)) {
    const usr = db.users.find(u => (u.username || '').toLowerCase() === cleanUser);
    if (usr && usr.employeeId) {
      const byUsrLink = emps.find(e => e.id === usr.employeeId);
      if (byUsrLink) return byUsrLink;
    }
  }
  if (cleanUser) {
    const byUsername = emps.find(e => (e.username || '').toLowerCase() === cleanUser);
    if (byUsername) return byUsername;
    const byCode = emps.find(e => (e.employeeCode || '').toLowerCase() === cleanUser);
    if (byCode) return byCode;
  }
  const cleanDisp = String(displayName || '').trim().toLowerCase();
  if (cleanDisp) {
    const byName = emps.find(e => (e.fullName || '').toLowerCase() === cleanDisp);
    if (byName) return byName;
  }
  return null;
}

function createEmployeeLogin(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const emp = db.hr.employees.find(e => e.id === req.params.id);
  if (!emp) return res.status(404).json({ error: 'Employee not found' });

  const { username, password, role } = req.body || {};
  const cleanUser = String(username || '').trim().toLowerCase();
  if (!cleanUser) return res.status(400).json({ error: 'Username is required' });
  if (!password || String(password).length < 4) return res.status(400).json({ error: 'Password must be at least 4 characters' });

  if (!Array.isArray(db.users) || db.users.length === 0) {
    db.users = DEFAULT_STAFF_USERS.map(u => ({ ...u }));
  }

  const targetRole = String(role || 'EMPLOYEE').toUpperCase().trim();
  const existing = db.users.find(u => (u.username || '').toLowerCase() === cleanUser);
  if (existing) {
    if (existing.employeeId && existing.employeeId !== emp.id) {
      return res.status(400).json({ error: `Username "${cleanUser}" is already assigned to another employee.` });
    }
    existing.password = String(password);
    existing.displayName = existing.displayName || emp.fullName;
    existing.role = role ? targetRole : (existing.role || 'EMPLOYEE');
    existing.employeeId = emp.id;
  } else {
    db.users.push({
      username: cleanUser,
      password: String(password),
      displayName: emp.fullName,
      role: targetRole,
      employeeId: emp.id
    });
  }

  emp.username = cleanUser;
  writeDB(db);
  res.json({ success: true, username: cleanUser, role: existing ? existing.role : targetRole, message: `Login account "${cleanUser}" linked to ${emp.fullName}` });
}

function getMyPortalData(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const ethNow = getEthiopiaNow();
  const month = String(req.query?.month || ethNow.dateStr.slice(0, 7)).slice(0, 7);
  const curYear = ethNow.dateStr.slice(0, 4);
  const { username, displayName, employeeId } = req.query || {};

  const emp = resolveEmployeeForUser(db, username, displayName, employeeId);
  if (!emp) {
    return res.json({
      success: true,
      linked: false,
      message: 'Your login account is not linked to an HR Employee profile yet. Ask HR to click the Login button on your row in HR → Employees.'
    });
  }

  const isSameEmp = (rec) => (rec.employeeId && rec.employeeId === emp.id) || (rec.employeeName || '').toLowerCase() === (emp.fullName || '').toLowerCase();

  const monthLogs = db.hr.attendance
    .filter(a => isSameEmp(a) && String(a.date || '').startsWith(month))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
    .map(a => ({
      ...a,
      workedHours: a.workedHours !== undefined && a.workedHours !== null ? Number(a.workedHours) : calcWorkedHours(a.checkIn, a.checkOut),
      lateMinutes: Number(a.lateMinutes || 0)
    }));

  const attendanceSummary = {
    present: monthLogs.filter(a => ['PRESENT', 'PRESENT_OFFICE', 'FIELD_PORT'].includes((a.status || '').toUpperCase())).length,
    late: monthLogs.filter(a => (a.status || '').toUpperCase() === 'LATE').length,
    absent: monthLogs.filter(a => (a.status || '').toUpperCase() === 'ABSENT').length,
    halfDay: monthLogs.filter(a => (a.status || '').toUpperCase() === 'HALF_DAY').length,
    onLeave: monthLogs.filter(a => (a.status || '').toUpperCase() === 'ON_LEAVE').length,
    totalLateMinutes: monthLogs.reduce((s, a) => s + Number(a.lateMinutes || 0), 0),
    totalWorkedHours: Math.round(monthLogs.reduce((s, a) => s + Number(a.workedHours || 0), 0) * 100) / 100
  };

  const leaveRequests = db.hr.leaveRequests
    .filter(isSameEmp)
    .sort((a, b) => String(b.createdAt || b.startDate || '').localeCompare(String(a.createdAt || a.startDate || '')));

  const annualYear = leaveRequests.filter(l => String(l.leaveType || '').toLowerCase().includes('annual') && String(l.startDate || '').startsWith(curYear));
  const entitledDays = Number(emp.annualLeaveEntitlement ?? 25);
  const usedDays = annualYear.filter(l => (l.status || '').toUpperCase() === 'APPROVED').reduce((s, l) => s + Number(l.days || 0), 0);
  const pendingDays = annualYear.filter(l => (l.status || '').toUpperCase() === 'PENDING').reduce((s, l) => s + Number(l.days || 0), 0);
  const leaveBalance = {
    entitledDays,
    usedDays,
    pendingDays,
    remainingDays: Math.max(0, entitledDays - usedDays)
  };

  const payslips = [];
  (db.hr.payrollRuns || []).forEach(r => {
    const rStatus = (r.status || (r.syncedToFinance ? 'POSTED' : 'DRAFT')).toUpperCase();
    if (rStatus !== 'POSTED') return;
    const item = (r.items || []).find(i => (i.employeeId && i.employeeId === emp.id) || (i.fullName || '').toLowerCase() === (emp.fullName || '').toLowerCase());
    if (item) {
      payslips.push({
        runId: r.id,
        payrollNumber: r.payrollNumber || r.id,
        month: r.month,
        runDate: r.runDate,
        ...item
      });
    }
  });

  const todayAttendance = db.hr.attendance.find(a => isSameEmp(a) && a.date === ethNow.dateStr) || null;

  res.json({
    success: true,
    linked: true,
    employee: {
      id: emp.id,
      employeeCode: emp.employeeCode,
      fullName: emp.fullName,
      department: emp.department,
      roleTitle: emp.roleTitle,
      grade: emp.grade,
      bankName: emp.bankName,
      bankAccount: emp.bankAccount
    },
    month,
    todayDate: ethNow.dateStr,
    todayAttendance,
    registeredDevice: emp.registeredDevice || null,
    requireDeviceLock: db.hr.attendanceStation?.requireDeviceLock !== false,
    attendanceSummary,
    attendanceLogs: monthLogs,
    leaveBalance,
    leaveRequests,
    payslips
  });
}

function createMyLeave(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { username, displayName, employeeId, leaveType, startDate, endDate, days, reason } = req.body || {};
  const emp = resolveEmployeeForUser(db, username, displayName, employeeId);
  if (!emp) return res.status(404).json({ error: 'Employee profile not linked to this login account.' });
  if (!startDate) return res.status(400).json({ error: 'Start date is required' });

  const finalEnd = endDate || startDate;
  if (finalEnd < startDate) return res.status(400).json({ error: 'End date must be on or after start date.' });
  const computedDays = enumerateDates(startDate, finalEnd).length || 1;
  const rawDays = Number(days || 0);

  const lv = {
    id: `lv-${Date.now()}`,
    employeeId: emp.id,
    employeeName: emp.fullName,
    leaveType: String(leaveType || 'Annual Leave').trim(),
    startDate,
    endDate: finalEnd,
    days: rawDays > 0 ? rawDays : computedDays,
    reason: String(reason || '').trim(),
    status: 'PENDING',
    decisionNote: '',
    approvedBy: '',
    decisionDate: '',
    requestedVia: 'SELF_SERVICE',
    createdAt: new Date().toISOString()
  };
  db.hr.leaveRequests.unshift(lv);
  writeDB(db);
  res.status(201).json({ success: true, leave: lv });
}

function cancelMyLeave(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const lv = db.hr.leaveRequests.find(l => l.id === req.params.id);
  if (!lv) return res.status(404).json({ error: 'Leave request not found' });
  if ((lv.status || 'PENDING').toUpperCase() !== 'PENDING') {
    return res.status(400).json({ error: 'Only PENDING leave requests can be cancelled.' });
  }
  db.hr.leaveRequests = db.hr.leaveRequests.filter(l => l.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

function getEthiopiaNow() {
  const now = new Date();
  const ethMs = now.getTime() + 3 * 3600000;
  const ethDate = new Date(ethMs);
  const pad = (n) => String(n).padStart(2, '0');
  const dateStr = `${ethDate.getUTCFullYear()}-${pad(ethDate.getUTCMonth() + 1)}-${pad(ethDate.getUTCDate())}`;
  const hours = ethDate.getUTCHours();
  const minutes = ethDate.getUTCMinutes();
  const timeStr = `${pad(hours)}:${pad(minutes)}`;
  return { dateStr, timeStr, hours, minutes };
}

function calcLateMinutes(checkIn, cutoffHour = 9, cutoffMin = 0) {
  if (!checkIn || typeof checkIn !== 'string') return 0;
  const m = checkIn.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m) return 0;
  const totalIn = Number(m[1]) * 60 + Number(m[2]);
  const totalCut = cutoffHour * 60 + cutoffMin;
  return totalIn > totalCut ? totalIn - totalCut : 0;
}

function calcWorkedHours(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const m1 = String(checkIn).trim().match(/^(\d{1,2}):(\d{2})/);
  const m2 = String(checkOut).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m1 || !m2) return 0;
  const min1 = Number(m1[1]) * 60 + Number(m1[2]);
  const min2 = Number(m2[1]) * 60 + Number(m2[2]);
  if (min2 <= min1) return 0;
  return Math.round(((min2 - min1) / 60) * 100) / 100;
}

function enumerateDates(startDate, endDate) {
  const out = [];
  if (!startDate) return out;
  const sParts = String(startDate).slice(0, 10).split('-').map(Number);
  const eParts = String(endDate || startDate).slice(0, 10).split('-').map(Number);
  if (sParts.length !== 3 || eParts.length !== 3) return [String(startDate).slice(0, 10)];
  const cur = new Date(Date.UTC(sParts[0], sParts[1] - 1, sParts[2]));
  const end = new Date(Date.UTC(eParts[0], eParts[1] - 1, eParts[2]));
  const pad = (n) => String(n).padStart(2, '0');
  let guard = 0;
  while (cur.getTime() <= end.getTime() && guard < 180) {
    out.push(`${cur.getUTCFullYear()}-${pad(cur.getUTCMonth() + 1)}-${pad(cur.getUTCDate())}`);
    cur.setUTCDate(cur.getUTCDate() + 1);
    guard++;
  }
  return out;
}

function getHrData(req, res) {
  const db = readDB();
  ensureHrCollections(db);

  const ethNow = getEthiopiaNow();
  const today = ethNow.dateStr;
  const curYear = today.slice(0, 4);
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
  const presentToday = db.hr.attendance.filter(a => a.date === today && ['PRESENT', 'PRESENT_OFFICE', 'FIELD_PORT'].includes((a.status || '').toUpperCase())).length;
  const lateToday = db.hr.attendance.filter(a => a.date === today && (a.status || '').toUpperCase() === 'LATE').length;
  const absentToday = db.hr.attendance.filter(a => a.date === today && (a.status || '').toUpperCase() === 'ABSENT').length;
  const onLeaveEmpSet = new Set();
  db.hr.attendance.filter(a => a.date === today && (a.status || '').toUpperCase() === 'ON_LEAVE').forEach(a => onLeaveEmpSet.add(a.employeeId || (a.employeeName || '').toLowerCase()));
  db.hr.leaveRequests.filter(l => (l.status || '').toUpperCase() === 'APPROVED' && l.startDate && l.startDate <= today && (l.endDate || l.startDate) >= today).forEach(l => onLeaveEmpSet.add(l.employeeId || (l.employeeName || '').toLowerCase()));
  const onLeaveToday = onLeaveEmpSet.size;
  const pendingLeaves = db.hr.leaveRequests.filter(l => (l.status || 'PENDING').toUpperCase() === 'PENDING').length;
  const totalOtPay = db.hr.overtime.filter(o => (o.status || 'APPROVED').toUpperCase() === 'APPROVED').reduce((s, o) => s + Number(o.otPayEtb || 0), 0);
  const activeAdvancesBalance = db.hr.advances.filter(a => a.status === 'ACTIVE').reduce((s, a) => s + Number(a.remainingBalanceEtb || 0), 0);

  const leaveBalances = db.hr.employees.map(e => {
    const entitledDays = Number(e.annualLeaveEntitlement ?? 25);
    const matchingAnnual = db.hr.leaveRequests.filter(l => {
      const sameEmp = (l.employeeId && l.employeeId === e.id) || (l.employeeName || '').toLowerCase() === (e.fullName || '').toLowerCase();
      const isAnnual = String(l.leaveType || '').toLowerCase().includes('annual');
      const inYear = String(l.startDate || '').startsWith(curYear);
      return sameEmp && isAnnual && inYear;
    });
    const usedDays = matchingAnnual.filter(l => (l.status || '').toUpperCase() === 'APPROVED').reduce((s, l) => s + Number(l.days || 0), 0);
    const pendingDays = matchingAnnual.filter(l => (l.status || '').toUpperCase() === 'PENDING').reduce((s, l) => s + Number(l.days || 0), 0);
    return {
      employeeId: e.id,
      employeeCode: e.employeeCode || '',
      fullName: e.fullName,
      department: e.department || '',
      entitledDays,
      usedDays,
      pendingDays,
      remainingDays: Math.max(0, entitledDays - usedDays)
    };
  });

  const enrichedAttendance = db.hr.attendance.map(a => ({
    ...a,
    workedHours: a.workedHours !== undefined && a.workedHours !== null ? Number(a.workedHours) : calcWorkedHours(a.checkIn, a.checkOut),
    lateMinutes: Number(a.lateMinutes || 0)
  }));

  const enrichedAbsences = db.hr.absences.map(a => {
    const emp = db.hr.employees.find(e => (a.employeeId && e.id === a.employeeId) || (e.fullName || '').toLowerCase() === (a.employeeName || '').toLowerCase());
    const basic = Number(emp?.basicSalary || 0);
    const days = Number(a.days || 0);
    const deductionEtb = a.deductible !== false ? Math.round(((basic / 30) * days) * 100) / 100 : 0;
    return {
      ...a,
      source: a.source || 'MANUAL',
      deductionEtb
    };
  });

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
    attendance: enrichedAttendance,
    overtime: db.hr.overtime,
    absences: enrichedAbsences,
    leaveRequests: db.hr.leaveRequests,
    leaveBalances,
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
  if (b.loginUsername && String(b.loginUsername).trim()) {
    const cleanUser = String(b.loginUsername).trim().toLowerCase();
    const loginPass = String(b.loginPassword || '').trim();
    if (loginPass.length < 4) {
      return res.status(400).json({ error: 'Login password must be at least 4 characters when creating a system login.' });
    }
    if (!Array.isArray(db.users) || db.users.length === 0) {
      db.users = DEFAULT_STAFF_USERS.map(u => ({ ...u }));
    }
    const targetRole = String(b.loginRole || 'EMPLOYEE').toUpperCase().trim();
    const existingUsr = db.users.find(u => (u.username || '').toLowerCase() === cleanUser);
    if (existingUsr && existingUsr.employeeId && existingUsr.employeeId !== emp.id) {
      return res.status(400).json({ error: `Username "${cleanUser}" is already taken by another employee.` });
    }
    if (existingUsr) {
      existingUsr.password = loginPass;
      existingUsr.displayName = emp.fullName;
      existingUsr.role = targetRole;
      existingUsr.employeeId = emp.id;
    } else {
      db.users.push({ username: cleanUser, password: loginPass, displayName: emp.fullName, role: targetRole, employeeId: emp.id });
    }
    emp.username = cleanUser;
    emp.loginRole = targetRole;
  }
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
  if (b.loginUsername && String(b.loginUsername).trim()) {
    const cleanUser = String(b.loginUsername).trim().toLowerCase();
    const loginPass = String(b.loginPassword || '').trim();
    const targetRole = String(b.loginRole || emp.loginRole || 'EMPLOYEE').toUpperCase().trim();
    if (!Array.isArray(db.users) || db.users.length === 0) {
      db.users = DEFAULT_STAFF_USERS.map(u => ({ ...u }));
    }
    const existingUsr = db.users.find(u => (u.username || '').toLowerCase() === cleanUser);
    if (existingUsr && existingUsr.employeeId && existingUsr.employeeId !== emp.id) {
      return res.status(400).json({ error: `Username "${cleanUser}" is already assigned to another employee.` });
    }
    if (existingUsr) {
      if (loginPass.length >= 4) existingUsr.password = loginPass;
      existingUsr.displayName = emp.fullName;
      existingUsr.role = targetRole;
      existingUsr.employeeId = emp.id;
    } else {
      if (loginPass.length < 4) {
        return res.status(400).json({ error: 'Password (min 4 characters) is required to create a new login account.' });
      }
      db.users.push({ username: cleanUser, password: loginPass, displayName: emp.fullName, role: targetRole, employeeId: emp.id });
    }
    emp.username = cleanUser;
    emp.loginRole = targetRole;
  }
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

// Office Master Attendance Station (QR / Barcode) & Device Lock
function getAttendanceStation(req, res) {
  const db = readDB();
  const hadStation = Boolean(db.hr?.attendanceStation?.stationCode);
  ensureHrCollections(db);
  if (!hadStation) writeDB(db);
  res.json({ success: true, station: db.hr.attendanceStation });
}

function regenerateAttendanceStation(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { keepCode, stationName, requireDeviceLock, updatedBy } = req.body || {};
  const st = db.hr.attendanceStation;
  if (!keepCode) st.stationCode = generateStationCode();
  if (stationName !== undefined && String(stationName).trim()) st.stationName = String(stationName).trim();
  if (requireDeviceLock !== undefined) st.requireDeviceLock = Boolean(requireDeviceLock);
  st.updatedAt = new Date().toISOString();
  st.updatedBy = String(updatedBy || req.user?.displayName || req.user?.username || 'HR / Admin').trim();
  writeDB(db);
  res.json({ success: true, station: st });
}

function resetEmployeeDevice(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const emp = db.hr.employees.find(e => e.id === req.params.id);
  if (!emp) return res.status(404).json({ error: 'Employee not found' });
  emp.registeredDevice = null;
  writeDB(db);
  res.json({ success: true, message: `Device lock reset for ${emp.fullName}. They can bind a new phone on their next scan.` });
}

function selfScanAttendance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  const username = b.username || req.user?.username;
  const displayName = b.displayName || req.user?.displayName;
  const employeeId = b.employeeId || req.user?.employeeId;

  const emp = resolveEmployeeForUser(db, username, displayName, employeeId);
  if (!emp) {
    return res.status(404).json({ error: 'Your login account is not linked to an HR Employee profile.' });
  }

  const submittedCode = String(b.stationCode || '').trim().toUpperCase();
  const activeCode = String(db.hr.attendanceStation?.stationCode || '').trim().toUpperCase();
  if (!submittedCode || submittedCode !== activeCode) {
    return res.status(400).json({ error: 'Invalid or expired Office Attendance Code. Please scan the current poster in the office.' });
  }

  const deviceId = String(b.deviceId || '').trim();
  const deviceFingerprint = String(b.deviceFingerprint || '').trim();
  const deviceLabel = String(b.deviceLabel || 'Mobile Browser').trim();
  if (!deviceId) {
    return res.status(400).json({ error: 'Device ID could not be detected. Please refresh and allow browser storage.' });
  }

  const requireLock = db.hr.attendanceStation?.requireDeviceLock !== false;
  if (requireLock) {
    const otherOwner = db.hr.employees.find(other =>
      other.id !== emp.id &&
      other.registeredDevice?.deviceId &&
      other.registeredDevice.deviceId === deviceId
    );
    if (otherOwner) {
      return res.status(403).json({
        error: `This device (${deviceId}) is already registered to ${otherOwner.fullName}. You cannot sign attendance using another employee's phone.`
      });
    }

    if (!emp.registeredDevice || !emp.registeredDevice.deviceId) {
      emp.registeredDevice = {
        deviceId,
        deviceFingerprint,
        deviceLabel,
        registeredAt: new Date().toISOString()
      };
    } else if (emp.registeredDevice.deviceId !== deviceId) {
      return res.status(403).json({
        error: `Device mismatch! Your account is locked to ${emp.registeredDevice.deviceLabel || 'your registered phone'} (${emp.registeredDevice.deviceId}). Please use your own phone or ask HR to reset your device.`
      });
    }
  }

  const ethNow = getEthiopiaNow();
  const today = ethNow.dateStr;
  const timeStr = ethNow.timeStr;
  const existing = db.hr.attendance.find(a =>
    a.date === today && ((a.employeeId && a.employeeId === emp.id) || (a.employeeName || '').toLowerCase() === (emp.fullName || '').toLowerCase())
  );

  if (!existing) {
    const lateMinutes = calcLateMinutes(timeStr, 9, 0);
    const rec = {
      id: `att-${Date.now()}`,
      employeeId: emp.id,
      employeeCode: emp.employeeCode || '',
      employeeName: emp.fullName,
      date: today,
      status: lateMinutes > 0 ? 'LATE' : 'PRESENT',
      checkIn: timeStr,
      checkOut: '',
      lateMinutes,
      workedHours: 0,
      checkInMethod: 'SELF_SCAN',
      deviceId,
      deviceLabel,
      signedBy: emp.fullName,
      location: db.hr.attendanceStation.stationName || 'Addis Head Office',
      portLocation: db.hr.attendanceStation.stationName || 'Addis Head Office',
      notes: `Self Check-In via Office Code (${deviceId})`
    };
    db.hr.attendance.unshift(rec);
    writeDB(db);
    return res.json({
      success: true,
      action: 'CHECK_IN',
      time: timeStr,
      record: rec,
      registeredDevice: emp.registeredDevice || null,
      message: `Checked IN at ${timeStr} (${rec.status === 'LATE' ? `${lateMinutes}m late` : 'On Time'})`
    });
  }

  if (!existing.checkOut) {
    existing.checkOut = timeStr;
    existing.workedHours = calcWorkedHours(existing.checkIn, timeStr);
    existing.checkOutDeviceId = deviceId;
    existing.employeeCode = existing.employeeCode || emp.employeeCode || '';
    if (!existing.employeeId) existing.employeeId = emp.id;
    writeDB(db);
    return res.json({
      success: true,
      action: 'CHECK_OUT',
      time: timeStr,
      record: existing,
      registeredDevice: emp.registeredDevice || null,
      message: `Checked OUT at ${timeStr} (${existing.workedHours} hrs worked)`
    });
  }

  return res.json({
    success: true,
    alreadyCompleted: true,
    record: existing,
    registeredDevice: emp.registeredDevice || null,
    message: `You already checked in at ${existing.checkIn} and checked out at ${existing.checkOut} today.`
  });
}

// Attendance + HR Quick Sign-In (By Employee Name or Employee Number)
function scanAttendance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const rawQuery = String(req.body?.query || req.body?.code || '').trim();
  const targetEmpId = String(req.body?.employeeId || '').trim();
  if (!rawQuery && !targetEmpId) {
    return res.status(400).json({ error: 'Employee Name or Employee Number is required' });
  }

  const qLower = rawQuery.toLowerCase();
  let emp = null;
  if (targetEmpId) {
    emp = db.hr.employees.find(e => e.id === targetEmpId);
  }
  if (!emp && rawQuery) {
    emp = db.hr.employees.find(e =>
      (e.employeeCode || '').toLowerCase() === qLower ||
      (e.fullName || '').toLowerCase() === qLower ||
      e.id === rawQuery
    );
  }
  if (!emp && rawQuery) {
    const partial = db.hr.employees.filter(e =>
      (e.fullName || '').toLowerCase().includes(qLower) ||
      (e.employeeCode || '').toLowerCase().includes(qLower)
    );
    if (partial.length === 1) emp = partial[0];
    else if (partial.length > 1) {
      return res.status(400).json({ error: `Multiple employees match "${rawQuery}". Please pick one from the dropdown.` });
    }
  }
  if (!emp) return res.status(404).json({ error: `No employee found matching "${rawQuery || targetEmpId}"` });

  const ethNow = getEthiopiaNow();
  const today = req.body?.ethiopiaDate || ethNow.dateStr;
  const timeStr = req.body?.time24 || ethNow.timeStr;
  const signedBy = String(req.body?.signedBy || req.user?.displayName || req.user?.username || 'HR').trim();
  const existing = db.hr.attendance.find(a =>
    a.date === today && ((a.employeeId && a.employeeId === emp.id) || (a.employeeName || '').toLowerCase() === (emp.fullName || '').toLowerCase())
  );

  let action = 'CHECK_IN';
  let logRec = existing;
  if (!existing) {
    const lateMinutes = calcLateMinutes(timeStr, 9, 0);
    const rec = {
      id: `att-${Date.now()}`,
      employeeId: emp.id,
      employeeCode: emp.employeeCode || '',
      employeeName: emp.fullName,
      date: today,
      status: lateMinutes > 0 ? 'LATE' : 'PRESENT',
      checkIn: timeStr,
      checkOut: '',
      lateMinutes,
      workedHours: 0,
      checkInMethod: 'HR_MANUAL',
      deviceId: '',
      deviceLabel: 'HR Terminal',
      signedBy,
      location: emp.department || 'Addis Office',
      portLocation: emp.department || 'Addis Office',
      notes: `Signed by ${signedBy} (GMT+3)`
    };
    db.hr.attendance.unshift(rec);
    logRec = rec;
  } else {
    action = 'CHECK_OUT';
    existing.checkOut = timeStr;
    existing.workedHours = calcWorkedHours(existing.checkIn, timeStr);
    existing.employeeCode = existing.employeeCode || emp.employeeCode || '';
    if (!existing.employeeId) existing.employeeId = emp.id;
    existing.signedBy = existing.signedBy || signedBy;
    logRec = existing;
  }

  writeDB(db);
  res.json({ success: true, action, time: timeStr, employee: emp, log: logRec });
}

function recordAttendance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeId, employeeName, date, status, checkIn, checkOut, lateMinutes, location, portLocation, notes } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee name is required' });

  const emp = db.hr.employees.find(e => (employeeId && e.id === employeeId) || (e.fullName || '').toLowerCase() === String(employeeName).trim().toLowerCase());
  const attDate = date || getEthiopiaNow().dateStr;
  const existingIdx = db.hr.attendance.findIndex(a =>
    a.date === attDate && (
      (emp && a.employeeId === emp.id) ||
      (a.employeeName || '').toLowerCase() === String(employeeName).trim().toLowerCase()
    )
  );

  const st = String(status || 'PRESENT').toUpperCase();
  const inTime = ['ABSENT', 'ON_LEAVE', 'HOLIDAY'].includes(st) ? '' : (checkIn !== undefined ? checkIn : '08:30');
  const outTime = ['ABSENT', 'ON_LEAVE', 'HOLIDAY'].includes(st) ? '' : (checkOut !== undefined ? checkOut : '17:30');
  const computedLate = lateMinutes !== undefined && lateMinutes !== '' ? Number(lateMinutes) : (['PRESENT', 'LATE', 'PRESENT_OFFICE'].includes(st) ? calcLateMinutes(inTime, 9, 0) : 0);

  const rec = {
    id: existingIdx >= 0 ? db.hr.attendance[existingIdx].id : `att-${Date.now()}`,
    employeeId: employeeId || emp?.id || '',
    employeeCode: emp?.employeeCode || (existingIdx >= 0 ? db.hr.attendance[existingIdx].employeeCode : '') || '',
    employeeName: String(employeeName).trim(),
    date: attDate,
    status: st,
    checkIn: inTime,
    checkOut: outTime,
    lateMinutes: Math.max(0, computedLate),
    workedHours: calcWorkedHours(inTime, outTime),
    location: String(location || portLocation || 'Addis Office').trim(),
    portLocation: String(location || portLocation || 'Addis Office').trim(),
    notes: String(notes || '').trim()
  };

  if (existingIdx >= 0) db.hr.attendance[existingIdx] = rec;
  else db.hr.attendance.unshift(rec);

  writeDB(db);
  res.status(201).json({ success: true, record: rec });
}

function updateAttendance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const rec = db.hr.attendance.find(a => a.id === req.params.id);
  if (!rec) return res.status(404).json({ error: 'Attendance record not found' });
  const b = req.body || {};
  const st = b.status !== undefined ? String(b.status).toUpperCase() : rec.status;
  const inTime = b.checkIn !== undefined ? b.checkIn : rec.checkIn;
  const outTime = b.checkOut !== undefined ? b.checkOut : rec.checkOut;
  const lateMin = b.lateMinutes !== undefined && b.lateMinutes !== ''
    ? Math.max(0, Number(b.lateMinutes))
    : (['PRESENT', 'LATE', 'PRESENT_OFFICE'].includes(st) ? calcLateMinutes(inTime, 9, 0) : 0);

  Object.assign(rec, {
    date: b.date !== undefined ? b.date : rec.date,
    status: st,
    checkIn: ['ABSENT', 'ON_LEAVE', 'HOLIDAY'].includes(st) ? '' : inTime,
    checkOut: ['ABSENT', 'ON_LEAVE', 'HOLIDAY'].includes(st) ? '' : outTime,
    lateMinutes: lateMin,
    workedHours: ['ABSENT', 'ON_LEAVE', 'HOLIDAY'].includes(st) ? 0 : calcWorkedHours(inTime, outTime),
    location: (b.location ?? b.portLocation) !== undefined ? String(b.location ?? b.portLocation).trim() : rec.location,
    portLocation: (b.location ?? b.portLocation) !== undefined ? String(b.location ?? b.portLocation).trim() : rec.portLocation,
    notes: b.notes !== undefined ? String(b.notes).trim() : rec.notes
  });
  writeDB(db);
  res.json({ success: true, record: rec });
}

function bulkRecordAttendance(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { date, records, syncAbsents } = req.body || {};
  const attDate = date || getEthiopiaNow().dateStr;
  if (!Array.isArray(records) || records.length === 0) {
    return res.status(400).json({ error: 'No attendance records provided' });
  }

  let syncedAbsences = 0;
  records.forEach((row, idx) => {
    const empName = String(row.employeeName || '').trim();
    if (!empName) return;
    const emp = db.hr.employees.find(e => (row.employeeId && e.id === row.employeeId) || (e.fullName || '').toLowerCase() === empName.toLowerCase());
    const empId = row.employeeId || emp?.id || '';
    const st = String(row.status || 'PRESENT').toUpperCase();
    const isOff = ['ABSENT', 'ON_LEAVE', 'HOLIDAY'].includes(st);
    const inTime = isOff ? '' : (row.checkIn || '08:30');
    const outTime = isOff ? '' : (row.checkOut || '17:30');
    const lateMin = row.lateMinutes !== undefined && row.lateMinutes !== ''
      ? Math.max(0, Number(row.lateMinutes))
      : (['PRESENT', 'LATE', 'PRESENT_OFFICE'].includes(st) ? calcLateMinutes(inTime, 9, 0) : 0);

    const existingIdx = db.hr.attendance.findIndex(a =>
      a.date === attDate && (
        (empId && a.employeeId === empId) ||
        (a.employeeName || '').toLowerCase() === empName.toLowerCase()
      )
    );

    const rec = {
      id: existingIdx >= 0 ? db.hr.attendance[existingIdx].id : `att-${Date.now()}-${idx}`,
      employeeId: empId,
      employeeCode: emp?.employeeCode || (existingIdx >= 0 ? db.hr.attendance[existingIdx].employeeCode : '') || '',
      employeeName: empName,
      date: attDate,
      status: st,
      checkIn: inTime,
      checkOut: outTime,
      lateMinutes: lateMin,
      workedHours: isOff ? 0 : calcWorkedHours(inTime, outTime),
      location: String(row.location || emp?.department || 'Addis Office').trim(),
      portLocation: String(row.location || emp?.department || 'Addis Office').trim(),
      notes: String(row.notes || '').trim()
    };

    if (existingIdx >= 0) db.hr.attendance[existingIdx] = rec;
    else db.hr.attendance.unshift(rec);

    if (syncAbsents && st === 'ABSENT') {
      const hasAbs = db.hr.absences.some(a =>
        a.date === attDate && (
          (empId && a.employeeId === empId) ||
          (a.employeeName || '').toLowerCase() === empName.toLowerCase()
        )
      );
      if (!hasAbs) {
        const basic = Number(emp?.basicSalary || 0);
        db.hr.absences.unshift({
          id: `abs-att-${Date.now()}-${idx}`,
          employeeId: empId,
          employeeName: empName,
          date: attDate,
          absenceType: 'UNEXCUSED',
          days: 1,
          deductible: true,
          deductionEtb: Math.round((basic / 30) * 100) / 100,
          source: 'ATTENDANCE',
          reason: String(row.notes || 'Auto-synced from Daily Roll-Call').trim()
        });
        syncedAbsences++;
      }
    }
  });

  writeDB(db);
  res.json({ success: true, count: records.length, syncedAbsences });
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
  const { employeeId, employeeName, leaveType, startDate, endDate, days, totalDays, reason } = req.body || {};
  if (!employeeName || !startDate) return res.status(400).json({ error: 'Employee name and start date are required' });

  const emp = db.hr.employees.find(e => (employeeId && e.id === employeeId) || (e.fullName || '').toLowerCase() === String(employeeName).trim().toLowerCase());
  const finalEnd = endDate || startDate;
  const computedDays = enumerateDates(startDate, finalEnd).length || 1;
  const rawDays = Number(days ?? totalDays ?? 0);

  const lv = {
    id: `lv-${Date.now()}`,
    employeeId: employeeId || emp?.id || '',
    employeeName: String(employeeName).trim(),
    leaveType: String(leaveType || 'Annual Leave').trim(),
    startDate,
    endDate: finalEnd,
    days: rawDays > 0 ? rawDays : computedDays,
    reason: String(reason || '').trim(),
    status: 'PENDING',
    decisionNote: '',
    approvedBy: '',
    decisionDate: '',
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

  const b = req.body || {};
  const prevStatus = (lv.status || 'PENDING').toUpperCase();
  if (b.leaveType !== undefined) lv.leaveType = String(b.leaveType).trim();
  if (b.startDate !== undefined) lv.startDate = b.startDate;
  if (b.endDate !== undefined) lv.endDate = b.endDate || lv.startDate;
  if (b.days !== undefined) lv.days = Math.max(0.5, Number(b.days));
  else if (b.startDate !== undefined || b.endDate !== undefined) lv.days = enumerateDates(lv.startDate, lv.endDate || lv.startDate).length || 1;
  if (b.reason !== undefined) lv.reason = String(b.reason).trim();
  if (b.decisionNote !== undefined) lv.decisionNote = String(b.decisionNote).trim();
  if (b.approvedBy !== undefined) lv.approvedBy = String(b.approvedBy).trim();
  if (b.status !== undefined) lv.status = String(b.status).toUpperCase();

  if (lv.status === 'APPROVED' && prevStatus !== 'APPROVED') {
    lv.decisionDate = getEthiopiaNow().dateStr;
    const emp = db.hr.employees.find(e => (lv.employeeId && e.id === lv.employeeId) || (e.fullName || '').toLowerCase() === (lv.employeeName || '').toLowerCase());
    if (!lv.employeeId && emp) lv.employeeId = emp.id;

    // 1. Auto-sync ON_LEAVE to Attendance for every date in range (idempotent)
    enumerateDates(lv.startDate, lv.endDate || lv.startDate).forEach((d, idx) => {
      const exists = db.hr.attendance.find(a =>
        a.date === d && ((lv.employeeId && a.employeeId === lv.employeeId) || (a.employeeName || '').toLowerCase() === (lv.employeeName || '').toLowerCase())
      );
      if (!exists) {
        db.hr.attendance.unshift({
          id: `att-lv-${lv.id}-${idx}`,
          employeeId: lv.employeeId || '',
          employeeCode: emp?.employeeCode || '',
          employeeName: lv.employeeName,
          date: d,
          status: 'ON_LEAVE',
          checkIn: '',
          checkOut: '',
          lateMinutes: 0,
          workedHours: 0,
          location: 'Approved Leave',
          portLocation: 'Approved Leave',
          notes: `Approved ${lv.leaveType}`
        });
      }
    });

    // 2. If Unpaid Leave, auto-sync deductible entry to Absence Tracking for Payroll
    if (String(lv.leaveType || '').toLowerCase().includes('unpaid')) {
      const hasLinkedAbs = db.hr.absences.some(a => a.linkedLeaveId === lv.id);
      if (!hasLinkedAbs) {
        const basic = Number(emp?.basicSalary || 0);
        const lvDays = Number(lv.days || 1);
        db.hr.absences.unshift({
          id: `abs-lv-${lv.id}`,
          linkedLeaveId: lv.id,
          employeeId: lv.employeeId || '',
          employeeName: lv.employeeName,
          date: lv.startDate,
          absenceType: 'UNPAID_LEAVE',
          days: lvDays,
          deductible: true,
          deductionEtb: Math.round(((basic / 30) * lvDays) * 100) / 100,
          source: 'UNPAID_LEAVE',
          reason: `Approved Unpaid Leave (${lv.startDate} to ${lv.endDate || lv.startDate})`
        });
      }
    }
  } else if (lv.status === 'REJECTED' && prevStatus !== 'REJECTED') {
    lv.decisionDate = getEthiopiaNow().dateStr;
  }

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

// Departments CRUD (6 Core System Departments are protected & non-deletable)
function seedDefaultDepartments(req, res) {
  const db = readDB();
  ensureHrCollections(db);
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
  const dep = db.hr.departments.find(d => d.id === req.params.id);
  if (!dep) return res.status(404).json({ error: 'Department not found' });
  const lockedNames = ['admin', 'reception', 'operations', 'hr', 'finance', 'transport'];
  const lockedCodes = ['ADMIN', 'REC', 'OPS', 'HR', 'FIN', 'TRN'];
  if (dep.isSystem || lockedNames.includes((dep.name || '').toLowerCase()) || lockedCodes.includes((dep.code || '').toUpperCase())) {
    return res.status(400).json({ error: 'Core system departments (Admin, Reception, Operations, HR, Finance, Transport) cannot be deleted.' });
  }
  db.hr.departments = db.hr.departments.filter(d => d.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

// Overtime CRUD
function createOvertime(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeId, employeeName, date, hours, multiplier, rateType, hourlyRate, status, reason } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee is required' });
  const emp = db.hr.employees.find(e => (employeeId && e.id === employeeId) || (e.fullName || '').toLowerCase() === String(employeeName).trim().toLowerCase());
  const baseHourly = Number(hourlyRate || 0) > 0
    ? Number(hourlyRate)
    : (Number(emp?.basicSalary || 0) > 0 ? Number(emp.basicSalary) / 176 : 0);
  const hrs = Number(hours || 0);
  const mult = Number(multiplier ?? rateType ?? 1.5);
  const otPayEtb = Math.round(hrs * baseHourly * mult * 100) / 100;
  const ot = {
    id: `ot-${Date.now()}`,
    employeeId: employeeId || emp?.id || '',
    employeeName: String(employeeName).trim(),
    date: date || getEthiopiaNow().dateStr,
    hours: hrs,
    multiplier: mult,
    hourlyRate: Math.round(baseHourly * 100) / 100,
    otPayEtb,
    status: String(status || 'PENDING').toUpperCase(),
    approvedBy: '',
    decisionDate: '',
    decisionNote: '',
    reason: String(reason || '').trim()
  };
  db.hr.overtime.unshift(ot);
  writeDB(db);
  res.status(201).json({ success: true, overtime: ot });
}

function updateOvertime(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const ot = db.hr.overtime.find(o => o.id === req.params.id);
  if (!ot) return res.status(404).json({ error: 'Overtime record not found' });
  const b = req.body || {};
  const prevStatus = (ot.status || 'PENDING').toUpperCase();
  if (b.date !== undefined) ot.date = b.date;
  if (b.hours !== undefined) ot.hours = Number(b.hours || 0);
  if (b.multiplier !== undefined) ot.multiplier = Number(b.multiplier || 1.5);
  if (b.hourlyRate !== undefined) ot.hourlyRate = Number(b.hourlyRate || 0);
  if (b.reason !== undefined) ot.reason = String(b.reason).trim();
  if (b.approvedBy !== undefined) ot.approvedBy = String(b.approvedBy).trim();
  if (b.decisionNote !== undefined) ot.decisionNote = String(b.decisionNote).trim();
  if (b.status !== undefined) ot.status = String(b.status).toUpperCase();

  ot.otPayEtb = Math.round(Number(ot.hours || 0) * Number(ot.hourlyRate || 0) * Number(ot.multiplier || 1.5) * 100) / 100;
  if (['APPROVED', 'REJECTED'].includes(ot.status) && ot.status !== prevStatus) {
    ot.decisionDate = getEthiopiaNow().dateStr;
  }
  writeDB(db);
  res.json({ success: true, overtime: ot });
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
  const { employeeId, employeeName, date, absenceType, days, deductible, source, reason } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee is required' });
  const emp = db.hr.employees.find(e => (employeeId && e.id === employeeId) || (e.fullName || '').toLowerCase() === String(employeeName).trim().toLowerCase());
  const dDays = Number(days || 1);
  const isDed = deductible !== false;
  const basic = Number(emp?.basicSalary || 0);
  const abs = {
    id: `abs-${Date.now()}`,
    employeeId: employeeId || emp?.id || '',
    employeeName: String(employeeName).trim(),
    date: date || getEthiopiaNow().dateStr,
    absenceType: String(absenceType || 'UNEXCUSED').toUpperCase(),
    days: dDays,
    deductible: isDed,
    deductionEtb: isDed ? Math.round(((basic / 30) * dDays) * 100) / 100 : 0,
    source: String(source || 'MANUAL').toUpperCase(),
    reason: String(reason || '').trim()
  };
  db.hr.absences.unshift(abs);
  writeDB(db);
  res.status(201).json({ success: true, absence: abs });
}

function updateAbsence(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const abs = db.hr.absences.find(a => a.id === req.params.id);
  if (!abs) return res.status(404).json({ error: 'Absence record not found' });
  const b = req.body || {};
  if (b.date !== undefined) abs.date = b.date;
  if (b.absenceType !== undefined) abs.absenceType = String(b.absenceType).toUpperCase();
  if (b.days !== undefined) abs.days = Number(b.days || 1);
  if (b.deductible !== undefined) abs.deductible = Boolean(b.deductible);
  if (b.reason !== undefined) abs.reason = String(b.reason).trim();
  const emp = db.hr.employees.find(e => (abs.employeeId && e.id === abs.employeeId) || (e.fullName || '').toLowerCase() === (abs.employeeName || '').toLowerCase());
  abs.deductionEtb = abs.deductible !== false ? Math.round(((Number(emp?.basicSalary || 0) / 30) * Number(abs.days || 0)) * 100) / 100 : 0;
  writeDB(db);
  res.json({ success: true, absence: abs });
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

// Batch Payroll Engine (Preview + Draft + Post + Delete + Allowance Integration)
function computeBatchPayrollItems(db, runMonth, mutateAdvancesAndLoans = false) {
  const salariedActive = db.hr.employees.filter(e =>
    (e.status || 'ACTIVE').toUpperCase() === 'ACTIVE' &&
    (e.payType || 'SALARIED').toUpperCase() !== 'COMMISSION'
  );

  let totalBasic = 0;
  let totalAllowances = 0;
  let totalOt = 0;
  let totalBonuses = 0;
  let totalIncomeTax = 0;
  let totalEmpPension = 0;
  let totalEmployerPension = 0;
  let totalAdvanceLoanDed = 0;
  let totalAbsenceDed = 0;
  const items = [];

  const activeMonthlyAllowances = (db.hr.allowances || []).filter(a =>
    a.active !== false && (a.frequency || 'MONTHLY').toUpperCase() === 'MONTHLY'
  );

  salariedActive.forEach(emp => {
    const basic = Number(emp.basicSalary || 0);
    const baseAllow = Number(emp.monthlyAllowance || 0);

    let extraAllow = 0;
    let taxableExtraAllow = 0;
    activeMonthlyAllowances.forEach(a => {
      const targetDept = String(a.departmentName || '').trim().toLowerCase();
      const targetEmp = String(a.employeeName || '').trim().toLowerCase();
      const matchesDept = targetDept && (emp.department || '').toLowerCase() === targetDept;
      const matchesEmp = targetEmp && (emp.fullName || '').toLowerCase() === targetEmp;
      const appliesAll = (!targetDept && !targetEmp && !a.customerName) || String(a.appliesTo || '').toUpperCase() === 'ALL';
      if (!matchesEmp && !matchesDept && !appliesAll) return;
      const amt = String(a.calculationType || 'FIXED').toUpperCase() === 'PERCENT'
        ? Math.round((basic * (Number(a.defaultAmount || 0) / 100)) * 100) / 100
        : Number(a.defaultAmount || 0);
      if (amt <= 0) return;
      extraAllow += amt;
      if (a.taxable !== false) {
        taxableExtraAllow += Math.max(0, amt - Number(a.exemptLimitEtb || 0));
      }
    });

    const allow = Math.round((baseAllow + extraAllow) * 100) / 100;
    const empOt = db.hr.overtime
      .filter(o => (o.status || 'APPROVED').toUpperCase() === 'APPROVED' && (o.employeeId === emp.id || (o.employeeName || '').toLowerCase() === (emp.fullName || '').toLowerCase()) && String(o.date || '').startsWith(runMonth))
      .reduce((s, o) => s + Number(o.otPayEtb || 0), 0);
    const empBonus = db.hr.bonuses
      .filter(b => b.status === 'APPROVED' && (b.employeeId === emp.id || (b.employeeName || '').toLowerCase() === (emp.fullName || '').toLowerCase()) && b.payrollMonth === runMonth)
      .reduce((s, b) => s + Number(b.amount || 0), 0);
    const empAbsDays = db.hr.absences
      .filter(a => (a.employeeId === emp.id || (a.employeeName || '').toLowerCase() === (emp.fullName || '').toLowerCase()) && a.deductible !== false && String(a.date || '').startsWith(runMonth))
      .reduce((s, a) => s + Number(a.days || 0), 0);
    const absDed = Math.round(((basic / 30) * empAbsDays) * 100) / 100;

    const taxable = Math.max(0, basic + taxableExtraAllow + empOt + empBonus - absDed);
    const tax = emp.taxExempt ? 0 : Math.round(calcEthiopianIncomeTax(taxable) * 100) / 100;
    const pen7 = emp.pensionExempt ? 0 : Math.round(basic * 0.07 * 100) / 100;
    const pen11 = emp.pensionExempt ? 0 : Math.round(basic * 0.11 * 100) / 100;

    let advDed = 0;
    db.hr.advances.filter(a => a.status === 'ACTIVE' && (a.employeeId === emp.id || (a.employeeName || '').toLowerCase() === (emp.fullName || '').toLowerCase())).forEach(adv => {
      const take = Math.min(Number(adv.remainingBalanceEtb || 0), Number(adv.monthlyDeductionEtb || 0));
      advDed += take;
      if (mutateAdvancesAndLoans) {
        adv.remainingBalanceEtb = Math.max(0, Number(adv.remainingBalanceEtb || 0) - take);
        if (adv.remainingBalanceEtb <= 0) adv.status = 'SETTLED';
      }
    });
    let loanDed = 0;
    db.hr.loans.filter(l => l.status === 'ACTIVE' && (l.employeeId === emp.id || (l.employeeName || '').toLowerCase() === (emp.fullName || '').toLowerCase())).forEach(ln => {
      const take = Math.min(Number(ln.remainingBalance || 0), Number(ln.monthlyDeduction || 0));
      loanDed += take;
      if (mutateAdvancesAndLoans) {
        ln.remainingBalance = Math.max(0, Number(ln.remainingBalance || 0) - take);
        if (ln.remainingBalance <= 0) ln.status = 'PAID';
      }
    });

    const empGross = Math.round((basic + allow + empOt + empBonus) * 100) / 100;
    const empDed = Math.round((tax + pen7 + advDed + loanDed + absDed) * 100) / 100;
    const empNet = Math.max(0, Math.round((empGross - empDed) * 100) / 100);

    items.push({
      employeeId: emp.id,
      employeeCode: emp.employeeCode || '',
      fullName: emp.fullName,
      department: emp.department || '',
      basicSalary: basic,
      allowance: allow,
      overtimePay: Math.round(empOt * 100) / 100,
      bonusPay: Math.round(empBonus * 100) / 100,
      grossPay: empGross,
      taxableIncome: Math.round(taxable * 100) / 100,
      incomeTax: tax,
      empPension7: pen7,
      employerPension11: pen11,
      advanceAndLoanDed: Math.round((advDed + loanDed) * 100) / 100,
      absenceDays: empAbsDays,
      absenceDed: absDed,
      totalDeductions: empDed,
      netPay: empNet,
      bankName: emp.bankName || '',
      bankAccount: emp.bankAccount || ''
    });

    totalBasic += basic;
    totalAllowances += allow;
    totalOt += empOt;
    totalBonuses += empBonus;
    totalIncomeTax += tax;
    totalEmpPension += pen7;
    totalEmployerPension += pen11;
    totalAdvanceLoanDed += (advDed + loanDed);
    totalAbsenceDed += absDed;
  });

  const totalGross = Math.round((totalBasic + totalAllowances + totalOt + totalBonuses) * 100) / 100;
  const totalDeductions = Math.round((totalIncomeTax + totalEmpPension + totalAdvanceLoanDed + totalAbsenceDed) * 100) / 100;
  const totalNetPay = Math.max(0, Math.round((totalGross - totalDeductions) * 100) / 100);

  return {
    items,
    totals: {
      employeeCount: salariedActive.length,
      totalBasic: Math.round(totalBasic * 100) / 100,
      totalAllowances: Math.round(totalAllowances * 100) / 100,
      totalOt: Math.round(totalOt * 100) / 100,
      totalBonuses: Math.round(totalBonuses * 100) / 100,
      totalGross,
      totalIncomeTax: Math.round(totalIncomeTax * 100) / 100,
      totalEmpPension: Math.round(totalEmpPension * 100) / 100,
      totalEmployerPension: Math.round(totalEmployerPension * 100) / 100,
      totalAdvanceLoanDed: Math.round(totalAdvanceLoanDed * 100) / 100,
      totalAbsenceDed: Math.round(totalAbsenceDed * 100) / 100,
      totalDeductions,
      totalNetPay
    }
  };
}

function previewBatchPayroll(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const runMonth = req.body?.month || getEthiopiaNow().dateStr.slice(0, 7);
  const duplicateExists = db.hr.payrollRuns.some(r => r.month === runMonth);
  const result = computeBatchPayrollItems(db, runMonth, false);
  res.json({ success: true, month: runMonth, duplicateExists, ...result });
}

function runBatchPayroll(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const { month, accountSource, deductionsEtb, syncToFinance, status, forceDuplicate, notes } = req.body || {};
  const runMonth = month || getEthiopiaNow().dateStr.slice(0, 7);

  if (!forceDuplicate && db.hr.payrollRuns.some(r => r.month === runMonth)) {
    return res.status(409).json({ error: `A payroll run already exists for ${runMonth}. Delete it first or confirm duplicate.` });
  }

  const runStatus = String(status || (syncToFinance ? 'POSTED' : 'DRAFT')).toUpperCase();
  const shouldPost = runStatus === 'POSTED';
  const result = computeBatchPayrollItems(db, runMonth, shouldPost);
  if (result.totals.employeeCount === 0) {
    return res.status(400).json({ error: 'No active Salaried employees found for Batch Payroll' });
  }

  const extraDed = Number(deductionsEtb || 0);
  const totalDeductions = Math.round((result.totals.totalDeductions + extraDed) * 100) / 100;
  const totalNetPay = Math.max(0, Math.round((result.totals.totalGross - totalDeductions) * 100) / 100);

  const run = {
    id: `pay-${Date.now()}`,
    payrollNumber: `PAY-${runMonth}-${String(db.hr.payrollRuns.length + 1).padStart(2, '0')}`,
    month: runMonth,
    runDate: getEthiopiaNow().dateStr,
    status: runStatus,
    ...result.totals,
    extraDeductionsEtb: extraDed,
    deductionsEtb: totalDeductions,
    totalNetPay,
    accountSource: accountSource || 'Company Bank / Telebirr',
    syncedToFinance: shouldPost && Boolean(syncToFinance),
    notes: String(notes || '').trim(),
    items: result.items
  };

  db.hr.payrollRuns.unshift(run);

  if (shouldPost && syncToFinance && totalNetPay > 0) {
    if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
    db.pettyCash.unshift({
      id: `pc-pay-${run.id}`,
      date: run.runDate,
      entryType: 'WOCHI',
      accountSource: run.accountSource,
      fromPerson: '',
      category: 'Staff Salaries (Batch Payroll)',
      description: `Batch Payroll (${run.month}) — ${run.employeeCount} Staff (Tax: ${run.totalIncomeTax.toFixed(0)}, Pen 7%: ${run.totalEmpPension.toFixed(0)})`,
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

function postPayrollRun(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const run = db.hr.payrollRuns.find(r => r.id === req.params.id);
  if (!run) return res.status(404).json({ error: 'Payroll run not found' });
  if ((run.status || '').toUpperCase() === 'POSTED' || run.syncedToFinance) {
    return res.status(400).json({ error: 'This payroll run is already posted.' });
  }

  // Deduct active advances/loans now that the draft is posted
  (run.items || []).forEach(item => {
    const emp = db.hr.employees.find(e => e.id === item.employeeId || (e.fullName || '').toLowerCase() === (item.fullName || '').toLowerCase());
    if (!emp) return;
    db.hr.advances.filter(a => a.status === 'ACTIVE' && (a.employeeId === emp.id || (a.employeeName || '').toLowerCase() === (emp.fullName || '').toLowerCase())).forEach(adv => {
      const take = Math.min(Number(adv.remainingBalanceEtb || 0), Number(adv.monthlyDeductionEtb || 0));
      adv.remainingBalanceEtb = Math.max(0, Number(adv.remainingBalanceEtb || 0) - take);
      if (adv.remainingBalanceEtb <= 0) adv.status = 'SETTLED';
    });
    db.hr.loans.filter(l => l.status === 'ACTIVE' && (l.employeeId === emp.id || (l.employeeName || '').toLowerCase() === (emp.fullName || '').toLowerCase())).forEach(ln => {
      const take = Math.min(Number(ln.remainingBalance || 0), Number(ln.monthlyDeduction || 0));
      ln.remainingBalance = Math.max(0, Number(ln.remainingBalance || 0) - take);
      if (ln.remainingBalance <= 0) ln.status = 'PAID';
    });
  });

  run.status = 'POSTED';
  run.syncedToFinance = true;
  if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
  if (!db.pettyCash.some(p => p.id === `pc-pay-${run.id}`) && Number(run.totalNetPay || 0) > 0) {
    db.pettyCash.unshift({
      id: `pc-pay-${run.id}`,
      date: getEthiopiaNow().dateStr,
      entryType: 'WOCHI',
      accountSource: run.accountSource || 'Company Bank / Telebirr',
      fromPerson: '',
      category: 'Staff Salaries (Batch Payroll)',
      description: `Batch Payroll (${run.month}) — ${run.employeeCount} Staff (Tax: ${Number(run.totalIncomeTax || 0).toFixed(0)}, Pen 7%: ${Number(run.totalEmpPension || 0).toFixed(0)})`,
      qty: run.employeeCount,
      amount: Number(run.totalNetPay || 0),
      linkedJobRef: '',
      nbNote: run.notes || 'Posted from HR Draft Payroll',
      createdAt: new Date().toISOString()
    });
  }

  writeDB(db);
  res.json({ success: true, payrollRun: run });
}

function deletePayrollRun(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const id = req.params.id;
  db.hr.payrollRuns = db.hr.payrollRuns.filter(r => r.id !== id);
  if (Array.isArray(db.pettyCash)) {
    db.pettyCash = db.pettyCash.filter(p => p.id !== `pc-pay-${id}`);
  }
  writeDB(db);
  res.json({ success: true });
}

function deleteIndividualPayout(req, res) {
  const db = readDB();
  ensureHrCollections(db);
  const id = req.params.id;
  db.hr.individualPayouts = db.hr.individualPayouts.filter(p => p.id !== id);
  if (Array.isArray(db.pettyCash)) {
    db.pettyCash = db.pettyCash.filter(p => p.id !== `pc-ind-${id}`);
  }
  writeDB(db);
  res.json({ success: true });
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
  createEmployeeLogin,
  resetEmployeeDevice,
  deleteEmployee,
  getMyPortalData,
  selfScanAttendance,
  createMyLeave,
  cancelMyLeave,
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
  getAttendanceStation,
  regenerateAttendanceStation,
  scanAttendance,
  bulkRecordAttendance,
  recordAttendance,
  updateAttendance,
  deleteAttendance,
  createLeave,
  updateLeave,
  deleteLeave,
  seedDefaultDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  createOvertime,
  updateOvertime,
  deleteOvertime,
  createAbsence,
  updateAbsence,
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
  previewBatchPayroll,
  runBatchPayroll,
  postPayrollRun,
  deletePayrollRun,
  runIndividualPayout,
  deleteIndividualPayout
};
