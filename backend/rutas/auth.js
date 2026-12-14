// Inicio de sesión
const express = require('express');
const router = express.Router();
const { login, yo } = require('../controladores/auth');
const { verificarToken } = require('../middleware/auth');
const limitar = require('../middleware/limite');

// Frena a quien intente adivinar contraseñas: 10 intentos cada 15 minutos por conexión y usuario,
// y 30 por conexión en total (por si prueba muchos usuarios distintos)
const porUsuario = limitar({
  ventanaMs: 15 * 60 * 1000, max: 10,
  clave: (req) => `${req.ip}|${String(req.body?.username || '').trim().toLowerCase()}`,
  mensaje: 'Demasiados intentos de inicio de sesión.',
});
const porConexion = limitar({ ventanaMs: 15 * 60 * 1000, max: 30, mensaje: 'Demasiados intentos de inicio de sesión.' });

router.post('/login', porConexion, porUsuario, login); // pública
router.get('/yo', verificarToken, yo);

module.exports = router;
