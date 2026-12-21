const { readDB, writeDB } = require('../config/db');
const { getDailyFxRates } = require('../services/fx.service');
const { findJobByIdOrRef } = require('../services/jobs.service');

// 5. Add Deposit / CPO
function addCpoDeposit(req, res) {
  const db = readDB();
  const { jobId, amount, type, bank, category, depositedBy, purpose, remarks, attachment } = req.body;

  const job = db.jobs.find(j => j.id === jobId || j.fileRefNumber === jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const newDeposit = {
    id: `dep-${Date.now()}`,
    date: new Date().toISOString().split('T')[0],
    amount: Number(amount),
    type: type || 'CPO Guarantee',
    bank: bank || 'Bank of Abyssinia (BOA)',
    category: category || 'GUARANTEE_CPO',
    depositedBy: (depositedBy || 'By Nohada').trim(),
    purpose: purpose || 'Container Guarantee',
    status: category === 'GUARANTEE_CPO' ? 'HELD' : 'ACTIVE',
    returnedTo: null,
    returnDate: null,
    remarks: remarks || '',
    attachment: attachment || null
  };

  if (!job.deposits) job.deposits = [];
  job.deposits.push(newDeposit);
  writeDB(db);

  res.status(201).json({ success: true, deposit: newDeposit });
}

// 6. Return CPO Guarantee to Client
function returnCpo(req, res) {
  const db = readDB();
  const { depositId } = req.params;
  const { returnedTo, returnDate, remarks } = req.body;

  let found = false;
  let updatedDeposit = null;

  db.jobs.forEach(job => {
    (job.deposits || []).forEach(dep => {
      if (dep.id === depositId) {
        dep.status = 'RETURNED';
        dep.returnedTo = returnedTo || 'Customer Agent';
        dep.returnDate = returnDate || new Date().toISOString().split('T')[0];
        if (remarks) dep.remarks = remarks;
        found = true;
        updatedDeposit = dep;
      }
    });
  });

  if (!found) {
    return res.status(404).json({ error: 'Deposit record not found' });
  }

  writeDB(db);
  res.json({ success: true, deposit: updatedDeposit });
}

// 6b. Get all CPOs and Deposits across all jobs (Master CPO Registry)
function listCpo(req, res) {
  const db = readDB();
  const { bank, status } = req.query;

  let allDeposits = [];
  db.jobs.forEach(job => {
    const depositsList = job.deposits || [];
    const expensesList = job.expenses || [];
    const opCash = depositsList.reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const expSum = expensesList.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const svc = Number(job.billing?.serviceChargeEtb || 0) + Number(job.billing?.officeChargeEtb || 0);
    const netBalance = opCash - (expSum + svc);

    depositsList.forEach(dep => {
      let resolvedStatus = dep.status;
      if (netBalance < 0 && dep.status !== 'RETURNED') {
        resolvedStatus = 'UNPAID';
      }

      allDeposits.push({
        ...dep,
        status: resolvedStatus,
        netBalance,
        jobId: job.id,
        fileRefNumber: job.fileRefNumber,
        consigneeName: job.consignee?.name || 'N/A',
        consigneeTin: job.consignee?.tin || '',
        blNumber: job.blNumber,
        containerNumber: job.containerNumber,
        operationPort: job.operationPort
      });
    });
  });

  if (bank && bank !== 'ALL') {
    allDeposits = allDeposits.filter(d => d.bank.toLowerCase().includes(bank.toLowerCase()));
  }

  if (status && status !== 'ALL') {
    allDeposits = allDeposits.filter(d => d.status.toLowerCase() === status.toLowerCase());
  }

  allDeposits.sort((a, b) => {
    if (a.status === 'HELD' && b.status !== 'HELD') return -1;
    if (a.status !== 'HELD' && b.status === 'HELD') return 1;
    return new Date(b.date) - new Date(a.date);
  });

  res.json(allDeposits);
}

// 7. Add Disbursed Expense
function addJobExpense(req, res) {
  const db = readDB();
  const { jobId, category, description, amount, currency, originalAmount, exchangeRate, paidTo, receiptNo, containerRef, date, attachment } = req.body;

  const job = db.jobs.find(j => j.id === jobId || j.fileRefNumber === jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const resolvedCurrency = currency || 'ETB';
  const resolvedRate = Number(exchangeRate) || 1;
  const resolvedOriginal = originalAmount !== undefined ? Number(originalAmount) : Number(amount);
  const computedEtbAmount = amount !== undefined && amount !== ''
    ? Number(amount)
    : Number((resolvedOriginal * resolvedRate).toFixed(2));

  const newExpense = {
    id: `exp-${Date.now()}`,
    date: date || new Date().toISOString().split('T')[0],
    category: category || 'Transport',
    description: description || 'Port clearance expense',
    currency: resolvedCurrency,
    originalAmount: resolvedOriginal,
    exchangeRate: resolvedRate,
    amount: computedEtbAmount,
    paidTo: paidTo || 'Driver/Vendor',
    receiptNo: receiptNo || `RCP-${Math.floor(1000 + Math.random() * 9000)}`,
    containerRef: containerRef || null,
    attachment: attachment || null
  };

  if (!job.expenses) job.expenses = [];
  job.expenses.push(newExpense);
  writeDB(db);

  res.status(201).json({ success: true, expense: newExpense });
}

// 7b. Client Running Balance Summary
function getClientsSummary(req, res) {
  const db = readDB();
  const clientMap = {};

  (db.jobs || []).forEach(job => {
    const clientName = (job.consignee?.name || job.customerName || 'Unknown Client').trim();
    const key = clientName.toUpperCase();

    if (!clientMap[key]) {
      clientMap[key] = {
        clientName,
        tin: job.consignee?.tin || '',
        phone: job.consignee?.phone || '',
        jobCount: 0,
        activeJobs: 0,
        clearedJobs: 0,
        totalOperatingCash: 0,
        totalGuaranteeCpo: 0,
        totalExpenses: 0,
        netBalance: 0,
        jobs: []
      };
    }

    const c = clientMap[key];
    c.jobCount += 1;
    if (job.status === 'Cleared') c.clearedJobs += 1;
    else c.activeJobs += 1;

    const opCash = (job.deposits || []).filter(d => d.category === 'OPERATIONAL_CASH').reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const cpoHeld = (job.deposits || []).filter(d => d.category === 'GUARANTEE_CPO' && d.status === 'HELD').reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const expTotal = (job.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0)
      + Number(job.billing?.serviceChargeEtb || 0)
      + Number(job.billing?.officeChargeEtb || 0);

    c.totalOperatingCash += opCash;
    c.totalGuaranteeCpo += cpoHeld;
    c.totalExpenses += expTotal;
    c.netBalance = c.totalOperatingCash - c.totalExpenses;
    c.jobs.push({
      id: job.id,
      fileRefNumber: job.fileRefNumber,
      status: job.status,
      operatingCash: opCash,
      expenses: expTotal,
      netBalance: opCash - expTotal
    });
  });

  res.json(Object.values(clientMap));
}

// 9. Finance Overview KPIs
async function getFinanceOverview(req, res) {
  const db = readDB();
  const pettyList = Array.isArray(db.pettyCash) ? db.pettyCash : [];

  let totalGebi = 0;
  let totalWochi = 0;
  pettyList.forEach(p => {
    const amt = Number(p.amount) || 0;
    if (p.entryType === 'GEBI') totalGebi += amt;
    else totalWochi += amt;
  });

  let totalOperatingCash = 0;
  let totalJobExpenses = 0;
  let totalCpoHeld = 0;
  let cpoHeldCount = 0;
  let totalClientReceivables = 0;
  let totalClientPayables = 0;

  (db.jobs || []).forEach(job => {
    const opCash = (job.deposits || []).filter(d => d.category === 'OPERATIONAL_CASH').reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const expSum = (job.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0);
    (job.deposits || []).forEach(d => {
      if (d.category === 'GUARANTEE_CPO' && d.status === 'HELD') {
        totalCpoHeld += Number(d.amount) || 0;
        cpoHeldCount++;
      }
    });
    totalOperatingCash += opCash;
    totalJobExpenses += expSum;
    const net = opCash - expSum;
    if (net < 0) totalClientReceivables += Math.abs(net);
    else if (net > 0) totalClientPayables += net;
  });

  let totalServiceRevenue = 0;
  (db.invoices || []).forEach(inv => {
    totalServiceRevenue += Number(inv.totalEtb || inv.total || 0);
  });

  let freightBalanceDue = 0;
  (db.transports || []).forEach(t => {
    const agreed = Number(t.agreedFreightEtb || t.agreedRate || 0);
    const paid = Number(t.advancePaidEtb || t.advancePaid || 0) + Number(t.finalPaidEtb || 0);
    if (agreed > paid) freightBalanceDue += (agreed - paid);
  });

  const monthFilter = req.query.month ? String(req.query.month) : new Date().toISOString().slice(0, 7);
  const categoryMap = {};
  (db.jobs || []).forEach(job => {
    (job.expenses || []).forEach(e => {
      if (!monthFilter || String(e.date || '').startsWith(monthFilter)) {
        const cat = e.category || 'General Job Expense';
        categoryMap[cat] = (categoryMap[cat] || 0) + (Number(e.amount) || 0);
      }
    });
  });
  pettyList.forEach(p => {
    if (p.entryType !== 'GEBI' && (!monthFilter || String(p.date || '').startsWith(monthFilter))) {
      const cat = p.category || 'Petty Cash WOCHI';
      categoryMap[cat] = (categoryMap[cat] || 0) + (Number(p.amount) || 0);
    }
  });
  const expenseByCategory = Object.entries(categoryMap)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const hrBatchPaid = (db.hr?.payrollRuns || []).reduce((s, r) => s + (Number(r.totalNetPay) || 0), 0);
  const hrBatchGross = (db.hr?.payrollRuns || []).reduce((s, r) => s + (Number(r.totalGross || r.totalBasic || 0)), 0);
  const payrollEmployerPension = (db.hr?.payrollRuns || []).reduce((s, r) => s + (Number(r.totalEmployerPension) || 0), 0);
  const hrIndPaid = (db.hr?.individualPayouts || []).reduce((s, p) => s + (Number(p.amountEtb ?? p.totalPay) || 0), 0);
  const totalHrPayrollPaid = hrBatchPaid + hrIndPaid;
  const payrollGrossCost = hrBatchGross + payrollEmployerPension + hrIndPaid;
  const activeAdvancesBalance = (db.hr?.advances || []).filter(a => a.status === 'ACTIVE').reduce((s, a) => s + (Number(a.remainingBalanceEtb) || 0), 0);
  const netProfit = totalServiceRevenue - totalWochi - payrollEmployerPension;

  let fxRates = null;
  try {
    fxRates = await getDailyFxRates(false);
  } catch (e) {
    fxRates = { base: 'ETB', rates: { ETB: 1, USD: 126.5, DJF: 0.71, CNY: 17.4 }, source: 'fallback' };
  }

  res.json({
    month: monthFilter,
    totalGebi,
    totalWochi,
    pettyCashBalance: totalGebi - totalWochi,
    pettyEntriesCount: pettyList.length,
    totalOperatingCash,
    totalClientDeposits: totalOperatingCash,
    totalJobExpenses,
    totalServiceRevenue,
    totalCpoHeld,
    cpoHeldCount,
    totalClientReceivables,
    totalClientOutstanding: totalClientReceivables,
    totalClientPayables,
    freightBalanceDue,
    totalHrPayrollPaid,
    hrBatchPaid,
    hrIndPaid,
    payrollGrossCost,
    payrollEmployerPension,
    activeAdvancesBalance,
    netProfit,
    expenseByCategory,
    fxRates
  });
}

// 10. Get Office Petty Cash Entries (GEBI / WOCHI)
function listPettyCash(req, res) {
  const db = readDB();
  const { account, type, search } = req.query;
  let entries = Array.isArray(db.pettyCash) ? [...db.pettyCash] : [];

  let totalGebi = 0;
  let totalWochi = 0;
  entries.forEach(p => {
    const amt = Number(p.amount) || 0;
    if (p.entryType === 'GEBI') totalGebi += amt;
    else totalWochi += amt;
  });

  if (account && account !== 'ALL') {
    entries = entries.filter(e => (e.accountSource || '').toLowerCase() === account.toLowerCase());
  }
  if (type && type !== 'ALL') {
    entries = entries.filter(e => (e.entryType || '').toUpperCase() === type.toUpperCase());
  }
  if (search) {
    const q = search.toLowerCase();
    entries = entries.filter(e =>
      (e.description || '').toLowerCase().includes(q) ||
      (e.fromPerson || '').toLowerCase().includes(q) ||
      (e.linkedJobRef || '').toLowerCase().includes(q) ||
      (e.nbNote || '').toLowerCase().includes(q) ||
      (e.category || '').toLowerCase().includes(q)
    );
  }

  entries.sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));

  res.json({
    summary: {
      totalGebi,
      totalWochi,
      balance: totalGebi - totalWochi
    },
    entries
  });
}

