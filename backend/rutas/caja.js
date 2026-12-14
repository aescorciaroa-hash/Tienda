// Caja y cierres
const express = require('express');
const router = express.Router();
const { obtenerCaja, obtenerCierres, cerrarCaja } = require('../controladores/caja');

router.get('/', obtenerCaja);
router.get('/cierres', obtenerCierres);
router.post('/cierre', cerrarCaja);

module.exports = router;
