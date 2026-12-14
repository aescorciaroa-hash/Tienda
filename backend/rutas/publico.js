// Página pública y avisos de pago
const express = require('express');
const router = express.Router();
const { buscar, planes, registro, webhookWompi } = require('../controladores/publico');
const limitar = require('../middleware/limite');
const mongoose = require('mongoose');

// Formularios de la plataforma, independientes de las tiendas.
const Contacto = mongoose.model('Contacto', new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true },
  message: { type: String, required: true, trim: true, maxlength: 3000 },
  fecha: { type: Date, default: Date.now },
}), 'contactos');
const Boletin = mongoose.model('Boletin', new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  fecha: { type: Date, default: Date.now },
}), 'boletin');
const formularios = limitar({ ventanaMs: 3600000, max: 15, mensaje: 'Demasiados envíos.' });
router.post(['/contacto', '/boletin'], formularios, async (req, res) => {
  const { name, message, email: original } = req.body ?? {};
  const email = typeof original === 'string' ? original.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Escribe un correo válido.' });
  }
  if (req.path.toLowerCase().replace(/\/$/, '') === '/boletin') {
    await Boletin.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
  } else {
    if (typeof name !== 'string' || typeof message !== 'string' || !name.trim() || !message.trim() ||
        name.length > 120 || message.length > 3000) return res.status(400).json({ error: 'Revisa el nombre y el mensaje.' });
    await Contacto.create({ name, email, message });
  }
  res.json({ guardado: true });
});

// Registro de tiendas: máximo 3 por hora y 10 por día desde la misma conexión
const registroHora = limitar({ ventanaMs: 60 * 60 * 1000, max: 3, mensaje: 'Se crearon demasiadas tiendas desde esta conexión.' });
const registroDia = limitar({ ventanaMs: 24 * 60 * 60 * 1000, max: 10, mensaje: 'Se crearon demasiadas tiendas desde esta conexión hoy.' });
// Buscador: 60 búsquedas por minuto por conexión
const busquedas = limitar({ ventanaMs: 60 * 1000, max: 60, mensaje: 'Estás buscando muy rápido.' });

// Sin iniciar sesión
router.get('/buscar', busquedas, buscar);
router.get('/planes', planes);
router.post('/registro', registroDia, registroHora, registro);
router.post('/wompi/webhook', webhookWompi); // lo protege la firma de Wompi

module.exports = router;
