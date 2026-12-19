const express = require('express');
const chatController = require('../controllers/chat.controller');
const { jwtMiddleware } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/chat/messages', jwtMiddleware, chatController.getMessages);
router.post('/chat/send', jwtMiddleware, chatController.sendMessage);
router.get('/chat/unread', jwtMiddleware, chatController.getUnread);

module.exports = router;
