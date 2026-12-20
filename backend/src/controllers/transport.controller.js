const { readDB, writeDB } = require('../config/db');

function computePaymentCountdown(d) {
  const baseRaw = d.docReceivingDate || d.dispatchDate || (d.createdAt ? String(d.createdAt).slice(0, 10) : '');
  const paymentStatus = (d.paymentStatus || (Number(d.advancePaidEtb) >= Number(d.totalFreightEtb) && Number(d.totalFreightEtb) > 0 ? 'PAID' : 'UNPAID')).toUpperCase();
  const checklist = d.docsChecklist && typeof d.docsChecklist === 'object' ? d.docsChecklist : {};
  const docsCount = ['truckWayBill', 'freightOrder', 'galafyPaper', 'interchange', 'librayCopy', 'receipt']
    .filter(k => Boolean(checklist[k])).length;

  let paymentDueDate = '';
  let daysRemaining = null;
  if (baseRaw) {
    const dt = new Date(String(baseRaw).slice(0, 10) + 'T00:00:00');
    if (!isNaN(dt.getTime())) {
      dt.setDate(dt.getDate() + 30);
      paymentDueDate = dt.toISOString().split('T')[0];
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      daysRemaining = Math.ceil((dt.getTime() - today.getTime()) / 86400000);
    }
  }

  let alertLevel = 'GREEN';
  if (paymentStatus === 'PAID') {
    alertLevel = 'PAID';
  } else if (daysRemaining !== null && daysRemaining <= 0) {
    alertLevel = 'RED';
  } else if (daysRemaining !== null && daysRemaining <= 10) {
    alertLevel = 'YELLOW';
  }

  return {
    paymentStatus,
    paymentDueDate,
    daysRemaining,
    alertLevel,
    docsCount
  };
}

function listTransports(req, res) {
  const { status, search, paymentFilter } = req.query;
  const db = readDB();
  const allRaw = db.transportDispatches || [];

  const enrichedAll = allRaw.map(d => ({
    ...d,
    ...computePaymentCountdown(d)
  }));

  let totalFreightEtb = 0;
  let unpaidFreightEtb = 0;
  let paidFreightEtb = 0;
  let inTransitCount = 0;
  let deliveredCount = 0;
  let unpaidCount = 0;
  let paidCount = 0;
  let dueSoonCount = 0;
  let overdueCount = 0;

  enrichedAll.forEach(d => {
    const freight = Number(d.totalFreightEtb || 0);
    totalFreightEtb += freight;
    if (d.paymentStatus === 'PAID') {
      paidFreightEtb += freight;
      paidCount++;
    } else {
      unpaidFreightEtb += freight;
      unpaidCount++;
      if (d.alertLevel === 'RED') overdueCount++;
      else if (d.alertLevel === 'YELLOW') dueSoonCount++;
    }
    const st = (d.status || '').toUpperCase();
    if (st === 'IN_TRANSIT' || st === 'DISPATCHED') inTransitCount++;
    else if (st === 'DELIVERED') deliveredCount++;
  });

  let dispatches = [...enrichedAll];
  if (status && status !== 'ALL') {
    dispatches = dispatches.filter(d => (d.status || '').toUpperCase() === status.toUpperCase());
  }
  if (paymentFilter && paymentFilter !== 'ALL') {
    const pf = paymentFilter.toUpperCase();
    if (pf === 'PAID') dispatches = dispatches.filter(d => d.paymentStatus === 'PAID');
    else if (pf === 'UNPAID') dispatches = dispatches.filter(d => d.paymentStatus !== 'PAID');
    else if (pf === 'DUE_SOON') dispatches = dispatches.filter(d => d.alertLevel === 'YELLOW');
    else if (pf === 'OVERDUE') dispatches = dispatches.filter(d => d.alertLevel === 'RED');
  }
  if (search) {
    const q = search.toLowerCase();
    dispatches = dispatches.filter(d =>
      (d.fileRef && d.fileRef.toLowerCase().includes(q)) ||
      (d.containerNumber && d.containerNumber.toLowerCase().includes(q)) ||
      (d.waybillNo && d.waybillNo.toLowerCase().includes(q)) ||
      (d.truckPlate && d.truckPlate.toLowerCase().includes(q)) ||
      (d.driverName && d.driverName.toLowerCase().includes(q)) ||
      (d.ownerName && d.ownerName.toLowerCase().includes(q)) ||
      (d.placeOfDelivery && d.placeOfDelivery.toLowerCase().includes(q)) ||
      (d.docReceivedBy && d.docReceivedBy.toLowerCase().includes(q)) ||
      (d.accountNumber1 && d.accountNumber1.toLowerCase().includes(q)) ||
      (d.accountNumber2 && d.accountNumber2.toLowerCase().includes(q)) ||
      (d.route && d.route.toLowerCase().includes(q)) ||
      (d.paidBy && d.paidBy.toLowerCase().includes(q))
    );
  }

  dispatches.sort((a, b) => new Date(b.docReceivingDate || b.dispatchDate || b.createdAt || 0) - new Date(a.docReceivingDate || a.dispatchDate || a.createdAt || 0));

  res.json({
    summary: {
      totalDispatches: enrichedAll.length,
      inTransitCount,
      deliveredCount,
      unpaidCount,
      paidCount,
      dueSoonCount,
      overdueCount,
      totalFreightEtb,
      unpaidFreightEtb,
      paidFreightEtb,
      totalAdvanceEtb: paidFreightEtb,
      balanceDueEtb: unpaidFreightEtb
    },
    dispatches
  });
}

