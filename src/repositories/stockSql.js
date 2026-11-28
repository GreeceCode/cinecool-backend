const pool = require('../config/db');

// Fragmentos SQL compartidos del módulo de inventario.
// Usan el mismo criterio de "estado" que reports.repository y auditHistoryRepository de main.
const ESTADOS_INACTIVOS = "('cancelada', 'inactiva', 'eliminada', '0')";

const CAPACIDAD = '(SELECT COUNT(*) FROM Asiento a WHERE a.id_sala = f.id_sala)';
const FECHA_HORA = "DATE_FORMAT(f.fecha_hora, '%Y-%m-%dT%H:%i:%s')";

// Una función está activa mientras Funcion.estado no sea 0/cancelada/inactiva/eliminada.
const FUNCION_ACTIVA = `LOWER(COALESCE(f.estado, '1')) NOT IN ${ESTADOS_INACTIVOS}`;

// Todas las filas de DetalleCompra de la función (incluye compras canceladas).
// Sirve para proteger el historial: no se borra ni se cambia de sala si hay registros.
const DETALLES = '(SELECT COUNT(*) FROM DetalleCompra dx WHERE dx.id_funcion = f.id_funcion)';

// Entradas vendidas = DetalleCompra de compras NO canceladas.
// Compra.estado lo agrega el equipo de reportes; si aún no existe, se cuentan todas.
let compraTieneEstado = false;
const vendidosSql = async () => {
  if (!compraTieneEstado) {
    const [rows] = await pool.query("SHOW COLUMNS FROM Compra LIKE 'estado'");
    compraTieneEstado = rows.length > 0;
  }
  const filtro = compraTieneEstado
    ? `AND dc.id_compra IN (SELECT c.id_compra FROM Compra c
         WHERE LOWER(COALESCE(c.estado, 'activa')) NOT IN ${ESTADOS_INACTIVOS})`
    : '';
  return `(SELECT COUNT(*) FROM DetalleCompra dc WHERE dc.id_funcion = f.id_funcion ${filtro})`;
};

module.exports = { CAPACIDAD, FECHA_HORA, FUNCION_ACTIVA, DETALLES, vendidosSql };
