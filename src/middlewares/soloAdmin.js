const { verificarRol } = require('./authMiddleware');

// Protege las operaciones de escritura del módulo de inventario.
// Por defecto NO bloquea (para no romper el flujo actual del front).
// Para exigir rol admin: REQUIRE_ADMIN=true en el .env
// (el front envía la cabecera x-user-rol con el rol del usuario logueado).
const ROLES_ADMIN = (process.env.ADMIN_ROLES || 'admin,administrador').split(',');

const soloAdmin =
  process.env.REQUIRE_ADMIN === 'true'
    ? verificarRol(ROLES_ADMIN)
    : (req, res, next) => next();

module.exports = soloAdmin;
