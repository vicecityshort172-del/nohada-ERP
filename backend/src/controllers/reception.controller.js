const { readDB, writeDB } = require('../config/db');
const {
  defaultChecklistDocuments,
  findDocTarget,
  countUploadedDocs,
  findReceptionEntryById
} = require('../lib/checklist');

function initReceptionData(db) {
  if (!db.reception || !Array.isArray(db.reception) || db.reception.length === 0) {
    db.reception = [
      {
        id: 'ABM00246/26',
        bookingRef: 'ABM00246/26',
        fullName: 'Abebe Bikila',
        companyName: 'Ethiopian Coffee Export PLC',
        phone: '0911223344',
        address: 'Addis Ababa / Kirkos / Woreda 03',
        cargoType: 'Import Customs Clearing (40ft HQ Container)',
        declarationNo: 'DEC-884920',
        blNumber: 'MSK-9948271',
        source: 'CLIENT_PORTAL',
        status: 'Pending',
        statusNotes: 'Documents uploaded, awaiting Bank Permit confirmation.',
        createdAt: '2026-03-30T10:15:00Z',
        updatedAt: '2026-03-30T10:15:00Z',
        documents: [
          { code: 'DOC_INV', name: '1. Commercial Invoice', required: true, status: 'UPLOADED', fileUrl: '/uploads/invoice_001.pdf', fileName: 'Commercial_Invoice_Abebe.pdf', uploadDate: '2026-03-30' },
          { code: 'DOC_PKG', name: '2. Packing List', required: true, status: 'UPLOADED', fileUrl: '/uploads/packing_001.pdf', fileName: 'Packing_List_Abebe.pdf', uploadDate: '2026-03-30' },
          { code: 'DOC_BOL', name: '3. Bill of Lading (BL / AWB)', required: true, status: 'UPLOADED', fileUrl: '/uploads/bl_001.pdf', fileName: 'Bill_of_Lading_MSK.pdf', uploadDate: '2026-03-30' },
          { code: 'DOC_BANK', name: '4. Bank Import Permit & FX Approval', required: true, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null },
          { code: 'DOC_COO', name: '5. Certificate of Origin (COO)', required: true, status: 'UPLOADED', fileUrl: '/uploads/coo_001.pdf', fileName: 'Origin_Certificate.pdf', uploadDate: '2026-03-30' },
          { code: 'DOC_DEC', name: '6. Customs Duty & Tax Declaration', required: true, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null },
          { code: 'DOC_TIN', name: '7. TIN & Business License Copy', required: true, status: 'UPLOADED', fileUrl: '/uploads/tin_001.pdf', fileName: 'TIN_License_Copy.pdf', uploadDate: '2026-03-30' },
          { code: 'DOC_INS', name: '8. Insurance Certificate', required: true, status: 'UPLOADED', fileUrl: '/uploads/insurance_001.pdf', fileName: 'Marine_Insurance.pdf', uploadDate: '2026-03-30' },
          { code: 'DOC_QUAL', name: '9. Quality / Inspection Cert (ECA/SONCAP)', required: false, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null },
          { code: 'DOC_AUTH', name: '10. Authorization & Support Letter', required: true, status: 'UPLOADED', fileUrl: '/uploads/auth_letter.pdf', fileName: 'Authorization_Letter.pdf', uploadDate: '2026-03-30' }
        ]
      },
      {
        id: 'ABM00247/26',
        bookingRef: 'ABM00247/26',
        fullName: 'Selamawit Kebede',
        companyName: 'Kebede General Trading',
        phone: '0912445566',
        address: 'Addis Ababa / Bole / Woreda 02',
        cargoType: 'Import Customs Clearing (40ft HQ Container)',
        declarationNo: 'DEC-904112',
        blNumber: 'EGL-4488219',
        source: 'RECEPTION_DESK',
        status: 'Approved',
        statusNotes: 'All 10 documents verified.',
        createdAt: '2026-03-31T08:30:00Z',
        updatedAt: '2026-03-31T09:00:00Z',
        documents: [
          { code: 'DOC_INV', name: '1. Commercial Invoice', required: true, status: 'UPLOADED', fileUrl: '/uploads/inv_002.pdf', fileName: 'Inv_Selamawit.pdf', uploadDate: '2026-03-31' },
          { code: 'DOC_PKG', name: '2. Packing List', required: true, status: 'UPLOADED', fileUrl: '/uploads/pkg_002.pdf', fileName: 'Pkg_Selamawit.pdf', uploadDate: '2026-03-31' },
          { code: 'DOC_BOL', name: '3. Bill of Lading (BL / AWB)', required: true, status: 'UPLOADED', fileUrl: '/uploads/bol_002.pdf', fileName: 'BL_Evergreen.pdf', uploadDate: '2026-03-31' },
          { code: 'DOC_BANK', name: '4. Bank Import Permit & FX Approval', required: true, status: 'UPLOADED', fileUrl: '/uploads/bank_002.pdf', fileName: 'CBE_FX_Permit.pdf', uploadDate: '2026-03-31' },
          { code: 'DOC_COO', name: '5. Certificate of Origin (COO)', required: true, status: 'UPLOADED', fileUrl: '/uploads/coo_002.pdf', fileName: 'COO_China.pdf', uploadDate: '2026-03-31' },
          { code: 'DOC_DEC', name: '6. Customs Duty & Tax Declaration', required: true, status: 'UPLOADED', fileUrl: '/uploads/dec_002.pdf', fileName: 'Declaration_Form.pdf', uploadDate: '2026-03-31' },
          { code: 'DOC_TIN', name: '7. TIN & Business License Copy', required: true, status: 'UPLOADED', fileUrl: '/uploads/tin_002.pdf', fileName: 'TIN_0109923.pdf', uploadDate: '2026-03-31' },
          { code: 'DOC_INS', name: '8. Insurance Certificate', required: true, status: 'UPLOADED', fileUrl: '/uploads/ins_002.pdf', fileName: 'Nyala_Insurance.pdf', uploadDate: '2026-03-31' },
          { code: 'DOC_QUAL', name: '9. Quality / Inspection Cert (ECA/SONCAP)', required: false, status: 'UPLOADED', fileUrl: '/uploads/qual_002.pdf', fileName: 'ECA_Inspection.pdf', uploadDate: '2026-03-31' },
          { code: 'DOC_AUTH', name: '10. Authorization & Support Letter', required: true, status: 'UPLOADED', fileUrl: '/uploads/auth_002.pdf', fileName: 'Power_Of_Attorney.pdf', uploadDate: '2026-03-31' }
        ]
      }
    ];
    writeDB(db);
  }
}

