// Registra compras a proveedores
const Proveedor = require('../modelos/Proveedor');
const transacciones = require('./transaccion');

exports.listar = () => Proveedor.find();

exports.crear = ({ name, telefono = '', notas = '' }) =>
  Proveedor.create({ name, telefono, notas, history: [] });

// Compra pagada de contado: queda en el historial del proveedor y sale de la caja como gasto
exports.registrarCompra = async (id, amount, descripcion = '') => {
  const monto = Number(amount);
  const proveedor = await Proveedor.findById(id);
  if (!proveedor) return null;

  proveedor.history.unshift({ type: 'compra', amount: monto, descripcion });
  proveedor.dueDate = new Date(); // fecha de la última compra
  await proveedor.save();

  await transacciones.crear({
    type: 'expense',
    category: 'compra_proveedor',
    amount: monto,
    description: `Compra a ${proveedor.name}${descripcion ? ': ' + descripcion : ''}`
  });
  return proveedor;
};

// Datos de contacto (el historial de compras no se edita)
exports.actualizar = (id, { name, telefono, notas }) => {
  const cambios = { name: name.trim() };
  if (telefono !== undefined) cambios.telefono = String(telefono).trim();
  if (notas !== undefined) cambios.notas = String(notas).trim();
  return Proveedor.findByIdAndUpdate(id, cambios, { returnDocument: 'after', runValidators: true });
};

// Borrar no toca la caja ni las transacciones ya registradas
exports.eliminar = (id) => Proveedor.findByIdAndDelete(id);
