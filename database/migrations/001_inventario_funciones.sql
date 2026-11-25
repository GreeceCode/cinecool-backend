-- Módulo de Inventario: permite DESACTIVAR funciones sin borrarlas
-- (las funciones con entradas vendidas no se pueden eliminar, solo desactivar).
-- Ejecutar UNA sola vez sobre la base cinecool_db.

ALTER TABLE Funcion
  ADD COLUMN activa TINYINT(1) NOT NULL DEFAULT 1;

-- Acelera los filtros por rango de fechas y las consultas de inventario.
CREATE INDEX idx_funcion_fecha ON Funcion (fecha_hora);
