// Comprueba la sesión y los permisos
const jwt = require('jsonwebtoken');
const Usuario = require('../modelos/Usuario');
const Tienda = require('../modelos/Tienda');
const { ejecutarEn } = require('../tenant');

const SECRETO = process.env.JWT_SECRET || 'secreto-de-desarrollo-cambiar';

// Crea el token que el frontend enviará en cada petición
exports.firmarToken = (usuario) =>
  jwt.sign({ id: usuario._id, rol: usuario.role }, SECRETO, { expiresIn: '12h' });

const MENSAJE_SUSPENDIDA = 'Esta tienda está suspendida. Comunícate con el administrador de la plataforma.';

const MENSAJE_VENCIDA = 'La suscripción de esta tienda está vencida. El administrador de la tienda debe renovarla para seguir usando el sistema.';

/**
 * Revisa que la tienda del usuario exista y esté al día.
 * Devuelve null si todo bien, o { mensaje, soloPagar } si hay un problema.
 * soloPagar = el administrador puede entrar, pero solo a renovar la suscripción.
 */
exports.revisarTienda = async (usuario) => {
  if (usuario.role === 'superadmin') return null;
  if (!usuario.tiendaId) return { mensaje: 'Tu cuenta no está asignada a ninguna tienda' };
  const tienda = await Tienda.findById(usuario.tiendaId, { activa: 1, pagadoHasta: 1, enPrueba: 1 });
  if (!tienda) return { mensaje: 'La tienda de esta cuenta ya no existe' };
  const estado = tienda.estadoSuscripcion();
  if (estado === 'suspendida') return { mensaje: MENSAJE_SUSPENDIDA };
  if (estado === 'vencida') return { mensaje: MENSAJE_VENCIDA, soloPagar: usuario.role === 'admin' };
  return null;
};

// Rutas que el administrador puede usar con la suscripción vencida
const RUTAS_PARA_PAGAR = ['/api/suscripcion', '/api/auth/yo'];

// 1) ¿Quién eres? Lee el header "Authorization: Bearer <token>", lo valida
//    y deja la petición "dentro" de la tienda del usuario (todas las consultas se filtran por ella).
exports.verificarToken = async (req, res, next) => {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Debes iniciar sesión' });
  }
  let datos;
  try {
    datos = jwt.verify(token, SECRETO);
  } catch {
    return res.status(401).json({ error: 'Sesión inválida o vencida' });
  }

  // Se lee la cuenta en cada petición: así un cambio de rol, de tienda o una suspensión aplica de inmediato
  const cuenta = await Usuario.findById(datos.id, { role: 1, tiendaId: 1, clienteId: 1 });
  if (!cuenta) return res.status(401).json({ error: 'La cuenta ya no existe' });
  const problema = await exports.revisarTienda(cuenta);
  const puedePagar = problema?.soloPagar && RUTAS_PARA_PAGAR.some((r) => req.originalUrl.startsWith(r));
  if (problema && !puedePagar) {
    return res.status(403).json({ error: problema.mensaje, codigo: problema.soloPagar ? 'SUSCRIPCION_VENCIDA' : 'TIENDA_NO_DISPONIBLE' });
  }

  req.usuario = { id: String(cuenta._id), rol: cuenta.role, tiendaId: cuenta.tiendaId, clienteId: cuenta.clienteId };
  if (cuenta.role === 'superadmin') return next(); // sin tienda: no puede tocar datos de tiendas por error
  ejecutarEn({ tiendaId: cuenta.tiendaId }, next);
};

// 2) ¿Tienes permiso? Deja pasar solo a los roles indicados
exports.permitir = (...roles) => (req, res, next) => {
  if (!roles.includes(req.usuario.rol)) {
    return res.status(403).json({ error: 'No tienes permiso para esta acción' });
  }
  next();
};
