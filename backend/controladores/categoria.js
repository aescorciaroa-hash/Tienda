// Recibe nombres de categorías
const servicio = require('../servicios/categoria');

exports.obtenerCategorias = async (req, res) => {
  res.json(await servicio.listar());
};

exports.crearCategoria = async (req, res) => {
  const { nombre } = req.body;
  if (!nombre || !nombre.trim()) return res.status(400).json({ error: 'Escribe el nombre de la categoría' });
  await servicio.crear(nombre);
  res.status(201).json({ mensaje: 'Categoría creada' });
};

exports.eliminarCategoria = async (req, res) => {
  await servicio.eliminar(req.params.nombre);
  res.json({ mensaje: 'Categoría eliminada' });
};
