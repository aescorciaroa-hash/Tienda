// Recibe cambios de tiendas y planes
const servicio = require('../servicios/plataforma');

exports.listar = async (req, res) => res.json(await servicio.listar());
exports.crear = async (req, res) => res.status(201).json(await servicio.crear(req.body));
exports.actualizar = async (req, res) => res.json(await servicio.actualizar(req.params.id, req.body));
exports.registrarPago = async (req, res) => res.json(await servicio.registrarPago(req.params.id, req.body));
exports.cambiarAdministrador = async (req, res) => res.json(await servicio.cambiarAdministrador(req.params.id, req.body));
exports.planes = async (req, res) => res.json(await servicio.planes());
exports.crearPlan = async (req, res) => res.status(201).json(await servicio.crearPlan(req.body));
exports.actualizarPlan = async (req, res) => res.json(await servicio.actualizarPlan(req.params.id, req.body));
