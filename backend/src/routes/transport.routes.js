const express = require('express');
const transportController = require('../controllers/transport.controller');

const router = express.Router();

router.get('/transport', transportController.listTransports);
router.post('/transport', transportController.createTransport);
router.put('/transport/:id', transportController.updateTransport);
router.delete('/transport/:id', transportController.deleteTransport);

module.exports = router;
