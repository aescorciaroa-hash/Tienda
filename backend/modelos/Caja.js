// Efectivo disponible
const mongoose = require('mongoose');
const comoJSON = require('./comoJSON');
const { porTienda } = require('../tenant');

// Documento único con el efectivo en caja.
// Sube con cada ingreso y baja con cada gasto.
const cajaSchema = new mongoose.Schema({
  baseEfectivo: { type: Number, default: 0 }
}, { toJSON: comoJSON });

// Pertenece a una tienda: todas las consultas se filtran por la tienda actual
cajaSchema.plugin(porTienda);

module.exports = mongoose.model('Caja', cajaSchema);