function createTransport(req, res) {
  const {
    jobId, fileRef, containerNumber, waybillNo, truckPlate, driverName, driverPhone,
    ownerName, ownerPhone, placeOfDelivery, docReceivingDate, accountNumber1, accountNumber2,
    docReceivedBy, docReceiverPhone, docsChecklist,
    quintals, ratePerQuintal, retentionEtb,
    route, dispatchDate, deliveryDate, totalFreightEtb, paidBy,
    paymentStatus, paidDate, status, remarks, attachment, syncToJobExpenses
  } = req.body;

  if (!truckPlate && !waybillNo) {
    return res.status(400).json({ error: 'Plate No or Waybill # is required' });
  }

  const db = readDB();
  if (!db.transportDispatches) db.transportDispatches = [];

  const cleanRef = (fileRef || '').trim().toLowerCase();
  const matchedJob = (db.jobs || []).find(j =>
    (jobId && j.id === jobId) ||
    (cleanRef && j.fileRefNumber && (
      j.fileRefNumber.toLowerCase() === cleanRef ||
      j.fileRefNumber.replace('/', '-').toLowerCase() === cleanRef
    ))
  );

  const qntNum = Number(quintals || 0);
  const rateNum = Number(ratePerQuintal || 0);
  const retNum = Number(retentionEtb || 0);
  const computedFreight = (qntNum * rateNum) + retNum;
  const freight = totalFreightEtb !== undefined && Number(totalFreightEtb) > 0
    ? Number(totalFreightEtb)
    : computedFreight;
  const cleanDispatchDate = dispatchDate || new Date().toISOString().split('T')[0];
  const cleanDocRecDate = docReceivingDate || cleanDispatchDate;
  const cleanPayStatus = (paymentStatus || 'UNPAID').toUpperCase();

  const normalizedChecklist = {
    truckWayBill: Boolean(docsChecklist?.truckWayBill),
    freightOrder: Boolean(docsChecklist?.freightOrder),
    galafyPaper: Boolean(docsChecklist?.galafyPaper),
    interchange: Boolean(docsChecklist?.interchange),
    librayCopy: Boolean(docsChecklist?.librayCopy),
    receipt: Boolean(docsChecklist?.receipt)
  };

  const newDispatch = {
    id: `tr-${Date.now()}`,
    jobId: matchedJob ? matchedJob.id : (jobId || ''),
    fileRef: matchedJob ? matchedJob.fileRefNumber : (fileRef || ''),
    containerNumber: (containerNumber || '').trim(),
    waybillNo: (waybillNo || '').trim(),
    truckPlate: (truckPlate || '').trim(),
    driverName: (driverName || ownerName || '').trim(),
    driverPhone: (driverPhone || ownerPhone || '').trim(),
    ownerName: (ownerName || '').trim(),
    ownerPhone: (ownerPhone || '').trim(),
    placeOfDelivery: (placeOfDelivery || '').trim(),
    docReceivingDate: cleanDocRecDate,
    accountNumber1: (accountNumber1 || '').trim(),
    accountNumber2: (accountNumber2 || '').trim(),
    docReceivedBy: (docReceivedBy || '').trim(),
    docReceiverPhone: (docReceiverPhone || '').trim(),
    docsChecklist: normalizedChecklist,
    quintals: qntNum,
    ratePerQuintal: rateNum,
    retentionEtb: retNum,
    route: (route || (placeOfDelivery ? `Djibouti -> ${placeOfDelivery}` : 'Djibouti -> Mojo')).trim(),
    dispatchDate: cleanDispatchDate,
    deliveryDate: deliveryDate || '',
    totalFreightEtb: freight,
    advancePaidEtb: 0,
    paidBy: (paidBy || '').trim(),
    paymentStatus: cleanPayStatus,
    paidDate: cleanPayStatus === 'PAID' ? (paidDate || new Date().toISOString().split('T')[0]) : '',
    status: (status || 'IN_TRANSIT').toUpperCase(),
    remarks: (remarks || '').trim(),
    attachment: attachment || null,
    createdAt: new Date().toISOString()
  };

  db.transportDispatches.push(newDispatch);

  let syncedExpense = null;
  if (syncToJobExpenses && matchedJob && freight > 0) {
    if (!matchedJob.expenses) matchedJob.expenses = [];
    syncedExpense = {
      id: `exp-tr-${newDispatch.id}`,
      date: cleanDocRecDate,
      category: 'Transport',
      description: `Inland Freight (${newDispatch.truckPlate || 'No Plate'}${newDispatch.ownerName ? ' / ' + newDispatch.ownerName : ''}) - ${qntNum} Qnt × ${rateNum} + ${retNum} Ret.`,
      currency: 'ETB',
      originalAmount: freight,
      exchangeRate: 1,
      amount: freight,
      paidTo: newDispatch.ownerName || newDispatch.driverName || 'Transport Owner',
      receiptNo: newDispatch.waybillNo || newDispatch.truckPlate || '',
      containerRef: newDispatch.containerNumber || '',
      attachment: attachment || null
    };
    matchedJob.expenses.push(syncedExpense);
  }

  writeDB(db);
  res.status(201).json({
    dispatch: { ...newDispatch, ...computePaymentCountdown(newDispatch) },
    syncedExpense
  });
}