// 11. Add Petty Cash Entry (GEBI or WOCHI)
function createPettyCash(req, res) {
  const db = readDB();
  if (!Array.isArray(db.pettyCash)) db.pettyCash = [];

  const {
    date, entryType, accountSource, fromPerson, category,
    description, qty, amount, linkedJobRef, nbNote, attachment
  } = req.body;

  if (!amount || Number(amount) <= 0) {
    return res.status(400).json({ error: 'Valid amount is required.' });
  }
  const typeNormalized = (entryType || 'WOCHI').toUpperCase() === 'GEBI' ? 'GEBI' : 'WOCHI';

  const newEntry = {
    id: `pc-${Date.now()}`,
    date: date || new Date().toISOString().split('T')[0],
    entryType: typeNormalized,
    accountSource: accountSource || 'Abmehut Telebirr',
    fromPerson: fromPerson || '',
    category: category || (typeNormalized === 'GEBI' ? 'Cash In (GEBI)' : 'Office Expense'),
    description: description || (typeNormalized === 'GEBI' ? `Cash received from ${fromPerson || 'Office'}` : 'Petty cash expense'),
    qty: Number(qty) || 1,
    amount: Number(amount),
    linkedJobRef: linkedJobRef || '',
    nbNote: nbNote || '',
    attachment: attachment || null,
    createdAt: new Date().toISOString()
  };

  if (linkedJobRef && String(linkedJobRef).trim().length > 0) {
    const cleanRef = String(linkedJobRef).trim().toLowerCase().replace(/-/g, '/');
    const matchedJob = (db.jobs || []).find(j =>
      (j.fileRefNumber || '').toLowerCase().replace(/-/g, '/') === cleanRef ||
      (j.id || '').toLowerCase().replace(/-/g, '/') === cleanRef
    );

    if (matchedJob) {
      if (typeNormalized === 'WOCHI') {
        if (!matchedJob.expenses) matchedJob.expenses = [];
        matchedJob.expenses.push({
          id: `exp-pc-${Date.now()}`,
          date: newEntry.date,
          category: newEntry.category || 'Petty Cash Disbursed',
          description: `[Petty Cash WOCHI] ${newEntry.description}`,
          currency: 'ETB',
          originalAmount: newEntry.amount,
          exchangeRate: 1,
          amount: newEntry.amount,
          paidTo: newEntry.fromPerson || 'Office Cashier',
          receiptNo: `PC-${newEntry.id.slice(-4)}`
        });
      } else {
        if (!matchedJob.deposits) matchedJob.deposits = [];
        matchedJob.deposits.push({
          id: `dep-pc-${Date.now()}`,
          date: newEntry.date,
          amount: newEntry.amount,
          type: 'Bank Transfer / Telebirr',
          bank: newEntry.accountSource || 'Abmehut Telebirr',
          category: 'OPERATIONAL_CASH',
          purpose: `[Petty Cash GEBI] ${newEntry.description}`,
          status: 'ACTIVE'
        });
      }
    }
  }

  db.pettyCash.unshift(newEntry);
  writeDB(db);

  res.status(201).json({ success: true, entry: newEntry });
}

