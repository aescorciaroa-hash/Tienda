// Cobro de ventas
const express = require('express');
const router = express.Router();
const { registrarVenta } = require('../controladores/venta');

router.post('/', registrarVenta);

module.exports = router;
