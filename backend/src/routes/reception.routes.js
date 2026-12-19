const express = require('express');
const receptionController = require('../controllers/reception.controller');

const router = express.Router();

router.get('/track', receptionController.trackShipment);
router.get('/reception', receptionController.listReception);
router.post('/reception', receptionController.createReception);
router.put('/reception/:id/status', receptionController.updateReceptionStatus);
router.put('/reception/:id/document', receptionController.updateReceptionDocument);
router.post('/reception/:id/convert-to-job', receptionController.convertToJob);
router.put('/reception/:id/link-job', receptionController.linkToJob);

module.exports = router;
