// Revisa cambios de la tienda
const servicio = require('../servicios/configuracion');
const atomico = require('../servicios/atomico');
const Tienda = require('../modelos/Tienda');
const { tiendaActual } = require('../tenant');
const { validarImagen } = require('../servicios/imagen');

// Datos de la tienda que viven en la plataforma (ubicación, buscador, suscripción)
async function datosTienda() {
  const t = await Tienda.findById(tiendaActual());
  if (!t) return {};
  const [lng, lat] = t.ubicacion?.coordinates ?? [];
  const plan = t.planId ? await require('../modelos/Plan').findById(t.planId) : null;
  return {
    ciudad: t.ciudad,
    publica: t.publica,
    plan: plan ? { id: String(plan._id), nombre: plan.nombre, fiados: plan.fiados, buscador: plan.buscador, limiteProductos: plan.limiteProductos, limiteUsuarios: plan.limiteUsuarios } : null,
    ubicacion: lat !== undefined ? { lat, lng } : null,
    suscripcion: { estado: t.estadoSuscripcion(), pagadoHasta: t.pagadoHasta ?? null, valorMensual: plan?.precioMensual ?? t.valorMensual, enPrueba: t.enPrueba }
  };
}

// GET /api/configuracion  (admin y empleado: el ticket la necesita)
exports.obtenerConfiguracion = async (req, res) => {
  const config = await servicio.obtener();
  res.json({ ...config.toJSON(), ...(await datosTienda()) });
};

// PUT /api/configuracion  (solo admin)
exports.actualizarConfiguracion = async (req, res) => {
  const b = req.body;
  if (b.nombreTienda !== undefined && !String(b.nombreTienda).trim()) {
    return res.status(400).json({ error: 'Escribe el nombre de la tienda' });
  }
  const errorLogo = validarImagen(b.logo);
  if (errorLogo) return res.status(400).json({ error: 'Logo: ' + errorLogo });
  if (b.moduloFiados !== undefined && typeof b.moduloFiados !== 'boolean') {
    return res.status(400).json({ error: 'Valor inválido para la base de fiados' });
  }
  const planes = require('../servicios/planes');
  if (b.moduloFiados === true && !(await planes.incluye(tiendaActual(), 'fiados'))) {
    return res.status(403).json({ error: 'Tu plan no incluye la Base de Fiados. Mejóralo en Configuración → Suscripción.' });
  }
  if (b.publica === true && !(await planes.incluye(tiendaActual(), 'buscador'))) {
    return res.status(403).json({ error: 'Tu plan no incluye aparecer en el buscador. Mejóralo en Configuración → Suscripción.' });
  }

  // Lo que va a la ficha de la tienda en la plataforma
  const cambiosTienda = {};
  if (b.nombreTienda !== undefined) cambiosTienda.nombre = String(b.nombreTienda).trim();
  if (b.direccion !== undefined) cambiosTienda.direccion = String(b.direccion).trim();
  if (b.telefono !== undefined) cambiosTienda.telefono = String(b.telefono).trim();
  if (b.ciudad !== undefined) cambiosTienda.ciudad = String(b.ciudad).trim().slice(0, 60);
  if (b.publica !== undefined) {
    if (typeof b.publica !== 'boolean') return res.status(400).json({ error: 'Valor inválido para el buscador' });
    cambiosTienda.publica = b.publica;
  }
  if (b.ubicacion !== undefined) {
    if (b.ubicacion === null) {
      cambiosTienda.$unset = { ubicacion: 1 };
    } else {
      const lat = Number(b.ubicacion.lat);
      const lng = Number(b.ubicacion.lng);
      if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) {
        return res.status(400).json({ error: 'Ubicación inválida' });
      }
      cambiosTienda.ubicacion = { type: 'Point', coordinates: [lng, lat] };
    }
  }

  const config = await atomico(async () => {
    const actualizada = await servicio.actualizar(b);
    if (Object.keys(cambiosTienda).length) {
      const tienda = await Tienda.findByIdAndUpdate(tiendaActual(), cambiosTienda, { runValidators: true });
      if (!tienda) throw Object.assign(new Error('Tienda no encontrada'), { status: 404 });
    }
    return actualizada;
  });
  res.json({ ...config.toJSON(), ...(await datosTienda()) });
};
