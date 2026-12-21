const CORE_SYSTEM_DEPARTMENTS = [
  { id: 'dep-sys-admin', code: 'ADMIN', name: 'Admin', headName: '', location: 'Addis Head Office', description: 'Executive Administration & Management', isSystem: true },
  { id: 'dep-sys-rec', code: 'REC', name: 'Reception', headName: '', location: 'Addis Head Office', description: 'Client Onboarding & 10-Point Document Checklist', isSystem: true },
  { id: 'dep-sys-ops', code: 'OPS', name: 'Operations', headName: '', location: 'Addis / Mojo / Kaliti', description: 'Blue Job Files, Djibouti Transit & Customs Clearing', isSystem: true },
  { id: 'dep-sys-hr', code: 'HR', name: 'HR', headName: '', location: 'Addis Head Office', description: 'Workforce, Attendance, Leave & Payroll Management', isSystem: true },
  { id: 'dep-sys-fin', code: 'FIN', name: 'Finance', headName: '', location: 'Addis Head Office', description: 'Treasury, Petty Cash, CPO Guarantees & Billing', isSystem: true },
  { id: 'dep-sys-trn', code: 'TRN', name: 'Transport', headName: '', location: 'Djibouti–Addis Corridor', description: 'Inland Fleet Dispatch & Waybills', isSystem: true }
];

function generateStationCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 8; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
  return `NOHADA-ATT-${suffix}`;
}

function ensureHrCollections(db) {
  if (!db.hr) db.hr = {};
  if (!Array.isArray(db.hr.employees)) db.hr.employees = [];
  if (!Array.isArray(db.hr.contracts)) db.hr.contracts = [];
  if (!Array.isArray(db.hr.departments)) db.hr.departments = [];
  CORE_SYSTEM_DEPARTMENTS.forEach(sysDep => {
    const existing = db.hr.departments.find(d =>
      (d.code || '').toUpperCase() === sysDep.code ||
      (d.name || '').toLowerCase() === sysDep.name.toLowerCase()
    );
    if (existing) {
      existing.isSystem = true;
      if (!existing.location) existing.location = sysDep.location;
    } else {
      db.hr.departments.push({ ...sysDep });
    }
  });
  if (!Array.isArray(db.hr.grades)) {
    db.hr.grades = [];
  }
  if (!Array.isArray(db.hr.allowances)) {
    db.hr.allowances = [];
  }
  if (!Array.isArray(db.hr.attendance)) db.hr.attendance = [];
  if (!Array.isArray(db.hr.overtime)) db.hr.overtime = [];
  if (!Array.isArray(db.hr.absences)) db.hr.absences = [];
  if (!Array.isArray(db.hr.leaveRequests)) db.hr.leaveRequests = [];
  if (!Array.isArray(db.hr.advances)) db.hr.advances = [];
  if (!Array.isArray(db.hr.bonuses)) db.hr.bonuses = [];
  if (!Array.isArray(db.hr.commissions)) db.hr.commissions = [];
  if (!Array.isArray(db.hr.loans)) db.hr.loans = [];
  if (!Array.isArray(db.hr.promotions)) db.hr.promotions = [];
  if (!Array.isArray(db.hr.disciplinary)) db.hr.disciplinary = [];
  if (!Array.isArray(db.hr.resignations)) db.hr.resignations = [];
  if (!Array.isArray(db.hr.severance)) db.hr.severance = [];
  if (!Array.isArray(db.hr.manpower)) db.hr.manpower = [];
  if (!Array.isArray(db.hr.recruitment)) db.hr.recruitment = [];
  if (!Array.isArray(db.hr.payrollRuns)) db.hr.payrollRuns = [];
  if (!Array.isArray(db.hr.individualPayouts)) db.hr.individualPayouts = [];
  if (!db.hr.attendanceStation || !db.hr.attendanceStation.stationCode) {
    db.hr.attendanceStation = {
      stationCode: generateStationCode(),
      stationName: 'Nohada Trading PLC — Addis Head Office',
      requireDeviceLock: true,
      updatedAt: new Date().toISOString(),
      updatedBy: 'system'
    };
  }
}

module.exports = { ensureHrCollections, generateStationCode, CORE_SYSTEM_DEPARTMENTS };
