function computeDaysToReturnDate(returnDateStr, fallbackFreeDays) {
  if (returnDateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const retDate = new Date(returnDateStr);
    if (!isNaN(retDate.getTime())) {
      retDate.setHours(0, 0, 0, 0);
      return Math.ceil((retDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    }
  }
  return fallbackFreeDays !== undefined && fallbackFreeDays !== null ? Number(fallbackFreeDays) : null;
}

function computeDaysToTillDate(tillDateStr, fallbackFreeDays) {
  return computeDaysToReturnDate(tillDateStr, fallbackFreeDays);
}

function calculateTieredDemurrage(params = {}) {
  const line = (params.shippingLine || 'MAERSK').toUpperCase();
  const ctrType = params.containerType || "1*20' GP";
  const is40ft = ctrType.includes('40') || ctrType.includes('45') || ctrType.includes('42');
  const count = Number(params.containerCount) || 1;
  const freeDays = Number(params.freeDays) || (line.includes('MAERSK') || line.includes('CMA') ? 10 : 7);

  const arrStr = params.arrivalDate;
  const predStr = params.predictedReturnDate || params.returnDate || params.tillDate;
  const actStr = params.actualReturnDate || predStr;

  function calcDaysForDate(targetDateStr) {
    if (!arrStr || !targetDateStr) return 0;
    const arr = new Date(arrStr);
    const target = new Date(targetDateStr);
    if (isNaN(arr.getTime()) || isNaN(target.getTime())) return 0;
    arr.setHours(0, 0, 0, 0);
    target.setHours(0, 0, 0, 0);
    const totalDays = Math.max(0, Math.ceil((target.getTime() - arr.getTime()) / (1000 * 60 * 60 * 24)));
    return Math.max(0, totalDays - freeDays);
  }

  function calcCostForOverdueDays(days) {
    if (days <= 0) return 0;
    let costPerCtr = 0;

    if (line.includes('CMA')) {
      // CMA CGM: Days 1-8 ($10/20', $20/40'), Days 9-16 ($20/20', $40/40'), Days 17-24 ($25/20', $50/40'), Day 25+ ($30/20', $60/40')
      const t1 = Math.min(days, 8);
      const t2 = Math.min(Math.max(0, days - 8), 8);
      const t3 = Math.min(Math.max(0, days - 16), 8);
      const t4 = Math.max(0, days - 24);
      costPerCtr = (t1 * (is40ft ? 20 : 10)) + (t2 * (is40ft ? 40 : 20)) + (t3 * (is40ft ? 50 : 25)) + (t4 * (is40ft ? 60 : 30));
    } else if (line.includes('MAERSK')) {
      // MAERSK: Days 1-7 ($25/20', $45/40'), Day 8+ ($35/20', $90/40')
      const t1 = Math.min(days, 7);
      const t2 = Math.max(0, days - 7);
      costPerCtr = (t1 * (is40ft ? 45 : 25)) + (t2 * (is40ft ? 90 : 35));
    } else if (line.includes('PIL')) {
      // PIL: Days 1-7 ($25/20', $50/40'), Days 8-14 ($45/20', $90/40'), Day 15+ ($100/20', $200/40')
      const t1 = Math.min(days, 7);
      const t2 = Math.min(Math.max(0, days - 7), 7);
      const t3 = Math.max(0, days - 14);
      costPerCtr = (t1 * (is40ft ? 50 : 25)) + (t2 * (is40ft ? 90 : 45)) + (t3 * (is40ft ? 200 : 100));
    } else {
      // Default / Africa Shipping Agency
      const rate1 = params.tier1Rate ? Number(params.tier1Rate) : (is40ft ? 40 : 20);
      const rate2 = params.tier2Rate ? Number(params.tier2Rate) : (is40ft ? 80 : 40);
      const t1 = Math.min(days, 7);
      const t2 = Math.max(0, days - 7);
      costPerCtr = (t1 * rate1) + (t2 * rate2);
    }

    return costPerCtr * count;
  }

  const predOverdueDays = calcDaysForDate(predStr);
  const actOverdueDays = calcDaysForDate(actStr);

  const predictedCostUsd = calcCostForOverdueDays(predOverdueDays);
  const actualCostUsd = calcCostForOverdueDays(actOverdueDays);

  const differenceUsd = predictedCostUsd - actualCostUsd; // Positive = Predicted > Actual = Refund Due
  const differenceDays = predOverdueDays - actOverdueDays;

  let status = 'SETTLED';
  let message = 'Demurrage Fully Settled ($0)';
  if (differenceUsd > 0) {
    status = 'REFUND_DUE';
    message = `🟢 REFUND DUE TO CLIENT: $${differenceUsd.toFixed(2)}`;
  } else if (differenceUsd < 0) {
    status = 'EXTRA_PAYABLE';
    message = `🔴 EXTRA PAYMENT DUE: $${Math.abs(differenceUsd).toFixed(2)}`;
  }

  return {
    shippingLine: line,
    freeDays,
    predictedOverdueDays: predOverdueDays,
    actualOverdueDays: actOverdueDays,
    predictedCostUsd,
    actualCostUsd,
    differenceUsd,
    differenceDays,
    status,
    message
  };
}

function numberToWordsEn(num) {
  if (num === null || num === undefined || isNaN(num)) return '';
  const n = Math.floor(Math.abs(Number(num)));
  if (n === 0) return 'ZERO DOLLARS';

  const units = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN',
    'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
  const tens = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];

  function convertChunk(num) {
    let str = '';
    if (num >= 100) {
      str += units[Math.floor(num / 100)] + ' HUNDRED ';
      num %= 100;
    }
    if (num >= 20) {
      str += tens[Math.floor(num / 10)] + (num % 10 > 0 ? '-' + units[num % 10] : '') + ' ';
    } else if (num > 0) {
      str += units[num] + ' ';
    }
    return str;
  }

  let words = '';
  if (Math.floor(n / 1000000) > 0) {
    words += convertChunk(Math.floor(n / 1000000)) + 'MILLION ';
    num %= 1000000;
  }
  if (Math.floor(n / 1000) > 0) {
    words += convertChunk(Math.floor(n / 1000)) + 'THOUSAND ';
    num %= 1000;
  }
  words += convertChunk(n % 1000);

  const cents = Math.round((Number(num) - n) * 100);
  let centsStr = '';
  if (cents > 0) {
    centsStr = ` AND ${cents}/100 CENTS`;
  }

  return words.trim() + ' DOLLARS' + centsStr;
}

module.exports = {
  computeDaysToReturnDate,
  computeDaysToTillDate,
  calculateTieredDemurrage,
  numberToWordsEn
};
