// Ajustes de la tienda
const express = require('express');
const router = express.Router();
const { obtenerConfiguracion, actualizarConfiguracion } = require('../controladores/configuracion');
const { permitir } = require('../middleware/auth');

router.get('/', obtenerConfiguracion); // admin y empleado
router.put('/', permitir('admin'), actualizarConfiguracion);

module.exports = router;