// 11b. Update Petty Cash Entry
function updatePettyCash(req, res) {
  const db = readDB();
  if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
  const idx = db.pettyCash.findIndex(e => e.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Petty cash entry not found' });
  }
  const existing = db.pettyCash[idx];
  const { date, entryType, accountSource, fromPerson, category, description, qty, amount, linkedJobRef, nbNote, attachment } = req.body;
  const typeNormalized = entryType ? (entryType.toUpperCase() === 'GEBI' ? 'GEBI' : 'WOCHI') : existing.entryType;

  db.pettyCash[idx] = {
    ...existing,
    date: date !== undefined ? date : existing.date,
    entryType: typeNormalized,
    accountSource: accountSource !== undefined ? accountSource : existing.accountSource,
    fromPerson: fromPerson !== undefined ? fromPerson : existing.fromPerson,
    category: category !== undefined ? category : existing.category,
    description: description !== undefined ? description : existing.description,
    qty: qty !== undefined ? (Number(qty) || 1) : existing.qty,
    amount: amount !== undefined ? Number(amount) : existing.amount,
    linkedJobRef: linkedJobRef !== undefined ? linkedJobRef : existing.linkedJobRef,
    nbNote: nbNote !== undefined ? nbNote : existing.nbNote,
    attachment: attachment !== undefined ? attachment : existing.attachment
  };

  writeDB(db);
  res.json({ success: true, entry: db.pettyCash[idx] });
}

