const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

app.use(cors());
app.use(express.json());

// 1. Importación única de Rutas
const authRouter = require('./routers/authRouter');
const movieRoutes = require('./routes/movieRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const showRoutes = require('./routes/showRoutes');
const salaRoutes = require('./routes/salaRoutes');

// 2. Montaje de Rutas
app.use('/api/auth', authRouter);
app.use('/api/movies', movieRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/shows', showRoutes);
app.use('/api/salas', salaRoutes);

const PORT = process.env.PORT || 4000;

app.get('/', (req, res) => {
    res.json({ message: '¡API de CineCool funcionando correctamente con el Patrón de Repositorio!' });
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
});