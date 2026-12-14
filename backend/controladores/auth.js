// Comprueba usuario y contraseña
const bcrypt = require('bcryptjs');
const Usuario = require('../modelos/Usuario');
const { firmarToken, revisarTienda } = require('../middleware/auth');

// POST /api/auth/login  { username, password }
exports.login = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Escribe usuario y contraseña' });
  }

  const cuenta = await Usuario.findOne({ username: username.trim() });
  // Mismo mensaje en ambos casos para no revelar qué usuarios existen
  if (!cuenta || !(await bcrypt.compare(password, cuenta.password))) {
    return res.status(401).json({ error: 'Credenciales incorrectas' });
  }

  const problema = await revisarTienda(cuenta);
  if (problema && !problema.soloPagar) return res.status(403).json({ error: problema.mensaje, codigo: 'TIENDA_NO_DISPONIBLE' });

  res.json({ token: firmarToken(cuenta), usuario: cuenta, suscripcionVencida: !!problema?.soloPagar });
};

// GET /api/auth/yo  -> usuario de la sesión actual (para recuperar la sesión al recargar)
exports.yo = async (req, res) => {
  const cuenta = await Usuario.findById(req.usuario.id);
  if (!cuenta) return res.status(401).json({ error: 'La cuenta ya no existe' });
  const problema = await revisarTienda(cuenta);
  res.json({ ...cuenta.toJSON(), suscripcionVencida: !!problema?.soloPagar });
};

// Dueño de la plataforma: se crea la primera vez y se mantiene sincronizado con backend/.env
exports.crearSuperadmin = async () => {
  const username = (process.env.SUPERADMIN_USUARIO || '').trim();
  const password = process.env.SUPERADMIN_CLAVE || '';
  if (!username || password.length < 8) {
    if (!(await Usuario.exists({ role: 'superadmin' }))) {
      console.warn('Aviso: no hay dueño de la plataforma. Define SUPERADMIN_USUARIO y SUPERADMIN_CLAVE (mín. 8 caracteres) en backend/.env y reinicia.');
    } else if (password && password.length < 8) {
      console.warn('Aviso: SUPERADMIN_CLAVE debe tener mínimo 8 caracteres; se mantiene la clave anterior del dueño.');
    }
    return;
  }

  const dueno = await Usuario.findOne({ role: 'superadmin' }).sort({ _id: 1 });

  // Ya existe: el .env manda. Si cambiaste el usuario o la clave en el .env, se aplican al arrancar.
  if (dueno) {
    const cambios = [];
    if (dueno.username !== username) {
      const ocupado = await Usuario.findOne({ username, _id: { $ne: dueno._id } });
      if (ocupado) {
        console.warn(`Aviso: el usuario "${username}" ya lo usa otra cuenta; el dueño sigue entrando como "${dueno.username}".`);
      } else {
        dueno.username = username;
        cambios.push('usuario');
      }
    }
    if (!(await bcrypt.compare(password, dueno.password))) {
      dueno.password = await bcrypt.hash(password, 10);
      cambios.push('clave');
    }
    if (cambios.length) {
      await dueno.save();
      console.log(`Dueño de la plataforma actualizado desde .env (${cambios.join(' y ')}) -> usuario: ${dueno.username}`);
    }
    return;
  }

  if (await Usuario.exists({ username })) {
    console.warn(`Aviso: el usuario "${username}" ya existe; elige otro SUPERADMIN_USUARIO.`);
    return;
  }
  await Usuario.create({ username, password: await bcrypt.hash(password, 10), name: 'Dueño de la plataforma', role: 'superadmin' });
  console.log(`Dueño de la plataforma creado -> usuario: ${username}`);
};
