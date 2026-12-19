const express = require('express');
const fxController = require('../controllers/fx.controller');

const router = express.Router();

router.get('/fx/rates', fxController.getRates);
router.post('/fx/refresh', fxController.refreshRates);

module.exports = router;
