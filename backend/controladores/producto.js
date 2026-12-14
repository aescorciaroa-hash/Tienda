// Revisa datos del producto
const servicio = require('../servicios/producto');
const { validarImagen } = require('../servicios/imagen');

exports.obtenerProductos = async (req, res) => {
  res.json(await servicio.listar());
};

exports.crearProducto = async (req, res) => {
  const errorImagen = validarImagen(req.body.imagen);
  if (errorImagen) return res.status(400).json({ error: errorImagen });
  res.status(201).json(await servicio.crear(req.body));
};

exports.actualizarProducto = async (req, res) => {
  const errorImagen = validarImagen(req.body.imagen);
  if (errorImagen) return res.status(400).json({ error: errorImagen });
  const producto = await servicio.actualizar(req.params.id, req.body);
  if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
  res.json(producto);
};

// PATCH /api/productos/categoria  { ids: [...], category }
exports.cambiarCategoria = async (req, res) => {
  const { ids, category } = req.body;
  await servicio.cambiarCategoria(ids, category);
  res.json({ mensaje: 'Categoría actualizada' });
};

exports.eliminarProducto = async (req, res) => {
  const producto = await servicio.eliminar(req.params.id);
  if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
  res.json({ mensaje: 'Producto eliminado' });
};
