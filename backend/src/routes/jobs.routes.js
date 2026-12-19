const express = require('express');
const jobsController = require('../controllers/jobs.controller');

const router = express.Router();

router.get('/stats', jobsController.getStats);
router.get('/alerts', jobsController.getAlerts);
router.get('/jobs', jobsController.listJobs);
router.get('/jobs/:id', jobsController.getJobById);
router.post('/jobs', jobsController.createJob);
router.put('/jobs/:id', jobsController.updateJob);
router.put('/jobs/:id/dj-costs', jobsController.saveDjCosts);
router.post('/jobs/:id/containers', jobsController.addContainer);
router.put('/jobs/:id/containers/:containerId', jobsController.updateContainer);
router.put('/jobs/:id/document', jobsController.updateJobDocument);
router.delete('/jobs/:id', jobsController.deleteJob);
router.put('/jobs/:id/stage', jobsController.updateJobStage);
router.put('/jobs/:id/tax-assessment', jobsController.updateTaxAssessment);

module.exports = router;
