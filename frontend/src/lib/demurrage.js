// Tiered Container Demurrage Calculation Method ("Demurrage Calculation as per the Shipper")
// Rates directly from Nohada Trading PLC reference sheet:
// - CMA CGM (10 days free): 11-18 ($10/$20), 19-26 ($20/$40), 27-34 ($25/$50), 35+ ($30/$60)
// - MAERSK (10 days free): 11-17 ($25/$45), 18+ ($35/$90)
// - PIL (7-10 days free): 11-17 ($20-$55 / $40-$110), 18-24 ($35-$75 / $70-$150), 25+ ($100/$200)
// - AFRICA SHIPPING AGENCY (20th-35th): custom editable rate

export const DEMURRAGE_SCALES = {
  'CMA CGM': {
    label: 'CMA CGM',
    defaultFreeDays: 10,
    tiers: [
      { from: 11, to: 18, rate20: 10, rate40: 20, label: '11th–18th Day' },
      { from: 19, to: 26, rate20: 20, rate40: 40, label: '19th–26th Day' },
      { from: 27, to: 34, rate20: 25, rate40: 50, label: '27th–34th Day' },
      { from: 35, to: Infinity, rate20: 30, rate40: 60, label: '35th+ Day' }
    ]
  },
  MAERSK: {
    label: 'Maersk',
    defaultFreeDays: 10,
    tiers: [
      { from: 11, to: 17, rate20: 25, rate40: 45, label: '11th–17th Day (First 7 Days)' },
      { from: 18, to: Infinity, rate20: 35, rate40: 90, label: '18th+ Day (Day 8 Onwards)' }
    ]
  },
  PIL: {
    label: 'PIL',
    defaultFreeDays: 10,
    tiers: [
      { from: 11, to: 17, rate20: 20, rate40: 40, note20: '$20–$55', note40: '$40–$110', label: '11th–17th Day (First 7 Days)' },
      { from: 18, to: 24, rate20: 35, rate40: 70, note20: '$35–$75', note40: '$70–$150', label: '18th–24th Day (Next 7 Days)' },
      { from: 25, to: Infinity, rate20: 100, rate40: 200, label: '25th+ Day' }
    ]
  },
  'AFRICA SHIPPING AGENCY': {
    label: 'Africa Shipping Agency',
    defaultFreeDays: 10,
    tiers: [
      { from: 20, to: 35, rate20: 20, rate40: 40, label: '20th–35th Day (Custom Rate)' }
    ]
  }
};

export function normalizeShippingLineKey(line) {
  const s = String(line || '').toUpperCase();
  if (s.includes('MAERSK')) return 'MAERSK';
  if (s.includes('PIL')) return 'PIL';
  if (s.includes('AFRICA')) return 'AFRICA SHIPPING AGENCY';
  return 'CMA CGM';
}

export function detectContainerSize(containerType) {
  const s = String(containerType || '').toUpperCase();
  if (s.includes('40') || s.includes('HQ') || s.includes('HC')) return '40';
  return '20';
}

function diffDays(fromDateStr, toDateStr) {
  if (!fromDateStr || !toDateStr) return null;
  const a = new Date(fromDateStr);
  const b = new Date(toDateStr);
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return null;
  const ms = b.setHours(0, 0, 0, 0) - a.setHours(0, 0, 0, 0);
  return Math.round(ms / 86400000);
}

export function addDays(dateStr, days) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + (Number(days) || 0));
  return d.toISOString().split('T')[0];
}

function computeTieredAmount(totalDaysHeld, freeDays, tiers, sizeKey, customTier1Rate, customTier2Rate) {
  if (totalDaysHeld === null || totalDaysHeld <= freeDays) {
    return { chargeableDays: 0, totalUsd: 0, breakdown: [] };
  }

  let totalUsd = 0;
  const breakdown = [];
  const chargeableDays = totalDaysHeld - freeDays;

  tiers.forEach((tier, idx) => {
    const start = Math.max(tier.from, freeDays + 1);
    const end = Math.min(tier.to, totalDaysHeld);
    if (end >= start) {
      const days = end - start + 1;
      let rate = sizeKey === '40' ? tier.rate40 : tier.rate20;
      if (idx === 0 && customTier1Rate !== undefined && customTier1Rate !== '' && Number(customTier1Rate) >= 0) {
        rate = Number(customTier1Rate);
      } else if (idx === 1 && customTier2Rate !== undefined && customTier2Rate !== '' && Number(customTier2Rate) >= 0) {
        rate = Number(customTier2Rate);
      }
      const subtotal = days * rate;
      totalUsd += subtotal;
      breakdown.push({ label: tier.label, days, rate, subtotal });
    }
  });

  // Fallback for Africa Shipping Agency or days after last defined tier
  const lastDefinedTo = tiers.length > 0 ? tiers[tiers.length - 1].to : freeDays;
  if (totalDaysHeld > lastDefinedTo && isFinite(lastDefinedTo)) {
    const extraDays = totalDaysHeld - lastDefinedTo;
    const rate = sizeKey === '40' ? tiers[tiers.length - 1].rate40 : tiers[tiers.length - 1].rate20;
    const subtotal = extraDays * rate;
    totalUsd += subtotal;
    breakdown.push({ label: `${lastDefinedTo + 1}th+ Day`, days: extraDays, rate, subtotal });
  }

  return {
    chargeableDays,
    totalUsd: Number(totalUsd.toFixed(2)),
    breakdown
  };
}

