const express = require('express');
const remindersController = require('../controllers/reminders.controller');

const router = express.Router();

router.get('/reminders', remindersController.getReminders);
router.post('/reminders/seed-defaults', remindersController.seedDefaultReminders);
router.post('/reminders', remindersController.createReminder);
router.put('/reminders/:id', remindersController.updateReminder);
router.post('/reminders/:id/mark-paid', remindersController.markReminderPaid);
router.delete('/reminders/:id', remindersController.deleteReminder);

module.exports = router;
