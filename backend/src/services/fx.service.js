const { readDB, writeDB } = require('../config/db');

async function getDailyFxRates(forceRefresh = false) {
  const db = readDB();
  const todayKey = new Date().toISOString().split('T')[0];
  const cached = db.fxRates;

  if (!forceRefresh && cached && cached.dateKey === todayKey && cached.rates?.USD && cached.rates?.CNY && cached.rates?.DJF) {
    return cached;
  }

  try {
    const resp = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(7000) });
    if (resp.ok) {
      const data = await resp.json();
      const r = data.rates || {};
      if (r.ETB && r.CNY && r.DJF) {
        const usdToEtb = Number(r.ETB);
        const cnyToEtb = Number((usdToEtb / Number(r.CNY)).toFixed(4));
        const djfToEtb = Number((usdToEtb / Number(r.DJF)).toFixed(4));
        const fresh = {
          base: 'ETB',
          dateKey: todayKey,
          lastUpdated: new Date().toISOString(),
          source: 'open.er-api.com (Live Daily)',
          rates: {
            ETB: 1,
            USD: Number(usdToEtb.toFixed(4)),
            CNY: cnyToEtb,
            DJF: djfToEtb
          }
        };
        db.fxRates = fresh;
        writeDB(db);
        return fresh;
      }
    }
  } catch (err) {
    console.warn('FX live fetch failed, using fallback:', err.message);
  }

  if (cached && cached.rates) return cached;
  return {
    base: 'ETB',
    dateKey: todayKey,
    lastUpdated: new Date().toISOString(),
    source: 'Fallback Reference Rate',
    rates: { ETB: 1, USD: 126.5, CNY: 17.4, DJF: 0.71 }
  };
}

module.exports = { getDailyFxRates };
