// =============================================================================
// NOHADA TRADING PLC — BROWSER DEMURRAGE CALCULATION & AMOUNT-IN-WORDS HELPER
// Supports: CMA CGM, MAERSK, PIL, AFRICA SHIPPING AGENCY (and custom rates)
// Exposed on window: calculateDemurrage, numberToWordsUsd, numberToWordsEn,
//                    DEMURRAGE_SCALES
// =============================================================================
(function (global) {
  'use strict';

  var DEMURRAGE_SCALES = {
    CMA_CGM: {
      name: 'CMA CGM',
      defaultFreeDays: 10,
      tiers: [
        { minDay: 1, maxDay: 8, label: '11th–18th', rate20: 10, rate40: 20 },
        { minDay: 9, maxDay: 16, label: '19th–26th', rate20: 20, rate40: 40 },
        { minDay: 17, maxDay: 24, label: '27th–34th', rate20: 25, rate40: 50 },
        { minDay: 25, maxDay: Infinity, label: '35th+', rate20: 30, rate40: 60 }
      ]
    },
    MAERSK: {
      name: 'MAERSK',
      defaultFreeDays: 10,
      tiers: [
        { minDay: 1, maxDay: 7, label: '11th–17th (First 7d)', rate20: 25, rate40: 45 },
        { minDay: 8, maxDay: Infinity, label: '18th+ (Day 8+)', rate20: 35, rate40: 90 }
      ]
    },
    PIL: {
      name: 'PIL',
      defaultFreeDays: 10,
      tiers: [
        { minDay: 1, maxDay: 7, label: '11th–17th', rate20: 25, rate40: 50 },
        { minDay: 8, maxDay: 14, label: '18th–24th', rate20: 45, rate40: 90 },
        { minDay: 15, maxDay: Infinity, label: '25th+', rate20: 100, rate40: 200 }
      ]
    },
    AFRICA_SHIPPING: {
      name: 'AFRICA SHIPPING AGENCY',
      defaultFreeDays: 10,
      tiers: [
        { minDay: 1, maxDay: 7, label: 'First 7 Overdue Days', rate20: 20, rate40: 40 },
        { minDay: 8, maxDay: Infinity, label: 'Day 8+ Overdue', rate20: 40, rate40: 80 }
      ]
    }
  };

  function calculateDemurrage(params) {
    params = params || {};
    var rawLine = String(params.shippingLine || 'MAERSK').toUpperCase();
    var ctrType = String(params.containerType || "1*20' GP");
    var is40ft = ctrType.indexOf('40') !== -1 || ctrType.indexOf('45') !== -1 || ctrType.indexOf('42') !== -1;
    var count = Math.max(1, Number(params.containerCount) || 1);

    var defaultFree = (rawLine.indexOf('MAERSK') !== -1 || rawLine.indexOf('CMA') !== -1) ? 10 : 7;
    var freeDays = (params.freeDays !== undefined && params.freeDays !== null && params.freeDays !== '')
      ? Math.max(0, Number(params.freeDays))
      : defaultFree;

    var customT1 = (params.tier1Rate !== undefined && params.tier1Rate !== null && params.tier1Rate !== '' && Number(params.tier1Rate) >= 0)
      ? Number(params.tier1Rate)
      : null;
    var customT2 = (params.tier2Rate !== undefined && params.tier2Rate !== null && params.tier2Rate !== '' && Number(params.tier2Rate) >= 0)
      ? Number(params.tier2Rate)
      : null;

    var arrStr = params.arrivalDate || '';
    var actStr = params.actualReturnDate || params.returnDate || '';
    var depositUsd = Number(params.depositUsd) || 0;

    function parseLocalDate(str) {
      if (!str) return null;
      var parts = String(str).slice(0, 10).split('-');
      if (parts.length === 3) {
        var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (!isNaN(d.getTime())) {
          d.setHours(0, 0, 0, 0);
          return d;
        }
      }
      var fallback = new Date(str);
      if (isNaN(fallback.getTime())) return null;
      fallback.setHours(0, 0, 0, 0);
      return fallback;
    }

    function addDaysIso(dateStr, days) {
      var d = parseLocalDate(dateStr);
      if (!d) return '';
      d.setDate(d.getDate() + (Number(days) || 0));
      var y = d.getFullYear();
      var m = String(d.getMonth() + 1).padStart(2, '0');
      var day = String(d.getDate()).padStart(2, '0');
      return y + '-' + m + '-' + day;
    }

    function daysBetween(startStr, endStr) {
      var s = parseLocalDate(startStr);
      var e = parseLocalDate(endStr);
      if (!s || !e) return 0;
      return Math.max(0, Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
    }

    var freeExpiryDate = arrStr ? addDaysIso(arrStr, freeDays) : '';

    function calcCostForOverdueDays(days) {
      if (days <= 0) return { cost: 0, tier1Days: 0, tier2Days: 0 };
      var costPerCtr = 0;
      var tier1Days = 0;
      var tier2Days = 0;

      if (rawLine.indexOf('CMA') !== -1) {
        var c1 = Math.min(days, 8);
        var c2 = Math.min(Math.max(0, days - 8), 8);
        var c3 = Math.min(Math.max(0, days - 16), 8);
        var c4 = Math.max(0, days - 24);
        var r1 = customT1 !== null ? customT1 : (is40ft ? 20 : 10);
        var r2 = customT2 !== null ? customT2 : (is40ft ? 40 : 20);
        var r3 = is40ft ? 50 : 25;
        var r4 = is40ft ? 60 : 30;
        tier1Days = c1;
        tier2Days = c2 + c3 + c4;
        costPerCtr = (c1 * r1) + (c2 * r2) + (c3 * r3) + (c4 * r4);
      } else if (rawLine.indexOf('MAERSK') !== -1) {
        var m1 = Math.min(days, 7);
        var m2 = Math.max(0, days - 7);
        var mr1 = customT1 !== null ? customT1 : (is40ft ? 45 : 25);
        var mr2 = customT2 !== null ? customT2 : (is40ft ? 90 : 35);
        tier1Days = m1;
        tier2Days = m2;
        costPerCtr = (m1 * mr1) + (m2 * mr2);
      } else if (rawLine.indexOf('PIL') !== -1) {
        var p1 = Math.min(days, 7);
        var p2 = Math.min(Math.max(0, days - 7), 7);
        var p3 = Math.max(0, days - 14);
        var pr1 = customT1 !== null ? customT1 : (is40ft ? 50 : 25);
        var pr2 = customT2 !== null ? customT2 : (is40ft ? 90 : 45);
        var pr3 = is40ft ? 200 : 100;
        tier1Days = p1;
        tier2Days = p2 + p3;
        costPerCtr = (p1 * pr1) + (p2 * pr2) + (p3 * pr3);
      } else {
        // Default / Africa Shipping Agency (editable tier 1 & tier 2)
        var a1 = Math.min(days, 7);
        var a2 = Math.max(0, days - 7);
        var ar1 = customT1 !== null ? customT1 : (is40ft ? 40 : 20);
        var ar2 = customT2 !== null ? customT2 : (is40ft ? 80 : 40);
        tier1Days = a1;
        tier2Days = a2;
        costPerCtr = (a1 * ar1) + (a2 * ar2);
      }

      return {
        cost: Number((costPerCtr * count).toFixed(2)),
        tier1Days: tier1Days,
        tier2Days: tier2Days
      };
    }

    var actualTotalDays = (arrStr && actStr) ? daysBetween(arrStr, actStr) : 0;
    var actualOverdueDays = (freeExpiryDate && actStr) ? daysBetween(freeExpiryDate, actStr) : 0;

    var actBreakdown = calcCostForOverdueDays(actualOverdueDays);
    var actualCostUsd = actBreakdown.cost;

    var differenceUsd = Number((depositUsd - actualCostUsd).toFixed(2));

    var status = 'SETTLED';
    var message = 'No Demurrage ($0.00)';
    if (actualCostUsd === 0 && depositUsd === 0) {
      status = 'SETTLED';
      message = 'No Demurrage ($0.00)';
    } else if (differenceUsd > 0.009) {
      status = 'REFUND_DUE';
      message = 'REFUND DUE: $' + differenceUsd.toFixed(2);
    } else if (differenceUsd < -0.009) {
      status = 'EXTRA_PAYABLE';
      message = (depositUsd > 0 ? 'EXTRA PAYMENT DUE: $' : 'DEMURRAGE PAYABLE: $') + Math.abs(differenceUsd).toFixed(2);
    } else {
      status = 'SETTLED';
      message = 'SETTLED ($0.00)';
    }

    return {
      shippingLine: rawLine,
      containerType: ctrType,
      containerCount: count,
      is40ft: is40ft,
      freeDays: freeDays,
      freeExpiryDate: freeExpiryDate,
      depositUsd: depositUsd,
      arrivalDate: arrStr,
      predictedReturnDate: freeExpiryDate,
      actualReturnDate: actStr,
      predictedTotalDays: freeDays,
      actualTotalDays: actualTotalDays,
      predictedOverdueDays: 0,
      actualOverdueDays: actualOverdueDays,
      tier1Days: actBreakdown.tier1Days,
      tier2Days: actBreakdown.tier2Days,
      predictedCostUsd: 0,
      actualCostUsd: actualCostUsd,
      baseAmountUsd: depositUsd,
      differenceUsd: differenceUsd,
      differenceDays: actualOverdueDays,
      status: status,
      message: message
    };
  }

  function numberToWordsUsd(num) {
    if (num === null || num === undefined || isNaN(num)) return 'ZERO USD';
    var absVal = Math.abs(Number(num));
    var n = Math.floor(absVal);
    var cents = Math.round((absVal - n) * 100);
    if (cents === 100) {
      n += 1;
      cents = 0;
    }

    if (n === 0 && cents === 0) return 'ZERO USD';

    var units = [
      '', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN',
      'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'
    ];
    var tens = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];

    function convertChunk(val) {
      var str = '';
      if (val >= 100) {
        str += units[Math.floor(val / 100)] + ' HUNDRED ';
        val %= 100;
      }
      if (val >= 20) {
        str += tens[Math.floor(val / 10)] + (val % 10 > 0 ? ' ' + units[val % 10] : '') + ' ';
      } else if (val > 0) {
        str += units[val] + ' ';
      }
      return str;
    }

    function intToWords(x) {
      if (x === 0) return 'ZERO';
      var out = '';
      if (Math.floor(x / 1000000000) > 0) {
        out += convertChunk(Math.floor(x / 1000000000)) + 'BILLION ';
        x %= 1000000000;
      }
      if (Math.floor(x / 1000000) > 0) {
        out += convertChunk(Math.floor(x / 1000000)) + 'MILLION ';
        x %= 1000000;
      }
      if (Math.floor(x / 1000) > 0) {
        out += convertChunk(Math.floor(x / 1000)) + 'THOUSAND ';
        x %= 1000;
      }
      out += convertChunk(x);
      return out.trim();
    }

    var words = intToWords(n);
    if (cents > 0) {
      words += ' AND ' + intToWords(cents) + ' USD';
    } else {
      words += ' USD';
    }
    return words.toUpperCase();
  }

  global.DEMURRAGE_SCALES = DEMURRAGE_SCALES;
  global.calculateDemurrage = calculateDemurrage;
  global.numberToWordsUsd = numberToWordsUsd;
  global.numberToWordsEn = numberToWordsUsd;
})(typeof window !== 'undefined' ? window : globalThis);
