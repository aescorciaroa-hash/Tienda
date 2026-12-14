// Recibe el carrito y el pago
const servicio = require('../servicios/venta');
const atomico = require('../servicios/atomico');

// POST /api/ventas  { items: [{ productId, quantity }] }
exports.registrarVenta = async (req, res) => {
  res.status(201).json(await atomico(async () => servicio.registrar(req.body.items, req.body.amountReceived)));
};
