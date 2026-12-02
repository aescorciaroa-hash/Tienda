const express = require('express');
const router = express.Router();
const { buscar, planes, registro, webhookWompi } = require('../controladores/publico');
const limitar = require('../middleware/limite');

// Registro de tiendas: máximo 3 por hora y 10 por día desde la misma conexión
const registroHora = limitar({ ventanaMs: 60 * 60 * 1000, max: 3, mensaje: 'Se crearon demasiadas tiendas desde esta conexión.' });
const registroDia = limitar({ ventanaMs: 24 * 60 * 60 * 1000, max: 10, mensaje: 'Se crearon demasiadas tiendas desde esta conexión hoy.' });
// Buscador: 60 búsquedas por minuto por conexión
const busquedas = limitar({ ventanaMs: 60 * 1000, max: 60, mensaje: 'Estás buscando muy rápido.' });

// Sin iniciar sesión
router.get('/buscar', busquedas, buscar);
router.get('/planes', planes);
router.post('/registro', registroDia, registroHora, registro);
router.post('/wompi/webhook', webhookWompi); // lo protege la firma de Wompi

module.exports = router;
