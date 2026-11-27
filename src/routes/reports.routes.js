const express = require('express');
const router = express.Router();
const reportsController = require('../controllers/reports.controller');
const { verificarRol } = require('../middlewares/authMiddleware');

router.get('/sales-by-date', verificarRol(['admin']), reportsController.getSalesByDate);
router.get('/kpis', verificarRol(['admin']), reportsController.getKpis);
router.get('/financial', verificarRol(['admin']), reportsController.getFinancialReport);

module.exports = router;