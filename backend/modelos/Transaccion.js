// Detalles de cada movimiento
const mongoose = require('mongoose');
const comoJSON = require('./comoJSON');
const { porTienda } = require('../tenant');

const CATEGORIAS = [
  'venta', 'compra_proveedor', 'gasto_operativo', 'otro_ingreso', 'compra_inventario',
  'pago_proveedor', 'servicio_publico', 'nomina', 'otro_gasto', 'abono_fiado'
];

// Producto vendido dentro de una transacción de venta
const itemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Producto' },
  name: String, // se guarda el nombre por si luego el producto se borra
  quantity: Number,
  price: Number
}, { _id: false, id: false });

const transaccionSchema = new mongoose.Schema({
  type: { type: String, enum: ['income', 'expense'], required: true },
  category: { type: String, enum: CATEGORIAS, required: true },
  amount: { type: Number, required: true, min: 0 },
  description: { type: String, default: '' },
  date: { type: Date, default: Date.now },
  numeroFactura: String, // solo en ventas, ej. "FAC-000012"
  amountReceived: Number,
  change: Number,
  items: { type: [itemSchema], default: undefined }
}, { toJSON: comoJSON });

// Pertenece a una tienda: todas las consultas se filtran por la tienda actual
transaccionSchema.plugin(porTienda);

module.exports = mongoose.model('Transaccion', transaccionSchema, 'transacciones');
