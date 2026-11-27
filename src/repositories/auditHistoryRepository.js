const pool = require('../config/db');

// Historial de compras/reservas de un usuario específico
async function getUserPurchaseHistory(idUsuario) {
  const [rows] = await pool.query(
    `SELECT
       c.id_compra,
       c.id_usuario,
       c.fecha_hora AS fecha_compra,
       c.total,
       c.metodo_pago,
       dc.id_detalle,
       dc.precio_unitario,
       dc.subtotal,
       f.id_funcion,
       f.fecha_hora AS fecha_funcion,
       p.id_pelicula,
       p.titulo AS pelicula,
       p.clasificacion,
       s.id_sala,
       s.nombre AS sala,
       s.tipo AS tipo_sala,
       a.id_asiento,
       a.fila,
       a.numero
     FROM Compra c
     INNER JOIN DetalleCompra dc ON c.id_compra = dc.id_compra
     INNER JOIN Funcion f ON dc.id_funcion = f.id_funcion
     INNER JOIN Pelicula p ON f.id_pelicula = p.id_pelicula
     INNER JOIN Sala s ON f.id_sala = s.id_sala
     INNER JOIN Asiento a ON dc.id_asiento = a.id_asiento
     WHERE c.id_usuario = ?
     ORDER BY c.fecha_hora DESC, dc.id_detalle ASC`,
    [idUsuario]
  );
  return rows;
}

// Registros eliminados / inactivados (Soft Delete)
async function getDeletedOrInactiveRecords() {
  const records = [];

  try {
    const [inactiveUsers] = await pool.query(
      `SELECT
         'Usuario' AS tipo_registro,
         id_usuario AS id_registro,
         CONCAT(nombre, ' (', email, ')') AS detalle,
         rol AS extra,
         estado AS estado_actual
       FROM Usuario
       WHERE estado = 0`
    );
    records.push(...inactiveUsers);
  } catch (err) {
    console.warn('⚠️ Auditoría Usuario:', err.message);
  }

  try {
    const [cancelledPurchases] = await pool.query(
      `SELECT
         'Compra' AS tipo_registro,
         c.id_compra AS id_registro,
         CONCAT('Compra #', c.id_compra, ' - ', u.nombre, ' (S/ ', c.total, ')') AS detalle,
         c.metodo_pago AS extra,
         c.estado AS estado_actual
       FROM Compra c
       INNER JOIN Usuario u ON c.id_usuario = u.id_usuario
       WHERE LOWER(c.estado) IN ('cancelada', 'inactiva', 'eliminada', '0')`
    );
    records.push(...cancelledPurchases);
  } catch (err) {
    console.warn('⚠️ Auditoría Compra:', err.message);
  }

  try {
    const [inactiveMovies] = await pool.query(
      `SELECT
         'Pelicula' AS tipo_registro,
         id_pelicula AS id_registro,
         titulo AS detalle,
         genero AS extra,
         estado AS estado_actual
       FROM Pelicula
       WHERE estado = 0`
    );
    records.push(...inactiveMovies);
  } catch (err) {
    console.warn('⚠️ Auditoría Pelicula:', err.message);
  }

  try {
    const [inactiveShows] = await pool.query(
      `SELECT
         'Funcion' AS tipo_registro,
         f.id_funcion AS id_registro,
         CONCAT(p.titulo, ' - ', s.nombre, ' (', f.fecha_hora, ')') AS detalle,
         s.nombre AS extra,
         f.estado AS estado_actual
       FROM Funcion f
       INNER JOIN Pelicula p ON f.id_pelicula = p.id_pelicula
       INNER JOIN Sala s ON f.id_sala = s.id_sala
       WHERE LOWER(f.estado) IN ('cancelada', 'inactiva', 'eliminada', '0')`
    );
    records.push(...inactiveShows);
  } catch (err) {
    console.warn('⚠️ Auditoría Funcion:', err.message);
  }

  return records;
}

module.exports = {
  getUserPurchaseHistory,
  getDeletedOrInactiveRecords
};