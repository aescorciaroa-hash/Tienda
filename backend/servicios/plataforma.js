// Crea y administra tiendas
// Lo que hace el dueño de la plataforma: abrir tiendas, cobrar suscripciones y suspender.
const bcrypt = require('bcryptjs');
const Tienda = require('../modelos/Tienda');
const Usuario = require('../modelos/Usuario');
const Producto = require('../modelos/Producto');
const Cliente = require('../modelos/Cliente');
const Transaccion = require('../modelos/Transaccion');
const Configuracion = require('../modelos/Configuracion');
const Caja = require('../modelos/Caja');
const { ejecutarEn } = require('../tenant');
const { crearCategoriasIniciales } = require('./categoria');
const Plan = require('../modelos/Plan');
const suscripcion = require('./suscripcion');
const { DIAS_PRUEBA } = require('./planes');

const error = (mensaje, status = 400) => Object.assign(new Error(mensaje), { status });

const conteoPorTienda = async (Modelo, filtro = {}) => {
  const filas = await ejecutarEn({ global: true }, () =>
    Modelo.aggregate([{ $match: filtro }, { $group: { _id: '$tiendaId', n: { $sum: 1 }, total: { $sum: { $ifNull: ['$amount', 0] } } } }]));
  return new Map(filas.map((f) => [String(f._id), f]));
};

function ficha(t, extra = {}) {
  const [lng, lat] = t.ubicacion?.coordinates ?? [];
  return {
    ...t.toJSON(),
    ubicacion: lat !== undefined ? { lat, lng } : null,
    estado: t.estadoSuscripcion(),
    ...extra
  };
}

// Todas las tiendas con su estado y algunos números
exports.listar = async () => {
  const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const [tiendas, productos, clientes, ventas, admins, planes] = await Promise.all([
    Tienda.find().sort({ creadaEl: -1 }),
    conteoPorTienda(Producto),
    conteoPorTienda(Cliente),
    conteoPorTienda(Transaccion, { category: 'venta', date: { $gte: inicioMes } }),
    Usuario.find({ role: 'admin' }, { username: 1, name: 1, tiendaId: 1 }),
    Plan.find(),
  ]);
  const planPorId = new Map(planes.map((p) => [String(p._id), p]));
  const adminPorTienda = new Map();
  for (const a of admins) if (!adminPorTienda.has(String(a.tiendaId))) adminPorTienda.set(String(a.tiendaId), { username: a.username, name: a.name });
  return tiendas.map((t) => {
    const id = String(t._id);
    const plan = t.planId ? planPorId.get(String(t.planId)) : null;
    return ficha(t, {
      plan: plan ? { id: String(plan._id), nombre: plan.nombre, precioMensual: plan.precioMensual } : null,
      valorMensual: plan ? plan.precioMensual : t.valorMensual,
      administrador: adminPorTienda.get(id) ?? null,
      productos: productos.get(id)?.n ?? 0,
      clientes: clientes.get(id)?.n ?? 0,
      ventasMes: ventas.get(id)?.total ?? 0,
    });
  });
};

const ubicacionDe = (lat, lng) => {
  if (lat === undefined || lat === null || lat === '' || lng === undefined || lng === null || lng === '') return undefined;
  const la = Number(lat);
  const lo = Number(lng);
  if (!(la >= -90 && la <= 90 && lo >= -180 && lo <= 180)) throw error('Ubicación inválida');
  return { type: 'Point', coordinates: [lo, la] };
};

