// Guarda ajustes y numera facturas
const Configuracion = require('../modelos/Configuracion');

const EDITABLES = [
  'nombreTienda', 'logo', 'nit', 'direccion', 'telefono', 'email',
  'prefijoFactura', 'siguienteFactura', 'mostrarIva', 'porcentajeIva', 'mensajePie', 'mostrarOperador', 'mostrarCodigoBarras',
  'stockMinimo', 'diasAlertaVencimiento', 'limiteFiado', 'moduloFiados'
];

// Si todavía no existe, la crea con los valores por defecto
exports.obtener = async () => (await Configuracion.findOne()) || Configuracion.create({});

// Actualiza solo los campos permitidos que vengan en "datos"
exports.actualizar = async (datos = {}) => {
  const config = await exports.obtener();
  for (const campo of EDITABLES) {
    if (datos[campo] !== undefined) config[campo] = datos[campo];
  }
  return config.save();
};

// Reserva el siguiente número de factura (atómico: dos cajas nunca reciben el mismo)
exports.tomarNumeroFactura = async () => {
  await exports.obtener();
  const antes = await Configuracion.findOneAndUpdate({}, { $inc: { siguienteFactura: 1 } }, { returnDocument: 'before' });
  const prefijo = antes.prefijoFactura ? `${antes.prefijoFactura}-` : '';
  return prefijo + String(antes.siguienteFactura).padStart(6, '0');
};
