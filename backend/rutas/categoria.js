// Categorías
const express = require('express');
const router = express.Router();
const { obtenerCategorias, crearCategoria, eliminarCategoria } = require('../controladores/categoria');
const { permitir } = require('../middleware/auth');

const soloAdmin = permitir('admin');

router.get('/', obtenerCategorias); // admin y empleado
router.post('/', soloAdmin, crearCategoria);
router.delete('/:nombre', soloAdmin, eliminarCategoria);

module.exports = router;
