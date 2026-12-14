// Calcula deudas y abonos
const Cliente = require('../modelos/Cliente');
const transacciones = require('./transaccion');
const venta = require('./venta');
const configuracion = require('./configuracion');
const acceso = require('./acceso');

const error = (mensaje, status = 400) => Object.assign(new Error(mensaje), { status });

// Incluye "acceso" (usuario con el que entra a la app), si tiene
exports.listar = async () => {
  const [clientes, accesos] = await Promise.all([Cliente.find(), acceso.porCliente()]);
  return clientes.map((c) => ({ ...c.toJSON(), acceso: accesos.get(String(c._id)) || null }));
};

// Lista corta para la Caja (empleados): sin el historial
exports.listarResumen = async () =>
  (await Cliente.find({}, { name: 1, telefono: 1, amount: 1, lastUpdated: 1 }).sort({ name: 1 })).map((c) => c.toJSON());

// Cliente nuevo. "saldoAnterior" = lo que ya debía en el cuaderno de papel.
exports.crear = ({ name, telefono = '', saldoAnterior = 0, usuario }) => {
  const saldo = Math.max(0, Number(saldoAnterior) || 0);
  return Cliente.create({
    name,
    telefono,
    amount: saldo,
    history: saldo > 0 ? [{ type: 'fiado', amount: saldo, nota: 'Saldo anterior (cuaderno de papel)', usuario }] : []
  });
};

async function exigirModuloActivo() {
  const config = await configuracion.obtener();
  if (!config.moduloFiados) throw error('La Base de Fiados está desactivada en Configuración', 403);
  const { tiendaActual } = require('../tenant');
  if (!(await require('./planes').incluye(tiendaActual(), 'fiados'))) {
    throw error('Tu plan no incluye la Base de Fiados. Mejóralo en Configuración → Suscripción.', 403);
  }
}

/**
 * Anota un fiado en el cuaderno del cliente.
 * productos: [{ productId, quantity }]  -> del inventario (precio de la base de datos, descuenta stock)
 * otros:     [{ name, quantity, price }] -> cosas que no están en el inventario
 * No mueve la caja: el dinero entra cuando el cliente abona.
 */
exports.fiar = async (id, { productos = [], otros = [], nota = '', usuario }) => {
  await exigirModuloActivo();
  const cliente = await Cliente.findById(id);
  if (!cliente) throw error('Cliente no encontrado', 404);

  const extras = (Array.isArray(otros) ? otros : []).map((o) => {
    const name = String(o.name || '').trim();
    const quantity = Number(o.quantity);
    const price = Number(o.price);
    if (!name) throw error('Escribe el nombre de lo que se fió');
    if (!(quantity > 0)) throw error(`Cantidad inválida para ${name}`);
    if (!(price >= 0)) throw error(`Precio inválido para ${name}`);
    return { name: name.slice(0, 120), quantity, price };
  });
  if ((!Array.isArray(productos) || productos.length === 0) && extras.length === 0) {
    throw error('Agrega al menos un producto al fiado');
  }

  const lineas = await venta.descontarInventario(productos);
  try {
    const items = [
      ...lineas.map((l) => ({ productId: l.producto._id, name: l.producto.name, quantity: l.cantidad, price: l.producto.price })),
      ...extras,
    ];
    const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

    cliente.amount += total;
    cliente.lastUpdated = new Date();
    cliente.history.unshift({ type: 'fiado', amount: total, items, nota: String(nota).trim().slice(0, 200), usuario });
    await cliente.save();
    return cliente;
  } catch (e) {
    await venta.devolverInventario(lineas); // si no se pudo anotar, el inventario vuelve como estaba
    throw e;
  }
};

// Abono: baja la deuda y el dinero entra a la caja
exports.abonar = async (id, amount, usuario) => {
  const monto = Number(amount);
  const cliente = await Cliente.findById(id);
  if (!cliente) throw error('Cliente no encontrado', 404);
  if (!(monto > 0)) throw error('Escribe el valor del abono');
  if (monto > cliente.amount) throw error(`El abono no puede ser mayor que la deuda ($${cliente.amount.toLocaleString('es-CO')})`);

  cliente.amount -= monto;
  cliente.lastUpdated = new Date();
  cliente.history.unshift({ type: 'abono', amount: monto, usuario });
  await cliente.save();

  await transacciones.crear({
    type: 'income',
    category: 'abono_fiado',
    amount: monto,
    description: `Abono de ${cliente.name}`
  });
  return cliente;
};

// Datos de contacto (la deuda solo cambia con fiados y abonos, para no perder el historial)
exports.actualizar = (id, { name, telefono }) => {
  const cambios = { name: name.trim() };
  if (telefono !== undefined) cambios.telefono = String(telefono).trim();
  return Cliente.findByIdAndUpdate(id, cambios, { returnDocument: 'after', runValidators: true });
};

// Borrar no toca la caja ni las transacciones ya registradas
exports.eliminar = async (id) => {
  const cliente = await Cliente.findByIdAndDelete(id);
  if (cliente) await acceso.quitar(id); // su cuenta de la app deja de funcionar
  return cliente;
};