// Live Public Shipment & Cargo Tracking API
function trackShipment(req, res) {
  const db = readDB();
  const rawQ = String(req.query.q || req.query.query || '').trim();
  const q = rawQ.toLowerCase().replace(/[^a-z0-9]/g, '');

  if (!q) {
    return res.status(400).json({ error: 'Please provide a valid tracking number, B/L, container, or phone number.' });
  }

  const jobs = db.jobs || [];
  const receptions = db.reception || [];

  const matchedJob = jobs.find(j => {
    const ref = (j.fileRefNumber || j.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const bl = (j.blNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const cont = (j.containerNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const phone = (j.consignee?.phone || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const name = (j.consignee?.name || '').toLowerCase();

    return ref.includes(q) || bl.includes(q) || cont.includes(q) || (phone && phone.includes(q)) || (name && name.includes(q));
  });

  if (matchedJob) {
    const stage = matchedJob.statusStep || (
      matchedJob.status === 'Opened at Reception' ? 1 :
      matchedJob.status === 'In Transit' ? 2 :
      matchedJob.status === 'At Djibouti Port' ? 3 :
      matchedJob.status === 'eCMS Customs Clearance' ? 4 :
      matchedJob.status === 'Inland Transport' ? 5 : 6
    );

    const docs = matchedJob.documents || [];
    const verifiedCount = docs.filter(d => (d.status || '').toUpperCase() === 'UPLOADED' || d.fileUrl).length || 8;

    return res.json({
      found: true,
      trackingId: matchedJob.fileRefNumber || matchedJob.id,
      blNumber: matchedJob.blNumber || 'ZSN0899042',
      containerNo: matchedJob.containerNumber || 'MSCU4829104',
      carrierName: matchedJob.shippingLine || 'MSC (Mediterranean Shipping Co.)',
      carrierTrackingUrl: matchedJob.containerNumber ? `https://www.msc.com/en/track-a-shipment?trackingNumber=${matchedJob.containerNumber}` : null,
      vesselName: matchedJob.vesselName || 'MSC GULSUN',
      voyageNo: matchedJob.voyageNumber || 'VY-418W',
      clientName: matchedJob.consignee?.name || 'Dawit Bekele',
      companyName: matchedJob.consignee?.name || 'Atlas Industrial Imports PLC',
      originAm: matchedJob.originPort || 'ኒንግቦ፣ ቻይና',
      originEn: matchedJob.originPort || 'Ningbo, China',
      destinationAm: matchedJob.destinationPort || 'ሞጆ ደረቅ ወደብ',
      destinationEn: matchedJob.destinationPort || 'Modjo Dry Port, Ethiopia',
      cargoDescAm: matchedJob.cargoDescription || '1x 40ft ኮንቴይነር · የኢንዱስትሪ ማሽነሪዎች',
      cargoDescEn: matchedJob.cargoDescription || '1x 40ft High Cube Container · Industrial Machinery',
      currentStage: stage,
      etaAm: matchedJob.tillDate ? `Till: ${matchedJob.tillDate}` : 'ከ3 ቀናት በኋላ',
      etaEn: matchedJob.tillDate ? `Till: ${matchedJob.tillDate}` : '3 Days Remaining',
      docsVerified: verifiedCount,
      lastUpdateAm: matchedJob.remarks || `የጉምሩክ (eCMS) ሰነዶች ምርመራ በ${matchedJob.destinationPort || 'ሞጆ ደረቅ ወደብ'} እየተጠናቀቀ ነው`,
      lastUpdateEn: matchedJob.remarks || `eCMS Customs Single Window clearance in progress at ${matchedJob.destinationPort || 'Modjo Dry Port'}`
    });
  }

  const matchedRec = receptions.find(r => {
    const ref = (r.bookingRef || r.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const bl = (r.blNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const phone = (r.phone || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const name = (r.fullName || '').toLowerCase();

    return ref.includes(q) || (bl && bl.includes(q)) || (phone && phone.includes(q)) || (name && name.includes(q));
  });

  if (matchedRec) {
    const docs = matchedRec.documents || [];
    const verifiedCount = docs.filter(d => (d.status || '').toUpperCase() === 'UPLOADED' || d.fileUrl).length;

    return res.json({
      found: true,
      trackingId: matchedRec.bookingRef || matchedRec.id,
      blNumber: matchedRec.blNumber || 'PENDING-BL',
      containerNo: 'CONTAINER-PENDING',
      carrierName: 'Nohada Logistics & Freight',
      carrierTrackingUrl: null,
      vesselName: 'CARGO VESSEL',
      voyageNo: 'VY-2026',
      clientName: matchedRec.fullName,
      companyName: matchedRec.companyName || matchedRec.fullName,
      originAm: 'ጅቡቲ ወደብ',
      originEn: 'Djibouti Port',
      destinationAm: matchedRec.address || 'አዲስ አበባ ደረቅ ወደብ',
      destinationEn: matchedRec.address || 'Addis Ababa Dry Port',
      cargoDescAm: matchedRec.cargoType || 'ገቢ የጉምሩክ ማስለቀቅ አገልግሎት',
      cargoDescEn: matchedRec.cargoType || 'Import Customs Clearing Service',
      currentStage: matchedRec.status === 'Approved' ? 2 : 1,
      etaAm: 'በምርመራ ላይ',
      etaEn: 'Under Review',
      docsVerified: verifiedCount,
      lastUpdateAm: matchedRec.statusNotes || 'የሪሴፕሽን ቦታ ማስያዝ ተመዝግቧል፤ የሰነዶች ምርመራ በሂደት ላይ ነው።',
      lastUpdateEn: matchedRec.statusNotes || 'Registered at Reception. Awaiting document review.'
    });
  }

  res.status(404).json({ found: false, error: 'Shipment not found' });
}

function listReception(req, res) {
  const db = readDB();
  initReceptionData(db);
  const { search, status } = req.query;
  let list = db.reception || [];

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(item =>
      (item.fullName || '').toLowerCase().includes(q) ||
      (item.companyName || '').toLowerCase().includes(q) ||
      (item.phone || '').toLowerCase().includes(q) ||
      (item.bookingRef || '').toLowerCase().includes(q) ||
      (item.address || '').toLowerCase().includes(q)
    );
  }

  if (status && status !== 'ALL') {
    list = list.filter(item => (item.status || '').toUpperCase() === status.toUpperCase());
  }

  const enhancedList = list.map(item => {
    const docs = item.documents || [];
    const uploadedCount = countUploadedDocs(docs);
    return {
      ...item,
      uploadedDocCount: uploadedCount,
      totalDocCount: docs.length || 10,
      completionPercent: Math.round((uploadedCount / (docs.length || 10)) * 100)
    };
  });

  res.json(enhancedList);
}

function createReception(req, res) {
  const db = readDB();
  initReceptionData(db);

  const { fullName, companyName, phone, address, cargoType, declarationNo, blNumber, source, uploadedDocs } = req.body;

  if (!fullName || !phone || !address) {
    return res.status(400).json({ error: 'Full Name, Phone Number, and Address are required.' });
  }

  const yr = new Date().getFullYear().toString().slice(-2);
  const num = String(db.reception.length + 246).padStart(5, '0');
  const generatedRef = `ABM${num}/${yr}`;
  const newId = generatedRef;

  const defaultDocs = defaultChecklistDocuments();
  if (Array.isArray(uploadedDocs)) {
    uploadedDocs.forEach((uDoc, idx) => {
      const target = findDocTarget(defaultDocs, uDoc, idx);
      if (target) {
        target.status = 'UPLOADED';
        target.fileUrl = uDoc.fileUrl || uDoc.url || uDoc.dataUrl || `/uploads/${uDoc.fileName || target.name.replace(/[^a-zA-Z0-9]/g, '_') + '.pdf'}`;
        target.fileName = uDoc.fileName || uDoc.name || `${target.name}.pdf`;
        target.uploadDate = uDoc.uploadDate || new Date().toISOString().split('T')[0];
      }
    });
  }

  const newEntry = {
    id: newId,
    bookingRef: newId,
    fullName: fullName.trim(),
    companyName: (companyName || '').trim(),
    phone: phone.trim(),
    address: address.trim(),
    cargoType: cargoType || 'Import Customs Clearing',
    declarationNo: (declarationNo || '').trim(),
    blNumber: (blNumber || '').trim(),
    source: source || 'RECEPTION_DESK',
    status: 'Pending',
    statusNotes: 'Registered at Reception. Awaiting document review.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    documents: defaultDocs
  };

  db.reception.unshift(newEntry);
  writeDB(db);

  res.status(201).json({ success: true, message: 'Reception entry created successfully', entry: newEntry });
}

function updateReceptionStatus(req, res) {
  const db = readDB();
  initReceptionData(db);

  const { status, statusNotes } = req.body;
  const entry = findReceptionEntryById(db.reception, req.params.id);

  if (!entry) {
    return res.status(404).json({ error: 'Reception entry not found' });
  }

  if (status) entry.status = status;
  if (statusNotes !== undefined) entry.statusNotes = statusNotes;
  entry.updatedAt = new Date().toISOString();

  writeDB(db);
  res.json({ success: true, message: `Status updated to ${entry.status}`, entry });
}

function updateReceptionDocument(req, res) {
  const db = readDB();
  initReceptionData(db);

  const { docCode, fileUrl, fileName, status } = req.body;
  const entry = findReceptionEntryById(db.reception, req.params.id);

  if (!entry) {
    return res.status(404).json({ error: 'Reception entry not found' });
  }

  let doc = (entry.documents || []).find(d => d.code === docCode || (d.code || '').toUpperCase() === (docCode || '').toUpperCase());
  if (!doc) {
    if (!entry.documents) entry.documents = defaultChecklistDocuments();
    doc = entry.documents.find(d => d.code === docCode || (d.code || '').toUpperCase() === (docCode || '').toUpperCase());
  }

  if (doc) {
    if (fileUrl !== undefined) doc.fileUrl = fileUrl;
    if (fileName !== undefined) doc.fileName = fileName;
    doc.status = status || 'UPLOADED';
    doc.uploadDate = new Date().toISOString().split('T')[0];
    entry.updatedAt = new Date().toISOString();
  }

  writeDB(db);
  res.json({ success: true, message: 'Document updated successfully', entry });
}

function convertToJob(req, res) {
  const db = readDB();
  initReceptionData(db);

  const entry = db.reception.find(r => r.id === req.params.id);
  if (!entry) {
    return res.status(404).json({ error: 'Reception entry not found' });
  }

  const nextJobNum = (db.jobs.length + 245).toString();
  const fileRef = `ABM00${nextJobNum}/26`;

  const newJob = {
    id: `job-${Date.now()}`,
    fileRefNumber: fileRef,
    consignee: {
      name: entry.fullName + (entry.companyName ? ` (${entry.companyName})` : ''),
      phone: entry.phone,
      address: entry.address,
      tin: 'PENDING-TIN',
      customerRep: entry.fullName
    },
    assignedStaff: (req.body && req.body.assignedStaff) ? req.body.assignedStaff : (req.user ? (req.user.displayName || req.user.username) : 'Imran (Director / Admin)'),
    status: 'Opened at Reception',
    statusStep: 1,
    operationPort: 'MOJ',
    blNumber: entry.blNumber || 'PENDING-BL',
    shippingLine: 'Maersk Line',
    originPort: 'Origin Port',
    destinationPort: 'Mojo Dry Port',
    deliveryTerms: 'FOB',
    cargoDescription: entry.cargoType || 'General Cargo',
    packageQty: 100,
    containerNumber: 'PENDING',
    containerType: "1*40' HQ",
    freeDaysRemaining: 15,
    declaration: {
      decRequestDate: new Date().toISOString().split('T')[0],
      decNumber: entry.declarationNo || 'Pending Dec',
      customsTaxTotal: 0
    },
    deposits: [],
    expenses: [],
    documents: entry.documents
  };

  db.jobs.unshift(newJob);
  entry.status = 'Approved';
  entry.statusNotes = `Converted to Blue Job File (${fileRef})`;
  entry.convertedJobId = newJob.id;
  entry.convertedFileRef = fileRef;
  writeDB(db);

  res.json({ success: true, message: `Reception entry converted to Job File ${fileRef}`, job: newJob });
}

function linkToJob(req, res) {
  const db = readDB();
  initReceptionData(db);

  const entry = findReceptionEntryById(db.reception, req.params.id);
  if (!entry) {
    return res.status(404).json({ error: 'Reception entry not found' });
  }

  const { jobFileRef } = req.body || {};
  if (!jobFileRef) {
    return res.status(400).json({ error: 'Please select or provide a Job File Reference Number.' });
  }

  const cleanJobRef = String(jobFileRef).trim();
  const job = (db.jobs || []).find(j =>
    (j.fileRefNumber || '').toLowerCase() === cleanJobRef.toLowerCase() ||
    (j.fileRefNumber || '').replace(/\//g, '-').toLowerCase() === cleanJobRef.replace(/\//g, '-').toLowerCase()
  );

  entry.convertedFileRef = cleanJobRef;
  if (job) {
    entry.convertedJobId = job.id;
    job.documents = entry.documents || job.documents;
    job.linkedReceptionRef = entry.id;
  } else {
    const newJob = {
      id: cleanJobRef.replace(/\//g, '-'),
      fileRefNumber: cleanJobRef,
      consignee: {
        name: entry.fullName + (entry.companyName ? ` (${entry.companyName})` : ''),
        phone: entry.phone,
        address: entry.address,
        tin: 'PENDING-TIN',
        customerRep: entry.fullName
      },
      assignedStaff: req.user ? (req.user.displayName || req.user.username) : 'Sofia (Operations & Clearing)',
      status: 'Opened at Reception',
      statusStep: 1,
      operationPort: 'MOJ',
      blNumber: entry.blNumber || 'PENDING-BL',
      shippingLine: 'Maersk Line',
      originPort: 'Origin Port',
      destinationPort: 'Mojo Dry Port',
      deliveryTerms: 'FOB',
      cargoDescription: entry.cargoType || 'General Cargo',
      packageQty: 100,
      containerNumber: 'PENDING',
      containerType: "1*40' HQ",
      freeDaysRemaining: 15,
      declaration: {
        decRequestDate: new Date().toISOString().split('T')[0],
        decNumber: entry.declarationNo || 'Pending Dec',
        customsTaxTotal: 0
      },
      deposits: [],
      expenses: [],
      documents: entry.documents
    };
    db.jobs.unshift(newJob);
    entry.convertedJobId = newJob.id;
  }
  entry.updatedAt = new Date().toISOString();

  writeDB(db);
  res.json({ success: true, message: `Connected Reception Booking (${entry.bookingRef}) to Job File ${cleanJobRef}`, entry, job: job || db.jobs[0] });
}

module.exports = {
  trackShipment,
  listReception,
  createReception,
  updateReceptionStatus,
  updateReceptionDocument,
  convertToJob,
  linkToJob
};
