// Clientes y abonos
const express = require('express');
const router = express.Router();
const { obtenerClientes, crearCliente, abonar, actualizarCliente, eliminarCliente, guardarAcceso, quitarAcceso } = require('../controladores/cliente');

// Solo administrador (montado con soloAdmin en server.js)
router.get('/', obtenerClientes);
router.post('/', crearCliente);
router.post('/:id/abonos', abonar);
router.put('/:id', actualizarCliente);
router.put('/:id/acceso', guardarAcceso);
router.delete('/:id/acceso', quitarAcceso);
router.delete('/:id', eliminarCliente);

module.exports = router;
