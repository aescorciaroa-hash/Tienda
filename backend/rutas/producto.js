// Inventario
const express = require('express');
const router = express.Router();
const { obtenerProductos, crearProducto, actualizarProducto, cambiarCategoria, eliminarProducto } = require('../controladores/producto');
const { permitir } = require('../middleware/auth');

const soloAdmin = permitir('admin');

router.get('/', obtenerProductos); // admin y empleado (el empleado lo necesita para vender)
router.post('/', soloAdmin, crearProducto);
router.patch('/categoria', soloAdmin, cambiarCategoria);
router.put('/:id', soloAdmin, actualizarProducto);
router.delete('/:id', soloAdmin, eliminarProducto);

module.exports = router;
