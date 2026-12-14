// Guarda y actualiza productos
const Producto = require('../modelos/Producto');

const opciones = { returnDocument: 'after', runValidators: true };

// Solo estos campos se pueden escribir desde el frontend
const campos = ({ name, quantity, price, cost, expiryDate, category, imagen }) =>
  Object.fromEntries(
    Object.entries({ name, quantity, price, cost, expiryDate, category, imagen }).filter(([, v]) => v !== undefined)
  );

exports.listar = () => Producto.find();

// Respeta el límite de productos del plan de la tienda
exports.crear = async (datos) => {
  const { tiendaActual } = require('../tenant');
  await require('./planes').exigirLimite(tiendaActual(), 'limiteProductos', await Producto.countDocuments({}), 'productos');
  return Producto.create(campos(datos));
};

exports.actualizar = (id, datos) => {
  const cambios = campos(datos);
  // Si el formulario deja vacía la fecha de vencimiento, se quita
  const sinFecha = datos.expiryDate === undefined || datos.expiryDate === '' || datos.expiryDate === null;
  if (sinFecha) {
    delete cambios.expiryDate;
    return Producto.findByIdAndUpdate(id, { ...cambios, $unset: { expiryDate: 1 } }, opciones);
  }
  return Producto.findByIdAndUpdate(id, cambios, opciones);
};

exports.cambiarCategoria = (ids = [], category) =>
  Producto.updateMany({ _id: { $in: ids } }, { category });

exports.eliminar = (id) => Producto.findByIdAndDelete(id);
