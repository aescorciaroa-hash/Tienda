// Revisa datos del personal
const servicio = require('../servicios/usuario');

exports.obtenerUsuarios = async (req, res) => {
  res.json(await servicio.listar());
};

exports.crearUsuario = async (req, res) => {
  const { name, username, password, role } = req.body;
  if (!name || !username || !password) {
    return res.status(400).json({ error: 'Todos los campos son obligatorios' });
  }
  res.status(201).json(await servicio.crear({ name, username, password, role }));
};

exports.actualizarUsuario = async (req, res) => {
  const usuario = await servicio.actualizar(req.params.id, req.body);
  if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json(usuario);
};

exports.eliminarUsuario = async (req, res) => {
  if (req.params.id === String(req.usuario.id)) {
    return res.status(400).json({ error: 'No puedes eliminar tu propia cuenta' });
  }
  const usuario = await servicio.eliminar(req.params.id);
  if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json({ mensaje: 'Usuario eliminado' });
};
