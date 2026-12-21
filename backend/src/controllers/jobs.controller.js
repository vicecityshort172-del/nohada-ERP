const { readDB, writeDB } = require('../config/db');
const { computeDaysToTillDate } = require('../services/finance.service');
const { findJobByIdOrRef } = require('../services/jobs.service');

// 1. System stats (KPIs for the 4 colored cards)
function getStats(req, res) {
  const db = readDB();

  let totalDeposits = 0;
  let totalCpoHeld = 0;
  let totalExpenses = 0;
  let cpoHeldCount = 0;
  let cpoReturnedCount = 0;
  let activeCount = 0;
  let clearedCount = 0;
  let abmCount = 0;
  let halalCount = 0;
  let containersInTransit = 0;
  let transitMojo = 0;
  let transitNaz = 0;
  let transitKality = 0;
  let transitDjibouti = 0;

  db.jobs.forEach(job => {
    const div = (job.division || (job.fileRefNumber?.toUpperCase().startsWith('HALAL') ? 'HALAL' : 'ABM')).toUpperCase();
    if (div === 'HALAL') halalCount++;
    else abmCount++;

    const ctrCount = Array.isArray(job.containers) && job.containers.length > 0 ? job.containers.length : 1;

    if (job.status === 'Cleared') {
      clearedCount++;
    } else {
      activeCount++;
      containersInTransit += ctrCount;
      if (job.operationPort === 'MOJ') transitMojo += ctrCount;
      else if (job.operationPort === 'NAZ') transitNaz += ctrCount;
      else if (job.operationPort === 'KAL') transitKality += ctrCount;
      else if (job.operationPort === 'DDL') transitDjibouti += ctrCount;
    }

    (job.deposits || []).forEach(dep => {
      if (dep.category === 'GUARANTEE_CPO') {
        if (dep.status === 'HELD') {
          cpoHeldCount++;
          totalCpoHeld += Number(dep.amount) || 0;
        }
        if (dep.status === 'RETURNED') cpoReturnedCount++;
      }
      totalDeposits += Number(dep.amount) || 0;
    });

    (job.expenses || []).forEach(exp => {
      totalExpenses += Number(exp.amount) || 0;
    });
  });

  const pettyList = Array.isArray(db.pettyCash) ? db.pettyCash : [];
  let totalGebi = 0;
  let totalWochi = 0;
  pettyList.forEach(p => {
    if ((p.entryType || '').toUpperCase() === 'GEBI') totalGebi += Number(p.amount) || 0;
    else totalWochi += Number(p.amount) || 0;
  });

  const dispatches = Array.isArray(db.transportDispatches) ? db.transportDispatches : [];
  let trucksInTransit = 0;
  let transportBalanceDueEtb = 0;
  dispatches.forEach(d => {
    const st = (d.status || '').toUpperCase();
    if (st === 'IN_TRANSIT' || st === 'DISPATCHED') trucksInTransit++;
    transportBalanceDueEtb += (Number(d.totalFreightEtb || 0) - Number(d.advancePaidEtb || 0));
  });

  const receptionList = Array.isArray(db.reception) ? db.reception : [];
  const clientKeys = new Set();
  db.jobs.forEach(j => {
    const k = String(j.consignee?.tin || j.consignee?.name || j.customerName || '').trim().toLowerCase();
    if (k) clientKeys.add(k);
  });

  res.json({
    activeJobFiles: db.jobs.length,
    activeCount,
    clearedCount,
    abmCount,
    halalCount,
    totalCpoGuarantees: totalCpoHeld,
    cpoHeldCount,
    cpoReturnedCount,
    containersInTransit,
    transitMojo,
    transitNaz,
    transitKality,
    transitDjibouti,
    totalDisbursed: totalExpenses,
    pettyCashBalance: totalGebi - totalWochi,
    trucksInTransit,
    transportBalanceDueEtb,
    receptionCount: receptionList.length,
    clientsCount: clientKeys.size
  });
}

// 2. Demurrage alerts (Dynamic Till Date + Free Days Alerts)
function getAlerts(req, res) {
  const db = readDB();
  const dynamicAlerts = [];

  (db.jobs || []).forEach(job => {
    if (job.status === 'Cleared') return;
    const daysLeft = computeDaysToTillDate(job.tillDate, job.freeDaysRemaining);
    if (daysLeft !== null && daysLeft <= 5) {
      const isCritical = daysLeft <= 2;
      dynamicAlerts.push({
        id: `alert-${job.id}`,
        jobId: job.id,
        fileRef: job.fileRefNumber,
        container: job.containerNumber,
        consignee: job.consignee?.name || job.customerName || 'N/A',
        port: job.operationPort || 'MOJ',
        tillDate: job.tillDate || null,
        freeDaysRemaining: daysLeft,
        status: isCritical ? 'CRITICAL' : 'WARNING',
        message: daysLeft < 0
          ? `OVERDUE by ${Math.abs(daysLeft)} day(s) — Demurrage accruing!`
          : daysLeft === 0
            ? `Expires TODAY — Immediate release or extension required!`
            : `${daysLeft} day(s) left before Till Date (${job.tillDate || 'demurrage'})`
      });
    }
  });

  res.json(dynamicAlerts);
}

