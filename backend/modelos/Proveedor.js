// Contacto y compras
const mongoose = require('mongoose');
const comoJSON = require('./comoJSON');
const { porTienda } = require('../tenant');

// Movimiento con un proveedor.
// 'compra' = compra pagada de contado (sale dinero de caja en ese momento).
// 'deuda' / 'abono' = registros antiguos del modelo a crédito (se conservan para el historial).
const movimientoSchema = new mongoose.Schema({
  type: { type: String, enum: ['compra', 'abono', 'deuda'], required: true },
  amount: { type: Number, required: true, min: 0 },
  descripcion: { type: String, default: '', trim: true, maxlength: 160 },
  date: { type: Date, default: Date.now }
}, { toJSON: comoJSON });

const proveedorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  telefono: { type: String, default: '', trim: true, maxlength: 40 },
  notas: { type: String, default: '', trim: true, maxlength: 200 }, // qué le compramos, días de visita, etc.
  amount: { type: Number, default: 0, min: 0 }, // saldo pendiente (solo datos antiguos a crédito)
  dueDate: Date,
  history: [movimientoSchema] // el más reciente primero
}, { toJSON: comoJSON });

// Pertenece a una tienda: todas las consultas se filtran por la tienda actual
proveedorSchema.plugin(porTienda);

module.exports = mongoose.model('Proveedor', proveedorSchema, 'proveedores');
