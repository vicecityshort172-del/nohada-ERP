const { readDB, writeDB } = require('../config/db');
const { DEFAULT_STAFF_USERS, DEFAULT_SYSTEM_ROLES } = require('../lib/constants');

function initRolesData(db) {
  if (!db.roles || !Array.isArray(db.roles) || db.roles.length === 0) {
    db.roles = DEFAULT_SYSTEM_ROLES;
    writeDB(db);
  }
}

function getRoles(req, res) {
  const db = readDB();
  initRolesData(db);
  const roles = db.roles || DEFAULT_SYSTEM_ROLES;
  const users = Array.isArray(db.users) && db.users.length > 0 ? db.users : DEFAULT_STAFF_USERS;

  res.json({
    success: true,
    roles,
    users: users.map(u => ({ username: u.username, displayName: u.displayName, role: u.role }))
  });
}

function saveRole(req, res) {
  const db = readDB();
  initRolesData(db);

  const { code, name, permissions } = req.body || {};
  if (!code || !name) {
    return res.status(400).json({ error: 'Role code and display name are required.' });
  }

  const cleanCode = String(code).trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  let role = (db.roles || []).find(r => r.code === cleanCode);

  if (role) {
    if (role.isSystem) {
      return res.status(400).json({ error: 'System roles cannot be modified.' });
    }
    role.name = name.trim();
    role.permissions = Array.isArray(permissions) ? permissions : [];
  } else {
    role = {
      code: cleanCode,
      name: name.trim(),
      isSystem: false,
      permissions: Array.isArray(permissions) ? permissions : []
    };
    db.roles.push(role);
  }

  writeDB(db);
  res.json({ success: true, message: `Role ${role.name} saved successfully`, role });
}

function deleteRole(req, res) {
  const db = readDB();
  initRolesData(db);

  const code = (req.params.code || '').toUpperCase();
  const role = (db.roles || []).find(r => r.code === code);

  if (!role) {
    return res.status(404).json({ error: 'Role not found' });
  }
  if (role.isSystem) {
    return res.status(400).json({ error: 'Built-in system roles cannot be deleted.' });
  }

  db.roles = db.roles.filter(r => r.code !== code);
  writeDB(db);
  res.json({ success: true, message: `Role ${role.name} deleted successfully` });
}

function createUser(req, res) {
  const db = readDB();
  if (!Array.isArray(db.users) || db.users.length === 0) {
    db.users = [...DEFAULT_STAFF_USERS];
  }

  const { username, password, displayName, role } = req.body || {};
  if (!username || !password || !displayName || !role) {
    return res.status(400).json({ error: 'Username, password, display name, and role are required.' });
  }

  const cleanUsername = String(username).trim().toLowerCase();
  const existing = db.users.find(u => u.username.toLowerCase() === cleanUsername);
  if (existing) {
    return res.status(400).json({ error: 'A staff user with this username already exists.' });
  }

  const newUser = {
    username: cleanUsername,
    password: String(password),
    displayName: String(displayName).trim(),
    role: String(role).toUpperCase().trim()
  };

  db.users.push(newUser);
  writeDB(db);

  res.json({
    success: true,
    message: `Staff user ${newUser.displayName} created successfully`,
    user: { username: newUser.username, displayName: newUser.displayName, role: newUser.role }
  });
}

function resetUserPassword(req, res) {
  const db = readDB();
  if (!Array.isArray(db.users) || db.users.length === 0) {
    db.users = [...DEFAULT_STAFF_USERS];
  }

  const usernameParam = (req.params.username || '').toLowerCase().trim();
  const { newPassword } = req.body || {};

  if (!newPassword || String(newPassword).trim().length === 0) {
    return res.status(400).json({ error: 'New password is required.' });
  }

  const user = db.users.find(u => u.username.toLowerCase() === usernameParam);
  if (!user) {
    return res.status(404).json({ error: 'Staff user not found.' });
  }

  user.password = String(newPassword).trim();
  writeDB(db);

  res.json({ success: true, message: `Password for ${user.displayName || user.username} updated successfully.` });
}

