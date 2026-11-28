# Módulo de Inventario de Películas, Funciones y Filtros

## Puesta en marcha
1. Ejecutar `database/migrations/001_inventario_funciones.sql` (agrega `Funcion.estado`; se puede repetir sin error).
2. `npm install` y `npm run dev` (puerto 4000).

## Permisos
Las operaciones de escritura (crear, modificar, desactivar, eliminar) usan el middleware oficial
`verificarRol(['admin'])` de `src/middlewares/authMiddleware.js`. El front envía la cabecera `x-user-rol`
automáticamente (interceptor de `src/services/api.js`). Las consultas (GET) son públicas.

## Endpoints

### Búsqueda por fechas
`GET /api/movies/search?fechaInicio=2026-11-24&fechaFin=2026-11-30[&genero=Drama][&q=dune]`
- Fechas `YYYY-MM-DD`, ambos extremos inclusive. Basta con enviar una (rango abierto).
- Devuelve las películas con funciones **activas** en el rango, cada una con su arreglo `funciones`
  (`id_funcion, fecha_hora, precio, sala, tipo_sala, asientos_disponibles`), `proxima_funcion` y `precio_desde`.
- 400 si faltan ambas fechas, el formato es inválido (p. ej. 2026-02-31) o `fechaInicio > fechaFin`.

### Inventario / aforo
`GET /api/shows/inventory?fechaInicio=&fechaFin=&id_pelicula=&id_sala=&incluirInactivas=true`
- Respuesta: `{ resumen, funciones[] }`.
- Cada función: `capacidad` (asientos registrados de la sala), `vendidos` (DetalleCompra de compras no canceladas),
  `disponibles`, `ocupacion_pct` y `estado_stock` (`disponible | agotada | sin_asientos`).
- El stock se calcula en vivo; no se usa `Funcion.asientos_disponibles`, porque el checkout no lo descuenta.
  Las compras canceladas (`Compra.estado`) no cuentan como vendidas, igual que en los reportes.

### Funciones (CRUD)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/shows/:id` | Detalle con stock |
| POST | `/api/shows` | Crear `{ id_pelicula, id_sala, fecha_hora, precio }` (admin) |
| PUT | `/api/shows/:id` | Modificar (admin) |
| PATCH | `/api/shows/:id/estado` | `{ "activa": true/false }` activar / desactivar (admin) |
| DELETE | `/api/shows/:id` | Eliminar, solo si no tiene entradas registradas (admin) |

Reglas: la sala no puede tener otra función activa que se traslape (duración de la película + 15 min de limpieza → 409);
no se programan funciones en el pasado ni antes del estreno; con entradas registradas no se cambia sala ni película
ni se elimina (se desactiva).

### Salas (CRUD)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/salas` | Lista con `capacidad` (asientos) y nº de funciones |
| GET | `/api/salas/:id` | Detalle |
| POST | `/api/salas` | `{ nombre, tipo, filas?, asientos_por_fila? }`; con filas/asientos genera la grilla A1, A2… (admin) |
| PUT | `/api/salas/:id` | Cambiar nombre / tipo (admin) |
| DELETE | `/api/salas/:id` | Solo si no tiene funciones; borra también sus asientos (admin) |

### Películas (CRUD existente, reforzado)
`DELETE /api/movies/:id` responde 409 si la película tiene entradas registradas y, si no, borra sus funciones
y la película en una transacción. Escritura solo para admin.
La cartelera y el detalle solo muestran funciones activas y con stock real.
