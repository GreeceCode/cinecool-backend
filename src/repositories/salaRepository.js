const pool = require('../config/db');

const COLUMNAS = `s.id_sala, s.nombre, s.tipo,
  (SELECT COUNT(*) FROM Asiento a WHERE a.id_sala = s.id_sala) AS capacidad,
  (SELECT COUNT(*) FROM Funcion f WHERE f.id_sala = s.id_sala) AS funciones`;

const mapear = (r) => ({
  id_sala: r.id_sala,
  nombre: r.nombre,
  tipo: r.tipo,
  capacidad: Number(r.capacidad),
  funciones: Number(r.funciones),
});

const getAll = async () => {
  const [rows] = await pool.query(`SELECT ${COLUMNAS} FROM Sala s ORDER BY s.nombre ASC`);
  return rows.map(mapear);
};

const getById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNAS} FROM Sala s WHERE s.id_sala = ?`, [id]);
  return rows[0] ? mapear(rows[0]) : null;
};

const existeNombre = async (nombre, excluirId = 0) => {
  const [rows] = await pool.query(
    'SELECT id_sala FROM Sala WHERE LOWER(nombre) = LOWER(?) AND id_sala <> ? LIMIT 1',
    [nombre, excluirId]
  );
  return rows.length > 0;
};

// El esquema pudo haberse creado con una columna Sala.capacidad; si existe la mantenemos.
let tieneCapacidadCache = null;
const tieneColumnaCapacidad = async () => {
  if (tieneCapacidadCache === null) {
    const [rows] = await pool.query("SHOW COLUMNS FROM Sala LIKE 'capacidad'");
    tieneCapacidadCache = rows.length > 0;
  }
  return tieneCapacidadCache;
};

// Reutiliza el tipo de asiento más común que ya exista en la BD.
const tipoAsientoPorDefecto = async (conn) => {
  const [rows] = await conn.query(
    'SELECT tipo FROM Asiento GROUP BY tipo ORDER BY COUNT(*) DESC LIMIT 1'
  );
  return rows[0]?.tipo || 'Estandar';
};

// Crea la sala y, si se indica, su grilla de asientos (filas A, B, C… x números 1..N)
// dentro de una transacción: o se crea todo o no se crea nada.
const create = async ({ nombre, tipo, filas = 0, asientosPorFila = 0 }) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const total = filas * asientosPorFila;
    const columnas = ['nombre', 'tipo'];
    const valores = [nombre, tipo];
    if (await tieneColumnaCapacidad()) {
      columnas.push('capacidad');
      valores.push(total);
    }
    const [result] = await conn.query(
      `INSERT INTO Sala (${columnas.join(', ')}) VALUES (${columnas.map(() => '?').join(', ')})`,
      valores
    );
    const idSala = result.insertId;

    if (total > 0) {
      const tipoAsiento = await tipoAsientoPorDefecto(conn);
      const asientos = [];
      for (let f = 0; f < filas; f += 1) {
        const letra = String.fromCharCode(65 + f);
        for (let n = 1; n <= asientosPorFila; n += 1) {
          asientos.push([idSala, letra, n, tipoAsiento]);
        }
      }
      await conn.query('INSERT INTO Asiento (id_sala, fila, numero, tipo) VALUES ?', [asientos]);
    }

    await conn.commit();
    return idSala;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

const update = async (id, { nombre, tipo }) => {
  const [result] = await pool.query('UPDATE Sala SET nombre = ?, tipo = ? WHERE id_sala = ?', [
    nombre,
    tipo,
    id,
  ]);
  return result.affectedRows;
};

// Borra los asientos y la sala juntos. El controlador ya verificó que no tenga funciones.
const remove = async (id) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM Asiento WHERE id_sala = ?', [id]);
    const [result] = await conn.query('DELETE FROM Sala WHERE id_sala = ?', [id]);
    await conn.commit();
    return result.affectedRows;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

module.exports = { getAll, getById, existeNombre, create, update, remove };