function getReports(req, res) {
  const db = readDB();
  const jobs = db.jobs || [];
  const petty = db.pettyCash || [];
  const transport = db.transportDispatches || [];

  let totalServiceRevenue = 0;
  let totalClientDeposits = 0;
  let totalJobExpenses = 0;
  let totalClientOutstanding = 0;
  let totalCpoHeld = 0;

  jobs.forEach(j => {
    const depCash = (j.deposits || []).filter(d => d.category === 'OPERATIONAL_CASH').reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const cpoHeld = (j.deposits || []).filter(d => d.category === 'GUARANTEE_CPO' && d.status === 'HELD').reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const exp = (j.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const svc = Number(j.billing?.serviceChargeEtb || 0) + Number(j.billing?.officeChargeEtb || 0);
    const billed = exp + svc;
    const net = depCash - billed;

    totalServiceRevenue += svc;
    totalClientDeposits += depCash;
    totalJobExpenses += exp;
    totalCpoHeld += cpoHeld;
    if (net < 0) totalClientOutstanding += Math.abs(net);
  });

  let pettyGebi = 0;
  let pettyWochi = 0;
  petty.forEach(p => {
    if ((p.entryType || '').toUpperCase() === 'GEBI') pettyGebi += Number(p.amount) || 0;
    else pettyWochi += Number(p.amount) || 0;
  });

  let totalFreight = 0;
  let totalFreightAdvance = 0;
  transport.forEach(t => {
    totalFreight += Number(t.totalFreightEtb || 0);
    totalFreightAdvance += Number(t.advancePaidEtb || 0);
  });

  const hrPayrollRuns = Array.isArray(db.hr?.payrollRuns) ? db.hr.payrollRuns : [];
  const hrIndividualPayouts = Array.isArray(db.hr?.individualPayouts) ? db.hr.individualPayouts : [];
  let totalHrPayrollPaid = 0;
  let unsyncedPayroll = 0;
  hrPayrollRuns.forEach(r => {
    const net = Number(r.totalNetPay || 0);
    totalHrPayrollPaid += net;
    if (!r.syncedToFinance) unsyncedPayroll += net;
  });
  hrIndividualPayouts.forEach(p => {
    const pay = Number(p.totalPay || 0);
    totalHrPayrollPaid += pay;
    if (!p.syncedToFinance) unsyncedPayroll += pay;
  });

  res.json({
    totalJobs: jobs.length,
    totalServiceRevenue,
    totalClientDeposits,
    totalJobExpenses,
    totalClientOutstanding,
    totalCpoHeld,
    pettyGebi,
    pettyWochi,
    pettyBalance: pettyGebi - pettyWochi,
    totalHrPayrollPaid,
    estimatedNetProfit: totalServiceRevenue - pettyWochi - unsyncedPayroll,
    totalFreight,
    totalFreightAdvance,
    freightBalanceDue: totalFreight - totalFreightAdvance
  });
}

function bulkImport(req, res) {
  const { targetType, rows } = req.body || {};
  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'No rows provided for import' });
  }

  const db = readDB();
  let importedCount = 0;
  let skippedCount = 0;

  if (targetType === 'JOBS' || targetType === 'DJ') {
    if (!db.jobs) db.jobs = [];
    rows.forEach((r) => {
      const ref = String(r['Company File Ref No.'] || r['FILE REF NO'] || r['FILE REF'] || r['REF / DIV'] || r['REF'] || r.fileRefNumber || '').trim();
      if (!ref) {
        skippedCount++;
        return;
      }
      const existing = db.jobs.find(j => (j.fileRefNumber || '').toLowerCase() === ref.toLowerCase());
      if (existing) {
        if (r['DECL ($)']) {
          if (!existing.djCosts) existing.djCosts = {};
          existing.djCosts.declaration = Number(r['DECL ($)']) || existing.djCosts.declaration || 0;
          existing.djCosts.demurrage = Number(r['DEMURRAGE ($)']) || existing.djCosts.demurrage || 0;
          existing.djCosts.portCharges = Number(r['PORT ($)']) || existing.djCosts.portCharges || 0;
          existing.djCosts.service = Number(r['SERVICE ($)']) || existing.djCosts.service || 0;
          existing.djCosts.agent = Number(r['AGENT ($)']) || existing.djCosts.agent || 0;
        }
        skippedCount++;
        return;
      }

      const div = ref.toUpperCase().startsWith('HALAL') ? 'HALAL' : String(r['Division / Prefix'] || 'ABM').trim();
      const newJob = {
        id: ref.replace(/\//g, '-'),
        fileRefNumber: ref,
        division: div,
        assignedStaff: String(r['Assigned Staff'] || r.assignedStaff || 'Sofia (Operations & Clearing)').trim(),
        consignee: {
          name: String(r['Consignee (Client) Name'] || r['CONSIGNEE'] || r['CLIENT'] || 'Imported Client').trim(),
          tin: String(r['TIN Number'] || r.tin || '').trim(),
          phone: String(r['Phone Number'] || r.phone || '').trim(),
          address: String(r['Client Address'] || r.address || '').trim(),
          customerRep: String(r['Customer Representative'] || '').trim()
        },
        customerName: String(r['Customer Name (If Different)'] || '').trim(),
        djAgent: String(r['Djibouti Transit Agent'] || 'DJIBODDA TRANSIT').trim(),
        operationPort: String(r['Operation Dry Port / Customs Office'] || r['PORT'] || 'MOJ').trim().toUpperCase(),
        status: 'In Transit',
        statusStep: 2,
        openingDate: String(r['File Opening Date'] || new Date().toISOString().split('T')[0]).trim(),
        tillDate: r['TILL DATE'] || r['Till Date'] || null,
        containerNumber: String(r['CONTAINER(S)'] || r.containerNumber || 'PENDING').trim(),
        declaration: {
          decNumber: String(r['Customs Declaration No.'] || r.decNumber || 'Pending Dec').trim(),
          customsTaxTotal: 0
        },
        djCosts: {
          declaration: Number(r['DECL ($)']) || 0,
          demurrage: Number(r['DEMURRAGE ($)']) || 0,
          portCharges: Number(r['PORT ($)']) || 0,
          service: Number(r['SERVICE ($)']) || 0,
          agent: Number(r['AGENT ($)']) || 0
        },
        deposits: [],
        expenses: [],
        importedAt: new Date().toISOString()
      };

      db.jobs.push(newJob);
      importedCount++;
    });
  } else if (targetType === 'PETTY_CASH') {
    if (!db.pettyCash) db.pettyCash = [];
    rows.forEach((r, idx) => {
      const amt = Number(r['AMOUNT (ETB)'] || r.amount || r['WOCHI'] || r['GEBI'] || 0);
      if (amt <= 0) {
        skippedCount++;
        return;
      }
      const typeRaw = String(r['ENTRY TYPE (GEBI/WOCHI)'] || r.entryType || (Number(r['GEBI'] || 0) > 0 ? 'GEBI' : 'WOCHI')).toUpperCase();
      db.pettyCash.unshift({
        id: `pc-imp-${Date.now()}-${idx}`,
        date: String(r['DATE'] || r.date || new Date().toISOString().split('T')[0]).trim(),
        entryType: typeRaw === 'GEBI' ? 'GEBI' : 'WOCHI',
        accountSource: String(r['ACCOUNT SOURCE'] || r.accountSource || 'Abmehut Telebirr').trim(),
        fromPerson: String(r['PAID TO / VENDOR'] || r.fromPerson || '').trim(),
        category: String(r['CATEGORY'] || r.category || (typeRaw === 'GEBI' ? 'Cash In (GEBI)' : 'Office Expense')).trim(),
        description: String(r['DESCRIPTION'] || r.description || 'Imported entry').trim(),
        qty: 1,
        amount: amt,
        linkedJobRef: String(r['LINKED JOB REF'] || r.linkedJobRef || '').trim(),
        createdAt: new Date().toISOString()
      });
      importedCount++;
    });
  } else if (targetType === 'TRANSPORT') {
    if (!db.transportDispatches) db.transportDispatches = [];
    rows.forEach((r, idx) => {
      const plate = String(r['TRUCK PLATE NO'] || r.truckPlate || '').trim();
      const wb = String(r['WAYBILL NO'] || r.waybillNo || '').trim();
      if (!plate && !wb) {
        skippedCount++;
        return;
      }
      db.transportDispatches.push({
        id: String(r['DISPATCH REF'] || `tr-imp-${Date.now()}-${idx}`).trim(),
        waybillNo: wb,
        truckPlate: plate,
        driverName: String(r['DRIVER NAME'] || r.driverName || '').trim(),
        driverPhone: String(r['DRIVER PHONE'] || r.driverPhone || '').trim(),
        route: `${r['ORIGIN'] || 'Djibouti'} -> ${r['DESTINATION'] || 'Mojo'}`,
        dispatchDate: String(r['DISPATCH DATE'] || r.dispatchDate || new Date().toISOString().split('T')[0]).trim(),
        cargoType: String(r['CARGO TYPE'] || 'Container Freight').trim(),
        totalFreightEtb: Number(r['FREIGHT AMOUNT (ETB)'] || r.totalFreightEtb || 0),
        advancePaidEtb: Number(r['ADVANCE PAID (ETB)'] || r.advancePaidEtb || 0),
        status: String(r['STATUS'] || 'IN_TRANSIT').toUpperCase(),
        createdAt: new Date().toISOString()
      });
      importedCount++;
    });
  } else if (targetType === 'INVOICES' || targetType === 'CLIENTS') {
    skippedCount += rows.length;
  } else {
    return res.status(400).json({ error: 'Invalid import targetType' });
  }

  writeDB(db);
  res.json({ success: true, importedCount, skippedCount });
}

module.exports = {
  getRoles,
  saveRole,
  deleteRole,
  createUser,
  resetUserPassword,
  getReports,
  bulkImport
};
