// Renueva planes y procesa pagos
// Suscripción de las tiendas: precios, pagos en línea (Wompi) y registro automático de pagos.
const crypto = require('node:crypto');
const Tienda = require('../modelos/Tienda');
const Plan = require('../modelos/Plan');
const PagoSuscripcion = require('../modelos/PagoSuscripcion');

const error = (mensaje, status = 400) => Object.assign(new Error(mensaje), { status });

/* ---------------- Wompi ---------------- */

const wompi = () => ({
  publica: process.env.WOMPI_PUBLIC_KEY || '',
  integridad: process.env.WOMPI_INTEGRITY_SECRET || '',
  eventos: process.env.WOMPI_EVENTS_SECRET || '',
  api: (process.env.WOMPI_PUBLIC_KEY || '').startsWith('pub_prod_')
    ? 'https://production.wompi.co/v1'
    : 'https://sandbox.wompi.co/v1',
});

/** ¿Hay pasarela real configurada? Si no, se usa el modo demostración. */
exports.pasarelaConfigurada = () => {
  const w = wompi();
  return !!(w.publica && w.integridad);
};

const sha256 = (texto) => crypto.createHash('sha256').update(texto).digest('hex');

/* ---------------- Precios ---------------- */

// Pagar 12 meses cuesta 10 (2 meses gratis)
exports.precio = (plan, meses) => plan.precioMensual * (meses === 12 ? 10 : meses);

/* ---------------- Extender la suscripción ---------------- */

/**
 * Registra un pago en la tienda y extiende "pagado hasta".
 * Si todavía tenía tiempo pagado, los meses se suman desde esa fecha; si no, desde hoy.
 */
exports.extender = async (tienda, { meses, monto, metodo = 'manual', referencia, nota = '', planId }) => {
  const hoy = new Date();
  // (si paga durante la prueba gratis, conserva los días de prueba que le quedan)
  const desde = tienda.pagadoHasta && tienda.pagadoHasta > hoy ? new Date(tienda.pagadoHasta) : hoy;
  const hasta = new Date(desde);
  hasta.setMonth(hasta.getMonth() + meses);

  tienda.pagadoHasta = hasta;
  tienda.activa = true;
  tienda.enPrueba = false;
  if (planId) tienda.planId = planId;
  tienda.pagos.unshift({ monto, meses, nota, metodo, referencia, desde, hasta });
  await tienda.save();
  return tienda;
};

/* ---------------- Pago en línea ---------------- */

/** Crea el pedido de pago y devuelve a dónde ir a pagar */
exports.iniciarPago = async (tiendaId, { planId, meses }, urlRetorno) => {
  const tienda = await Tienda.findById(tiendaId);
  if (!tienda) throw error('Tienda no encontrada', 404);
  const plan = await Plan.findById(planId || tienda.planId);
  if (!plan || (!plan.activo && String(plan._id) !== String(tienda.planId))) throw error('Elige un plan disponible');
  const m = Number(meses);
  if (![1, 3, 6, 12].includes(m)) throw error('Elige 1, 3, 6 o 12 meses');

  const monto = exports.precio(plan, m);
  if (!(monto > 0)) throw error('Este plan no tiene precio configurado');
  const montoCentavos = Math.round(monto * 100);
  const referencia = `MTP-${String(tienda._id).slice(-6)}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`.toUpperCase();
  const real = exports.pasarelaConfigurada();

  await PagoSuscripcion.create({
    referencia, tiendaId: tienda._id, planId: plan._id, meses: m, montoCentavos,
    pasarela: real ? 'wompi' : 'demo',
  });

  if (!real) return { modo: 'demo', referencia, monto, plan: plan.nombre, meses: m };

  const w = wompi();
  const firma = sha256(`${referencia}${montoCentavos}COP${w.integridad}`);
  const url = new URL('https://checkout.wompi.co/p/');
  url.searchParams.set('public-key', w.publica);
  url.searchParams.set('currency', 'COP');
  url.searchParams.set('amount-in-cents', String(montoCentavos));
  url.searchParams.set('reference', referencia);
  url.searchParams.set('signature:integrity', firma);
  url.searchParams.set('redirect-url', urlRetorno);
  return { modo: 'wompi', referencia, monto, url: url.toString() };
};

