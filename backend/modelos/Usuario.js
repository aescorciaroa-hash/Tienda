// Cuenta y permisos
const mongoose = require('mongoose');
const comoJSON = require('./comoJSON');

// Cuenta para iniciar sesión. El rol decide qué puede ver y hacer.
// superadmin = dueño de la plataforma; admin/employee/customer = de una tienda.
const usuarioSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true }, // cifrada con bcrypt, nunca en texto plano
  name: { type: String, required: true, trim: true },
  role: { type: String, enum: ['superadmin', 'admin', 'employee', 'customer'], required: true },
  tiendaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tienda', index: true }, // vacío solo para 'superadmin'
  clienteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cliente' } // solo para role 'customer'
}, { toJSON: comoJSON });

module.exports = mongoose.model('Usuario', usuarioSchema);
