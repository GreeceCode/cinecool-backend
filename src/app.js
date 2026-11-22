const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRouter = require('./routers/authRouter');
const auditHistoryRouter = require('./routers/auditHistoryRouter');
const inicializarUsuarios = require('./config/initUsers'); // <--- 1. Importas el archivo que creamos

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRouter);
app.use('/api', auditHistoryRouter);

PORT = process.env.PORT || 4000;

app.get('/', (req, res) => {
    res.json({ message: '¡API de CineCool funcionando correctamente con el Patrón de Repositorio!' });
});

// <--- 2. Ejecutamos la creación de roles al encender el servidor y conectar la BD
app.listen(PORT, async () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
    await inicializarUsuarios(); 
});