const { ETHIOPIA_CUSTOMS_TARIFF_DATABASE } = require('../lib/constants');

function estimateTax(req, res) {
  const { exchangeRate = 125.50, items = [] } = req.body;

  let grandTotalFobUsd = 0;
  let grandTotalFreightEtb = 0;
  let grandTotalInsuranceEtb = 0;
  let grandTotalOtherEtb = 0;
  let grandTotalDpvEtb = 0;
  let grandTotalDutyEtb = 0;
  let grandTotalExciseEtb = 0;
  let grandTotalSurtaxEtb = 0;
  let grandTotalSocialEtb = 0;
  let grandTotalVatEtb = 0;
  let grandTotalWhtEtb = 0;
  let grandTotalTaxEtb = 0;

  const calculatedItems = items.map((item, index) => {
    const qty = Number(item.qty) || 1;
    const unitPriceUsd = Number(item.unitPriceUsd) || 0;
    const fobUsd = qty * unitPriceUsd;

    const freightEtb = Number(item.freightEtb) || 0;
    const insuranceEtb = Number(item.insuranceEtb) || 0;
    const otherEtb = Number(item.otherEtb) || 0;

    const dpvEtb = (fobUsd * exchangeRate) + freightEtb + insuranceEtb + otherEtb;

    const dutyRate = item.dutyRate !== undefined ? Number(item.dutyRate) : 0.35;
    const exciseRate = item.exciseRate !== undefined ? Number(item.exciseRate) : 0.057;
    const surtaxRate = item.surtaxRate !== undefined ? Number(item.surtaxRate) : 0.10;
    const socialRate = item.socialRate !== undefined ? Number(item.socialRate) : 0.03;
    const vatRate = item.vatRate !== undefined ? Number(item.vatRate) : 0.15;
    const whtRate = item.whtRate !== undefined ? Number(item.whtRate) : 0.03;

    const dutyEtb = dpvEtb * dutyRate;
    const exciseEtb = (dpvEtb + dutyEtb) * exciseRate;
    const surtaxEtb = (dpvEtb + dutyEtb + exciseEtb) * surtaxRate;
    const socialEtb = dpvEtb * socialRate;
    const vatEtb = (dpvEtb + dutyEtb + exciseEtb + surtaxEtb + socialEtb) * vatRate;
    const whtEtb = dpvEtb * whtRate;
    const totalTaxEtb = dutyEtb + exciseEtb + surtaxEtb + socialEtb + vatEtb + whtEtb;

    grandTotalFobUsd += fobUsd;
    grandTotalFreightEtb += freightEtb;
    grandTotalInsuranceEtb += insuranceEtb;
    grandTotalOtherEtb += otherEtb;
    grandTotalDpvEtb += dpvEtb;
    grandTotalDutyEtb += dutyEtb;
    grandTotalExciseEtb += exciseEtb;
    grandTotalSurtaxEtb += surtaxEtb;
    grandTotalSocialEtb += socialEtb;
    grandTotalVatEtb += vatEtb;
    grandTotalWhtEtb += whtEtb;
    grandTotalTaxEtb += totalTaxEtb;

    return {
      id: item.id || index + 1,
      hsCode: item.hsCode || '',
      description: item.description,
      qty,
      unitPriceUsd,
      fobUsd: Number(fobUsd.toFixed(2)),
      freightEtb: Number(freightEtb.toFixed(2)),
      insuranceEtb: Number(insuranceEtb.toFixed(2)),
      otherEtb: Number(otherEtb.toFixed(2)),
      dpvEtb: Number(dpvEtb.toFixed(2)),
      dutyRate,
      exciseRate,
      surtaxRate,
      socialRate,
      dutyEtb: Number(dutyEtb.toFixed(2)),
      exciseEtb: Number(exciseEtb.toFixed(2)),
      surtaxEtb: Number(surtaxEtb.toFixed(2)),
      socialEtb: Number(socialEtb.toFixed(2)),
      vatEtb: Number(vatEtb.toFixed(2)),
      whtEtb: Number(whtEtb.toFixed(2)),
      totalTaxEtb: Number(totalTaxEtb.toFixed(2))
    };
  });

  res.json({
    exchangeRate,
    items: calculatedItems,
    totals: {
      totalFobUsd: Number(grandTotalFobUsd.toFixed(2)),
      totalFreightEtb: Number(grandTotalFreightEtb.toFixed(2)),
      totalInsuranceEtb: Number(grandTotalInsuranceEtb.toFixed(2)),
      totalOtherEtb: Number(grandTotalOtherEtb.toFixed(2)),
      totalDpvEtb: Number(grandTotalDpvEtb.toFixed(2)),
      totalDutyEtb: Number(grandTotalDutyEtb.toFixed(2)),
      totalExciseEtb: Number(grandTotalExciseEtb.toFixed(2)),
      totalSurtaxEtb: Number(grandTotalSurtaxEtb.toFixed(2)),
      totalSocialEtb: Number(grandTotalSocialEtb.toFixed(2)),
      totalVatEtb: Number(grandTotalVatEtb.toFixed(2)),
      totalWhtEtb: Number(grandTotalWhtEtb.toFixed(2)),
      grandTotalTaxEtb: Number(grandTotalTaxEtb.toFixed(2))
    }
  });
}

function searchHsCode(req, res) {
  const query = String(req.query.q || req.query.code || '').trim().toLowerCase();
  if (!query) {
    return res.json({ success: true, items: ETHIOPIA_CUSTOMS_TARIFF_DATABASE });
  }

  const cleanQ = query.replace(/[^a-z0-9]/g, '');
  const matches = ETHIOPIA_CUSTOMS_TARIFF_DATABASE.filter(t => {
    const hs = (t.hsCode || '').replace(/[^a-z0-9]/g, '');
    const descEn = (t.descriptionEn || '').toLowerCase();
    const descAm = (t.descriptionAm || '').toLowerCase();
    return hs.includes(cleanQ) || descEn.includes(query) || descAm.includes(query);
  });

  if (matches.length > 0) {
    return res.json({ success: true, count: matches.length, items: matches });
  }

  res.json({
    success: true,
    count: 1,
    items: [{
      hsCode: query.toUpperCase(),
      descriptionAm: 'አጠቃላይ የኢንዱስትሪ ገቢ ዕቃ (የኢትዮጵያ ጉምሩክ ኮሚሽን ተመን)',
      descriptionEn: 'General Imported Commodity (Ethiopia Customs Standard Tariff)',
      duty: 20,
      excise: 0,
      surtax: 10,
      socialWelfare: 3,
      vat: 15,
      withholding: 3
    }]
  });
}

module.exports = { estimateTax, searchHsCode };
