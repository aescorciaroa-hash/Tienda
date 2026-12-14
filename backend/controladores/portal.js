// Entrega el saldo y el catálogo
const Usuario = require('../modelos/Usuario');
const Cliente = require('../modelos/Cliente');
const Producto = require('../modelos/Producto');
const configuracion = require('../servicios/configuracion');

// GET /api/portal/tienda -> datos públicos de la tienda
exports.tienda = async (req, res) => {
  const c = await configuracion.obtener();
  res.json({
    nombreTienda: c.nombreTienda, logo: c.logo, direccion: c.direccion, telefono: c.telefono,
    email: c.email, moduloFiados: c.moduloFiados, limiteFiado: c.limiteFiado
  });
};

// GET /api/portal/cuenta -> la hoja del cuaderno del cliente que inició sesión
exports.cuenta = async (req, res) => {
  const cuenta = await Usuario.findById(req.usuario.id);
  const cliente = cuenta?.clienteId && await Cliente.findById(cuenta.clienteId);
  if (!cliente) return res.status(404).json({ error: 'Tu cuenta no está enlazada a un cliente' });
  res.json(cliente);
};

// GET /api/portal/catalogo -> productos con precio y disponibilidad (sin costo ni stock exacto)
exports.catalogo = async (req, res) => {
  const c = await configuracion.obtener();
  const productos = await Producto.find().sort({ name: 1 });
  res.json(productos.map((p) => ({
    id: p._id,
    name: p.name,
    price: p.price,
    category: p.category,
    imagen: p.imagen,
    disponibilidad: p.quantity <= 0 ? 'agotado' : p.quantity <= c.stockMinimo ? 'pocas' : 'disponible'
  })));
};
