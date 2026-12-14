// Administra cuentas del personal
const bcrypt = require('bcryptjs');
const Usuario = require('../modelos/Usuario');
const { tiendaActual } = require('../tenant');

const opciones = { returnDocument: 'after', runValidators: true };
const error = (mensaje, status = 400) => Object.assign(new Error(mensaje), { status });

// Los usuarios NO usan el filtro automático (el login busca en todas las tiendas),
// así que aquí se filtra a mano por la tienda actual.
const deMiTienda = (extra = {}) => {
  const tiendaId = tiendaActual();
  if (!tiendaId) throw error('Operación sin tienda asignada', 500);
  return { tiendaId, ...extra };
};

const ROLES_TIENDA = ['admin', 'employee'];

// Empleados y administradores de la tienda (los clientes se manejan desde la Base de Fiados)
exports.listar = () => Usuario.find(deMiTienda({ role: { $in: ROLES_TIENDA } }));

exports.crear = async ({ name, username, password, role }) => {
  if (!ROLES_TIENDA.includes(role)) throw error('Rol inválido');
  if (!password) throw error('La contraseña es obligatoria');
  // Respeta el límite de usuarios del plan de la tienda
  await require('./planes').exigirLimite(tiendaActual(), 'limiteUsuarios', await Usuario.countDocuments(deMiTienda({ role: { $in: ROLES_TIENDA } })), 'usuarios');
  return Usuario.create({ name, username, role, password: await bcrypt.hash(password, 10), tiendaId: tiendaActual() });
};

// La contraseña solo cambia si se envía una nueva
exports.actualizar = async (id, { name, username, password, role }) => {
  if (role !== undefined && !ROLES_TIENDA.includes(role)) throw error('Rol inválido');
  const cambios = Object.fromEntries(
    Object.entries({ name, username, role }).filter(([, v]) => v !== undefined)
  );
  if (password) cambios.password = await bcrypt.hash(password, 10);
  return Usuario.findOneAndUpdate(deMiTienda({ _id: id, role: { $in: ROLES_TIENDA } }), cambios, opciones);
};

exports.eliminar = (id) => Usuario.findOneAndDelete(deMiTienda({ _id: id, role: { $in: ROLES_TIENDA } }));
