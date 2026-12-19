const express = require('express');
const financeController = require('../controllers/finance.controller');

const router = express.Router();

router.post('/cpo/deposit', financeController.addCpoDeposit);
router.put('/cpo/return/:depositId', financeController.returnCpo);
router.get('/cpo', financeController.listCpo);
router.post('/expenses', financeController.addJobExpense);
router.get('/clients/summary', financeController.getClientsSummary);

router.get('/finance/overview', financeController.getFinanceOverview);
router.get('/finance/petty-cash', financeController.listPettyCash);
router.post('/finance/petty-cash', financeController.createPettyCash);
router.put('/finance/petty-cash/:id', financeController.updatePettyCash);
router.delete('/finance/petty-cash/:id', financeController.deletePettyCash);

router.get('/finance/invoices', financeController.listInvoices);
router.put('/jobs/:id/billing', financeController.updateJobBilling);

router.get('/finance/summary', financeController.getFinanceSummary);
router.get('/finance/expenses', financeController.listFinanceExpenses);
router.post('/finance/expenses', financeController.createFinanceExpense);

module.exports = router;
