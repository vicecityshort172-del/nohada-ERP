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
    users: users.map(u => ({ username: u.username, displayName: u.displayName, role: u.role, employeeId: u.employeeId || '' }))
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
  const allJobs = db.jobs || [];
  const allPetty = db.pettyCash || [];
  const allTransport = db.transportDispatches || [];

  const today = new Date().toISOString().split('T')[0];
  const period = String(req.query.period || 'monthly').toLowerCase();

  let startDate = null;
  let endDate = null;
  let periodLabel = 'All Time';

  const pad = (n) => String(n).padStart(2, '0');
  const formatIso = (dt) => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;

  if (period === 'daily') {
    const d = (req.query.date || today).slice(0, 10);
    startDate = d;
    endDate = d;
    periodLabel = `Daily (${d})`;
  } else if (period === 'weekly') {
    const refStr = (req.query.date || today).slice(0, 10);
    const parts = refStr.split('-').map(Number);
    const endObj = parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date();
    const startObj = new Date(endObj.getTime());
    startObj.setDate(startObj.getDate() - 6);
    startDate = formatIso(startObj);
    endDate = formatIso(endObj);
    periodLabel = `Weekly (${startDate} to ${endDate})`;
  } else if (period === 'monthly') {
    const m = (req.query.month || today.slice(0, 7)).slice(0, 7);
    const [yr, mo] = m.split('-').map(Number);
    const validYr = yr || Number(today.slice(0, 4));
    const validMo = mo || Number(today.slice(5, 7));
    const lastDay = new Date(validYr, validMo, 0).getDate();
    startDate = `${validYr}-${pad(validMo)}-01`;
    endDate = `${validYr}-${pad(validMo)}-${pad(lastDay)}`;
    periodLabel = `Monthly (${validYr}-${pad(validMo)})`;
  } else if (period === 'yearly') {
    const y = Number(req.query.year || today.slice(0, 4));
    startDate = `${y}-01-01`;
    endDate = `${y}-12-31`;
    periodLabel = `Yearly (${y})`;
  } else if (period === 'custom') {
    startDate = (req.query.from || today).slice(0, 10);
    endDate = (req.query.to || startDate).slice(0, 10);
    if (startDate > endDate) {
      const tmp = startDate;
      startDate = endDate;
      endDate = tmp;
    }
    periodLabel = `Custom (${startDate} to ${endDate})`;
  } else {
    startDate = null;
    endDate = null;
    periodLabel = 'All Time';
  }

  const inRange = (dateStr) => {
    if (!startDate || !endDate) return true;
    if (!dateStr) return false;
    const d = String(dateStr).slice(0, 10);
    return d >= startDate && d <= endDate;
  };

  // 1. Deposits, Expenses, Billing, Jobs
  const depositsList = [];
  const expensesList = [];
  const jobsList = [];
  const portMap = {};
  const agentMap = {};
  const depByMap = {};
  const expCatMap = {};
  const clientMap = {};
  const trendMap = {};

  const bucketKey = (dateStr) => {
    const d = String(dateStr || '').slice(0, 10);
    if (!d) return '';
    return (period === 'yearly' || period === 'all') ? d.slice(0, 7) : d;
  };

  let totalDeposits = 0;
  let operatingCash = 0;
  let cpoDeposits = 0;
  let heldCpoTotal = 0;
  let returnedCpoTotal = 0;
  let totalJobExpenses = 0;
  let totalServiceRevenue = 0;
  let totalOfficeRevenue = 0;
  let totalClientOutstanding = 0;
  let clearedJobsCount = 0;
  let inTransitJobsCount = 0;
  let openedJobsCount = 0;
  let totalContainers = 0;
  let totalDjUsd = 0;
  let totalDjEtb = 0;

  allJobs.forEach(j => {
    const ref = j.fileRefNumber || j.id || '';
    const consignee = j.consignee?.name || j.customerName || 'Unknown Client';
    const openedInRange = inRange(j.openingDate);

    const jobDeps = (j.deposits || []).filter(d => inRange(d.date));
    const jobExps = (j.expenses || []).filter(e => inRange(e.date));
    const billDate = j.billing?.invoiceDate || j.openingDate;
    const billInRange = inRange(billDate);

    if (period === 'all' || openedInRange || jobDeps.length > 0 || jobExps.length > 0 || billInRange) {
      const jDepTotal = jobDeps.reduce((s, d) => s + (Number(d.amount) || 0), 0);
      const jExpTotal = jobExps.reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const jSvc = billInRange ? Number(j.billing?.serviceChargeEtb || 0) : 0;
      const jOff = billInRange ? Number(j.billing?.officeChargeEtb || 0) : 0;
      const jNet = jDepTotal - (jExpTotal + jSvc + jOff);

      const dj = j.djCosts || {};
      const djUsd = Number(dj.totalUsd || 0);
      const djEtb = Number(dj.totalEtb || 0);
      const agent = dj.agentType || j.djAgent || 'Alpha';
      const port = (j.operationPort || 'MOJ').toUpperCase();
      const ctrCount = Math.max(1, Number(j.containersCount) || (Array.isArray(j.containers) ? j.containers.length : 1));
      const isCleared = String(j.status || '').toLowerCase() === 'cleared';

      if (openedInRange) openedJobsCount++;
      if (isCleared) clearedJobsCount++;
      else inTransitJobsCount++;
      totalContainers += ctrCount;
      totalServiceRevenue += jSvc;
      totalOfficeRevenue += jOff;
      totalDjUsd += djUsd;
      totalDjEtb += djEtb;
      if (jNet < 0) totalClientOutstanding += Math.abs(jNet);

      portMap[port] = (portMap[port] || 0) + 1;
      if (!agentMap[agent]) agentMap[agent] = { agent, count: 0, totalUsd: 0, totalEtb: 0 };
      agentMap[agent].count += 1;
      agentMap[agent].totalUsd += djUsd;
      agentMap[agent].totalEtb += djEtb;

      jobsList.push({
        id: j.id,
        fileRefNumber: ref,
        consigneeName: consignee,
        operationPort: port,
        djAgent: agent,
        status: j.status || 'In Transit',
        openingDate: j.openingDate || '',
        returnDate: j.actualReturnDate || j.returnDate || j.tillDate || '',
        containersCount: ctrCount,
        totalDeposits: jDepTotal,
        totalExpenses: jExpTotal,
        serviceCharge: jSvc + jOff,
        netBalance: jNet,
        djTotalUsd: djUsd,
        djTotalEtb: djEtb
      });

      const cKey = consignee.trim().toUpperCase();
      if (!clientMap[cKey]) {
        clientMap[cKey] = {
          clientName: consignee,
          tin: j.consignee?.tin || '',
          phone: j.consignee?.phone || '',
          jobCount: 0,
          totalDeposits: 0,
          totalExpenses: 0,
          heldCpo: 0,
          netBalance: 0
        };
      }
      clientMap[cKey].jobCount += 1;
      clientMap[cKey].totalDeposits += jDepTotal;
      clientMap[cKey].totalExpenses += jExpTotal + jSvc + jOff;
      clientMap[cKey].heldCpo += jobDeps.filter(d => d.category === 'GUARANTEE_CPO' && d.status !== 'RETURNED').reduce((s, d) => s + (Number(d.amount) || 0), 0);
      clientMap[cKey].netBalance = clientMap[cKey].totalDeposits - clientMap[cKey].totalExpenses;
    }

    jobDeps.forEach(dep => {
      const amt = Number(dep.amount) || 0;
      const by = (dep.depositedBy || 'By Nohada').trim();
      totalDeposits += amt;
      if (dep.category === 'GUARANTEE_CPO') {
        cpoDeposits += amt;
        if (dep.status === 'RETURNED') returnedCpoTotal += amt;
        else heldCpoTotal += amt;
      } else {
        operatingCash += amt;
      }
      depByMap[by] = (depByMap[by] || 0) + amt;

      const bk = bucketKey(dep.date);
      if (bk) {
        if (!trendMap[bk]) trendMap[bk] = { label: bk, deposits: 0, expenses: 0 };
        trendMap[bk].deposits += amt;
      }

      depositsList.push({
        id: dep.id,
        date: dep.date || '',
        fileRefNumber: ref,
        consigneeName: consignee,
        bank: dep.bank || '',
        type: dep.type || '',
        category: dep.category || '',
        depositedBy: by,
        amount: amt,
        status: dep.status || 'ACTIVE',
        purpose: dep.purpose || '',
        returnedTo: dep.returnedTo || '',
        returnDate: dep.returnDate || ''
      });
    });

    jobExps.forEach(e => {
      const amt = Number(e.amount) || 0;
      const cat = (e.category || 'Other').trim();
      totalJobExpenses += amt;
      if (!expCatMap[cat]) expCatMap[cat] = { category: cat, amount: 0, count: 0 };
      expCatMap[cat].amount += amt;
      expCatMap[cat].count += 1;

      const bk = bucketKey(e.date);
      if (bk) {
        if (!trendMap[bk]) trendMap[bk] = { label: bk, deposits: 0, expenses: 0 };
        trendMap[bk].expenses += amt;
      }

      expensesList.push({
        id: e.id,
        date: e.date || '',
        fileRefNumber: ref,
        consigneeName: consignee,
        category: cat,
        description: e.description || '',
        containerRef: e.containerRef || '',
        paidTo: e.paidTo || '',
        receiptNo: e.receiptNo || '',
        currency: e.currency || 'ETB',
        originalAmount: Number(e.originalAmount || amt),
        exchangeRate: Number(e.exchangeRate || 1),
        amount: amt
      });
    });
  });

  // 2. Petty Cash (GEBI / WOCHI)
  let pettyGebi = 0;
  let pettyWochi = 0;
  const pettyCashList = allPetty.filter(p => inRange(p.date)).map(p => {
    const amt = Number(p.amount) || 0;
    if ((p.entryType || '').toUpperCase() === 'GEBI') pettyGebi += amt;
    else pettyWochi += amt;
    return {
      id: p.id,
      date: p.date || '',
      accountSource: p.accountSource || '',
      entryType: p.entryType || '',
      category: p.category || '',
      description: p.description || '',
      linkedJobRef: p.linkedJobRef || '',
      fromPerson: p.fromPerson || p.paidTo || '',
      amount: amt
    };
  });

  // 3. Inland Transport & 30-Day Credit Countdown
  let totalFreight = 0;
  let paidFreight = 0;
  let unpaidFreight = 0;
  let paidTrucksCount = 0;
  let unpaidTrucksCount = 0;
  let dueSoonCount = 0;
  let overdueCount = 0;

  const todayMs = new Date(today + 'T00:00:00').getTime();
  const transportList = allTransport.filter(t => inRange(t.docReceivingDate || t.dispatchDate)).map(t => {
    const freight = Number(t.totalFreightEtb || 0);
    const paymentStatus = String(t.paymentStatus || 'UNPAID').toUpperCase();
    const startStr = String(t.docReceivingDate || t.dispatchDate || today).slice(0, 10);
    const sParts = startStr.split('-').map(Number);
    const dueObj = sParts.length === 3 ? new Date(sParts[0], sParts[1] - 1, sParts[2]) : new Date();
    dueObj.setDate(dueObj.getDate() + 30);
    const paymentDueDate = formatIso(dueObj);
    const daysRemaining = Math.ceil((dueObj.getTime() - todayMs) / 86400000);
    let alertLevel = 'PAID';
    if (paymentStatus !== 'PAID') {
      if (daysRemaining <= 0) { alertLevel = 'RED'; overdueCount++; }
      else if (daysRemaining <= 10) { alertLevel = 'YELLOW'; dueSoonCount++; }
      else alertLevel = 'GREEN';
      unpaidFreight += freight;
      unpaidTrucksCount++;
    } else {
      paidFreight += freight;
      paidTrucksCount++;
    }
    totalFreight += freight;
    return {
      id: t.id,
      fileRef: t.fileRef || '',
      truckPlate: t.truckPlate || '',
      waybillNo: t.waybillNo || '',
      ownerName: t.ownerName || t.driverName || '',
      placeOfDelivery: t.placeOfDelivery || t.route || '',
      docReceivingDate: startStr,
      paymentDueDate,
      daysRemaining,
      alertLevel,
      paymentStatus,
      quintals: Number(t.quintals || 0),
      ratePerQuintal: Number(t.ratePerQuintal || 0),
      retentionEtb: Number(t.retentionEtb || 0),
      totalFreightEtb: freight,
      status: t.status || 'IN_TRANSIT'
    };
  });

  // 4. HR Payroll
  const hrPayrollRuns = Array.isArray(db.hr?.payrollRuns) ? db.hr.payrollRuns : [];
  const hrIndividualPayouts = Array.isArray(db.hr?.individualPayouts) ? db.hr.individualPayouts : [];
  let totalHrPayrollPaid = 0;
  let unsyncedPayroll = 0;
  hrPayrollRuns.forEach(r => {
    const rDate = r.createdAt || (r.month ? `${r.month}-01` : '');
    if (!inRange(rDate)) return;
    const net = Number(r.totalNetPay || 0);
    totalHrPayrollPaid += net;
    if (!r.syncedToFinance) unsyncedPayroll += net;
  });
  hrIndividualPayouts.forEach(p => {
    if (!inRange(p.date)) return;
    const pay = Number(p.totalPay || 0);
    totalHrPayrollPaid += pay;
    if (!p.syncedToFinance) unsyncedPayroll += pay;
  });

  const combinedServiceRevenue = totalServiceRevenue + totalOfficeRevenue;
  const estimatedNetProfit = combinedServiceRevenue + pettyGebi - pettyWochi - unsyncedPayroll;

  const byPort = Object.entries(portMap).map(([port, count]) => ({ port, count })).sort((a, b) => b.count - a.count);
  const byAgent = Object.values(agentMap).sort((a, b) => b.count - a.count);
  const byDepositedBy = Object.entries(depByMap).map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount);
  const expensesByCategory = Object.values(expCatMap).sort((a, b) => b.amount - a.amount);
  const clientsList = Object.values(clientMap).sort((a, b) => (b.totalDeposits + b.totalExpenses) - (a.totalDeposits + a.totalExpenses));
  const trend = Object.values(trendMap).sort((a, b) => a.label.localeCompare(b.label)).slice(-15);

  depositsList.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  expensesList.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  transportList.sort((a, b) => String(b.docReceivingDate).localeCompare(String(a.docReceivingDate)));

  res.json({
    period,
    startDate,
    endDate,
    periodLabel,
    generatedAt: new Date().toISOString(),
    kpis: {
      totalJobs: jobsList.length,
      openedJobsCount,
      clearedJobsCount,
      inTransitJobsCount,
      totalContainers,
      totalDeposits,
      operatingCash,
      cpoDeposits,
      heldCpoTotal,
      returnedCpoTotal,
      totalJobExpenses,
      expensesCount: expensesList.length,
      totalServiceRevenue: combinedServiceRevenue,
      agencyServiceFee: totalServiceRevenue,
      officeFee: totalOfficeRevenue,
      totalDjUsd: Number(totalDjUsd.toFixed(2)),
      totalDjEtb: Number(totalDjEtb.toFixed(2)),
      totalFreight,
      paidFreight,
      unpaidFreight,
      paidTrucksCount,
      unpaidTrucksCount,
      dueSoonCount,
      overdueCount,
      pettyGebi,
      pettyWochi,
      pettyBalance: pettyGebi - pettyWochi,
      totalHrPayrollPaid,
      totalClientOutstanding,
      estimatedNetProfit
    },
    pnl: {
      serviceRevenue: totalServiceRevenue,
      officeRevenue: totalOfficeRevenue,
      totalRevenue: combinedServiceRevenue,
      pettyGebi,
      pettyWochi,
      totalHrPayrollPaid,
      unsyncedPayroll,
      estimatedNetProfit
    },
    byPort,
    byAgent,
    byDepositedBy,
    expensesByCategory,
    trend,
    jobsList,
    depositsList,
    expensesList,
    pettyCashList,
    transportList,
    clientsList,
    // Legacy top-level keys kept for backward compatibility
    totalJobs: jobsList.length,
    totalServiceRevenue: combinedServiceRevenue,
    totalClientDeposits: totalDeposits,
    totalJobExpenses,
    totalClientOutstanding,
    totalCpoHeld: heldCpoTotal,
    pettyGebi,
    pettyWochi,
    pettyBalance: pettyGebi - pettyWochi,
    totalHrPayrollPaid,
    estimatedNetProfit,
    totalFreight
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

function updateUserRole(req, res) {
  const db = readDB();
  if (!Array.isArray(db.users) || db.users.length === 0) {
    db.users = [...DEFAULT_STAFF_USERS];
  }
  const usernameParam = (req.params.username || '').toLowerCase().trim();
  const newRole = String(req.body?.role || '').toUpperCase().trim();
  if (!newRole) return res.status(400).json({ error: 'Role code is required.' });

  const user = db.users.find(u => (u.username || '').toLowerCase() === usernameParam);
  if (!user) return res.status(404).json({ error: 'Staff user not found.' });
  user.role = newRole;

  if (db.hr && Array.isArray(db.hr.employees)) {
    const emp = db.hr.employees.find(e => (user.employeeId && e.id === user.employeeId) || (e.username || '').toLowerCase() === usernameParam);
    if (emp) emp.loginRole = newRole;
  }

  writeDB(db);
  res.json({ success: true, user: { username: user.username, displayName: user.displayName, role: user.role, employeeId: user.employeeId || '' } });
}

module.exports = {
  getRoles,
  saveRole,
  deleteRole,
  createUser,
  resetUserPassword,
  updateUserRole,
  getReports,
  bulkImport
};