/** Aprueba un pedido una sola vez (aunque lleguen el webhook y la confirmación al mismo tiempo) */
async function aprobar(referencia, { idTransaccion, metodo } = {}) {
  const pago = await PagoSuscripcion.findOneAndUpdate(
    { referencia, estado: 'pendiente' },
    { estado: 'aprobado', idTransaccion, metodo, resueltoEl: new Date() },
    { returnDocument: 'after' }
  );
  if (!pago) return PagoSuscripcion.findOne({ referencia }); // ya estaba resuelto
  const tienda = await Tienda.findById(pago.tiendaId);
  const plan = await Plan.findById(pago.planId);
  await exports.extender(tienda, {
    meses: pago.meses,
    monto: pago.montoCentavos / 100,
    metodo: pago.pasarela,
    referencia,
    nota: `Pago en línea · ${plan?.nombre ?? 'plan'}${metodo ? ` · ${metodo}` : ''}`,
    planId: pago.planId,
  });
  return pago;
}

async function rechazar(referencia, { idTransaccion, metodo } = {}) {
  await PagoSuscripcion.updateOne(
    { referencia, estado: 'pendiente' },
    { estado: 'rechazado', idTransaccion, metodo, resueltoEl: new Date() }
  );
  return PagoSuscripcion.findOne({ referencia });
}

/** Aplica el resultado de una transacción de Wompi (verificando referencia y monto) */
async function aplicarTransaccion(tx) {
  const pago = await PagoSuscripcion.findOne({ referencia: tx.reference });
  if (!pago) return null;
  if (Number(tx.amount_in_cents) !== pago.montoCentavos || tx.currency !== 'COP') {
    console.warn(`Pago ${tx.reference}: el monto no coincide, se ignora`);
    return pago;
  }
  const info = { idTransaccion: tx.id, metodo: tx.payment_method_type };
  if (tx.status === 'APPROVED') return aprobar(tx.reference, info);
  if (['DECLINED', 'VOIDED', 'ERROR'].includes(tx.status)) return rechazar(tx.reference, info);
  return pago; // PENDING: todavía no hay resultado
}

/**
 * Confirmación al volver de Wompi: se consulta la transacción directamente a Wompi
 * (no se confía en lo que diga el navegador).
 */
exports.confirmar = async (tiendaId, idTransaccion) => {
  if (!exports.pasarelaConfigurada()) throw error('No hay pasarela configurada');
  const r = await fetch(`${wompi().api}/transactions/${encodeURIComponent(idTransaccion)}`);
  if (!r.ok) throw error('No se pudo consultar el pago en Wompi', 502);
  const tx = (await r.json()).data;
  const pago = await PagoSuscripcion.findOne({ referencia: tx?.reference, tiendaId });
  if (!pago) throw error('Este pago no pertenece a tu tienda', 404);
  return aplicarTransaccion(tx);
};

/** Webhook de Wompi: verifica la firma del evento y registra el pago automáticamente */
exports.webhook = async (evento) => {
  const w = wompi();
  if (!w.eventos) throw error('Webhook no configurado', 503);
  const props = evento?.signature?.properties ?? [];
  const valor = (ruta) => ruta.split('.').reduce((o, k) => o?.[k], evento.data);
  const cadena = props.map(valor).join('') + evento.timestamp + w.eventos;
  if (sha256(cadena).toUpperCase() !== String(evento?.signature?.checksum || '').toUpperCase()) {
    throw error('Firma inválida', 401);
  }
  if (evento.event === 'transaction.updated' && evento.data?.transaction) {
    await aplicarTransaccion(evento.data.transaction);
  }
};

/** Modo demostración (sin pasarela): aprueba el pago para poder probar todo el flujo */
exports.simular = async (tiendaId, referencia, aprobado = true) => {
  if (exports.pasarelaConfigurada()) throw error('Con la pasarela real activa no se pueden simular pagos', 403);
  const pago = await PagoSuscripcion.findOne({ referencia, tiendaId, pasarela: 'demo' });
  if (!pago) throw error('Pago no encontrado', 404);
  return aprobado ? aprobar(referencia, { metodo: 'DEMO' }) : rechazar(referencia, { metodo: 'DEMO' });
};

exports.estadoPago = (tiendaId, referencia) => PagoSuscripcion.findOne({ referencia, tiendaId });

/** Resumen para el panel de la tienda */
exports.resumen = async (tiendaId) => {
  const tienda = await Tienda.findById(tiendaId);
  const [plan, planes] = await Promise.all([
    tienda.planId ? Plan.findById(tienda.planId) : null,
    Plan.find({ activo: true }).sort({ orden: 1, precioMensual: 1 }),
  ]);
  return {
    estado: tienda.estadoSuscripcion(),
    enPrueba: tienda.enPrueba,
    pagadoHasta: tienda.pagadoHasta ?? null,
    diasGracia: Tienda.DIAS_GRACIA,
    plan,
    planes,
    pagos: tienda.pagos.slice(0, 12),
    pasarela: exports.pasarelaConfigurada() ? 'wompi' : 'demo',
  };
};
