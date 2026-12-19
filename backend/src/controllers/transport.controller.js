const { readDB, writeDB } = require('../config/db');

function listTransports(req, res) {
  const { status, search } = req.query;
  const db = readDB();
  let dispatches = db.transportDispatches || [];

  if (status && status !== 'ALL') {
    dispatches = dispatches.filter(d => (d.status || '').toUpperCase() === status.toUpperCase());
  }
  if (search) {
    const q = search.toLowerCase();
    dispatches = dispatches.filter(d =>
      (d.fileRef && d.fileRef.toLowerCase().includes(q)) ||
      (d.containerNumber && d.containerNumber.toLowerCase().includes(q)) ||
      (d.waybillNo && d.waybillNo.toLowerCase().includes(q)) ||
      (d.truckPlate && d.truckPlate.toLowerCase().includes(q)) ||
      (d.driverName && d.driverName.toLowerCase().includes(q)) ||
      (d.route && d.route.toLowerCase().includes(q)) ||
      (d.paidBy && d.paidBy.toLowerCase().includes(q))
    );
  }

  const allDispatches = db.transportDispatches || [];
  let totalFreightEtb = 0;
  let totalAdvanceEtb = 0;
  let inTransitCount = 0;
  let deliveredCount = 0;

  allDispatches.forEach(d => {
    totalFreightEtb += Number(d.totalFreightEtb || 0);
    totalAdvanceEtb += Number(d.advancePaidEtb || 0);
    const st = (d.status || '').toUpperCase();
    if (st === 'IN_TRANSIT' || st === 'DISPATCHED') inTransitCount++;
    else if (st === 'DELIVERED') deliveredCount++;
  });

  dispatches = [...dispatches].sort((a, b) => new Date(b.dispatchDate || b.createdAt || 0) - new Date(a.dispatchDate || a.createdAt || 0));

  res.json({
    summary: {
      totalDispatches: allDispatches.length,
      inTransitCount,
      deliveredCount,
      totalFreightEtb,
      totalAdvanceEtb,
      balanceDueEtb: totalFreightEtb - totalAdvanceEtb
    },
    dispatches
  });
}

function createTransport(req, res) {
  const {
    jobId, fileRef, containerNumber, waybillNo, truckPlate, driverName, driverPhone,
    route, dispatchDate, deliveryDate, totalFreightEtb, advancePaidEtb, paidBy,
    status, remarks, attachment, syncToJobExpenses
  } = req.body;

  if (!truckPlate && !waybillNo) {
    return res.status(400).json({ error: 'Truck Plate or Waybill / Transport Doct # is required' });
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

  const freight = Number(totalFreightEtb || 0);
  const advance = Number(advancePaidEtb || 0);
  const cleanDispatchDate = dispatchDate || new Date().toISOString().split('T')[0];

  const newDispatch = {
    id: `tr-${Date.now()}`,
    jobId: matchedJob ? matchedJob.id : (jobId || ''),
    fileRef: matchedJob ? matchedJob.fileRefNumber : (fileRef || ''),
    containerNumber: (containerNumber || '').trim(),
    waybillNo: (waybillNo || '').trim(),
    truckPlate: (truckPlate || '').trim(),
    driverName: (driverName || '').trim(),
    driverPhone: (driverPhone || '').trim(),
    route: (route || 'Djibouti -> Mojo').trim(),
    dispatchDate: cleanDispatchDate,
    deliveryDate: deliveryDate || '',
    totalFreightEtb: freight,
    advancePaidEtb: advance,
    paidBy: (paidBy || '').trim(),
    status: (status || 'IN_TRANSIT').toUpperCase(),
    remarks: (remarks || '').trim(),
    attachment: attachment || null,
    createdAt: new Date().toISOString()
  };

  db.transportDispatches.push(newDispatch);

  let syncedExpense = null;
  if (syncToJobExpenses && matchedJob && (advance > 0 || freight > 0)) {
    if (!matchedJob.expenses) matchedJob.expenses = [];
    const syncAmount = advance > 0 ? advance : freight;
    syncedExpense = {
      id: `exp-tr-${newDispatch.id}`,
      date: cleanDispatchDate,
      category: 'Transport',
      description: `Inland Freight (${newDispatch.waybillNo || 'No WB'} / ${newDispatch.truckPlate || 'No Plate'}) - ${newDispatch.route}`,
      currency: 'ETB',
      originalAmount: syncAmount,
      exchangeRate: 1,
      amount: syncAmount,
      paidTo: newDispatch.paidBy || newDispatch.driverName || 'Transport Driver',
      receiptNo: newDispatch.waybillNo || '',
      containerRef: newDispatch.containerNumber || '',
      attachment: attachment || null
    };
    matchedJob.expenses.push(syncedExpense);
  }

  writeDB(db);
  res.status(201).json({ dispatch: newDispatch, syncedExpense });
}

function updateTransport(req, res) {
  const { id } = req.params;
  const db = readDB();
  const idx = (db.transportDispatches || []).findIndex(d => d.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Dispatch record not found' });

  const existing = db.transportDispatches[idx];
  const updated = {
    ...existing,
    ...req.body,
    id: existing.id,
    totalFreightEtb: req.body.totalFreightEtb !== undefined ? Number(req.body.totalFreightEtb) : existing.totalFreightEtb,
    advancePaidEtb: req.body.advancePaidEtb !== undefined ? Number(req.body.advancePaidEtb) : existing.advancePaidEtb,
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
    const paidAmt = Number(updated.advancePaidEtb || 0) > 0 ? Number(updated.advancePaidEtb) : Number(updated.totalFreightEtb || 0);
    if (syncExp && paidAmt > 0) {
      syncExp.amount = paidAmt;
      syncExp.originalAmount = paidAmt;
      syncExp.paidTo = updated.paidBy || updated.driverName || syncExp.paidTo;
      syncExp.description = `Inland Freight (${updated.waybillNo || 'No WB'} / ${updated.truckPlate || 'No Plate'}) - ${updated.route}`;
      if (updated.attachment) syncExp.attachment = updated.attachment;
    }
  }

  writeDB(db);
  res.json(updated);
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
