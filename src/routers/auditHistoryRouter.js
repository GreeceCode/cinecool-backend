const express = require('express');
const router = express.Router();
const auditHistoryController = require('../controllers/auditHistoryController');
const { verificarRol } = require('../middlewares/authMiddleware');

router.get('/users/history', auditHistoryController.getUserHistory);

router.get(
  '/audit/deleted-records',
  verificarRol(['admin']),
  auditHistoryController.getDeletedRecords
);

module.exports = router;