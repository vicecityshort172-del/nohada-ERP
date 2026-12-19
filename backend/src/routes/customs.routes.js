const express = require('express');
const customsController = require('../controllers/customs.controller');

const router = express.Router();

router.post('/tax/estimate', customsController.estimateTax);
router.get('/customs/hs-search', customsController.searchHsCode);

module.exports = router;
