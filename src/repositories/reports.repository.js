const db = require('../config/db');

const COMPRA_ACTIVA_COND = `LOWER(COALESCE(c.estado, 'activa')) NOT IN ('cancelada', 'inactiva', 'eliminada', '0')`;

// 1. Ventas por rango de fechas (excluyendo compras canceladas/inactivas)
const findSalesByDate = async (fechaInicio, fechaFin) => {
  const query = `
    SELECT 
      c.id_compra AS id,
      DATE_FORMAT(c.fecha_hora, '%Y-%m-%d %H:%i') AS fecha,
      u.nombre AS cliente,
      c.metodo_pago,
      COALESCE(GROUP_CONCAT(DISTINCT p.titulo SEPARATOR ', '), 'Reserva CineCool') AS pelicula,
      COUNT(dc.id_detalle) AS entradas,
      c.total AS monto
    FROM Compra c
    INNER JOIN Usuario u ON c.id_usuario = u.id_usuario
    LEFT JOIN DetalleCompra dc ON c.id_compra = dc.id_compra
    LEFT JOIN Funcion f ON dc.id_funcion = f.id_funcion
    LEFT JOIN Pelicula p ON f.id_pelicula = p.id_pelicula
    WHERE DATE(c.fecha_hora) BETWEEN ? AND ?
      AND ${COMPRA_ACTIVA_COND}
    GROUP BY c.id_compra, c.fecha_hora, u.nombre, c.metodo_pago, c.total
    ORDER BY c.fecha_hora DESC
  `;
  const [rows] = await db.query(query, [fechaInicio, fechaFin]);
  return rows;
};

// 2. Indicadores KPI (Totales, Promedio, Máximo y Mínimo)
const getKpisSummary = async () => {
  const [resumenGeneral] = await db.query(`
    SELECT 
      COALESCE(SUM(total), 0) AS totalIngresos,
      COALESCE(AVG(total), 0) AS promedioGasto,
      COALESCE(MAX(total), 0) AS ventaMaxima,
      COALESCE(MIN(total), 0) AS ventaMinima
    FROM Compra c
    WHERE ${COMPRA_ACTIVA_COND}
  `);

  const [topPelicula] = await db.query(`
    SELECT 
      p.titulo,
      SUM(dc.subtotal) AS recaudacion
    FROM DetalleCompra dc
    INNER JOIN Compra c ON dc.id_compra = c.id_compra
    INNER JOIN Funcion f ON dc.id_funcion = f.id_funcion
    INNER JOIN Pelicula p ON f.id_pelicula = p.id_pelicula
    WHERE ${COMPRA_ACTIVA_COND}
    GROUP BY p.id_pelicula, p.titulo
    ORDER BY recaudacion DESC
    LIMIT 1
  `);

  const [minFuncion] = await db.query(`
    SELECT 
      CONCAT(p.titulo, ' (', DATE_FORMAT(f.fecha_hora, '%d/%m %H:%i'), ')') AS detalleFuncion,
      COUNT(dc.id_detalle) AS ticketsVendidos
    FROM Funcion f
    INNER JOIN Pelicula p ON f.id_pelicula = p.id_pelicula
    LEFT JOIN DetalleCompra dc ON f.id_funcion = dc.id_funcion
    LEFT JOIN Compra c ON dc.id_compra = c.id_compra AND ${COMPRA_ACTIVA_COND}
    GROUP BY f.id_funcion, p.titulo, f.fecha_hora
    ORDER BY ticketsVendidos ASC
    LIMIT 1
  `);

  const base = resumenGeneral[0] || {};
  return {
    totalIngresos: Number(base.totalIngresos || 0),
    promedioGasto: Number(base.promedioGasto || 0),
    ventaMaxima: Number(base.ventaMaxima || 0),
    ventaMinima: Number(base.ventaMinima || 0),
    peliculaMaxRecaudacion: topPelicula[0]
      ? `${topPelicula[0].titulo} (S/ ${Number(topPelicula[0].recaudacion).toFixed(2)})`
      : 'Sin datos',
    funcionMinAfluencia: minFuncion[0]
      ? `${minFuncion[0].detalleFuncion} - ${minFuncion[0].ticketsVendidos} ent.`
      : 'Sin datos',
  };
};

// 3. Reporte financiero (Ingresos vs Utilidad estimada por rango de fechas)
const getFinancialSummary = async (fechaInicio, fechaFin) => {
  const [rows] = await db.query(
    `
    SELECT 
      COALESCE(SUM(c.total), 0) AS ingresosBrutos,
      COUNT(c.id_compra) AS totalOperaciones
    FROM Compra c
    WHERE DATE(c.fecha_hora) BETWEEN ? AND ?
      AND ${COMPRA_ACTIVA_COND}
    `,
    [fechaInicio, fechaFin]
  );

  const ingresos = Number(rows[0]?.ingresosBrutos || 0);
  const utilidadEstimada = ingresos * 0.7;

  return {
    ingresosBrutos: ingresos,
    utilidadEstimada: Number(utilidadEstimada.toFixed(2)),
    totalOperaciones: Number(rows[0]?.totalOperaciones || 0),
  };
};

module.exports = {
  findSalesByDate,
  getKpisSummary,
  getFinancialSummary,
};