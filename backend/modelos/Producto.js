// Precio, costo y cantidad
const mongoose = require('mongoose');
const comoJSON = require('./comoJSON');
const { porTienda } = require('../tenant');

const productoSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  quantity: { type: Number, default: 0, min: 0 }, // stock: nunca negativo
  price: { type: Number, required: true, min: 0 },
  cost: { type: Number, default: 0, min: 0 },
  expiryDate: String, // 'AAAA-MM-DD', tal como lo entrega el campo de fecha del formulario
  category: String,   // nombre de la categoría
  imagen: { type: String, default: '' } // foto en formato data URL (la app la reduce antes de subirla)
}, { toJSON: comoJSON });

// Pertenece a una tienda: todas las consultas se filtran por la tienda actual
productoSchema.plugin(porTienda);

module.exports = mongoose.model('Producto', productoSchema);
