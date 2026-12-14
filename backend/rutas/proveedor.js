// Proveedores y compras
const express = require('express');
const router = express.Router();
const { obtenerProveedores, crearProveedor, registrarCompra, actualizarProveedor, eliminarProveedor } = require('../controladores/proveedor');

router.get('/', obtenerProveedores);
router.post('/', crearProveedor);
router.post('/:id/compras', registrarCompra);
router.put('/:id', actualizarProveedor);
router.delete('/:id', eliminarProveedor);

module.exports = router;
