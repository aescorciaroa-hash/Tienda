// Elige los datos para el chat
const Producto = require('../modelos/Producto');
const Cliente = require('../modelos/Cliente');
const Transaccion = require('../modelos/Transaccion');
const configuracion = require('./configuracion');
const planes = require('./planes');
const plataforma = require('./plataforma');

const fechaColombia = d => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(d);

async function resumenPlataforma(pregunta, ahora) {
  const tiendas = await plataforma.listar();
  const fecha = fechaColombia(ahora);
  const inicio = new Date(fecha.slice(0, 7) + '-01T00:00:00-05:00');
  const activas = tiendas.filter(t => !['suspendida', 'vencida'].includes(t.estado));
  const porCobrar = tiendas.filter(t => ['por_vencer', 'en_gracia', 'vencida'].includes(t.estado));
  const porPlan = new Map();
  for (const t of activas) {
    const nombre = t.plan?.nombre || 'Sin plan';
    const fila = porPlan.get(nombre) || { nombre, activas: 0, mensual: 0 };
    fila.activas++;
    fila.mensual += t.valorMensual;
    porPlan.set(nombre, fila);
  }
  const coincide = tiendas.filter(t => normalizar(pregunta).includes(normalizar(t.nombre)));
  const muestra = [...new Set([...coincide, ...porCobrar, ...tiendas])].slice(0, 15);
  return {
    fecha, total: tiendas.length, activas: activas.length, enPrueba: tiendas.filter(t => t.enPrueba).length,
    porCobrar: porCobrar.length,
    estados: Object.fromEntries(['al_dia', 'por_vencer', 'en_gracia', 'vencida', 'suspendida']
      .map(e => [e, tiendas.filter(t => t.estado === e).length])),
    mensualEstimado: activas.reduce((s, t) => s + t.valorMensual, 0),
    cobradoMes: tiendas.flatMap(t => t.pagos).filter(p => new Date(p.fecha) >= inicio && new Date(p.fecha) <= ahora)
      .reduce((s, p) => s + p.monto, 0),
    ventasTiendasMes: tiendas.reduce((s, t) => s + t.ventasMes, 0),
    porPlan: [...porPlan.values()],
    muestraTiendas: muestra.map(t => ({
      nombre: t.nombre.slice(0, 80), estado: t.estado, plan: t.plan?.nombre, pagadoHasta: t.pagadoHasta,
      ventasMes: t.ventasMes, productos: t.productos, clientes: t.clientes,
    })),
  };
}

async function resumen(ahora = new Date()) {
  const fecha = fechaColombia(ahora);
  const hoy = new Date(fecha + 'T00:00:00-05:00');
  const ayer = new Date(hoy.getTime() - 86400000);
  const semana = new Date(hoy.getTime() - 6 * 86400000);
  const mes = new Date(fecha.slice(0, 7) + '-01T00:00:00-05:00');
  const totales = (desde, hasta) => [
    { $match: { date: { $gte: desde, $lt: hasta } } },
    { $group: {
      _id: null,
      movimientos: { $sum: 1 },
      ventas: { $sum: { $cond: [{ $eq: ['$category', 'venta'] }, '$amount', 0] } },
      ingresos: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
      gastos: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
    } },
  ];
  const [datos] = await Transaccion.aggregate([
    { $match: { date: { $gte: mes < semana ? mes : semana } } },
    { $facet: { hoy: totales(hoy, ahora), ayer: totales(ayer, hoy), ultimos7dias: totales(semana, ahora), esteMes: totales(mes, ahora) } },
  ]);
  return Object.fromEntries(Object.entries(datos).map(([k, filas]) =>
    [k, filas[0] ?? { ventas: 0, ingresos: 0, gastos: 0, movimientos: 0 }]));
}

const normalizar = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

module.exports = async function contextoChat(usuario, pregunta, ahora = new Date()) {
  if (usuario?.rol === 'superadmin') return resumenPlataforma(pregunta, ahora);
  if (!usuario) {
    const activos = await planes.listar(true);
    return { diasPrueba: planes.DIAS_PRUEBA, planes: activos.slice(0, 10).map(p => ({
      nombre: p.nombre, mensual: p.precioMensual, fiados: p.fiados, limiteProductos: p.limiteProductos,
    })) };
  }
  const c = await configuracion.obtener();
  const cliente = usuario.rol === 'customer';
  const datos = { fiadosActivos: c.moduloFiados };
  const productos = await Producto.find({}, 'name price quantity -_id').sort({ quantity: 1 }).lean();
  const palabras = normalizar(pregunta).split(/[^a-z0-9]+/).filter(p => p.length >= 3);
  const relevantes = productos.filter(p => palabras.some(w => normalizar(p.name).includes(w)));
  const muestra = [...new Set([...relevantes, ...productos])].slice(0, 20);
  datos.totalProductos = productos.length;
  datos.muestraProductos = muestra.map(p => ({
    nombre: p.name.slice(0, 80), precio: p.price,
    existencia: cliente ? (p.quantity <= 0 ? 'agotado' : p.quantity <= c.stockMinimo ? 'pocas' : 'disponible') : p.quantity,
  }));
  if (cliente) {
    datos.telefonoTienda = c.telefono;
    datos.direccionTienda = c.direccion;
    if (c.moduloFiados && usuario.clienteId) {
      const cuenta = await Cliente.findById(usuario.clienteId, 'amount');
      datos.saldoPersonal = cuenta?.amount;
    }
    return datos;
  }
  datos.stockMinimo = c.stockMinimo;
  datos.totalPorReponer = productos.filter(p => p.quantity <= c.stockMinimo).length;
  if (usuario.rol === 'admin') {
    datos.fecha = fechaColombia(ahora);
    datos.finanzas = await resumen(ahora);
    if (c.moduloFiados) {
      const [fila] = await Cliente.aggregate([
        { $match: { amount: { $gt: 0 } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]);
      datos.fiadosPorCobrar = fila?.total ?? 0;
    }
  }
  return datos;
};