function updateTransport(req, res) {
  const { id } = req.params;
  const db = readDB();
  const idx = (db.transportDispatches || []).findIndex(d => d.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Dispatch record not found' });

  const existing = db.transportDispatches[idx];
  const nextQuintals = req.body.quintals !== undefined ? Number(req.body.quintals) : Number(existing.quintals || 0);
  const nextRate = req.body.ratePerQuintal !== undefined ? Number(req.body.ratePerQuintal) : Number(existing.ratePerQuintal || 0);
  const nextRetention = req.body.retentionEtb !== undefined ? Number(req.body.retentionEtb) : Number(existing.retentionEtb || 0);
  const nextFreight = req.body.totalFreightEtb !== undefined
    ? Number(req.body.totalFreightEtb)
    : ((nextQuintals * nextRate) + nextRetention) || Number(existing.totalFreightEtb || 0);
  const nextPayStatus = req.body.paymentStatus ? req.body.paymentStatus.toUpperCase() : (existing.paymentStatus || 'UNPAID').toUpperCase();

  const updated = {
    ...existing,
    ...req.body,
    id: existing.id,
    quintals: nextQuintals,
    ratePerQuintal: nextRate,
    retentionEtb: nextRetention,
    totalFreightEtb: nextFreight,
    advancePaidEtb: 0,
    paymentStatus: nextPayStatus,
    paidDate: nextPayStatus === 'PAID' ? (req.body.paidDate || existing.paidDate || new Date().toISOString().split('T')[0]) : '',
    docsChecklist: req.body.docsChecklist ? {
      truckWayBill: Boolean(req.body.docsChecklist.truckWayBill),
      freightOrder: Boolean(req.body.docsChecklist.freightOrder),
      galafyPaper: Boolean(req.body.docsChecklist.galafyPaper),
      interchange: Boolean(req.body.docsChecklist.interchange),
      librayCopy: Boolean(req.body.docsChecklist.librayCopy),
      receipt: Boolean(req.body.docsChecklist.receipt)
    } : existing.docsChecklist,
    status: req.body.status ? req.body.status.toUpperCase() : existing.status
  };

  db.transportDispatches[idx] = updated;

  const cleanRef = (updated.fileRef || '').trim().toLowerCase();
  const matchedJob = (db.jobs || []).find(j =>
    (updated.jobId && j.id === updated.jobId) ||
    (cleanRef && j.fileRefNumber && (
      j.fileRefNumber.toLowerCase() === cleanRef ||
      j.fileRefNumber.replace('/', '-').toLowerCase() === cleanRef
    ))
  );
  if (matchedJob && Array.isArray(matchedJob.expenses)) {
    const syncExp = matchedJob.expenses.find(e =>
      e.id === `exp-tr-${updated.id}` ||
      (e.category === 'Transport' && updated.waybillNo && e.receiptNo === updated.waybillNo)
    );
    if (syncExp && nextFreight > 0) {
      syncExp.amount = nextFreight;
      syncExp.originalAmount = nextFreight;
      syncExp.paidTo = updated.ownerName || updated.driverName || syncExp.paidTo;
      syncExp.description = `Inland Freight (${updated.truckPlate || 'No Plate'}${updated.ownerName ? ' / ' + updated.ownerName : ''}) - ${nextQuintals} Qnt × ${nextRate} + ${nextRetention} Ret.`;
      if (updated.attachment) syncExp.attachment = updated.attachment;
    }
  }

  writeDB(db);
  res.json({ ...updated, ...computePaymentCountdown(updated) });
}

function deleteTransport(req, res) {
  const { id } = req.params;
  const db = readDB();
  const beforeLen = (db.transportDispatches || []).length;
  db.transportDispatches = (db.transportDispatches || []).filter(d => d.id !== id);
  if (db.transportDispatches.length === beforeLen) {
    return res.status(404).json({ error: 'Dispatch record not found' });
  }
  writeDB(db);
  res.json({ success: true });
}

module.exports = {
  listTransports,
  createTransport,
  updateTransport,
  deleteTransport
};
