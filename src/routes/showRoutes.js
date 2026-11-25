const express = require('express');
const router = express.Router();
const showController = require('../controllers/showController');
const soloAdmin = require('../middlewares/soloAdmin');

// '/inventory' debe ir antes de '/:id'.
router.get('/inventory', showController.inventario);
router.get('/:id', showController.obtenerFuncion);

router.post('/', soloAdmin, showController.crearFuncion);
router.put('/:id', soloAdmin, showController.actualizarFuncion);
router.patch('/:id/estado', soloAdmin, showController.cambiarEstado);
router.delete('/:id', soloAdmin, showController.eliminarFuncion);

module.exports = router;
