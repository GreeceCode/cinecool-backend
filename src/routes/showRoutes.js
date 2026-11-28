const express = require('express');
const router = express.Router();
const showController = require('../controllers/showController');
const { verificarRol } = require('../middlewares/authMiddleware');

// '/inventory' debe ir antes de '/:id'.
router.get('/inventory', showController.inventario);
router.get('/:id', showController.obtenerFuncion);

router.post('/', verificarRol(['admin']), showController.crearFuncion);
router.put('/:id', verificarRol(['admin']), showController.actualizarFuncion);
router.patch('/:id/estado', verificarRol(['admin']), showController.cambiarEstado);
router.delete('/:id', verificarRol(['admin']), showController.eliminarFuncion);

module.exports = router;
