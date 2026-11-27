const express = require('express');
const router = express.Router();
const reportsController = require('../controllers/reports.controller');

router.get('/sales-by-date', reportsController.getSalesByDate);
router.get('/kpis', reportsController.getKpis);
router.get('/financial', reportsController.getFinancialReport);

module.exports = router;