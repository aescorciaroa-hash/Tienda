// Atiende búsquedas y registros
// Buscador público (sin iniciar sesión): "¿quién tiene arroz cerca de mí?"
const Tienda = require('../modelos/Tienda');
const Producto = require('../modelos/Producto');
const Configuracion = require('../modelos/Configuracion');
const { ejecutarEn } = require('../tenant');
const Plan = require('../modelos/Plan');

const escaparRegex = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Distancia en km entre dos puntos (fórmula de haversine)
function distanciaKm(lat1, lng1, lat2, lng2) {
  const rad = (g) => (g * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1)) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Solo tiendas que están funcionando y quieren aparecer
const tiendasVisibles = (ahora) => ({
  activa: true,
  publica: true,
  $or: [
    { pagadoHasta: { $exists: false } },
    { pagadoHasta: null },
    { pagadoHasta: { $gte: new Date(ahora - Tienda.DIAS_GRACIA * 86400000) } },
  ],
});

// GET /api/publico/buscar?q=arroz&lat=4.6&lng=-74.08&km=5
exports.buscar = async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 60);
  if (q.length < 2) return res.status(400).json({ error: 'Escribe al menos 2 letras' });
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const conUbicacion = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const km = Math.min(50, Math.max(0.5, Number(req.query.km) || 5));

  const filtro = tiendasVisibles(Date.now());
  // Tiendas sin plan (antiguas) o con un plan que incluye el buscador
  const sinBuscador = (await Plan.find({ buscador: false }, { _id: 1 })).map((p) => p._id);
  if (sinBuscador.length) filtro.planId = { $nin: sinBuscador };
  if (conUbicacion) {
    filtro.ubicacion = { $nearSphere: { $geometry: { type: 'Point', coordinates: [lng, lat] }, $maxDistance: km * 1000 } };
  }
  const tiendas = await Tienda.find(filtro).limit(40);
  if (tiendas.length === 0) return res.json({ conUbicacion, km, resultados: [] });
  const ids = tiendas.map((t) => t._id);

  // Consulta entre varias tiendas (solo lectura y solo datos públicos)
  const [productos, configs] = await ejecutarEn({ global: true }, () => Promise.all([
    Producto.find(
      { tiendaId: { $in: ids }, quantity: { $gt: 0 }, name: { $regex: escaparRegex(q), $options: 'i' } },
      { name: 1, price: 1, imagen: 1, category: 1, quantity: 1, tiendaId: 1 }
    ).limit(400),
    Configuracion.find({ tiendaId: { $in: ids } }, { nombreTienda: 1, logo: 1, stockMinimo: 1, tiendaId: 1 }),
  ]));
  const configPorTienda = new Map(configs.map((c) => [String(c.tiendaId), c]));

  const resultados = tiendas.map((t) => {
    const id = String(t._id);
    const config = configPorTienda.get(id);
    const suyos = productos.filter((p) => String(p.tiendaId) === id).sort((a, b) => a.price - b.price);
    if (suyos.length === 0) return null;
    const [tLng, tLat] = t.ubicacion?.coordinates ?? [];
    return {
      tienda: {
        id,
        nombre: config?.nombreTienda || t.nombre,
        logo: config?.logo || '',
        direccion: t.direccion,
        ciudad: t.ciudad,
        telefono: t.telefono,
        ubicacion: tLat !== undefined ? { lat: tLat, lng: tLng } : null,
        distanciaKm: conUbicacion && tLat !== undefined ? Math.round(distanciaKm(lat, lng, tLat, tLng) * 10) / 10 : null,
      },
      total: suyos.length,
      productos: suyos.slice(0, 8).map((p) => ({
        id: String(p._id),
        name: p.name,
        price: p.price,
        category: p.category,
        imagen: p.imagen || '',
        disponibilidad: p.quantity <= (config?.stockMinimo ?? 5) ? 'pocas' : 'disponible',
      })),
    };
  }).filter(Boolean);

  // Más cerca primero; sin ubicación, la que más resultados tenga
  resultados.sort((a, b) => (a.tienda.distanciaKm ?? Infinity) - (b.tienda.distanciaKm ?? Infinity) || b.total - a.total);
  res.json({ conUbicacion, km, resultados });
};

// GET /api/publico/planes -> planes que se ofrecen (página de precios)
exports.planes = async (req, res) => {
  const planes = await require('../servicios/planes').listar(true);
  const verificacion = require('../servicios/verificacion');
  res.json({ planes, diasPrueba: require('../servicios/planes').DIAS_PRUEBA, turnstileSiteKey: verificacion.llaveSitio() });
};

// POST /api/publico/registro -> una tienda nueva se registra sola con días de prueba gratis
exports.registro = async (req, res) => {
  const { planId, tienda = {}, admin = {}, verificacion: tokenHumano, sitioWeb, iniciadoEn } = req.body;
  const verificacion = require('../servicios/verificacion');
  // 1) trampas invisibles, 2) "no soy un robot" (en ese orden: lo barato primero)
  verificacion.revisarTrampas({ sitioWeb, iniciadoEn });
  await verificacion.verificarHumano(tokenHumano, req.ip);

  const plan = await Plan.findOne({ _id: planId, activo: true }).catch(() => null);
  if (!plan) return res.status(400).json({ error: 'Elige un plan' });
  if (!String(tienda.nombre || '').trim() || !String(tienda.telefono || '').trim()) {
    return res.status(400).json({ error: 'Escribe el nombre y el teléfono de la tienda' });
  }
  const nueva = await require('../servicios/plataforma').crear({
    nombre: tienda.nombre, ciudad: tienda.ciudad, direccion: tienda.direccion, telefono: tienda.telefono,
    planId: plan._id, prueba: true, admin,
  });
  const Usuario = require('../modelos/Usuario');
  const cuenta = await Usuario.findOne({ username: String(admin.username).trim() });
  const { firmarToken } = require('../middleware/auth');
  res.status(201).json({ token: firmarToken(cuenta), usuario: cuenta, tienda: { id: nueva.id, nombre: nueva.nombre } });
};

// POST /api/publico/wompi/webhook -> Wompi avisa el resultado de cada pago
exports.webhookWompi = async (req, res) => {
  try {
    await require('../servicios/suscripcion').webhook(req.body);
    res.json({ ok: true });
  } catch (e) {
    console.warn('Webhook Wompi rechazado:', e.message);
    res.status(e.status || 400).json({ error: e.message });
  }
};
