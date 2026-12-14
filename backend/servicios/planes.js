// Define qué incluye cada plan
const Plan = require('../modelos/Plan');
const Tienda = require('../modelos/Tienda');

const error = (mensaje, status = 400) => Object.assign(new Error(mensaje), { status });

// Planes con los que arranca la plataforma (el dueño puede cambiarlos desde su panel)
const INICIALES = [
  {
    nombre: 'Básico', orden: 1, precioMensual: 39900,
    descripcion: 'Para empezar a organizar tu tienda.',
    limiteProductos: 200, limiteUsuarios: 2, fiados: false, buscador: false,
    caracteristicas: ['Caja de cobro y facturas', 'Inventario con alertas', 'Finanzas y cierre de caja', 'Proveedores'],
  },
  {
    nombre: 'Profesional', orden: 2, precioMensual: 69900, destacado: true,
    descripcion: 'Todo para la tienda de barrio que fía y quiere vender más.',
    limiteProductos: 2000, limiteUsuarios: 5, fiados: true, buscador: true,
    caracteristicas: ['Todo lo del Básico', 'Cuaderno de fiados con detalle', 'Tus clientes ven su cuenta en el celular', 'Apareces en el buscador de productos cercanos', 'Estadísticas'],
  },
  {
    nombre: 'Premium', orden: 3, precioMensual: 119900,
    descripcion: 'Sin límites, para minimercados y tiendas grandes.',
    limiteProductos: null, limiteUsuarios: null, fiados: true, buscador: true,
    caracteristicas: ['Todo lo del Profesional', 'Productos ilimitados', 'Empleados ilimitados', 'Soporte prioritario'],
  },
];

exports.DIAS_PRUEBA = 14;

exports.crearPlanesIniciales = async () => {
  if (await Plan.exists({})) return;
  for (const p of INICIALES) await Plan.create(p);
  console.log('Planes iniciales creados: Básico, Profesional y Premium');
};

exports.listar = (soloActivos = false) => Plan.find(soloActivos ? { activo: true } : {}).sort({ orden: 1, precioMensual: 1 });

exports.obtener = (id) => (id ? Plan.findById(id) : null);

// Plan de una tienda (o null si no tiene)
exports.deTienda = async (tiendaId) => {
  const tienda = await Tienda.findById(tiendaId, { planId: 1 });
  return tienda?.planId ? Plan.findById(tienda.planId) : null;
};

/** Revisa un límite del plan de la tienda. Lanza un error claro si ya se alcanzó. */
exports.exigirLimite = async (tiendaId, campo, actual, queEs) => {
  const plan = await exports.deTienda(tiendaId);
  const limite = plan?.[campo];
  if (limite !== null && limite !== undefined && actual >= limite) {
    throw error(`Tu plan ${plan.nombre} permite hasta ${limite} ${queEs}. Mejora tu plan en Configuración → Suscripción para agregar más.`, 403);
  }
};

/** Revisa que el plan incluya una función (fiados, buscador) */
exports.incluye = async (tiendaId, funcion) => {
  const plan = await exports.deTienda(tiendaId);
  return !plan || !!plan[funcion]; // sin plan (tiendas antiguas) = sin restricciones
};

const CAMPOS = ['nombre', 'descripcion', 'precioMensual', 'limiteProductos', 'limiteUsuarios', 'fiados', 'buscador', 'caracteristicas', 'destacado', 'activo', 'orden'];

function limpiar(b) {
  const d = {};
  for (const k of CAMPOS) if (b[k] !== undefined) d[k] = b[k];
  for (const k of ['limiteProductos', 'limiteUsuarios']) {
    if (d[k] === '' || d[k] === 0 && k === 'limiteUsuarios') d[k] = null;
    if (d[k] !== undefined && d[k] !== null) d[k] = Math.max(0, Math.floor(Number(d[k]) || 0));
  }
  if (d.precioMensual !== undefined) d.precioMensual = Math.max(0, Number(d.precioMensual) || 0);
  if (d.caracteristicas !== undefined) {
    d.caracteristicas = (Array.isArray(d.caracteristicas) ? d.caracteristicas : [])
      .map((c) => String(c).trim().slice(0, 80)).filter(Boolean).slice(0, 10);
  }
  return d;
}

exports.crear = (b) => {
  if (!String(b.nombre || '').trim()) throw error('Escribe el nombre del plan');
  return Plan.create(limpiar(b));
};

exports.actualizar = async (id, b) => {
  const plan = await Plan.findByIdAndUpdate(id, limpiar(b), { returnDocument: 'after', runValidators: true });
  if (!plan) throw error('Plan no encontrado', 404);
  return plan;
};