// Abre una tienda nueva con su administrador
exports.crear = async ({ nombre, ciudad, direccion, telefono, lat, lng, valorMensual, mesesGratis, planId, prueba = false, admin = {} }) => {
  if (!String(nombre || '').trim()) throw error('Escribe el nombre de la tienda');
  const usuario = String(admin.username || '').trim();
  if (!String(admin.name || '').trim() || !usuario) throw error('Escribe el nombre y el usuario del administrador');
  if (String(admin.password || '').length < 6) throw error('La contraseña del administrador debe tener al menos 6 caracteres');
  if (await Usuario.exists({ username: usuario })) throw error('Ese usuario ya está en uso', 409);

  const plan = planId ? await Plan.findById(planId).catch(() => null) : null;
  if (planId && !plan) throw error('Plan no encontrado');

  // Periodo inicial: días de prueba (registro propio), meses regalados o sin fecha de cobro
  const meses = Math.max(0, Math.min(24, Number(mesesGratis) || 0));
  let pagadoHasta;
  if (prueba) pagadoHasta = new Date(Date.now() + DIAS_PRUEBA * 86400000);
  else if (meses > 0) pagadoHasta = new Date(new Date().setMonth(new Date().getMonth() + meses));

  const tienda = await Tienda.create({
    nombre: nombre.trim(),
    ciudad, direccion, telefono,
    ubicacion: ubicacionDe(lat, lng),
    valorMensual: Math.max(0, Number(valorMensual) || 0),
    planId: plan?._id,
    enPrueba: !!prueba,
    publica: plan ? plan.buscador : true,
    pagadoHasta,
  });

  try {
    // Datos iniciales dentro de la tienda nueva
    await ejecutarEn({ tiendaId: tienda._id }, async () => {
      await Configuracion.create({ nombreTienda: tienda.nombre, direccion: tienda.direccion, telefono: tienda.telefono, moduloFiados: !!plan?.fiados });
      await Caja.create({ baseEfectivo: 0 });
      await crearCategoriasIniciales();
    });
    await Usuario.create({
      name: String(admin.name).trim(),
      username: usuario,
      password: await bcrypt.hash(String(admin.password), 10),
      role: 'admin',
      tiendaId: tienda._id,
    });
  } catch (e) {
    // Si algo falla, no deja una tienda a medias
    await ejecutarEn({ tiendaId: tienda._id }, async () => {
      await Configuracion.deleteMany({});
      await Caja.deleteMany({});
      await require('../modelos/Categoria').deleteMany({});
    });
    await Tienda.findByIdAndDelete(tienda._id);
    throw e;
  }
  return (await exports.listar()).find((t) => t.id === String(tienda._id));
};

// Datos de la ficha, suspender/reactivar, visibilidad y valor mensual
exports.actualizar = async (id, b) => {
  const cambios = {};
  for (const k of ['nombre', 'ciudad', 'direccion', 'telefono', 'notas']) if (b[k] !== undefined) cambios[k] = String(b[k]).trim();
  if (b.activa !== undefined) cambios.activa = !!b.activa;
  if (b.publica !== undefined) cambios.publica = !!b.publica;
  if (b.valorMensual !== undefined) cambios.valorMensual = Math.max(0, Number(b.valorMensual) || 0);
  if (b.planId !== undefined) {
    if (b.planId && !(await Plan.exists({ _id: b.planId }))) throw error('Plan no encontrado');
    cambios.planId = b.planId || null;
  }
  if (b.pagadoHasta !== undefined) cambios.pagadoHasta = b.pagadoHasta ? new Date(b.pagadoHasta) : null;
  if (b.lat !== undefined || b.lng !== undefined) {
    const u = ubicacionDe(b.lat, b.lng);
    if (u) cambios.ubicacion = u;
    else cambios.$unset = { ubicacion: 1 };
  }
  const tienda = await Tienda.findByIdAndUpdate(id, cambios, { returnDocument: 'after', runValidators: true });
  if (!tienda) throw error('Tienda no encontrada', 404);
  if (cambios.nombre) {
    await ejecutarEn({ tiendaId: tienda._id }, () => Configuracion.updateOne({}, { nombreTienda: cambios.nombre }));
  }
  return (await exports.listar()).find((t) => t.id === String(tienda._id));
};

// Registra un pago manual (efectivo, transferencia…). Los pagos en línea se registran solos.
exports.registrarPago = async (id, { meses, monto, nota }) => {
  const tienda = await Tienda.findById(id);
  if (!tienda) throw error('Tienda no encontrada', 404);
  const m = Math.floor(Number(meses));
  if (!(m >= 1 && m <= 24)) throw error('Los meses deben estar entre 1 y 24');
  const valor = Number(monto);
  if (!(valor >= 0)) throw error('Monto inválido');
  await suscripcion.extender(tienda, { meses: m, monto: valor, nota: String(nota || '').trim(), metodo: 'manual' });
  return (await exports.listar()).find((t) => t.id === String(tienda._id));
};

// Cambia usuario y/o contraseña del administrador principal de la tienda
exports.cambiarAdministrador = async (id, { username, password }) => {
  const admin = await Usuario.findOne({ role: 'admin', tiendaId: id }).sort({ _id: 1 });
  if (!admin) throw error('La tienda no tiene administrador', 404);
  const usuario = username !== undefined ? String(username).trim() : admin.username;
  if (!usuario) throw error('Escribe el usuario');
  if (usuario !== admin.username && await Usuario.exists({ username: usuario })) throw error('Ese usuario ya está en uso', 409);
  admin.username = usuario;
  if (password) {
    if (String(password).length < 6) throw error('La contraseña debe tener al menos 6 caracteres');
    admin.password = await bcrypt.hash(String(password), 10);
  }
  await admin.save();
  return { username: admin.username };
};

// Planes
exports.planes = () => require('./planes').listar(false);
exports.crearPlan = (b) => require('./planes').crear(b);
exports.actualizarPlan = (id, b) => require('./planes').actualizar(id, b);
