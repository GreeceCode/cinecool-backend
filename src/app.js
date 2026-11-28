const express = require('express');
const cors = require('cors');
require('dotenv').config();

// 1. Importación única de Rutas e Inicializadores
const authRouter = require('./routers/authRouter');
const auditHistoryRouter = require('./routers/auditHistoryRouter');
const movieRoutes = require('./routes/movieRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const reportsRoutes = require('./routes/reports.routes');
const showRoutes = require('./routes/showRoutes');
const salaRoutes = require('./routes/salaRoutes');
const inicializarUsuarios = require('./config/initUsers');

const app = express();

app.use(cors());
app.use(express.json());

// 2. Montaje de Rutas
app.use('/api/auth', authRouter);
app.use('/api', auditHistoryRouter);
app.use('/api/movies', movieRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/shows', showRoutes);
app.use('/api/salas', salaRoutes);

const PORT = process.env.PORT || 4000;

app.get('/', (req, res) => {
    res.json({ message: '¡API de CineCool funcionando correctamente con el Patrón de Repositorio!' });
});

// 3. Ejecutamos la creación de roles al encender el servidor y conectar la BD
app.listen(PORT, async () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
    await inicializarUsuarios();
});