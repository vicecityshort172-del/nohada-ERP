const { getDailyFxRates } = require('../services/fx.service');

async function getRates(req, res) {
  const fx = await getDailyFxRates(false);
  res.json(fx);
}

async function refreshRates(req, res) {
  const fx = await getDailyFxRates(true);
  res.json(fx);
}

module.exports = { getRates, refreshRates };
