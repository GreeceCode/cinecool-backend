// Fragmentos SQL compartidos para calcular el stock REAL de una función.
// No se usa Funcion.asientos_disponibles porque el checkout no lo descuenta:
//   capacidad  = asientos que tiene la sala
//   vendidos   = filas de DetalleCompra de esa función (una por asiento)
const CAPACIDAD = '(SELECT COUNT(*) FROM Asiento a WHERE a.id_sala = f.id_sala)';
const VENDIDOS = '(SELECT COUNT(*) FROM DetalleCompra dc WHERE dc.id_funcion = f.id_funcion)';
const FECHA_HORA = "DATE_FORMAT(f.fecha_hora, '%Y-%m-%dT%H:%i:%s')";

module.exports = { CAPACIDAD, VENDIDOS, FECHA_HORA };
