const express = require('express');
const router = express.Router();
const movieController = require('../controllers/movieController');
const soloAdmin = require('../middlewares/soloAdmin');

router.get('/', movieController.listarPeliculas);
router.get('/cartelera', movieController.listarCartelera);
// Debe ir antes de '/:id' para que "search" no se interprete como un id.
router.get('/search', movieController.buscarPorFechas);
router.get('/genero/:genero', movieController.buscarPorGenero);
router.get('/:id', movieController.obtenerDetalle);

router.post('/', soloAdmin, movieController.crearPelicula);
router.put('/:id', soloAdmin, movieController.actualizarPelicula);
router.delete('/:id', soloAdmin, movieController.eliminarPelicula);

module.exports = router;
