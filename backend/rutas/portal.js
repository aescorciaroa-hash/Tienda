// Cuenta del cliente
const express = require('express');
const router = express.Router();
const { tienda, cuenta, catalogo } = require('../controladores/portal');

router.get('/tienda', tienda);
router.get('/cuenta', cuenta);
router.get('/catalogo', catalogo);

module.exports = router;
