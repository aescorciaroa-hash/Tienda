// Actualiza el efectivo
const Caja = require('../modelos/Caja');

exports.obtener = async () => (await Caja.findOne()) || Caja.create({ baseEfectivo: 0 });

// monto positivo = entra dinero, negativo = sale dinero
exports.mover = (monto) =>
  Caja.findOneAndUpdate({}, { $inc: { baseEfectivo: monto } }, { upsert: true, returnDocument: 'after' });

const Cierre = require('../modelos/Cierre');
const Transaccion = require('../modelos/Transaccion');

exports.listarCierres = () => Cierre.find().sort({ date: -1 }).limit(30);

// Cierra la caja: guarda el registro y deja como base el efectivo indicado para el siguiente turno
exports.cerrar = async ({ efectivoContado, nuevaBase, usuario }) => {
  const caja = await exports.obtener();
  const ultimo = await Cierre.findOne().sort({ date: -1 });
  const desde = ultimo ? ultimo.date : new Date(0);
  const movimientos = await Transaccion.find({ date: { $gt: desde } });
  const ingresos = movimientos.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const gastos = movimientos.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const cierre = await Cierre.create({
    usuario,
    ingresos,
    gastos,
    efectivoEsperado: caja.baseEfectivo,
    efectivoContado,
    diferencia: efectivoContado - caja.baseEfectivo,
    retirado: efectivoContado - nuevaBase,
    nuevaBase
  });
  caja.baseEfectivo = nuevaBase;
  await caja.save();
  return cierre;
};
