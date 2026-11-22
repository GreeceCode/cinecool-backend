const auditHistoryRepository = require('../repositories/auditHistoryRepository');

// GET /api/users/history?userId=1
async function getUserHistory(req, res) {
  try {
    const rawUserId = req.query.userId || req.query.id_usuario || req.headers['x-user-id'];
    const idUsuario = Number(rawUserId);

    if (!rawUserId || Number.isNaN(idUsuario) || idUsuario <= 0) {
      return res.status(400).json({
        message: 'Debes indicar un userId válido.'
      });
    }

    const history = await auditHistoryRepository.getUserPurchaseHistory(idUsuario);

    return res.status(200).json({
      userId: idUsuario,
      totalRegistros: history.length,
      historial: history
    });
  } catch (error) {
    console.error('❌ Error al obtener historial de usuario:', error);
    return res.status(500).json({
      message: 'Error interno al consultar el historial del usuario.',
      error: error.message
    });
  }
}

// GET /api/audit/deleted-records
async function getDeletedRecords(req, res) {
  try {
    const records = await auditHistoryRepository.getDeletedOrInactiveRecords();

    return res.status(200).json({
      total: records.length,
      registros: records
    });
  } catch (error) {
    console.error('❌ Error al obtener registros eliminados/inactivos:', error);
    return res.status(500).json({
      message: 'Error interno al consultar los registros de auditoría.',
      error: error.message
    });
  }
}

module.exports = {
  getUserHistory,
  getDeletedRecords
};