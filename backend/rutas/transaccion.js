// Ingresos y gastos
const express = require('express');
const router = express.Router();
const { obtenerTransacciones, crearTransaccion, eliminarTransaccion } = require('../controladores/transaccion');

router.get('/', obtenerTransacciones);
router.post('/', crearTransaccion);
router.delete('/:id', eliminarTransaccion);

module.exports = router;
