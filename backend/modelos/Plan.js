// Precio y límites del plan
const mongoose = require('mongoose');
const comoJSON = require('./comoJSON');

// Plan de suscripción que ofrece la plataforma (lo administra el dueño de la plataforma)
const planSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true, maxlength: 40 },
  descripcion: { type: String, default: '', trim: true, maxlength: 160 },
  precioMensual: { type: Number, required: true, min: 0 },
  // Límites (null = ilimitado)
  limiteProductos: { type: Number, default: null, min: 0 },
  limiteUsuarios: { type: Number, default: null, min: 1 },   // empleados + administradores
  // Funciones incluidas
  fiados: { type: Boolean, default: false },                 // Base de Fiados + portal para clientes
  buscador: { type: Boolean, default: false },               // aparecer en el buscador público
  caracteristicas: { type: [String], default: [] },          // texto extra para la página de precios
  destacado: { type: Boolean, default: false },              // "Más popular"
  activo: { type: Boolean, default: true },                  // false = ya no se ofrece a tiendas nuevas
  orden: { type: Number, default: 0 }
}, { toJSON: comoJSON });

module.exports = mongoose.model('Plan', planSchema, 'planes');
