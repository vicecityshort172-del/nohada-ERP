const express = require('express');
const adminController = require('../controllers/admin.controller');
const { jwtMiddleware } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/admin/roles', adminController.getRoles);
router.post('/admin/roles', adminController.saveRole);
router.delete('/admin/roles/:code', adminController.deleteRole);
router.post('/admin/users', adminController.createUser);
router.put('/admin/users/:username/password', jwtMiddleware, adminController.resetUserPassword);
router.put('/admin/users/:username/role', adminController.updateUserRole);
router.get('/admin/reports', adminController.getReports);
router.post('/admin/import', adminController.bulkImport);

module.exports = router;
