// Da o quita acceso a clientes
const bcrypt = require('bcryptjs');
const Usuario = require('../modelos/Usuario');
const Cliente = require('../modelos/Cliente');
const { tiendaActual } = require('../tenant');

const error = (mensaje, status = 400) => Object.assign(new Error(mensaje), { status });

// Mapa clienteId -> usuario, para mostrar en el cuaderno quién tiene acceso
exports.porCliente = async () => {
  const cuentas = await Usuario.find({ role: 'customer', tiendaId: tiendaActual() }, { username: 1, clienteId: 1 });
  return new Map(cuentas.map((u) => [String(u.clienteId), u.username]));
};

// Crea o actualiza el acceso del cliente a la app
exports.guardar = async (clienteId, { username, password }) => {
  const cliente = await Cliente.findById(clienteId);
  if (!cliente) throw error('Cliente no encontrado', 404);
  const usuario = String(username || '').trim();
  if (!usuario) throw error('Escribe el usuario');
  const existente = await Usuario.findOne({ role: 'customer', clienteId, tiendaId: tiendaActual() });

  const ocupado = await Usuario.findOne({ username: usuario, _id: { $ne: existente?._id } });
  if (ocupado) throw error('Ese usuario ya está en uso', 409);

  if (existente) {
    existente.username = usuario;
    existente.name = cliente.name;
    if (password) {
      if (String(password).length < 4) throw error('La contraseña debe tener al menos 4 caracteres');
      existente.password = await bcrypt.hash(String(password), 10);
    }
    await existente.save();
    return { username: existente.username };
  }
  if (!password || String(password).length < 4) throw error('La contraseña debe tener al menos 4 caracteres');
  const nuevo = await Usuario.create({
    username: usuario,
    password: await bcrypt.hash(String(password), 10),
    name: cliente.name,
    role: 'customer',
    clienteId,
    tiendaId: tiendaActual()
  });
  return { username: nuevo.username };
};

exports.quitar = (clienteId) => Usuario.deleteMany({ role: 'customer', clienteId, tiendaId: tiendaActual() });
