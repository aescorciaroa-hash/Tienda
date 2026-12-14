// Calcula el cobro y descuenta productos
const Producto = require('../modelos/Producto');
const transacciones = require('./transaccion');
const configuracion = require('./configuracion');

const error = (mensaje, status = 400) => Object.assign(new Error(mensaje), { status });

// items: [{ productId, quantity }]
// Valida y descuenta el inventario. Devuelve las líneas con el producto y la cantidad.
// El precio se toma de la base de datos, no del navegador.
// Se usa al vender y al fiar.
exports.descontarInventario = async (items = []) => {
  if (!Array.isArray(items) || items.length === 0) return [];

  const productos = await Producto.find({ _id: { $in: items.map((i) => i.productId) } });
  const porId = new Map(productos.map((p) => [String(p._id), p]));

  const lineas = items.map((i) => {
    const producto = porId.get(String(i.productId));
    const cantidad = Number(i.quantity);
    if (!producto) throw error('Uno de los productos ya no existe', 404);
    if (!(cantidad > 0)) throw error(`Cantidad inválida para ${producto.name}`);
    if (cantidad > producto.quantity) {
      throw error(`Stock insuficiente de ${producto.name}: quedan ${producto.quantity}`, 409);
    }
    return { producto, cantidad };
  });

  // Descuenta uno a uno solo si todavía hay stock (por si dos cajas venden a la vez).
  // Si alguno falla, se devuelve lo ya descontado y no se registra nada.
  const descontados = [];
  for (const l of lineas) {
    const r = await Producto.updateOne(
      { _id: l.producto._id, quantity: { $gte: l.cantidad } },
      { $inc: { quantity: -l.cantidad } }
    );
    if (r.modifiedCount !== 1) {
      await exports.devolverInventario(descontados);
      throw error(`Stock insuficiente de ${l.producto.name}`, 409);
    }
    descontados.push(l);
  }
  return lineas;
};

// Deshace un descuento (si algo falla después de descontar)
exports.devolverInventario = async (lineas = []) => {
  for (const d of lineas) {
    await Producto.updateOne({ _id: d.producto._id }, { $inc: { quantity: d.cantidad } });
  }
};

// Venta de contado: descuenta el inventario y registra el ingreso (suma a la caja).
exports.registrar = async (items = [], amountReceived) => {
  if (!Array.isArray(items) || items.length === 0) throw error('El carrito está vacío');

  const lineas = await exports.descontarInventario(items);
  const total = lineas.reduce((acc, l) => acc + l.producto.price * l.cantidad, 0);
  const recibido = amountReceived ?? total;
  if (!Number.isFinite(recibido) || recibido < total) throw error('El efectivo recibido es insuficiente para esta venta.');
  const numeroFactura = await configuracion.tomarNumeroFactura();

  return transacciones.crear({
    numeroFactura,
    type: 'income',
    category: 'venta',
    amount: total,
    amountReceived: recibido,
    change: recibido - total,
    description: `Venta Rápida: ${lineas.length} items`,
    items: lineas.map((l) => ({ productId: l.producto._id, name: l.producto.name, quantity: l.cantidad, price: l.producto.price }))
  });
};
