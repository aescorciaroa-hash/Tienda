// Datos y estado de la tienda
const mongoose = require('mongoose');
const comoJSON = require('./comoJSON');

// Pago de la suscripción que hace la tienda al dueño de la plataforma
const pagoSchema = new mongoose.Schema({
  monto: { type: Number, required: true, min: 0 },
  meses: { type: Number, required: true, min: 1, max: 24 },
  nota: { type: String, default: '', trim: true, maxlength: 160 },
  metodo: { type: String, default: 'manual' }, // manual | wompi | demo
  referencia: String,                          // referencia del pago en línea
  desde: Date, // periodo que cubre el pago
  hasta: Date,
  fecha: { type: Date, default: Date.now }
}, { toJSON: comoJSON });

// Una tienda que tiene suscripción en la plataforma
const tiendaSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true, maxlength: 80 },
  ciudad: { type: String, default: '', trim: true, maxlength: 60 },
  direccion: { type: String, default: '', trim: true, maxlength: 120 },
  telefono: { type: String, default: '', trim: true, maxlength: 40 },
  // Ubicación en el mapa (GeoJSON: [longitud, latitud]); vacía hasta que se configure
  ubicacion: {
    type: { type: String, enum: ['Point'] },
    coordinates: { type: [Number], default: undefined }
  },
  publica: { type: Boolean, default: true },  // aparece en el buscador público de productos

  // Suscripción
  activa: { type: Boolean, default: true },   // false = suspendida a mano por el dueño de la plataforma
  planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
  enPrueba: { type: Boolean, default: false }, // true mientras usa los días de prueba gratis
  valorMensual: { type: Number, default: 0, min: 0 }, // (antiguo) el precio ahora viene del plan
  pagadoHasta: Date,                          // la tienda funciona hasta esta fecha (+ días de gracia)
  pagos: [pagoSchema],                        // el más reciente primero
  notas: { type: String, default: '', trim: true, maxlength: 300 } // notas internas
}, { toJSON: comoJSON, timestamps: { createdAt: 'creadaEl', updatedAt: false } });

tiendaSchema.index({ ubicacion: '2dsphere' }, { sparse: true });

// Días que la tienda sigue funcionando (con aviso) después de vencer el pago
tiendaSchema.statics.DIAS_GRACIA = 5;

/** Estado de la suscripción: al_dia | por_vencer | en_gracia | vencida | suspendida */
tiendaSchema.methods.estadoSuscripcion = function (ahora = new Date()) {
  if (!this.activa) return 'suspendida';
  if (!this.pagadoHasta) return 'al_dia'; // sin fecha = sin cobro (ej. tienda de prueba o propia)
  const dia = 24 * 60 * 60 * 1000;
  const restante = (this.pagadoHasta - ahora) / dia;
  if (restante > 5) return 'al_dia';
  if (restante >= 0) return 'por_vencer';
  if (restante >= -tiendaSchema.statics.DIAS_GRACIA) return 'en_gracia';
  return 'vencida';
};

module.exports = mongoose.model('Tienda', tiendaSchema, 'tiendas');
