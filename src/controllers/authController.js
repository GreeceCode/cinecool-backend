const bcrypt = require('bcrypt');
const userRepository = require('../repositories/userRepository');

    // Registro de Usuario con bcrypt.hash y validación de contraseña
    async function register(req, res) {
        try {
            const { nombre, email, password, rol } = req.body;

            if (!nombre || !email || !password) {
                return res.status(400).json({ message: 'Todos los campos son obligatorios.' });
            }

            const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
            if (!passwordRegex.test(password)) {
                return res.status(400).json({ 
                    message: 'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.' 
                });
            }

            const existingUser = await userRepository.findByEmail(email);
            if (existingUser) {
                return res.status(400).json({ message: 'El correo electrónico ya está registrado.' });
            }

            const hashedPassword = await bcrypt.hash(password, 10);

            // Homologado a 'cliente' por defecto
            const newUserId = await userRepository.createUser({
                nombre,
                email,
                password: hashedPassword,
                rol: rol || 'cliente'
            });

            return res.status(201).json({
                message: '¡Usuario registrado exitosamente!',
                userId: newUserId
            });

        } catch (error) {
            console.error("❌ Error detallado en el registro:", error);
            return res.status(500).json({ message: 'Error interno del servidor', error: error.message });
        }
    }

    // Login de Usuario con bcrypt.compare y validación de estado (Soft Delete)
    async function login(req, res) {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({ message: 'El correo y la contraseña son requeridos.' });
            }

            const user = await userRepository.findByEmail(email);
            if (!user) {
                return res.status(404).json({ message: 'Usuario no encontrado.' });
            }

            // Bloquear acceso si el usuario está deshabilitado (Soft Delete)
            if (user.estado === 0) {
                return res.status(403).json({ message: 'Esta cuenta se encuentra deshabilitada.' });
            }

            const userPassword = user.password || user.contrasena;
            const isPasswordValid = await bcrypt.compare(password, userPassword);
            if (!isPasswordValid) {
                return res.status(401).json({ message: 'Contraseña incorrecta.' });
            }

            return res.status(200).json({
                message: '¡Inicio de sesión exitoso!',
                user: {
                    id: user.id_usuario || user.id,
                    nombre: user.nombre,
                    email: user.email,
                    rol: user.rol || 'cliente'
                }
            });

        } catch (error) {
            console.error("❌ Error detallado en el login:", error);
            return res.status(500).json({ message: 'Error interno del servidor', error: error.message });
        }
    }

    module.exports = {
        register,
        login
    };