export function calculateDemurrage({
  shippingLine,
  containerType,
  arrivalDate,
  freeDays = 10,
  predictedReturnDate,
  actualReturnDate,
  depositUsd = 0,
  customTier1Rate,
  customTier2Rate
}) {
  const lineKey = normalizeShippingLineKey(shippingLine);
  const scale = DEMURRAGE_SCALES[lineKey] || DEMURRAGE_SCALES['CMA CGM'];
  const sizeKey = detectContainerSize(containerType);
  const resolvedFreeDays = Number(freeDays) >= 0 ? Number(freeDays) : scale.defaultFreeDays;
  const freeDetentionEndDate = arrivalDate ? addDays(arrivalDate, resolvedFreeDays) : '';

  const predictedDaysHeld = diffDays(arrivalDate, predictedReturnDate);
  const actualDaysHeld = diffDays(arrivalDate, actualReturnDate);
  const dayDifference = diffDays(predictedReturnDate, actualReturnDate);

  const predicted = computeTieredAmount(predictedDaysHeld, resolvedFreeDays, scale.tiers, sizeKey, customTier1Rate, customTier2Rate);
  const actual = actualReturnDate
    ? computeTieredAmount(actualDaysHeld, resolvedFreeDays, scale.tiers, sizeKey, customTier1Rate, customTier2Rate)
    : null;

  const baseDeposit = Number(depositUsd) > 0 ? Number(depositUsd) : predicted.totalUsd;
  const diffUsd = actual ? Number((actual.totalUsd - baseDeposit).toFixed(2)) : 0;

  let settlementStatus = 'PENDING';
  if (actual) {
    if (diffUsd < 0) settlementStatus = 'REFUND_DUE';
    else if (diffUsd > 0) settlementStatus = 'EXTRA_PAYMENT_DUE';
    else settlementStatus = 'SETTLED';
  }

  return {
    lineKey,
    lineLabel: scale.label,
    sizeKey,
    freeDays: resolvedFreeDays,
    freeDetentionEndDate,
    tiers: scale.tiers,
    predictedDaysHeld,
    actualDaysHeld,
    dayDifference,
    predicted,
    actual,
    baseDepositUsd: Number(baseDeposit.toFixed(2)),
    diffUsd,
    refundUsd: diffUsd < 0 ? Number(Math.abs(diffUsd).toFixed(2)) : 0,
    extraPayableUsd: diffUsd > 0 ? Number(diffUsd.toFixed(2)) : 0,
    settlementStatus
  };
}

// Convert USD amount to English words (for NIFAN invoice footer)
export function numberToWordsUsd(amount) {
  const num = Number(amount || 0);
  if (!isFinite(num) || num <= 0) return 'ZERO USD';

  const ones = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE',
    'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
  const tens = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];

  function belowThousand(n) {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    return ones[Math.floor(n / 100)] + ' HUNDRED' + (n % 100 ? ' ' + belowThousand(n % 100) : '');
  }

  function convert(n) {
    if (n === 0) return 'ZERO';
    const billions = Math.floor(n / 1e9);
    const millions = Math.floor((n % 1e9) / 1e6);
    const thousands = Math.floor((n % 1e6) / 1000);
    const rest = n % 1000;
    const parts = [];
    if (billions) parts.push(belowThousand(billions) + ' BILLION');
    if (millions) parts.push(belowThousand(millions) + ' MILLION');
    if (thousands) parts.push(belowThousand(thousands) + ' THOUSAND');
    if (rest) parts.push(belowThousand(rest));
    return parts.join(' ');
  }

  const dollars = Math.floor(num);
  const cents = Math.round((num - dollars) * 100);
  return cents > 0
    ? `${convert(dollars)} AND ${convert(cents)} CENTS USD`
    : `${convert(dollars)} USD`;
}
