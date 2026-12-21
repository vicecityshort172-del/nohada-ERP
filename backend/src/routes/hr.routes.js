const express = require('express');
const hrController = require('../controllers/hr.controller');

const router = express.Router();

router.get('/hr/data', hrController.getHrData);

router.post('/hr/employees', hrController.createEmployee);
router.put('/hr/employees/:id', hrController.updateEmployee);
router.post('/hr/employees/:id/create-login', hrController.createEmployeeLogin);
router.delete('/hr/employees/:id/device', hrController.resetEmployeeDevice);
router.delete('/hr/employees/:id', hrController.deleteEmployee);

router.get('/hr/my-portal', hrController.getMyPortalData);
router.post('/hr/my/attendance/scan', hrController.selfScanAttendance);
router.post('/hr/my/leave', hrController.createMyLeave);
router.delete('/hr/my/leave/:id', hrController.cancelMyLeave);

router.post('/hr/contracts', hrController.createContract);
router.put('/hr/contracts/:id', hrController.updateContract);
router.delete('/hr/contracts/:id', hrController.deleteContract);

router.post('/hr/grades/seed-defaults', hrController.seedDefaultGrades);
router.post('/hr/grades', hrController.createGrade);
router.put('/hr/grades/:id', hrController.updateGrade);
router.delete('/hr/grades/:id', hrController.deleteGrade);

router.post('/hr/allowances', hrController.createAllowance);
router.put('/hr/allowances/:id', hrController.updateAllowance);
router.delete('/hr/allowances/:id', hrController.deleteAllowance);

router.get('/hr/attendance/station', hrController.getAttendanceStation);
router.post('/hr/attendance/station/regenerate', hrController.regenerateAttendanceStation);
router.post('/hr/attendance/scan', hrController.scanAttendance);
router.post('/hr/attendance/bulk', hrController.bulkRecordAttendance);
router.post('/hr/attendance', hrController.recordAttendance);
router.put('/hr/attendance/:id', hrController.updateAttendance);
router.delete('/hr/attendance/:id', hrController.deleteAttendance);

router.post('/hr/leave', hrController.createLeave);
router.put('/hr/leave/:id', hrController.updateLeave);
router.delete('/hr/leave/:id', hrController.deleteLeave);

router.post('/hr/departments/seed-defaults', hrController.seedDefaultDepartments);
router.post('/hr/departments', hrController.createDepartment);
router.put('/hr/departments/:id', hrController.updateDepartment);
router.delete('/hr/departments/:id', hrController.deleteDepartment);

router.post('/hr/overtime', hrController.createOvertime);
router.put('/hr/overtime/:id', hrController.updateOvertime);
router.delete('/hr/overtime/:id', hrController.deleteOvertime);

router.post('/hr/absences', hrController.createAbsence);
router.put('/hr/absences/:id', hrController.updateAbsence);
router.delete('/hr/absences/:id', hrController.deleteAbsence);

router.post('/hr/advances', hrController.createAdvance);
router.delete('/hr/advances/:id', hrController.deleteAdvance);

router.post('/hr/bonuses', hrController.createBonus);
router.put('/hr/bonuses/:id', hrController.updateBonus);
router.delete('/hr/bonuses/:id', hrController.deleteBonus);

router.post('/hr/commissions', hrController.createCommission);
router.put('/hr/commissions/:id', hrController.updateCommission);
router.delete('/hr/commissions/:id', hrController.deleteCommission);

router.post('/hr/loans', hrController.createLoan);
router.put('/hr/loans/:id', hrController.updateLoan);
router.delete('/hr/loans/:id', hrController.deleteLoan);

router.post('/hr/promotions', hrController.createPromotion);
router.delete('/hr/promotions/:id', hrController.deletePromotion);

router.post('/hr/disciplinary', hrController.createDisciplinary);
router.delete('/hr/disciplinary/:id', hrController.deleteDisciplinary);

router.post('/hr/resignations', hrController.createResignation);
router.put('/hr/resignations/:id', hrController.updateResignation);
router.delete('/hr/resignations/:id', hrController.deleteResignation);

router.post('/hr/severance', hrController.createSeverance);
router.put('/hr/severance/:id', hrController.updateSeverance);
router.delete('/hr/severance/:id', hrController.deleteSeverance);

router.post('/hr/manpower', hrController.createManpower);
router.put('/hr/manpower/:id', hrController.updateManpower);
router.delete('/hr/manpower/:id', hrController.deleteManpower);

router.post('/hr/recruitment', hrController.createRecruitment);
router.put('/hr/recruitment/:id', hrController.updateRecruitment);
router.delete('/hr/recruitment/:id', hrController.deleteRecruitment);

router.post('/hr/payroll/preview', hrController.previewBatchPayroll);
router.post('/hr/payroll', hrController.runBatchPayroll);
router.put('/hr/payroll/:id/post', hrController.postPayrollRun);
router.delete('/hr/payroll/:id', hrController.deletePayrollRun);
router.post('/hr/payroll/individual', hrController.runIndividualPayout);
router.delete('/hr/payroll/individual/:id', hrController.deleteIndividualPayout);

module.exports = router;
