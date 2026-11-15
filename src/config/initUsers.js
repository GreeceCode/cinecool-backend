const bcrypt = require('bcrypt');
const pool = require('./db'); // Tu conexión de db.js

async function crearUsuariosPorDefecto() {
    try {
        const saltRounds = 10;

        // 1. Verificar y crear el perfil de Administrador por defecto
        const [adminRows] = await pool.query('SELECT * FROM Usuario WHERE email = ?', ['admin@cinecool.com']);
        if (adminRows.length === 0) {
            const hashedPasswordAdmin = await bcrypt.hash('Admin2026*', saltRounds);
            await pool.query(
                'INSERT INTO Usuario (nombre, email, password, rol) VALUES (?, ?, ?, ?)',
                ['Administrador CineCool', 'admin@cinecool.com', hashedPasswordAdmin, 'admin']
            );
            console.log('✅ Perfil de Administrador creado por defecto en el código.');
        }

        // 2. Verificar y crear el perfil de Cliente por defecto
        const [clienteRows] = await pool.query('SELECT * FROM Usuario WHERE email = ?', ['cliente@cinecool.com']);
        if (clienteRows.length === 0) {
            const hashedPasswordCliente = await bcrypt.hash('Cliente2026*', saltRounds);
            await pool.query(
                'INSERT INTO Usuario (nombre, email, password, rol) VALUES (?, ?, ?, ?)',
                ['Cliente Frecuente', 'cliente@cinecool.com', hashedPasswordCliente, 'cliente']
            );
            console.log('✅ Perfil de Cliente creado por defecto en el código.');
        }

    } catch (error) {
        console.error('❌ Error al inicializar los usuarios por defecto:', error.message);
    }
}

module.exports = crearUsuariosPorDefecto;