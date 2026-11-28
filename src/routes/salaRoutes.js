const express = require('express');
const router = express.Router();
const salaController = require('../controllers/salaController');
const { verificarRol } = require('../middlewares/authMiddleware');

router.get('/', salaController.listarSalas);
router.get('/:id', salaController.obtenerSala);

router.post('/', verificarRol(['admin']), salaController.crearSala);
router.put('/:id', verificarRol(['admin']), salaController.actualizarSala);
router.delete('/:id', verificarRol(['admin']), salaController.eliminarSala);

module.exports = router;
