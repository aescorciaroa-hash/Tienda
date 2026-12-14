// Administración de tiendas
const express = require('express');
const router = express.Router();
const c = require('../controladores/plataforma');

// Solo el dueño de la plataforma (montado con permitir('superadmin') en server.js)
router.get('/tiendas', c.listar);
router.post('/tiendas', c.crear);
router.put('/tiendas/:id', c.actualizar);
router.post('/tiendas/:id/pagos', c.registrarPago);
router.put('/tiendas/:id/administrador', c.cambiarAdministrador);
router.get('/planes', c.planes);
router.post('/planes', c.crearPlan);
router.put('/planes/:id', c.actualizarPlan);

module.exports = router;
