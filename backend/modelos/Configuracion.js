// Ajustes de la tienda
const mongoose = require('mongoose');
const comoJSON = require('./comoJSON');
const { porTienda } = require('../tenant');

// Documento único con la configuración de la tienda (datos de la factura, alertas, etc.)
const configuracionSchema = new mongoose.Schema({
  // Datos del negocio (encabezado de la factura)
  nombreTienda: { type: String, default: 'Mi Tienda', trim: true, maxlength: 80 },
  logo: { type: String, default: '' }, // imagen en formato data URL (la app la reduce antes de subirla)
  nit: { type: String, default: '', trim: true, maxlength: 40 },
  direccion: { type: String, default: '', trim: true, maxlength: 120 },
  telefono: { type: String, default: '', trim: true, maxlength: 40 },
  email: { type: String, default: '', trim: true, maxlength: 80 },

  // Factura / ticket
  prefijoFactura: { type: String, default: 'FAC', trim: true, maxlength: 10 },
  siguienteFactura: { type: Number, default: 1, min: 1 },
  mostrarIva: { type: Boolean, default: false },
  porcentajeIva: { type: Number, default: 19, min: 0, max: 100 },
  mensajePie: { type: String, default: '¡Gracias por su compra!', trim: true, maxlength: 200 },
  mostrarOperador: { type: Boolean, default: true },
  mostrarCodigoBarras: { type: Boolean, default: true },

  // Módulos opcionales
  moduloFiados: { type: Boolean, default: false },

  // Inventario y alertas
  stockMinimo: { type: Number, default: 5, min: 0 },
  diasAlertaVencimiento: { type: Number, default: 15, min: 1, max: 365 },
  limiteFiado: { type: Number, default: 50000, min: 0 }
}, { toJSON: comoJSON });

// Pertenece a una tienda: todas las consultas se filtran por la tienda actual
configuracionSchema.plugin(porTienda);

module.exports = mongoose.model('Configuracion', configuracionSchema, 'configuracion');
