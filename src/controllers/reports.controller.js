const reportsRepository = require('../repositories/reports.repository');

const getSalesByDate = async (req, res) => {
  try {
    const fechaInicio = req.query.fechaInicio || '2026-01-01';
    const fechaFin = req.query.fechaFin || '2026-12-31';
    const ventas = await reportsRepository.findSalesByDate(fechaInicio, fechaFin);
    res.json(ventas);
  } catch (error) {
    console.error('Error en getSalesByDate:', error);
    res.status(500).json({ message: 'Error al consultar ventas por fecha' });
  }
};

const getKpis = async (req, res) => {
  try {
    const kpis = await reportsRepository.getKpisSummary();
    res.json(kpis);
  } catch (error) {
    console.error('Error en getKpis:', error);
    res.status(500).json({ message: 'Error al calcular KPIs' });
  }
};

const getFinancialReport = async (req, res) => {
  try {
    const fechaInicio = req.query.fechaInicio || '2026-01-01';
    const fechaFin = req.query.fechaFin || '2026-12-31';
    const financiero = await reportsRepository.getFinancialSummary(fechaInicio, fechaFin);
    res.json(financiero);
  } catch (error) {
    console.error('Error en getFinancialReport:', error);
    res.status(500).json({ message: 'Error al generar reporte financiero' });
  }
};

module.exports = {
  getSalesByDate,
  getKpis,
  getFinancialReport,
};