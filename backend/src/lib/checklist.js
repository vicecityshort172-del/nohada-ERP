function defaultChecklistDocuments() {
  return [
    { code: 'DOC_INV', name: '1. Commercial Invoice', required: true, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null },
    { code: 'DOC_PKG', name: '2. Packing List', required: true, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null },
    { code: 'DOC_BOL', name: '3. Bill of Lading (BL / AWB)', required: true, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null },
    { code: 'DOC_BANK', name: '4. Bank Import Permit & FX Approval', required: true, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null },
    { code: 'DOC_COO', name: '5. Certificate of Origin (COO)', required: true, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null },
    { code: 'DOC_DEC', name: '6. Customs Duty & Tax Declaration', required: true, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null },
    { code: 'DOC_TIN', name: '7. TIN & Business License Copy', required: true, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null },
    { code: 'DOC_INS', name: '8. Insurance Certificate', required: true, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null },
    { code: 'DOC_QUAL', name: '9. Quality / Inspection Cert (ECA/SONCAP)', required: false, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null },
    { code: 'DOC_AUTH', name: '10. Authorization & Support Letter', required: true, status: 'PENDING', fileUrl: '', fileName: '', uploadDate: null }
  ];
}

function findDocTarget(defaultDocs, uDoc, index) {
  if (!uDoc) return null;
  const code = String(uDoc.code || uDoc.id || '').toUpperCase().trim();
  const name = String(uDoc.fileName || uDoc.name || uDoc.title || '').toLowerCase().trim();

  const matched = defaultDocs.find(d => d.code === code || (d.code || '').toUpperCase() === code);
  if (matched) return matched;

  if (code) {
    const num = code.replace(/[^0-9]/g, '');
    if (num) {
      const numIdx = parseInt(num, 10) - 1;
      if (numIdx >= 0 && numIdx < defaultDocs.length) return defaultDocs[numIdx];
    }
  }

  if (name.includes('invoice') || name.includes('inv')) return defaultDocs[0];
  if (name.includes('packing') || name.includes('pkg')) return defaultDocs[1];
  if (name.includes('lading') || name.includes('bol') || name.includes('awb')) return defaultDocs[2];
  if (name.includes('bank') || name.includes('permit') || name.includes('fx')) return defaultDocs[3];
  if (name.includes('origin') || name.includes('coo')) return defaultDocs[4];
  if (name.includes('tax') || name.includes('dec') || name.includes('duty')) return defaultDocs[5];
  if (name.includes('tin') || name.includes('license')) return defaultDocs[6];
  if (name.includes('insurance') || name.includes('ins')) return defaultDocs[7];
  if (name.includes('quality') || name.includes('soncap') || name.includes('eca')) return defaultDocs[8];
  if (name.includes('auth') || name.includes('letter') || name.includes('support')) return defaultDocs[9];

  if (typeof index === 'number' && index >= 0 && index < defaultDocs.length) {
    return defaultDocs[index];
  }

  return null;
}

function countUploadedDocs(docs) {
  if (!Array.isArray(docs)) return 0;
  return docs.filter(d =>
    (d.status || '').toUpperCase() === 'UPLOADED' ||
    (d.fileUrl && String(d.fileUrl).trim().length > 0) ||
    (d.fileName && String(d.fileName).trim().length > 0)
  ).length;
}

function findReceptionEntryById(dbList, idParam) {
  if (!idParam) return null;
  const cleanId = String(idParam).replace(/-/g, '/').toLowerCase();
  const rawId = String(idParam).toLowerCase();

  return (dbList || []).find(r =>
    (r.id || '').toLowerCase() === cleanId ||
    (r.id || '').toLowerCase() === rawId ||
    (r.id || '').replace(/\//g, '-').toLowerCase() === rawId ||
    (r.bookingRef || '').toLowerCase() === cleanId ||
    (r.bookingRef || '').toLowerCase() === rawId ||
    (r.bookingRef || '').replace(/\//g, '-').toLowerCase() === rawId
  );
}

module.exports = {
  defaultChecklistDocuments,
  findDocTarget,
  countUploadedDocs,
  findReceptionEntryById
};
