// Responde sobre pagos del plan
const servicio = require('../servicios/suscripcion');
const { tiendaActual } = require('../tenant');

// GET /api/suscripcion  -> plan, estado, planes disponibles y pagos
exports.resumen = async (req, res) => res.json(await servicio.resumen(tiendaActual()));

// POST /api/suscripcion/pagar  { planId?, meses, urlRetorno }
exports.pagar = async (req, res) => {
  const { planId, meses, urlRetorno } = req.body;
  let retorno;
  try {
    retorno = new URL(String(urlRetorno));
    if (!['http:', 'https:'].includes(retorno.protocol)) throw new Error();
  } catch {
    return res.status(400).json({ error: 'Dirección de retorno inválida' });
  }
  res.json(await servicio.iniciarPago(tiendaActual(), { planId, meses }, retorno.toString()));
};

// POST /api/suscripcion/confirmar  { id }  (al volver de Wompi)
exports.confirmar = async (req, res) => {
  if (!req.body.id) return res.status(400).json({ error: 'Falta el id de la transacción' });
  res.json(await servicio.confirmar(tiendaActual(), String(req.body.id)));
};

// POST /api/suscripcion/simular  { referencia, aprobado }  (solo modo demostración)
exports.simular = async (req, res) => {
  res.json(await servicio.simular(tiendaActual(), String(req.body.referencia || ''), req.body.aprobado !== false));
};

// GET /api/suscripcion/pago/:referencia
exports.estadoPago = async (req, res) => {
  const pago = await servicio.estadoPago(tiendaActual(), req.params.referencia);
  if (!pago) return res.status(404).json({ error: 'Pago no encontrado' });
  res.json(pago);
};
