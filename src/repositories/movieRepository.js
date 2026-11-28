const pool = require('../config/db');
const { CAPACIDAD, FECHA_HORA, FUNCION_ACTIVA, vendidosSql } = require('./stockSql');

const COLUMNAS = `p.id_pelicula, p.titulo, p.genero, p.duracion, p.clasificacion,
                  DATE_FORMAT(p.fecha_estreno, '%Y-%m-%d') AS fecha_estreno`;

const getAll = async (genero = null) => {
  let sql = `SELECT ${COLUMNAS} FROM Pelicula p`;
  const params = [];

  if (genero) {
    sql += ' WHERE p.genero = ?';
    params.push(genero);
  }

  sql += ' ORDER BY p.titulo ASC';
  const [rows] = await pool.query(sql, params);
  return rows;
};

const getCartelera = async (genero = null) => {
  let sql = `
    SELECT ${COLUMNAS},
           MIN(f.fecha_hora) AS proxima_funcion,
           MIN(f.precio)     AS precio_desde
    FROM Pelicula p
    INNER JOIN Funcion f ON f.id_pelicula = p.id_pelicula
    WHERE f.fecha_hora >= NOW() AND ${FUNCION_ACTIVA}
  `;
  const params = [];

  if (genero) {
    sql += ' AND p.genero = ?';
    params.push(genero);
  }

  sql += ' GROUP BY p.id_pelicula ORDER BY p.titulo ASC';
  const [rows] = await pool.query(sql, params);
  return rows;
};

const getByGenero = async (genero) => getAll(genero);

const getById = async (id) => {
  const [rows] = await pool.query(
    `SELECT ${COLUMNAS} FROM Pelicula p WHERE p.id_pelicula = ?`,
    [id]
  );
  return rows[0] || null;
};

const getFuncionesByPelicula = async (id) => {
  const vendidos = await vendidosSql();
  const [rows] = await pool.query(
    `SELECT f.id_funcion, f.fecha_hora, f.precio,
            GREATEST(${CAPACIDAD} - ${vendidos}, 0) AS asientos_disponibles,
            s.id_sala, s.nombre AS sala, s.tipo AS tipo_sala
     FROM Funcion f
     INNER JOIN Sala s ON s.id_sala = f.id_sala
     WHERE f.id_pelicula = ? AND f.fecha_hora >= NOW() AND ${FUNCION_ACTIVA}
     ORDER BY f.fecha_hora ASC`,
    [id]
  );
  return rows.map((r) => ({ ...r, asientos_disponibles: Number(r.asientos_disponibles) }));
};

// Búsqueda por rango de fechas: películas con funciones ACTIVAS dentro del rango
// (ambos extremos inclusive), cada una con la lista de sus funciones en ese rango.
const buscarPorRango = async ({ fechaInicio = null, fechaFin = null, genero = null, texto = null }) => {
  const where = [FUNCION_ACTIVA];
  const vendidos = await vendidosSql();
  const params = [];

  if (fechaInicio) {
    where.push('f.fecha_hora >= ?');
    params.push(`${fechaInicio} 00:00:00`);
  }
  if (fechaFin) {
    where.push('f.fecha_hora < DATE_ADD(?, INTERVAL 1 DAY)');
    params.push(fechaFin);
  }
  if (genero) {
    where.push('p.genero = ?');
    params.push(genero);
  }
  if (texto) {
    where.push('p.titulo LIKE ?');
    params.push(`%${texto}%`);
  }

  const [rows] = await pool.query(
    `SELECT ${COLUMNAS},
            f.id_funcion, ${FECHA_HORA} AS fecha_hora, f.precio,
            s.id_sala, s.nombre AS sala, s.tipo AS tipo_sala,
            GREATEST(${CAPACIDAD} - ${vendidos}, 0) AS asientos_disponibles
     FROM Funcion f
     INNER JOIN Pelicula p ON p.id_pelicula = f.id_pelicula
     INNER JOIN Sala s ON s.id_sala = f.id_sala
     WHERE ${where.join(' AND ')}
     ORDER BY p.titulo ASC, f.fecha_hora ASC`,
    params
  );

  const porPelicula = new Map();
  for (const r of rows) {
    if (!porPelicula.has(r.id_pelicula)) {
      porPelicula.set(r.id_pelicula, {
        id_pelicula: r.id_pelicula,
        titulo: r.titulo,
        genero: r.genero,
        duracion: r.duracion,
        clasificacion: r.clasificacion,
        fecha_estreno: r.fecha_estreno,
        funciones: [],
      });
    }
    porPelicula.get(r.id_pelicula).funciones.push({
      id_funcion: r.id_funcion,
      fecha_hora: r.fecha_hora,
      precio: Number(r.precio),
      id_sala: r.id_sala,
      sala: r.sala,
      tipo_sala: r.tipo_sala,
      asientos_disponibles: Number(r.asientos_disponibles),
    });
  }

  return [...porPelicula.values()].map((m) => ({
    ...m,
    proxima_funcion: m.funciones[0].fecha_hora,
    precio_desde: Math.min(...m.funciones.map((f) => f.precio)),
  }));
};

const contarEntradasVendidas = async (id) => {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM DetalleCompra dc
     INNER JOIN Funcion f ON f.id_funcion = dc.id_funcion
     WHERE f.id_pelicula = ?`,
    [id]
  );
  return Number(rows[0].total);
};

const create = async ({ titulo, genero, duracion, clasificacion, fecha_estreno }) => {
  const [result] = await pool.query(
    `INSERT INTO Pelicula (titulo, genero, duracion, clasificacion, fecha_estreno)
     VALUES (?, ?, ?, ?, ?)`,
    [titulo, genero, duracion, clasificacion, fecha_estreno]
  );
  return result.insertId;
};

const update = async (id, { titulo, genero, duracion, clasificacion, fecha_estreno }) => {
  const [result] = await pool.query(
    `UPDATE Pelicula
     SET titulo = ?, genero = ?, duracion = ?, clasificacion = ?, fecha_estreno = ?
     WHERE id_pelicula = ?`,
    [titulo, genero, duracion, clasificacion, fecha_estreno, id]
  );
  return result.affectedRows;
};

// Borra las funciones de la película y luego la película, todo en una transacción.
// El controlador ya verificó que no existan entradas vendidas.
const remove = async (id) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM Funcion WHERE id_pelicula = ?', [id]);
    const [result] = await conn.query('DELETE FROM Pelicula WHERE id_pelicula = ?', [id]);
    await conn.commit();
    return result.affectedRows;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

module.exports = {
  getAll,
  getCartelera,
  getByGenero,
  getById,
  getFuncionesByPelicula,
  buscarPorRango,
  contarEntradasVendidas,
  create,
  update,
  remove,
};