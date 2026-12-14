// Pagos del plan
const express = require('express');
const router = express.Router();
const c = require('../controladores/suscripcion');

// Solo el administrador de la tienda (también si la suscripción está vencida, para poder pagar)
router.get('/', c.resumen);
router.post('/pagar', c.pagar);
router.post('/confirmar', c.confirmar);
router.post('/simular', c.simular);
router.get('/pago/:referencia', c.estadoPago);

module.exports = router;
