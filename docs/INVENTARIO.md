# Módulo de Inventario de Películas, Funciones y Filtros

## Puesta en marcha
1. Ejecutar **una vez** `database/migrations/001_inventario_funciones.sql` (agrega `Funcion.activa` y un índice por fecha).
2. `npm run dev` (puerto 4000).

## Endpoints

### Búsqueda por fechas
`GET /api/movies/search?fechaInicio=2026-11-24&fechaFin=2026-11-30[&genero=Drama][&q=dune]`
- Fechas `YYYY-MM-DD`, ambos extremos inclusive. Basta con enviar una (rango abierto).
- Devuelve películas con funciones **activas** en el rango, cada una con su arreglo `funciones`
  (`id_funcion, fecha_hora, precio, sala, tipo_sala, asientos_disponibles`), `proxima_funcion` y `precio_desde`.
- 400 si faltan ambas fechas, el formato es inválido (p. ej. 2026-02-31) o `fechaInicio > fechaFin`.

### Inventario / aforo
`GET /api/shows/inventory?fechaInicio=&fechaFin=&id_pelicula=&id_sala=&incluirInactivas=true`
- Respuesta: `{ resumen, funciones[] }`.
- Cada función: `capacidad` (asientos de la sala), `vendidos` (filas de DetalleCompra), `disponibles`,
  `ocupacion_pct` y `estado_stock` (`disponible | agotada | sin_asientos`).
- El stock se calcula en vivo; **no** se usa `Funcion.asientos_disponibles` porque el checkout no lo descuenta.

### Funciones (CRUD)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/shows/:id` | Detalle con stock |
| POST | `/api/shows` | Crear `{ id_pelicula, id_sala, fecha_hora, precio }` |
| PUT | `/api/shows/:id` | Modificar |
| PATCH | `/api/shows/:id/estado` | `{ "activa": true/false }` activar / desactivar |
| DELETE | `/api/shows/:id` | Eliminar (solo si no tiene entradas vendidas) |

Reglas: la sala no puede tener otra función activa que se traslape (duración de la película + 15 min de limpieza → 409);
no se programan funciones en el pasado ni antes del estreno; con entradas vendidas no se puede cambiar sala ni película.

### Salas (CRUD)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/salas` | Lista con `capacidad` (asientos) y nº de funciones |
| GET | `/api/salas/:id` | Detalle |
| POST | `/api/salas` | `{ nombre, tipo, filas?, asientos_por_fila? }` — con filas/asientos genera la grilla A1, A2… en transacción |
| PUT | `/api/salas/:id` | Cambiar nombre / tipo |
| DELETE | `/api/salas/:id` | Solo si no tiene funciones (borra también sus asientos) |

### Películas (CRUD existente, reforzado)
`DELETE /api/movies/:id` ahora responde 409 si la película tiene entradas vendidas y, si no, borra sus funciones y la película en una transacción.
La cartelera y el detalle de película solo muestran funciones activas y con stock real.

## Seguridad opcional
`REQUIRE_ADMIN=true` en `.env` exige rol admin (cabecera `x-user-rol`, que el front ya envía) en las operaciones de escritura.
