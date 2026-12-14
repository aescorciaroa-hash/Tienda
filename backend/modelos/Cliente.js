// Deuda e historial del cliente
const mongoose = require('mongoose');
const comoJSON = require('./comoJSON');
const { porTienda } = require('../tenant');

// Lo que se llevó fiado (para resolver reclamos): producto, cantidad y precio de ese día
const itemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Producto' }, // vacío si no estaba en inventario
  name: { type: String, required: true, trim: true, maxlength: 120 },
  quantity: { type: Number, required: true, min: 0 },
  price: { type: Number, required: true, min: 0 } // precio unitario
}, { _id: false, id: false });

// Anotación del cuaderno: 'fiado' aumenta la deuda, 'abono' la reduce
const movimientoSchema = new mongoose.Schema({
  type: { type: String, enum: ['abono', 'fiado'], required: true },
  amount: { type: Number, required: true, min: 0 },
  items: { type: [itemSchema], default: undefined }, // solo en fiados con detalle
  nota: { type: String, default: '', trim: true, maxlength: 200 },
  usuario: String, // quién lo anotó
  date: { type: Date, default: Date.now }
}, { toJSON: comoJSON });

const clienteSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  telefono: { type: String, default: '', trim: true, maxlength: 40 },
  amount: { type: Number, default: 0, min: 0 }, // deuda actual
  lastUpdated: { type: Date, default: Date.now },
  history: [movimientoSchema] // el más reciente primero
}, { toJSON: comoJSON });

// Pertenece a una tienda: todas las consultas se filtran por la tienda actual
clienteSchema.plugin(porTienda);

module.exports = mongoose.model('Cliente', clienteSchema);
