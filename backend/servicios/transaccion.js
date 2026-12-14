// Registra ingresos y gastos
const Transaccion = require('../modelos/Transaccion');
const caja = require('./caja');

exports.listar = () => Transaccion.find().sort({ date: 1 });

// Registra el movimiento y actualiza el efectivo en caja
exports.crear = async ({ type, category, amount, description, date, items, numeroFactura, amountReceived, change }) => {
  const transaccion = await Transaccion.create({ type, category, amount, description, date, items, numeroFactura, amountReceived, change });
  await caja.mover(type === 'income' ? transaccion.amount : -transaccion.amount);
  return transaccion;
};

// Igual que antes: borrar una transacción no modifica el efectivo en caja
exports.eliminar = (id) => Transaccion.findByIdAndDelete(id);
