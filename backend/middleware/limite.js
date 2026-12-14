// Limita los intentos
// Límite de intentos por conexión (sin dependencias). Frena robots y a quien intente adivinar contraseñas.
// Se guarda en memoria: si el servidor se reinicia, los contadores vuelven a cero (suficiente para un solo servidor).

/**
 * @param {object} o
 * @param {number} o.ventanaMs  tiempo de la ventana
 * @param {number} o.max        intentos permitidos en la ventana
 * @param {(req) => string} [o.clave]  qué se cuenta (por defecto la IP)
 * @param {string} o.mensaje    error que ve el usuario
 */
module.exports = function limitar({ ventanaMs, max, clave = (req) => req.ip, mensaje }) {
  const registros = new Map(); // clave -> { cuenta, reinicia }

  // Limpieza periódica para no acumular memoria
  setInterval(() => {
    const ahora = Date.now();
    for (const [k, r] of registros) if (r.reinicia <= ahora) registros.delete(k);
  }, Math.min(ventanaMs, 10 * 60 * 1000)).unref();

  return (req, res, next) => {
    const k = clave(req);
    const ahora = Date.now();
    let r = registros.get(k);
    if (!r || r.reinicia <= ahora) {
      r = { cuenta: 0, reinicia: ahora + ventanaMs };
      registros.set(k, r);
    }
    r.cuenta += 1;
    if (r.cuenta > max) {
      const segundos = Math.ceil((r.reinicia - ahora) / 1000);
      res.set('Retry-After', String(segundos));
      const espera = segundos >= 120 ? `${Math.ceil(segundos / 60)} minutos` : `${segundos} segundos`;
      return res.status(429).json({ error: `${mensaje} Intenta de nuevo en ${espera}.`, codigo: 'DEMASIADOS_INTENTOS' });
    }
    next();
  };
};
