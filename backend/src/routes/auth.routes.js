const express = require('express');
const authController = require('../controllers/auth.controller');
const { jwtMiddleware } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/auth/login', authController.login);
router.get('/auth/me', jwtMiddleware, authController.getMe);
router.post('/auth/change-password', authController.changePassword);

module.exports = router;