// 3. Get all jobs (with search & filter)
function listJobs(req, res) {
  const db = readDB();
  const { search, port, status, djAgent, division, finalisedYear, modeOfOperation, assignedStaff, depositStatus } = req.query;

  let jobs = db.jobs.map(job => {
    const totalDeposits = (job.deposits || []).reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    const operatingCash = totalDeposits;
    const totalExpenses = (job.expenses || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const netBalance = operatingCash - totalExpenses;

    const heldCpo = (job.deposits || []).find(d => d.category === 'GUARANTEE_CPO' && d.status === 'HELD');
    const containersCount = Array.isArray(job.containers) && job.containers.length > 0
      ? job.containers.length
      : (job.containerNumber && job.containerNumber !== 'PENDING' ? 1 : 0);

    const resolvedDivision = job.division || (job.fileRefNumber?.toUpperCase().startsWith('HALAL') ? 'HALAL' : 'ABM');
    const daysToTillDate = computeDaysToTillDate(job.tillDate, job.freeDaysRemaining);
    const djCostTotalUsd = Number(job.djCosts?.totalUsd || 0);
    const djCostTotalEtb = Number(job.djCosts?.totalEtb || 0);

    return {
      ...job,
      division: resolvedDivision,
      daysToTillDate,
      djCostTotalUsd,
      djCostTotalEtb,
      totalDeposits,
      operatingCash,
      totalExpenses,
      netBalance,
      containersCount,
      cpoStatus: heldCpo ? 'HELD' : 'RETURNED'
    };
  });

  if (search) {
    const q = search.toLowerCase();
    jobs = jobs.filter(j =>
      j.fileRefNumber.toLowerCase().includes(q) ||
      (j.consignee?.name || '').toLowerCase().includes(q) ||
      (j.clientName || '').toLowerCase().includes(q) ||
      (j.customerName || '').toLowerCase().includes(q) ||
      (j.consignee?.tin || '').toLowerCase().includes(q) ||
      (j.consignee?.phone || '').toLowerCase().includes(q) ||
      (j.consignee?.address || '').toLowerCase().includes(q) ||
      (j.assignedStaff || '').toLowerCase().includes(q) ||
      (j.modeOfOperation || '').toLowerCase().includes(q) ||
      (j.mark || '').toLowerCase().includes(q) ||
      (j.blNumber || '').toLowerCase().includes(q) ||
      (j.permitNo || '').toLowerCase().includes(q) ||
      (j.containerOpeningNo || '').toLowerCase().includes(q) ||
      (j.declaration?.decNumber || '').toLowerCase().includes(q) ||
      (j.declaration?.regNumber || '').toLowerCase().includes(q) ||
      (j.declaration?.assessmentNo || '').toLowerCase().includes(q) ||
      (j.containerNumber || '').toLowerCase().includes(q) ||
      (j.containers || []).some(c => (c.containerNumber || '').toLowerCase().includes(q))
    );
  }

  if (port && port !== 'ALL') {
    jobs = jobs.filter(j => j.operationPort === port);
  }

  if (status && status !== 'ALL') {
    jobs = jobs.filter(j => j.status.toLowerCase() === status.toLowerCase());
  }

  if (djAgent && djAgent !== 'ALL') {
    jobs = jobs.filter(j => (j.djAgent || '').toLowerCase() === djAgent.toLowerCase());
  }

  if (division && division !== 'ALL') {
    jobs = jobs.filter(j => (j.division || 'ABM').toUpperCase() === division.toUpperCase());
  }

  if (modeOfOperation && modeOfOperation !== 'ALL') {
    jobs = jobs.filter(j => (j.modeOfOperation || 'Unimodal').toLowerCase() === modeOfOperation.toLowerCase());
  }

  if (assignedStaff && assignedStaff !== 'ALL') {
    jobs = jobs.filter(j => (j.assignedStaff || '').toLowerCase().includes(assignedStaff.toLowerCase()));
  }

  if (depositStatus && depositStatus !== 'ALL') {
    if (depositStatus === 'WITH_DEPOSIT') {
      jobs = jobs.filter(j => (j.deposits && j.deposits.length > 0) || Number(j.totalDeposits || 0) > 0);
    } else if (depositStatus === 'NO_DEPOSIT') {
      jobs = jobs.filter(j => (!j.deposits || j.deposits.length === 0) && Number(j.totalDeposits || 0) === 0);
    }
  }

  if (finalisedYear && finalisedYear !== 'ALL') {
    jobs = jobs.filter(j => {
      const yr = j.finalisedYear || (j.declaration?.decDate ? new Date(j.declaration.decDate).getFullYear() : (j.openingDate ? new Date(j.openingDate).getFullYear() : 2026));
      return String(yr) === String(finalisedYear);
    });
  }

  res.json(jobs);
}

// 4. Get single job detail (The Master Cockpit)
function getJobById(req, res) {
  const db = readDB();
  const job = findJobByIdOrRef(db.jobs, req.params.id);

  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const depositsList = job.deposits || [];
  const expensesList = job.expenses || [];
  const guaranteeCpos = depositsList.filter(d => d.category === 'GUARANTEE_CPO');
  const heldCpoTotal = guaranteeCpos
    .filter(d => d.status !== 'RETURNED')
    .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  const totalGuaranteeCpo = guaranteeCpos.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  const operatingCash = depositsList
    .filter(d => d.category === 'OPERATIONAL_CASH')
    .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  const totalDeposits = depositsList.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  const totalExpenses = expensesList.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const serviceChargeEtb = Number(job.billing?.serviceChargeEtb || 0);
  const officeChargeEtb = Number(job.billing?.officeChargeEtb || 0);
  const totalBilled = totalExpenses + serviceChargeEtb + officeChargeEtb;
  const netBalance = totalDeposits - totalBilled;

  const jobRefNorm = (job.fileRefNumber || '').trim().toLowerCase();
  const linkedPettyCash = (db.pettyCash || []).filter(p =>
    p.linkedJobRef && p.linkedJobRef.trim().toLowerCase() === jobRefNorm
  );
  const linkedTransport = (db.transportDispatches || []).filter(t =>
    (t.jobId && t.jobId === job.id) ||
    (t.fileRef && t.fileRef.trim().toLowerCase() === jobRefNorm)
  );

  res.json({
    ...job,
    linkedPettyCash,
    linkedTransport,
    financialSummary: {
      totalDeposits,
      totalGuaranteeCpo,
      heldCpoTotal,
      totalOperatingCash: operatingCash,
      totalExpenses,
      serviceChargeEtb,
      officeChargeEtb,
      totalBilled,
      netBalance,
      balanceStatus: netBalance < 0 ? 'CLIENT_OWES_NOHADA' : netBalance > 0 ? 'REFUND_DUE' : 'SETTLED'
    }
  });
}

// 4b. Create New Job File (Digital Blue File Jacket - Full Master Registry Support)
function createJob(req, res) {
  const db = readDB();
  const {
    fileRefNumber,
    officeCode,
    djAgent,
    djAgentOther,
    consigneeName,
    clientName,
    customerName,
    consigneeTin,
    consigneePhone,
    consigneeAddress,
    consigneeRep,
    declarantName,
    exporterName,
    blNumber,
    permitNo,
    containerOpeningNo,
    decNumber,
    mark,
    modeOfOperation,
    modeOperation,
    containerNumber,
    containerType,
    containers,
    items,
    operationPort,
    assignedStaff,
    shippingLine,
    deliveryTerms,
    cargoDescription,
    packageQty,
    grossWeightKg,
    cbm,
    sealNumber,
    freeDaysRemaining,
    openingDate,
    arrivalDate,
    tillDate,
    returnDate,
    predictedReturnDate,
    actualReturnDate,
    demurrageDepositUsd,
    assessmentDate,
    djInvDate,
    division,
    finalisedYear,
    djCosts,
    exchangeRate,
    transportDoct,
    remarks,
    vesselName,
    voyageNumber,
    initialDepositDate,
    initialDepositAmount,
    initialDepositBank,
    initialDepositType,
    initialDepositCategory
  } = req.body;

  if (!consigneeName) {
    return res.status(400).json({ error: 'Consignee Name is required.' });
  }
  if (!fileRefNumber || !String(fileRefNumber).trim()) {
    return res.status(400).json({ error: 'Company File Ref No. is required.' });
  }

  const cleanFileRef = String(fileRefNumber).trim();

  const existingJob = (db.jobs || []).find(j =>
    (j.fileRefNumber || '').toLowerCase() === cleanFileRef.toLowerCase() ||
    (j.fileRefNumber || '').replace(/\//g, '-').toLowerCase() === cleanFileRef.replace(/\//g, '-').toLowerCase()
  );

  if (existingJob) {
    return res.status(400).json({
      error: `Company File Ref No. "${cleanFileRef}" is already registered for client "${existingJob.consignee?.name || 'another client'}". File Ref No. must be unique.`
    });
  }

  const safeBlNumber = (blNumber && String(blNumber).trim()) ? String(blNumber).trim() : 'PENDING';
  const generatedRef = cleanFileRef;
  const jobId = generatedRef.replace(/\//g, '-');

  const initialDeposits = [];
  if (initialDepositAmount && Number(initialDepositAmount) > 0) {
    const cat = initialDepositCategory || (initialDepositType === 'CPO Guarantee' ? 'GUARANTEE_CPO' : 'OPERATIONAL_CASH');
    initialDeposits.push({
      id: `dep-${Date.now()}`,
      date: initialDepositDate || openingDate || new Date().toISOString().split('T')[0],
      amount: Number(initialDepositAmount),
      type: initialDepositType || 'Cash',
      bank: initialDepositBank || 'Bank of Abyssinia (BOA)',
      category: cat,
      purpose: cat === 'GUARANTEE_CPO' ? 'Container Empty Return Guarantee' : 'Initial Operational Deposit',
      status: cat === 'GUARANTEE_CPO' ? 'HELD' : 'ACTIVE',
      returnedTo: null,
      returnDate: null,
      remarks: 'Registered upon file opening',
      attachment: req.body.initialDepositAttachment || null
    });
  }

  const portNames = {
    'MOJ': 'Mojo Dry Port',
    'NAZ': 'Adama / Nazreth Dry Port (NAZ00)',
    'KAL': 'Kality Dry Port',
    'DDL': 'Dewele / Djibouti'
  };

  const normalizedContainers = Array.isArray(containers) && containers.length > 0
    ? containers.map((c, idx) => ({
        id: c.id || `ctr-${Date.now()}-${idx + 1}`,
        containerNumber: c.containerNumber || 'PENDING',
        containerType: c.containerType || containerType || "1*20' GP",
        sealNumber: c.sealNumber || sealNumber || '',
        arrivalDate: c.arrivalDate || arrivalDate || null,
        freeDays: Number(c.freeDays || freeDaysRemaining) || 14,
        emptyReturned: !!c.emptyReturned,
        returnDate: c.returnDate || null,
        interchangeReceipt: c.interchangeReceipt || null
      }))
    : [{
        id: `ctr-${Date.now()}-1`,
        containerNumber: containerNumber || 'PENDING',
        containerType: containerType || "1*20' GP",
        sealNumber: sealNumber || 'SEAL-' + Math.floor(1000000 + Math.random() * 9000000),
        arrivalDate: arrivalDate || null,
        freeDays: Number(freeDaysRemaining) || 14,
        emptyReturned: false,
        returnDate: null,
        interchangeReceipt: null
      }];

  const primaryContainer = normalizedContainers[0];
  const resolvedPort = operationPort || (officeCode && officeCode.includes('NAZ') ? 'NAZ' : officeCode && officeCode.includes('KAL') ? 'KAL' : officeCode && officeCode.includes('DDL') ? 'DDL' : 'MOJ');

  const resolvedReturnDate = returnDate || predictedReturnDate || tillDate || null;
  let resolvedTillDate = resolvedReturnDate || null;
  if (!resolvedTillDate && arrivalDate) {
    const arr = new Date(arrivalDate);
    if (!isNaN(arr.getTime())) {
      arr.setDate(arr.getDate() + (Number(freeDaysRemaining) || 10));
      resolvedTillDate = arr.toISOString().split('T')[0];
    }
  }
  const resolvedDivision = division || (generatedRef.toUpperCase().startsWith('HALAL') ? 'HALAL' : 'ABM');

  const resolvedStaff = Array.isArray(assignedStaff) ? assignedStaff.join(', ') : (assignedStaff || 'Imran (0911525317)');
  const resolvedMode = modeOfOperation || modeOperation || 'Unimodal';
  const resolvedClientName = clientName || consigneeName;
  const resolvedDjAgent = djAgent || 'Alpha';
  const resolvedDjAgentOther = resolvedDjAgent === 'Other' ? String(djAgentOther || '').trim() : '';

  const newJob = {
    id: jobId,
    fileRefNumber: generatedRef,
    division: resolvedDivision,
    officeCode: officeCode || `DJ/${resolvedPort}`,
    djAgent: resolvedDjAgent,
    djAgentOther: resolvedDjAgentOther,
    customerName: customerName || resolvedClientName || consigneeRep || consigneeName,
    clientName: resolvedClientName,
    consignee: {
      name: consigneeName,
      clientName: resolvedClientName,
      tin: consigneeTin || 'Pending TIN',
      phone: consigneePhone || '',
      address: consigneeAddress || 'Addis Ababa',
      customerRep: customerName || consigneeRep || consigneeName
    },
    declarantName: declarantName || 'ABEMHUT TRADING PLC',
    exporterName: exporterName || '',
    assignedStaff: resolvedStaff,
    modeOfOperation: resolvedMode,
    status: 'In Transit',
    statusStep: 2,
    operationPort: resolvedPort,
    blNumber: safeBlNumber,
    permitNo: permitNo || '',
    containerOpeningNo: containerOpeningNo || '',
    mark: mark || 'CY/TO CY',
    shippingLine: shippingLine || 'CMA CGM',
    vesselName: vesselName || '',
    voyageNumber: voyageNumber || '',
    originPort: 'Nansha Pt (China)',
    destinationPort: portNames[resolvedPort] || 'Mojo Dry Port',
    deliveryTerms: deliveryTerms || 'FOB',
    cargoDescription: cargoDescription || 'General Commercial Cargo',
    packageQty: Number(packageQty) || 100,
    packageType: 'Packages (PK)',
    grossWeightKg: Number(grossWeightKg) || 0,
    tareWeightKg: 2180,
    cbm: Number(cbm) || 0,
    containerNumber: primaryContainer.containerNumber,
    containerType: primaryContainer.containerType,
    sealNumber: primaryContainer.sealNumber,
    freeDaysRemaining: primaryContainer.freeDays,
    containers: normalizedContainers,
    items: Array.isArray(items) ? items : [],
    djCosts: djCosts || null,
    openingDate: openingDate || new Date().toISOString().split('T')[0],
    arrivalDate: arrivalDate || null,
    tillDate: resolvedTillDate,
    returnDate: resolvedTillDate,
    predictedReturnDate: predictedReturnDate || resolvedTillDate,
    actualReturnDate: actualReturnDate || null,
    demurrageDepositUsd: Number(demurrageDepositUsd || 0),
    assessmentDate: assessmentDate || null,
    djInvDate: djInvDate || null,
    finalisedYear: finalisedYear ? Number(finalisedYear) : null,
    exchangeRate: exchangeRate ? Number(exchangeRate) : null,
    transportDoct: transportDoct || '',
    remarks: remarks || '',
    declaration: {
      decRequestDate: openingDate || new Date().toISOString().split('T')[0],
      decNumber: decNumber || 'Pending Dec',
      decDate: null,
      regNumber: null,
      regDate: null,
      assessmentNo: null,
      assessmentDate: assessmentDate || null,
      receiptNo: null,
      receiptDate: null,
      customsTaxTotal: 0,
      transitPermitted: true,
      emptyGuaranteeApproved: false
    },
    deposits: initialDeposits,
    expenses: [],
    documents: [
      { code: '001', name: 'Import Licence', ref: 'Verified in eCMS', date: new Date().toISOString().split('T')[0], status: 'verified' },
      { code: '004', name: 'Commercial Invoice', ref: 'INV-' + blNumber, date: new Date().toISOString().split('T')[0], status: 'verified' },
      { code: '005', name: 'Packing List', ref: 'PL-' + blNumber, date: new Date().toISOString().split('T')[0], status: 'verified' },
      { code: '006', name: 'Bill of Lading', ref: blNumber, date: new Date().toISOString().split('T')[0], status: 'verified' },
      { code: '007', name: 'Certificate of Origin', ref: 'CO-CN', date: new Date().toISOString().split('T')[0], status: 'verified' },
      { code: '008', name: 'Bank Permit / Debit Advice', ref: permitNo || 'BP-PENDING', date: permitNo ? new Date().toISOString().split('T')[0] : null, status: permitNo ? 'verified' : 'missing' },
      { code: '034', name: 'Insurance Cost Voucher', ref: 'INS-PENDING', date: null, status: 'missing' },
      { code: 'DEC', name: 'Customs Assessment Notice', ref: 'Assessment Pending', date: null, status: 'missing' },
      { code: 'GRN', name: 'Guarantee Letter for Empty Return', ref: 'Pending Approval', date: null, status: 'missing' },
      { code: 'INT', name: 'Empty Container Interchange Receipt', ref: 'Pending Return', date: null, status: 'missing' }
    ]
  };

  db.jobs.unshift(newJob);
  writeDB(db);

  res.status(201).json({ success: true, job: newJob });
}

// 4b-2. Update Job Master Fields / Containers / Items
function updateJob(req, res) {
  const db = readDB();
  const job = findJobByIdOrRef(db.jobs, req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const updatable = [
    'division', 'officeCode', 'djAgent', 'djAgentOther', 'customerName', 'declarantName', 'exporterName',
    'permitNo', 'containerOpeningNo', 'mark', 'openingDate', 'arrivalDate',
    'tillDate', 'returnDate', 'predictedReturnDate', 'actualReturnDate', 'demurrageDepositUsd',
    'demurrageTier1Rate', 'demurrageTier2Rate', 'containersCount',
    'assessmentDate', 'djInvDate', 'finalisedYear', 'exchangeRate', 'transportDoct',
    'remarks', 'operationPort', 'assignedStaff', 'blNumber', 'shippingLine',
    'vesselName', 'voyageNumber', 'originPort', 'packageQty', 'grossWeightKg', 'cbm',
    'freeDaysRemaining', 'containerNumber', 'containerType', 'sealNumber',
    'cargoDescription', 'deliveryTerms', 'containers', 'items', 'djCosts'
  ];

  updatable.forEach(field => {
    if (req.body[field] !== undefined) {
      job[field] = req.body[field];
    }
  });

  // Keep tillDate and returnDate / predictedReturnDate in sync for backward compatibility
  if (req.body.returnDate !== undefined) {
    job.tillDate = req.body.returnDate;
  } else if (req.body.predictedReturnDate !== undefined && !req.body.tillDate) {
    job.returnDate = req.body.predictedReturnDate;
    job.tillDate = req.body.predictedReturnDate;
  } else if (req.body.tillDate !== undefined && req.body.returnDate === undefined) {
    job.returnDate = req.body.tillDate;
  }

  if (Array.isArray(job.containers) && job.containers.length > 0) {
    job.containerNumber = job.containers[0].containerNumber;
    job.containerType = job.containers[0].containerType;
    job.sealNumber = job.containers[0].sealNumber;
  }

  // 2-way sync: Cockpit "Containers & Return Date" -> Djibouti Cost Sheet & Expenses
  if (req.body.syncDjDemurrage === true) {
    job.djCosts = job.djCosts || { agentType: job.djAgent || 'Alpha' };
    job.djCosts.demurrageSummary = req.body.demurrageSummary || null;
    if (req.body.demurrageTier1Rate !== undefined) job.djCosts.demurrageTier1Rate = req.body.demurrageTier1Rate;
    if (req.body.demurrageTier2Rate !== undefined) job.djCosts.demurrageTier2Rate = req.body.demurrageTier2Rate;

    if (req.body.actualDemurrageUsd !== undefined) {
      const newDem = Number(req.body.actualDemurrageUsd) || 0;
      job.djCosts.demurrage = newDem;
      const rate = Number(job.djCosts.exchangeRate || job.exchangeRate || 161.8102);
      const transportEtb = Number(job.djCosts.transportEtb || 0);
      const agentType = job.djCosts.agentType || job.djAgent || 'Alpha';
      const isNifan = String(agentType).toLowerCase() === 'nifan';
      let totalUsd = 0;

      if (isNifan && job.djCosts.nifanInvoice && Array.isArray(job.djCosts.nifanInvoice.items)) {
        const items = job.djCosts.nifanInvoice.items;
        const demItem = items.find(it => Number(it.num) === 2 || String(it.description || '').toLowerCase().includes('demurrage'));
        if (demItem) demItem.amountUsd = newDem;
        const subTotal1 = items.filter(it => Number(it.group) === 1).reduce((s, it) => s + (Number(it.amountUsd) || 0), 0);
        const subTotal2 = items.filter(it => Number(it.group) !== 1).reduce((s, it) => s + (Number(it.amountUsd) || 0), 0);
        job.djCosts.nifanInvoice.subTotal1 = Number(subTotal1.toFixed(2));
        job.djCosts.nifanInvoice.subTotal2 = Number(subTotal2.toFixed(2));
        totalUsd = subTotal1 + subTotal2 + (Number(job.djCosts.customTotalUsd) || 0);
      } else {
        const usdFields = [
          'declaration', 'demurrage', 'service', 'portCharges', 'agentFee',
          'correction', 'capitainerie', 'seal', 'custom', 'ectn',
          'offloading', 'labour', 'transferCharge', 'officeCharge', 'doct'
        ];
        usdFields.forEach(f => {
          totalUsd += Number(job.djCosts[f]) || 0;
        });
        totalUsd += Number(job.djCosts.customTotalUsd) || 0;
      }

      const totalEtb = Number(((totalUsd * rate) + transportEtb).toFixed(2));
      const todayStr = new Date().toISOString().split('T')[0];
      job.djCosts.exchangeRate = rate;
      job.djCosts.totalUsd = Number(totalUsd.toFixed(2));
      job.djCosts.totalEtb = totalEtb;
      job.djCosts.updatedAt = todayStr;

      if (!job.expenses) job.expenses = [];
      const existingDjExpIdx = job.expenses.findIndex(
        e => (e.category || '').includes('Djibouti Port') || (e.description || '').includes('ONLY DJ') || (e.description || '').includes('NIFAN')
      );
      const displayAgent = agentType === 'Other' && job.djAgentOther ? job.djAgentOther : agentType;
      const nifanInvoice = job.djCosts.nifanInvoice;
      if (existingDjExpIdx !== -1) {
        job.expenses[existingDjExpIdx].date = todayStr;
        job.expenses[existingDjExpIdx].originalAmount = job.djCosts.totalUsd;
        job.expenses[existingDjExpIdx].exchangeRate = rate;
        job.expenses[existingDjExpIdx].amount = totalEtb;
        job.expenses[existingDjExpIdx].description = isNifan
          ? `[NIFAN Invoice ${nifanInvoice?.invoiceNo || ''}] Djibouti Transit & Port Costs ($${job.djCosts.totalUsd.toFixed(2)} USD @ ${rate.toFixed(2)})`
          : `[ONLY DJ Sheet - ${displayAgent}] Djibouti Port, Demurrage & Transit Costs ($${job.djCosts.totalUsd.toFixed(2)} USD @ ${rate.toFixed(2)})`;
      } else if (totalEtb > 0) {
        job.expenses.push({
          id: `exp-dj-${Date.now()}`,
          date: todayStr,
          category: 'Djibouti Port & Loading',
          description: isNifan
            ? `[NIFAN Invoice ${nifanInvoice?.invoiceNo || ''}] Djibouti Transit & Port Costs ($${job.djCosts.totalUsd.toFixed(2)} USD @ ${rate.toFixed(2)})`
            : `[ONLY DJ Sheet - ${displayAgent}] Djibouti Port, Demurrage & Transit Costs ($${job.djCosts.totalUsd.toFixed(2)} USD @ ${rate.toFixed(2)})`,
          currency: 'ETB',
          originalAmount: job.djCosts.totalUsd,
          exchangeRate: rate,
          amount: totalEtb,
          paidTo: displayAgent || 'Alpha',
          receiptNo: isNifan && nifanInvoice?.invoiceNo ? nifanInvoice.invoiceNo : `DJ-${(job.fileRefNumber || '').slice(-4)}`
        });
      }
    }
  }

  writeDB(db);
  res.json({ success: true, job });
}

// 4b-2b. Save Djibouti Cost Matrix (Alpha / Multimodal / Other & Nifan Invoice)
function saveDjCosts(req, res) {
  const db = readDB();
  const job = findJobByIdOrRef(db.jobs, req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const c = req.body || {};
  const agentType = c.agentType || job.djAgent || 'Alpha';
  const isNifan = String(agentType).toLowerCase() === 'nifan';

  // Custom "+ Other (Specify)" dynamic rows supported on both Alpha and Nifan sheets
  const customItems = Array.isArray(c.customItems)
    ? c.customItems
        .map((item, idx) => ({
          id: item.id || `oth-${Date.now()}-${idx}`,
          label: String(item.label || '').trim(),
          reference: String(item.reference || '').trim(),
          amountUsd: Number(item.amountUsd) || 0
        }))
        .filter(item => item.label || item.amountUsd > 0)
    : [];
  const customTotalUsd = customItems.reduce((sum, item) => sum + item.amountUsd, 0);

  let totalUsd = 0;
  let cleaned = {};
  let nifanInvoice = null;

  if (isNifan && c.nifanInvoice) {
    const ni = c.nifanInvoice;
    const items = Array.isArray(ni.items)
      ? ni.items.map((it, idx) => ({
          num: it.num || idx + 1,
          description: String(it.description || '').trim(),
          reference: String(it.reference || '').trim(),
          amountUsd: Number(it.amountUsd) || 0,
          group: it.group || (idx < 7 ? 1 : 2)
        }))
      : [];
    const subTotal1 = items.filter(it => Number(it.group) === 1).reduce((s, it) => s + it.amountUsd, 0);
    const subTotal2 = items.filter(it => Number(it.group) !== 1).reduce((s, it) => s + it.amountUsd, 0);
    totalUsd = subTotal1 + subTotal2 + customTotalUsd;

    nifanInvoice = {
      consignee: ni.consignee || '',
      blNumber: ni.blNumber || '',
      containerNo: ni.containerNo || '',
      description: ni.description || '',
      freightForwarder: ni.freightForwarder || 'ABEMHUT CUSTOMS',
      shipper: ni.shipper || '',
      reference: ni.reference || '',
      operationNo: ni.operationNo || '',
      invoiceNo: ni.invoiceNo || '',
      invoiceDate: ni.invoiceDate || new Date().toISOString().split('T')[0],
      declarationNoEth: ni.declarationNoEth || '',
      status: ni.status || 'OPEN',
      remarks: ni.remarks || '',
      djfRate: Number(ni.djfRate) || 175,
      accountNo: ni.accountNo || '1003552120',
      bankName: ni.bankName || 'CAC Bank',
      items,
      subTotal1: Number(subTotal1.toFixed(2)),
      subTotal2: Number(subTotal2.toFixed(2)),
      customTotalUsd: Number(customTotalUsd.toFixed(2))
    };
  } else {
    const usdFields = [
      'declaration', 'demurrage', 'service', 'portCharges', 'agentFee',
      'correction', 'capitainerie', 'seal', 'custom', 'ectn',
      'offloading', 'labour', 'transferCharge', 'officeCharge', 'doct'
    ];
    usdFields.forEach(f => {
      const val = Number(c[f]) || 0;
      cleaned[f] = val;
      totalUsd += val;
    });
    totalUsd += customTotalUsd;
  }

  const rate = Number(c.exchangeRate) || Number(job.exchangeRate) || 161.8102;
  const transportEtb = Number(c.transportEtb) || 0;
  const totalEtb = Number(((totalUsd * rate) + transportEtb).toFixed(2));

  job.djCosts = {
    agentType,
    ...cleaned,
    customItems,
    customTotalUsd: Number(customTotalUsd.toFixed(2)),
    nifanInvoice,
    demurrageSummary: c.demurrageSummary || null,
    demurrageTier1Rate: c.demurrageTier1Rate !== undefined ? c.demurrageTier1Rate : (job.djCosts?.demurrageTier1Rate ?? ''),
    demurrageTier2Rate: c.demurrageTier2Rate !== undefined ? c.demurrageTier2Rate : (job.djCosts?.demurrageTier2Rate ?? ''),
    exchangeRate: rate,
    transportEtb,
    totalUsd: Number(totalUsd.toFixed(2)),
    totalEtb,
    updatedAt: new Date().toISOString().split('T')[0]
  };

  if (c.returnDate !== undefined) {
    job.returnDate = c.returnDate;
    job.tillDate = c.returnDate;
  } else if (c.tillDate !== undefined) {
    job.tillDate = c.tillDate;
    job.returnDate = c.tillDate;
  }
  if (c.predictedReturnDate !== undefined) job.predictedReturnDate = c.predictedReturnDate;
  if (c.actualReturnDate !== undefined) job.actualReturnDate = c.actualReturnDate;
  if (c.demurrageDepositUsd !== undefined) job.demurrageDepositUsd = Number(c.demurrageDepositUsd) || 0;
  if (c.demurrageTier1Rate !== undefined) job.demurrageTier1Rate = c.demurrageTier1Rate;
  if (c.demurrageTier2Rate !== undefined) job.demurrageTier2Rate = c.demurrageTier2Rate;
  if (c.shippingLine !== undefined) job.shippingLine = c.shippingLine;
  if (c.containerType !== undefined) job.containerType = c.containerType;
  if (c.containersCount !== undefined) job.containersCount = Number(c.containersCount) || 1;
  if (c.arrivalDate !== undefined) job.arrivalDate = c.arrivalDate;
  if (c.freeDaysRemaining !== undefined) job.freeDaysRemaining = Number(c.freeDaysRemaining);
  if (c.djInvDate !== undefined) job.djInvDate = c.djInvDate;

  if (!job.expenses) job.expenses = [];
  const existingDjExpIdx = job.expenses.findIndex(
    e => (e.category || '').includes('Djibouti Port') || (e.description || '').includes('ONLY DJ') || (e.description || '').includes('NIFAN')
  );
  const displayAgent = agentType === 'Other' && job.djAgentOther ? job.djAgentOther : agentType;
  const djExpenseItem = {
    id: existingDjExpIdx !== -1 ? job.expenses[existingDjExpIdx].id : `exp-dj-${Date.now()}`,
    date: job.djCosts.updatedAt || new Date().toISOString().split('T')[0],
    category: 'Djibouti Port & Loading',
    description: isNifan
      ? `[NIFAN Invoice ${nifanInvoice?.invoiceNo || ''}] Djibouti Transit & Port Costs ($${totalUsd.toFixed(2)} USD @ ${rate.toFixed(2)})`
      : `[ONLY DJ Sheet - ${displayAgent}] Djibouti Port, Demurrage & Transit Costs ($${totalUsd.toFixed(2)} USD @ ${rate.toFixed(2)})`,
    currency: 'ETB',
    originalAmount: totalUsd,
    exchangeRate: rate,
    amount: totalEtb,
    paidTo: displayAgent || 'Alpha',
    receiptNo: isNifan && nifanInvoice?.invoiceNo ? nifanInvoice.invoiceNo : `DJ-${job.fileRefNumber.slice(-4)}`
  };

  if (existingDjExpIdx !== -1) {
    job.expenses[existingDjExpIdx] = djExpenseItem;
  } else {
    job.expenses.push(djExpenseItem);
  }

  writeDB(db);
  res.json({ success: true, djCosts: job.djCosts, returnDate: job.returnDate, tillDate: job.tillDate });
}

// 4b-3. Add Container to an Existing Job
function addContainer(req, res) {
  const db = readDB();
  const job = findJobByIdOrRef(db.jobs, req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const { containerNumber, containerType, sealNumber, arrivalDate, freeDays } = req.body;
  if (!containerNumber) {
    return res.status(400).json({ error: 'Container Number is required.' });
  }

  if (!Array.isArray(job.containers)) {
    job.containers = job.containerNumber && job.containerNumber !== 'PENDING'
      ? [{
          id: `ctr-${job.id}-1`,
          containerNumber: job.containerNumber,
          containerType: job.containerType || "1*20' GP",
          sealNumber: job.sealNumber || '',
          arrivalDate: job.arrivalDate || null,
          freeDays: job.freeDaysRemaining || 14,
          emptyReturned: false
        }]
      : [];
  }

  const newCtr = {
    id: `ctr-${Date.now()}`,
    containerNumber,
    containerType: containerType || "1*20' GP",
    sealNumber: sealNumber || '',
    arrivalDate: arrivalDate || job.arrivalDate || null,
    freeDays: Number(freeDays) || 14,
    emptyReturned: false,
    returnDate: null,
    interchangeReceipt: null
  };

  job.containers.push(newCtr);
  if (!job.containerNumber || job.containerNumber === 'PENDING') {
    job.containerNumber = newCtr.containerNumber;
    job.containerType = newCtr.containerType;
  }

  writeDB(db);
  res.status(201).json({ success: true, container: newCtr, containers: job.containers });
}

// 4b-4. Mark Container Empty Returned / Update Container
function updateContainer(req, res) {
  const db = readDB();
  const job = findJobByIdOrRef(db.jobs, req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const ctr = (job.containers || []).find(c => c.id === req.params.containerId || c.containerNumber === req.params.containerId);
  if (!ctr) {
    return res.status(404).json({ error: 'Container not found' });
  }

  Object.assign(ctr, req.body);
  writeDB(db);
  res.json({ success: true, container: ctr });
}

// 4c. Toggle Document Verified Status & Upload Attachment
function updateJobDocument(req, res) {
  const db = readDB();
  const idOrRef = req.params.id;
  const { docCode, status, attachment, ref } = req.body;

  const job = db.jobs.find(j => j.id === idOrRef || j.fileRefNumber === idOrRef);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const doc = (job.documents || []).find(d => d.code === docCode);
  if (!doc) {
    return res.status(404).json({ error: 'Document code not found' });
  }

  doc.status = status || (doc.status === 'verified' ? 'missing' : 'verified');
  doc.date = new Date().toISOString().split('T')[0];
  if (attachment !== undefined) doc.attachment = attachment;
  if (ref !== undefined) doc.ref = ref;
  writeDB(db);

  res.json({ success: true, document: doc });
}

// 4d. Delete Job File
function deleteJob(req, res) {
  const db = readDB();
  const idOrRef = req.params.id;

  const initialCount = db.jobs.length;
  db.jobs = db.jobs.filter(j => j.id !== idOrRef && j.fileRefNumber !== idOrRef);

  if (db.jobs.length === initialCount) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  writeDB(db);
  res.json({ success: true, message: 'Job deleted successfully' });
}

// 4e. Update Job Progress Stage (1 to 7)
function updateJobStage(req, res) {
  const db = readDB();
  const idOrRef = req.params.id;
  const { stage } = req.body;
  const stageNum = Math.max(1, Math.min(7, Number(stage) || 1));

  const job = db.jobs.find(j => j.id === idOrRef || j.fileRefNumber === idOrRef);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  job.statusStep = stageNum;

  const stageNames = {
    1: 'Doc Received',
    2: 'At Djibouti',
    3: 'In Transit',
    4: 'Customs Check',
    5: 'Tax Paid',
    6: 'Cleared',
    7: 'Cleared'
  };
  job.status = stageNames[stageNum] || job.status;

  writeDB(db);
  res.json({ success: true, job });
}

// 4f. Update Job Customs Tax Assessment Notice (from eCMS or Tax Estimator)
function updateTaxAssessment(req, res) {
  const db = readDB();
  const idOrRef = req.params.id;
  const {
    decNumber, decDate, regNumber, regDate, assessmentNo, assessmentDate,
    receiptNo, receiptDate, mode, exchangeRate, bankPermitNo, items,
    duty, excise, surtax, socialWelfare, vat, withholding, totalTaxPaid
  } = req.body;

  const job = db.jobs.find(j => j.id === idOrRef || j.fileRefNumber === idOrRef);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  if (!job.declaration) job.declaration = {};
  if (decNumber !== undefined) job.declaration.decNumber = decNumber;
  if (decDate !== undefined) job.declaration.decDate = decDate;
  if (regNumber !== undefined) job.declaration.regNumber = regNumber;
  if (regDate !== undefined) job.declaration.regDate = regDate;
  if (assessmentNo !== undefined) job.declaration.assessmentNo = assessmentNo;
  if (assessmentDate !== undefined) {
    job.declaration.assessmentDate = assessmentDate;
    job.assessmentDate = assessmentDate;
  }
  if (receiptDate !== undefined) job.declaration.receiptDate = receiptDate;
  if (exchangeRate !== undefined) job.exchangeRate = Number(exchangeRate) || job.exchangeRate;
  if (bankPermitNo !== undefined) job.permitNo = bankPermitNo;
  if (Array.isArray(items)) job.items = items;

  if (!job.declaration.taxBreakdown) job.declaration.taxBreakdown = {};

  const tax = job.declaration.taxBreakdown;
  if (receiptNo !== undefined) {
    tax.receiptNo = receiptNo;
    job.declaration.receiptNo = receiptNo;
  }
  if (mode !== undefined) tax.mode = mode;
  if (duty !== undefined) tax.importDuty = Number(duty) || 0;
  if (excise !== undefined) tax.exciseTax = Number(excise) || 0;
  if (surtax !== undefined) tax.surtax = Number(surtax) || 0;
  if (socialWelfare !== undefined) tax.socialWelfareTax = Number(socialWelfare) || 0;
  if (vat !== undefined) tax.vat = Number(vat) || 0;
  if (withholding !== undefined) tax.withholdingTax = Number(withholding) || 0;

  const calculatedTotal = (tax.importDuty || 0) + (tax.exciseTax || 0) + (tax.surtax || 0) + (tax.socialWelfareTax || 0) + (tax.vat || 0) + (tax.withholdingTax || 0);
  tax.totalTaxPaid = Number(totalTaxPaid) || calculatedTotal;
  job.declaration.customsTaxTotal = tax.totalTaxPaid;

  writeDB(db);
  res.json({ success: true, declaration: job.declaration });
}

module.exports = {
  getStats,
  getAlerts,
  listJobs,
  getJobById,
  createJob,
  updateJob,
  saveDjCosts,
  addContainer,
  updateContainer,
  updateJobDocument,
  deleteJob,
  updateJobStage,
  updateTaxAssessment
};
