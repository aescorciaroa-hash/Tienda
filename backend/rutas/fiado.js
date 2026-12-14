// Ventas fiadas
const express = require('express');
const router = express.Router();
const { obtenerResumen, crearCliente, fiar } = require('../controladores/cliente');

// Admin y empleado: fiar desde la Caja
router.get('/clientes', obtenerResumen);
router.post('/clientes', crearCliente);
router.post('/clientes/:id', fiar);

module.exports = router;
