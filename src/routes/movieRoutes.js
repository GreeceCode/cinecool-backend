const express = require('express');
const router = express.Router();
const movieController = require('../controllers/movieController');
const { verificarRol } = require('../middlewares/authMiddleware');

router.get('/', movieController.listarPeliculas);
router.get('/cartelera', movieController.listarCartelera);
// Debe ir antes de '/:id' para que "search" no se interprete como un id.
router.get('/search', movieController.buscarPorFechas);
router.get('/genero/:genero', movieController.buscarPorGenero);
router.get('/:id', movieController.obtenerDetalle);

router.post('/', verificarRol(['admin']), movieController.crearPelicula);
router.put('/:id', verificarRol(['admin']), movieController.actualizarPelicula);
router.delete('/:id', verificarRol(['admin']), movieController.eliminarPelicula);

module.exports = router;
