const pool = require('../config/db');
const { CAPACIDAD, FECHA_HORA, FUNCION_ACTIVA, DETALLES, vendidosSql } = require('./stockSql');

// Minutos de limpieza entre una función y la siguiente en la misma sala.
const MINUTOS_LIMPIEZA = 15;

const columnas = async () => `
  f.id_funcion, f.id_pelicula, p.titulo AS pelicula, p.duracion,
  f.id_sala, s.nombre AS sala, s.tipo AS tipo_sala,
  ${FECHA_HORA} AS fecha_hora, f.precio,
  (${FUNCION_ACTIVA}) AS activa,
  ${CAPACIDAD} AS capacidad,
  ${await vendidosSql()} AS vendidos,
  ${DETALLES} AS detalles`;

const DESDE = `
  FROM Funcion f
  INNER JOIN Pelicula p ON p.id_pelicula = f.id_pelicula
  INNER JOIN Sala s ON s.id_sala = f.id_sala`;

// Convierte la fila de MySQL al formato que consume el front.
const mapear = (r) => {
  const capacidad = Number(r.capacidad);
  const vendidos = Number(r.vendidos);
  const disponibles = Math.max(capacidad - vendidos, 0);
  return {
    id_funcion: r.id_funcion,
    id_pelicula: r.id_pelicula,
    pelicula: r.pelicula,
    duracion: r.duracion,
    id_sala: r.id_sala,
    sala: r.sala,
    tipo_sala: r.tipo_sala,
    fecha_hora: r.fecha_hora,
    precio: Number(r.precio),
    activa: Boolean(r.activa),
    capacidad,
    vendidos,
    detalles: Number(r.detalles),
    disponibles,
    ocupacion_pct: capacidad > 0 ? Math.round((vendidos / capacidad) * 100) : 0,
    estado_stock: capacidad === 0 ? 'sin_asientos' : disponibles === 0 ? 'agotada' : 'disponible',
  };
};

const inventario = async ({
  fechaInicio = null,
  fechaFin = null,
  idPelicula = null,
  idSala = null,
  incluirInactivas = false,
} = {}) => {
  const where = [];
  const params = [];

  if (!incluirInactivas) where.push(FUNCION_ACTIVA);
  if (fechaInicio) {
    where.push('f.fecha_hora >= ?');
    params.push(`${fechaInicio} 00:00:00`);
  }
  if (fechaFin) {
    where.push('f.fecha_hora < DATE_ADD(?, INTERVAL 1 DAY)');
    params.push(fechaFin);
  }
  if (idPelicula) {
    where.push('f.id_pelicula = ?');
    params.push(idPelicula);
  }
  if (idSala) {
    where.push('f.id_sala = ?');
    params.push(idSala);
  }

  const sql = `SELECT ${await columnas()} ${DESDE}
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY f.fecha_hora ASC, s.nombre ASC`;
  const [rows] = await pool.query(sql, params);
  return rows.map(mapear);
};

const getById = async (id) => {
  const [rows] = await pool.query(`SELECT ${await columnas()} ${DESDE} WHERE f.id_funcion = ?`, [id]);
  return rows[0] ? mapear(rows[0]) : null;
};

const contarVendidas = async (id) => {
  const [rows] = await pool.query(
    'SELECT COUNT(*) AS total FROM DetalleCompra WHERE id_funcion = ?',
    [id]
  );
  return Number(rows[0].total);
};

// Busca otra función ACTIVA en la misma sala que se traslape con
// [inicio, inicio + duración + limpieza]. Devuelve la primera o null.
const buscarConflicto = async ({ idSala, fechaHora, duracion, excluirId = 0 }) => {
  const [rows] = await pool.query(
    `SELECT f.id_funcion, p.titulo AS pelicula, ${FECHA_HORA} AS fecha_hora
     FROM Funcion f
     INNER JOIN Pelicula p ON p.id_pelicula = f.id_pelicula
     WHERE f.id_sala = ? AND ${FUNCION_ACTIVA} AND f.id_funcion <> ?
       AND f.fecha_hora < DATE_ADD(?, INTERVAL ? MINUTE)
       AND DATE_ADD(f.fecha_hora, INTERVAL p.duracion + ? MINUTE) > ?
     ORDER BY f.fecha_hora ASC
     LIMIT 1`,
    [idSala, excluirId, fechaHora, duracion + MINUTOS_LIMPIEZA, MINUTOS_LIMPIEZA, fechaHora]
  );
  return rows[0] || null;
};

const create = async ({ id_pelicula, id_sala, fecha_hora, precio }) => {
  // asientos_disponibles se conserva por compatibilidad con el resto del código.
  const [result] = await pool.query(
    `INSERT INTO Funcion (id_pelicula, id_sala, fecha_hora, precio, asientos_disponibles, estado)
     VALUES (?, ?, ?, ?, (SELECT COUNT(*) FROM Asiento WHERE id_sala = ?), 1)`,
    [id_pelicula, id_sala, fecha_hora, precio, id_sala]
  );
  return result.insertId;
};

const update = async (id, { id_pelicula, id_sala, fecha_hora, precio }) => {
  const [result] = await pool.query(
    `UPDATE Funcion
     SET id_pelicula = ?, id_sala = ?, fecha_hora = ?, precio = ?,
         asientos_disponibles = GREATEST(
           (SELECT COUNT(*) FROM Asiento WHERE id_sala = ?) -
           (SELECT COUNT(*) FROM DetalleCompra WHERE id_funcion = ?), 0)
     WHERE id_funcion = ?`,
    [id_pelicula, id_sala, fecha_hora, precio, id_sala, id, id]
  );
  return result.affectedRows;
};

const setActiva = async (id, activa) => {
  const [result] = await pool.query('UPDATE Funcion SET estado = ? WHERE id_funcion = ?', [
    activa ? 1 : 0,
    id,
  ]);
  return result.affectedRows;
};

const remove = async (id) => {
  const [result] = await pool.query('DELETE FROM Funcion WHERE id_funcion = ?', [id]);
  return result.affectedRows;
};

module.exports = {
  MINUTOS_LIMPIEZA,
  inventario,
  getById,
  contarVendidas,
  buscarConflicto,
  create,
  update,
  setActiva,
  remove,
};
