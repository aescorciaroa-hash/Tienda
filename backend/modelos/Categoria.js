// Nombre de la categoría
const mongoose = require('mongoose');
const comoJSON = require('./comoJSON');
const { porTienda } = require('../tenant');

const categoriaSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true }
}, { toJSON: comoJSON });

// Pertenece a una tienda: todas las consultas se filtran por la tienda actual
categoriaSchema.plugin(porTienda);
categoriaSchema.index({ tiendaId: 1, nombre: 1 }, { unique: true });

module.exports = mongoose.model('Categoria', categoriaSchema);
