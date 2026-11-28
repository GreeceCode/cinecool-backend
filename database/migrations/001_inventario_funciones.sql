-- Módulo de Inventario: permite DESACTIVAR funciones sin borrarlas.
-- Usa Funcion.estado (1 = activa, 0 = desactivada), el mismo criterio de "soft delete"
-- que ya usa la auditoría (auditHistoryRepository): las funciones desactivadas
-- aparecen en la pantalla de Auditoría como registros inactivos.
--
-- Se puede ejecutar más de una vez sin error.

USE cinecool_db;

SET @existe := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND LOWER(TABLE_NAME) = 'funcion'
    AND COLUMN_NAME = 'estado'
);
SET @sql := IF(@existe = 0,
  'ALTER TABLE Funcion ADD COLUMN estado TINYINT NOT NULL DEFAULT 1',
  'SELECT ''Funcion.estado ya existe'' AS aviso');
PREPARE migracion FROM @sql;
EXECUTE migracion;
DEALLOCATE PREPARE migracion;

-- Índice para acelerar los filtros por rango de fechas (opcional).
SET @existe_idx := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND LOWER(TABLE_NAME) = 'funcion'
    AND INDEX_NAME = 'idx_funcion_fecha'
);
SET @sql_idx := IF(@existe_idx = 0,
  'CREATE INDEX idx_funcion_fecha ON Funcion (fecha_hora)',
  'SELECT ''idx_funcion_fecha ya existe'' AS aviso');
PREPARE migracion_idx FROM @sql_idx;
EXECUTE migracion_idx;
DEALLOCATE PREPARE migracion_idx;