// 12. Delete Petty Cash Entry
function deletePettyCash(req, res) {
  const db = readDB();
  if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
  const before = db.pettyCash.length;
  db.pettyCash = db.pettyCash.filter(e => e.id !== req.params.id);
  if (db.pettyCash.length === before) {
    return res.status(404).json({ error: 'Petty cash entry not found' });
  }
  writeDB(db);
  res.json({ success: true });
}

// MODULE 4: Client Invoicing, Service Charge & Settlement
function listInvoices(req, res) {
  const { status, search } = req.query;
  const db = readDB();

  let invoices = (db.jobs || []).map(job => {
    const operatingCash = (job.deposits || [])
      .filter(d => d.category === 'OPERATIONAL_CASH')
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    const totalExpenses = (job.expenses || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const b = job.billing || {};
    const serviceChargeEtb = Number(b.serviceChargeEtb || 0);
    const officeChargeEtb = Number(b.officeChargeEtb || 0);
    const totalBilled = totalExpenses + serviceChargeEtb + officeChargeEtb;
    const netBalance = operatingCash - totalBilled;

    let paymentStatus = (b.paymentStatus || '').toUpperCase();
    if (!paymentStatus) {
      paymentStatus = netBalance >= 0 ? 'PAID' : operatingCash > 0 ? 'PARTIAL' : 'UNPAID';
    }

    return {
      jobId: job.id,
      fileRefNumber: job.fileRefNumber,
      consigneeName: job.consignee?.name || job.customerName || 'Unknown Client',
      consigneeTin: job.consignee?.tin || '',
      blNumber: job.blNumber || '',
      operationPort: job.operationPort || 'MOJ',
      jobStatus: job.status || '',
      invoiceNo: b.invoiceNo || `INV-${(job.fileRefNumber || job.id).replace('/', '-')}`,
      invoiceDate: b.invoiceDate || job.openingDate || '',
      serviceChargeEtb,
      officeChargeEtb,
      totalExpenses,
      totalBilled,
      totalOperatingCash: operatingCash,
      netBalance,
      paymentStatus,
      notes: b.notes || ''
    };
  });

  const summary = {
    totalServiceRevenue: invoices.reduce((s, x) => s + x.serviceChargeEtb + x.officeChargeEtb, 0),
    totalBilledEtb: invoices.reduce((s, x) => s + x.totalBilled, 0),
    totalCollectedEtb: invoices.reduce((s, x) => s + x.totalOperatingCash, 0),
    totalOutstandingEtb: invoices.reduce((s, x) => s + (x.netBalance < 0 ? Math.abs(x.netBalance) : 0), 0)
  };

  if (status && status !== 'ALL') {
    invoices = invoices.filter(x => x.paymentStatus === status.toUpperCase());
  }
  if (search) {
    const q = search.toLowerCase();
    invoices = invoices.filter(x =>
      (x.fileRefNumber && x.fileRefNumber.toLowerCase().includes(q)) ||
      (x.consigneeName && x.consigneeName.toLowerCase().includes(q)) ||
      (x.invoiceNo && x.invoiceNo.toLowerCase().includes(q))
    );
  }

  res.json({ summary, invoices });
}

function updateJobBilling(req, res) {
  const db = readDB();
  const job = findJobByIdOrRef(db.jobs, req.params.id);
  if (!job) return res.status(404).json({ error: 'Job file not found' });

  const { invoiceNo, invoiceDate, serviceChargeEtb, officeChargeEtb, paymentStatus, notes } = req.body;
  const existing = job.billing || {};

  job.billing = {
    invoiceNo: invoiceNo !== undefined ? String(invoiceNo).trim() : (existing.invoiceNo || `INV-${job.fileRefNumber.replace('/', '-')}`),
    invoiceDate: invoiceDate !== undefined ? invoiceDate : (existing.invoiceDate || new Date().toISOString().split('T')[0]),
    serviceChargeEtb: serviceChargeEtb !== undefined ? Number(serviceChargeEtb || 0) : Number(existing.serviceChargeEtb || 0),
    officeChargeEtb: officeChargeEtb !== undefined ? Number(officeChargeEtb || 0) : Number(existing.officeChargeEtb || 0),
    paymentStatus: paymentStatus ? String(paymentStatus).toUpperCase() : (existing.paymentStatus || 'UNPAID'),
    notes: notes !== undefined ? String(notes).trim() : (existing.notes || '')
  };

  if (!job.expenses) job.expenses = [];
  const totalSvcFee = job.billing.serviceChargeEtb + job.billing.officeChargeEtb;
  if (totalSvcFee > 0) {
    const existingSvcExpIdx = job.expenses.findIndex(e => (e.category || '').includes('Agency Service Fee') || (e.description || '').includes('S. Charge'));
    const svcExpenseItem = {
      id: existingSvcExpIdx !== -1 ? job.expenses[existingSvcExpIdx].id : `exp-svc-${Date.now()}`,
      date: job.billing.invoiceDate || new Date().toISOString().split('T')[0],
      category: 'Nohada Agency Service Fee',
      description: `[S. Charge & Billing] Agency Service Charge (${job.billing.serviceChargeEtb.toLocaleString()} ETB) + Office Fee (${job.billing.officeChargeEtb.toLocaleString()} ETB)`,
      currency: 'ETB',
      originalAmount: totalSvcFee,
      exchangeRate: 1,
      amount: totalSvcFee,
      paidTo: 'Nohada Trading PLC',
      receiptNo: job.billing.invoiceNo
    };

    if (existingSvcExpIdx !== -1) {
      job.expenses[existingSvcExpIdx] = svcExpenseItem;
    } else {
      job.expenses.push(svcExpenseItem);
    }
  }

  writeDB(db);
  res.json({ success: true, billing: job.billing });
}

// GET Finance Summary (100% live from real jobs & expenses)
function getFinanceSummary(req, res) {
  const db = readDB();
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const expenses = Array.isArray(db.finance_expenses) ? db.finance_expenses : [];
  const jobs = Array.isArray(db.jobs) ? db.jobs : [];

  const totalOperatingExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  let invoiceRevenue = 0;
  let collectedRevenue = 0;
  let invoiceCount = 0;
  jobs.forEach(j => {
    const b = j.billing || {};
    const expSum = (j.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0);
    const sCharge = Number(b.serviceCharge || 0);
    const oCharge = Number(b.officeCharge || 0);
    const billed = expSum + sCharge + oCharge;
    const opDeps = (j.deposits || []).reduce((s, d) => {
      const cat = String(d.category || d.type || '').toUpperCase();
      return cat.includes('CPO') || cat.includes('GUARANTEE') ? s : s + Number(d.amount || 0);
    }, 0);
    if (billed > 0 || b.invoiceNo) invoiceCount += 1;
    invoiceRevenue += billed;
    collectedRevenue += opDeps;
  });
  const outstandingCustomerCredits = Math.max(0, invoiceRevenue - collectedRevenue);
  const netProfit = collectedRevenue - totalOperatingExpenses;

  res.json({
    month,
    invoiceCount,
    invoiceRevenue,
    collectedRevenue,
    outstandingCustomerCredits,
    totalOperatingExpenses,
    expenseCount: expenses.length,
    recentExpenses: expenses.slice(0, 5),
    netProfit
  });
}

// GET Expenses List (fixed missing initHrData bug)
function listFinanceExpenses(req, res) {
  const db = readDB();
  if (!Array.isArray(db.finance_expenses)) db.finance_expenses = [];
  res.json(db.finance_expenses);
}

// POST Create Expense (fixed missing initHrData bug)
function createFinanceExpense(req, res) {
  const db = readDB();
  if (!Array.isArray(db.finance_expenses)) db.finance_expenses = [];

  const newExp = {
    id: `exp-${Date.now()}`,
    expenseNumber: `EXP-2026-${(db.finance_expenses.length + 1).toString().padStart(3, '0')}`,
    expenseDate: req.body.expenseDate || new Date().toISOString().split('T')[0],
    category: (req.body.category || 'Office Expenses').trim(),
    description: (req.body.description || '').trim(),
    amount: Number(req.body.amount) || 0,
    paymentMethod: req.body.paymentMethod || 'Petty Cash',
    vendor: (req.body.vendor || '').trim()
  };

  db.finance_expenses.unshift(newExp);
  writeDB(db);

  res.status(201).json({ success: true, expense: newExp });
}

module.exports = {
  addCpoDeposit,
  returnCpo,
  listCpo,
  addJobExpense,
  getClientsSummary,
  getFinanceOverview,
  listPettyCash,
  createPettyCash,
  updatePettyCash,
  deletePettyCash,
  listInvoices,
  updateJobBilling,
  getFinanceSummary,
  listFinanceExpenses,
  createFinanceExpense
};
