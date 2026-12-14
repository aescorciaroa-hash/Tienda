// Recibe ingresos y gastos
const servicio = require('../servicios/transaccion');
const atomico = require('../servicios/atomico');

exports.obtenerTransacciones = async (req, res) => {
  res.json(await servicio.listar());
};

exports.crearTransaccion = async (req, res) => {
  // El número de factura solo lo asigna el sistema al registrar una venta
  const { numeroFactura, ...datos } = req.body;
  res.status(201).json(await atomico(() => servicio.crear(datos)));
};

exports.eliminarTransaccion = async (req, res) => {
  const transaccion = await servicio.eliminar(req.params.id);
  if (!transaccion) return res.status(404).json({ error: 'Transacción no encontrada' });
  res.json({ mensaje: 'Transacción eliminada' });
};
