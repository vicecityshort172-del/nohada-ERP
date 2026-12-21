const CORE_SYSTEM_DEPARTMENTS = [
  { id: 'dep-sys-admin', code: 'ADMIN', name: 'Admin', headName: '', location: 'Addis Head Office', description: 'Executive Administration & Management', isSystem: true },
  { id: 'dep-sys-rec', code: 'REC', name: 'Reception', headName: '', location: 'Addis Head Office', description: 'Client Onboarding & 10-Point Document Checklist', isSystem: true },
  { id: 'dep-sys-ops', code: 'OPS', name: 'Operations', headName: '', location: 'Addis / Mojo / Kaliti', description: 'Blue Job Files, Djibouti Transit & Customs Clearing', isSystem: true },
  { id: 'dep-sys-hr', code: 'HR', name: 'HR', headName: '', location: 'Addis Head Office', description: 'Workforce, Attendance, Leave & Payroll Management', isSystem: true },
  { id: 'dep-sys-fin', code: 'FIN', name: 'Finance', headName: '', location: 'Addis Head Office', description: 'Treasury, Petty Cash, CPO Guarantees & Billing', isSystem: true },
  { id: 'dep-sys-trn', code: 'TRN', name: 'Transport', headName: '', location: 'Djibouti–Addis Corridor', description: 'Inland Fleet Dispatch & Waybills', isSystem: true }
];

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
    db.hr.grades = [
      { id: 'grd-1', code: 'G-1', title: 'Director / Operations Manager', level: 'Level 1', minSalary: 35000, maxSalary: 80000, annualLeaveDays: 25 },
      { id: 'grd-2', code: 'G-2', title: 'Senior Customs Declarant / Accountant', level: 'Level 2', minSalary: 18000, maxSalary: 35000, annualLeaveDays: 25 },
      { id: 'grd-3', code: 'G-3', title: 'Clearing / Transit Officer', level: 'Level 3', minSalary: 10000, maxSalary: 18000, annualLeaveDays: 20 },
      { id: 'grd-4', code: 'G-4', title: 'Field / Port Commission Worker & Driver', level: 'Level 4', minSalary: 5000, maxSalary: 15000, annualLeaveDays: 20 }
    ];
  }
  if (!Array.isArray(db.hr.allowances)) {
    db.hr.allowances = [
      { id: 'alw-1', name: 'Transport / Fuel Allowance', defaultAmount: 1500, taxable: false },
      { id: 'alw-2', name: 'Mobile / Telebirr Airtime', defaultAmount: 500, taxable: false },
      { id: 'alw-3', name: 'Mojo / Djibouti Field Per Diem', defaultAmount: 3000, taxable: false }
    ];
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
}

module.exports = { ensureHrCollections };
