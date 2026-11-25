const express = require('express');
const router = express.Router();
const salaController = require('../controllers/salaController');
const soloAdmin = require('../middlewares/soloAdmin');

router.get('/', salaController.listarSalas);
router.get('/:id', salaController.obtenerSala);

router.post('/', soloAdmin, salaController.crearSala);
router.put('/:id', soloAdmin, salaController.actualizarSala);
router.delete('/:id', soloAdmin, salaController.eliminarSala);

module.exports = router;
