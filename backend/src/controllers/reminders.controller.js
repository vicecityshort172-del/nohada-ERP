const { readDB, writeDB } = require('../config/db');

function getEthTodayStr() {
  const eth = new Date(Date.now() + 3 * 3600000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${eth.getUTCFullYear()}-${pad(eth.getUTCMonth() + 1)}-${pad(eth.getUTCDate())}`;
}

function addDaysToDate(dateStr, days) {
  const p = String(dateStr || getEthTodayStr()).slice(0, 10).split('-').map(Number);
  if (p.length !== 3) return getEthTodayStr();
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  d.setUTCDate(d.getUTCDate() + Number(days || 0));
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function diffDays(fromStr, toStr) {
  const f = String(fromStr || getEthTodayStr()).slice(0, 10).split('-').map(Number);
  const t = String(toStr || getEthTodayStr()).slice(0, 10).split('-').map(Number);
  if (f.length !== 3 || t.length !== 3) return 0;
  const fMs = Date.UTC(f[0], f[1] - 1, f[2]);
  const tMs = Date.UTC(t[0], t[1] - 1, t[2]);
  return Math.round((tMs - fMs) / 86400000);
}

function parseAlertDays(val) {
  if (Array.isArray(val)) {
    const arr = val.map(Number).filter(n => !isNaN(n) && n >= 0);
    return arr.length ? arr.sort((a, b) => b - a) : [10, 5, 3, 1, 0];
  }
  const str = String(val || '').trim();
  if (!str) return [10, 5, 3, 1, 0];
  const arr = str.split(/[\s,;]+/).map(Number).filter(n => !isNaN(n) && n >= 0);
  return arr.length ? Array.from(new Set(arr)).sort((a, b) => b - a) : [10, 5, 3, 1, 0];
}

function ensureRemindersCollections(db) {
  if (!Array.isArray(db.reminders)) db.reminders = [];
  if (!Array.isArray(db.reminderHistory)) db.reminderHistory = [];
}

function mapCategoryToPettyCategory(cat) {
  const c = String(cat || '').toUpperCase();
  if (c === 'RENT') return 'Office Rent';
  if (c === 'ELECTRICITY') return 'Electricity & Utilities';
  if (c === 'WIFI') return 'Internet & Wi-Fi';
  if (c === 'SALARY') return 'Staff Salaries';
  if (c === 'WATER') return 'Water & Utilities';
  if (c === 'TAX') return 'Taxes & Government Fees';
  return 'Office Bills';
}

function enrichReminder(r, todayStr) {
  const cycleDays = Math.max(1, Number(r.cycleDays || 30));
  const alertDays = parseAlertDays(r.alertDays);
  const maxAlertDay = Math.max(...alertDays, 1);
  const daysRemaining = diffDays(todayStr, r.nextDueDate || todayStr);

  let urgency = 'UPCOMING';
  if (daysRemaining < 0) urgency = 'OVERDUE';
  else if (daysRemaining === 0) urgency = 'DUE_TODAY';
  else if (daysRemaining <= 3) urgency = 'URGENT';
  else if (daysRemaining <= maxAlertDay) urgency = 'DUE_SOON';

  const isAlertActive = r.active !== false && daysRemaining <= maxAlertDay;
  const elapsed = Math.max(0, cycleDays - Math.max(0, daysRemaining));
  const progressPct = daysRemaining <= 0 ? 100 : Math.min(100, Math.round((elapsed / cycleDays) * 100));

  return {
    ...r,
    cycleDays,
    alertDays,
    maxAlertDay,
    daysRemaining,
    urgency,
    isAlertActive,
    progressPct
  };
}

function buildErpAlerts(db, todayStr) {
  const alerts = [];

  // 1. Inland Transport 30-day credit alerts
  (db.transportDispatches || []).forEach(t => {
    if ((t.paymentStatus || '').toUpperCase() === 'PAID') return;
    const dueDate = t.paymentDueDate || addDaysToDate(t.docReceivingDate || todayStr, 30);
    const daysLeft = diffDays(todayStr, dueDate);
    if (daysLeft <= 10) {
      alerts.push({
        type: 'TRANSPORT',
        title: `Truck ${t.truckPlate || 'Dispatch'} — ${t.ownerName || 'Owner'}`,
        detail: `${Number(t.totalFreightEtb || 0).toLocaleString()} ETB unpaid credit`,
        daysLeft,
        dueDate,
        view: 'transport-overview',
        urgency: daysLeft < 0 ? 'OVERDUE' : daysLeft <= 3 ? 'URGENT' : 'DUE_SOON'
      });
    }
  });

  // 2. HR Expiring Contracts (<= 30 days)
  const hr = db.hr || {};
  (hr.contracts || []).forEach(c => {
    if (!c.endDate || (c.status || '').toUpperCase() === 'TERMINATED') return;
    const daysLeft = diffDays(todayStr, c.endDate);
    if (daysLeft <= 30) {
      alerts.push({
        type: 'HR_CONTRACT',
        title: `Contract Expiring — ${c.employeeName}`,
        detail: `${c.contractNumber || 'CTR'} · ${c.contractType || ''}`,
        daysLeft,
        dueDate: c.endDate,
        view: 'hr-contracts',
        urgency: daysLeft < 0 ? 'OVERDUE' : daysLeft <= 7 ? 'URGENT' : 'DUE_SOON'
      });
    }
  });

  // 3. Pending Leave Requests
  const pendingLeaves = (hr.leaveRequests || []).filter(l => (l.status || 'PENDING').toUpperCase() === 'PENDING');
  if (pendingLeaves.length > 0) {
    alerts.push({
      type: 'HR_LEAVE',
      title: `${pendingLeaves.length} Pending Leave Request(s)`,
      detail: pendingLeaves.slice(0, 2).map(l => l.employeeName).join(', '),
      daysLeft: 0,
      dueDate: todayStr,
      view: 'hr-leave',
      urgency: 'DUE_SOON'
    });
  }

  return alerts.sort((a, b) => a.daysLeft - b.daysLeft);
}

function getReminders(req, res) {
  const db = readDB();
  ensureRemindersCollections(db);
  const todayStr = getEthTodayStr();

  const reminders = db.reminders
    .map(r => enrichReminder(r, todayStr))
    .sort((a, b) => {
      if (a.active === false && b.active !== false) return 1;
      if (a.active !== false && b.active === false) return -1;
      return a.daysRemaining - b.daysRemaining;
    });

  const activeList = reminders.filter(r => r.active !== false);
  const summary = {
    total: activeList.length,
    overdueCount: activeList.filter(r => r.urgency === 'OVERDUE' || r.urgency === 'DUE_TODAY').length,
    dueTodayCount: activeList.filter(r => r.urgency === 'DUE_TODAY').length,
    dueSoonCount: activeList.filter(r => r.urgency === 'URGENT' || r.urgency === 'DUE_SOON').length,
    upcomingCount: activeList.filter(r => r.urgency === 'UPCOMING').length,
    activeAlertCount: activeList.filter(r => r.isAlertActive).length,
    totalMonthlyEtb: activeList.reduce((s, r) => s + (Number(r.estimatedAmountEtb || 0) * (30 / Math.max(1, r.cycleDays))), 0)
  };

  const erpAlerts = buildErpAlerts(db, todayStr);

  res.json({
    success: true,
    today: todayStr,
    summary,
    reminders,
    history: db.reminderHistory.slice(0, 50),
    erpAlerts
  });
}

function seedDefaultReminders(req, res) {
  const db = readDB();
  ensureRemindersCollections(db);
  const todayStr = getEthTodayStr();

  const defaults = [
    {
      id: `rem-elec-${Date.now()}`,
      title: 'Electricity Bill (መብራት ክፍያ)',
      category: 'ELECTRICITY',
      estimatedAmountEtb: 0,
      cycleDays: 30,
      recurring: true,
      nextDueDate: addDaysToDate(todayStr, 10),
      alertDays: [10, 5, 3, 1, 0],
      accountSource: 'Company Bank / Telebirr',
      vendorName: 'Ethiopian Electric Utility (EEU)',
      notes: 'Monthly office electricity bill reminder',
      active: true,
      lastPaidDate: '',
      lastPaidAmount: 0,
      createdAt: new Date().toISOString()
    },
    {
      id: `rem-rent-${Date.now() + 1}`,
      title: 'Office / House Rent (የቤት ኪራይ)',
      category: 'RENT',
      estimatedAmountEtb: 0,
      cycleDays: 30,
      recurring: true,
      nextDueDate: addDaysToDate(todayStr, 15),
      alertDays: [10, 5, 3, 1, 0],
      accountSource: 'Company Bank / Telebirr',
      vendorName: 'Office Landlord',
      notes: 'Monthly office rent payment reminder',
      active: true,
      lastPaidDate: '',
      lastPaidAmount: 0,
      createdAt: new Date().toISOString()
    },
    {
      id: `rem-wifi-${Date.now() + 2}`,
      title: 'Wi-Fi / Internet Bill (ዋይፋይ ክፍያ)',
      category: 'WIFI',
      estimatedAmountEtb: 0,
      cycleDays: 30,
      recurring: true,
      nextDueDate: addDaysToDate(todayStr, 7),
      alertDays: [10, 5, 3, 1, 0],
      accountSource: 'Abmehut Telebirr',
      vendorName: 'Ethio Telecom / Safaricom',
      notes: 'Monthly office broadband internet bill',
      active: true,
      lastPaidDate: '',
      lastPaidAmount: 0,
      createdAt: new Date().toISOString()
    },
    {
      id: `rem-sal-${Date.now() + 3}`,
      title: 'Staff Salary / Payroll (ደመወዝ ክፍያ)',
      category: 'SALARY',
      estimatedAmountEtb: 0,
      cycleDays: 30,
      recurring: true,
      nextDueDate: addDaysToDate(todayStr, 25),
      alertDays: [10, 5, 3, 1, 0],
      accountSource: 'Company Bank / Telebirr',
      vendorName: 'All Salaried Staff',
      notes: 'Monthly payroll run & salary transfer reminder',
      active: true,
      lastPaidDate: '',
      lastPaidAmount: 0,
      createdAt: new Date().toISOString()
    }
  ];

  let added = 0;
  defaults.forEach(item => {
    const exists = db.reminders.some(r =>
      (r.title || '').toLowerCase() === item.title.toLowerCase() ||
      (r.category === item.category && r.title.toLowerCase().includes(item.category.toLowerCase()))
    );
    if (!exists) {
      db.reminders.push(item);
      added++;
    }
  });

  writeDB(db);
  res.json({ success: true, added, count: db.reminders.length });
}

function createReminder(req, res) {
  const db = readDB();
  ensureRemindersCollections(db);
  const b = req.body || {};
  const title = String(b.title || '').trim();
  const nextDueDate = String(b.nextDueDate || '').trim();
  if (!title || !nextDueDate) {
    return res.status(400).json({ error: 'Reminder title and next due date are required.' });
  }

  const rem = {
    id: `rem-${Date.now()}`,
    title,
    category: String(b.category || 'OTHER').toUpperCase(),
    estimatedAmountEtb: Number(b.estimatedAmountEtb || 0),
    cycleDays: Math.max(1, Number(b.cycleDays || 30)),
    recurring: b.recurring !== false,
    nextDueDate,
    alertDays: parseAlertDays(b.alertDays),
    accountSource: String(b.accountSource || 'Company Bank / Telebirr').trim(),
    vendorName: String(b.vendorName || '').trim(),
    notes: String(b.notes || '').trim(),
    active: true,
    lastPaidDate: '',
    lastPaidAmount: 0,
    createdAt: new Date().toISOString()
  };

  db.reminders.unshift(rem);
  writeDB(db);
  res.status(201).json({ success: true, reminder: rem });
}

function updateReminder(req, res) {
  const db = readDB();
  ensureRemindersCollections(db);
  const r = db.reminders.find(x => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: 'Reminder not found' });

  const b = req.body || {};
  if (b.title !== undefined) r.title = String(b.title).trim();
  if (b.category !== undefined) r.category = String(b.category).toUpperCase();
  if (b.estimatedAmountEtb !== undefined) r.estimatedAmountEtb = Number(b.estimatedAmountEtb || 0);
  if (b.cycleDays !== undefined) r.cycleDays = Math.max(1, Number(b.cycleDays || 30));
  if (b.recurring !== undefined) r.recurring = Boolean(b.recurring);
  if (b.nextDueDate !== undefined) r.nextDueDate = String(b.nextDueDate).trim();
  if (b.alertDays !== undefined) r.alertDays = parseAlertDays(b.alertDays);
  if (b.accountSource !== undefined) r.accountSource = String(b.accountSource).trim();
  if (b.vendorName !== undefined) r.vendorName = String(b.vendorName).trim();
  if (b.notes !== undefined) r.notes = String(b.notes).trim();
  if (b.active !== undefined) r.active = Boolean(b.active);

  writeDB(db);
  res.json({ success: true, reminder: r });
}

function markReminderPaid(req, res) {
  const db = readDB();
  ensureRemindersCollections(db);
  const r = db.reminders.find(x => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: 'Reminder not found' });

  const todayStr = getEthTodayStr();
  const b = req.body || {};
  const paidDate = String(b.paidDate || todayStr).slice(0, 10);
  const paidAmt = Number(b.paidAmountEtb ?? r.estimatedAmountEtb ?? 0);
  const accountSource = String(b.accountSource || r.accountSource || 'Company Bank / Telebirr').trim();
  const syncToFinance = Boolean(b.syncToFinance);
  const notes = String(b.notes || '').trim();

  const histEntry = {
    id: `remh-${Date.now()}`,
    reminderId: r.id,
    title: r.title,
    category: r.category,
    paidDate,
    dueDateWas: r.nextDueDate,
    paidAmountEtb: paidAmt,
    accountSource,
    syncedToFinance: syncToFinance && paidAmt > 0,
    notes,
    createdAt: new Date().toISOString()
  };
  db.reminderHistory.unshift(histEntry);

  r.lastPaidDate = paidDate;
  r.lastPaidAmount = paidAmt;
  if (r.recurring !== false) {
    const cycle = Math.max(1, Number(r.cycleDays || 30));
    let next = addDaysToDate(r.nextDueDate || paidDate, cycle);
    if (diffDays(paidDate, next) <= 0) {
      next = addDaysToDate(paidDate, cycle);
    }
    r.nextDueDate = next;
    r.active = true;
  } else {
    r.active = false;
  }

  if (syncToFinance && paidAmt > 0) {
    if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
    db.pettyCash.unshift({
      id: `pc-rem-${histEntry.id}`,
      date: paidDate,
      entryType: 'WOCHI',
      accountSource,
      fromPerson: r.vendorName || '',
      category: mapCategoryToPettyCategory(r.category),
      description: `${r.title} (${paidDate})`,
      qty: 1,
      amount: paidAmt,
      linkedJobRef: '',
      nbNote: notes || 'Auto-synced from Bills & Payment Reminders',
      createdAt: new Date().toISOString()
    });
  }

  writeDB(db);
  res.json({ success: true, reminder: r, history: histEntry });
}

function deleteReminder(req, res) {
  const db = readDB();
  ensureRemindersCollections(db);
  db.reminders = db.reminders.filter(r => r.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
}

module.exports = {
  getReminders,
  seedDefaultReminders,
  createReminder,
  updateReminder,
  markReminderPaid,
  deleteReminder
};
