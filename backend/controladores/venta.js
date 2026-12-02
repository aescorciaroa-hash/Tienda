const servicio = require('../servicios/venta');

// POST /api/ventas  { items: [{ productId, quantity }] }
exports.registrarVenta = async (req, res) => {
  res.status(201).json(await servicio.registrar(req.body.items));
};
