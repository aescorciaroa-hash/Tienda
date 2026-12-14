// Resumen del cierre de caja
const mongoose = require('mongoose');
const comoJSON = require('./comoJSON');
const { porTienda } = require('../tenant');

// Registro de cada cierre de caja: lo que el sistema esperaba, lo que se contó
// y con cuánto efectivo queda la caja para el siguiente turno.
const cierreSchema = new mongoose.Schema({
  date: { type: Date, default: Date.now },
  usuario: String,                 // nombre de quien hizo el cierre
  ingresos: { type: Number, default: 0 },  // entradas desde el cierre anterior
  gastos: { type: Number, default: 0 },    // salidas desde el cierre anterior
  efectivoEsperado: { type: Number, required: true },
  efectivoContado: { type: Number, required: true },
  diferencia: { type: Number, required: true },   // contado - esperado (negativo = faltante)
  retirado: { type: Number, required: true },     // contado - nuevaBase
  nuevaBase: { type: Number, required: true }
}, { toJSON: comoJSON });

// Pertenece a una tienda: todas las consultas se filtran por la tienda actual
cierreSchema.plugin(porTienda);

module.exports = mongoose.model('Cierre', cierreSchema, 'cierres');
