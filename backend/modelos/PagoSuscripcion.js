// Estado del pago en línea
const mongoose = require('mongoose');
const comoJSON = require('./comoJSON');

// Intento de pago en línea de una suscripción (se crea al ir a pagar y se confirma con la pasarela)
const pagoSuscripcionSchema = new mongoose.Schema({
  referencia: { type: String, required: true, unique: true },
  tiendaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tienda', required: true, index: true },
  planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true },
  meses: { type: Number, required: true, min: 1, max: 24 },
  montoCentavos: { type: Number, required: true, min: 0 },
  estado: { type: String, enum: ['pendiente', 'aprobado', 'rechazado'], default: 'pendiente' },
  pasarela: { type: String, enum: ['wompi', 'demo'], required: true },
  idTransaccion: String, // id de la transacción en la pasarela
  metodo: String,        // CARD, PSE, NEQUI…
  creadoEl: { type: Date, default: Date.now },
  resueltoEl: Date
}, { toJSON: comoJSON });

module.exports = mongoose.model('PagoSuscripcion', pagoSuscripcionSchema, 'pagos_suscripcion');
