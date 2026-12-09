const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const { verificarToken, permitir } = require('./middleware/auth');
const { crearSuperadmin } = require('./controladores/auth');
const migrarAMultitienda = require('./migracion');
const { crearPlanesIniciales } = require('./servicios/planes');

const app = express();
// Detrás de un proxy (Render, Railway, Nginx…) pon TRUST_PROXY=1 en .env para que se vea la IP real del visitante
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
app.use(cors());
app.use(express.json({ limit: '1mb' })); // 1mb: el logo de la tienda viaja como imagen en texto

// Las tiendas creadas antes de existir los planes quedan en el plan más completo (sin perder funciones)
async function asignarPlanATiendasAntiguas() {
  const Tienda = require('./modelos/Tienda');
  const Plan = require('./modelos/Plan');
  const sinPlan = await Tienda.countDocuments({ planId: { $exists: false } });
  if (!sinPlan) return;
  const plan = await Plan.findOne({ activo: true }).sort({ precioMensual: -1 });
  if (!plan) return;
  await Tienda.updateMany({ planId: { $exists: false } }, { $set: { planId: plan._id } });
  console.log(`Migración: ${sinPlan} tienda(s) sin plan quedaron en el plan ${plan.nombre}`);
}

// Conexión a la base de datos. Si falla (ej. Atlas no autoriza la IP de este equipo),
// se explica el motivo y se reintenta sola cada 15 segundos, sin reiniciar el servidor.
// Sin esto, las peticiones esperaban la base de datos y la página se quedaba "cargando".
mongoose.set('bufferCommands', false);
let preparado = false;
async function conectar() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/Tienda', { serverSelectionTimeoutMS: 10000 });
    console.log('Conectado a MongoDB');
    if (!preparado) {
      await migrarAMultitienda();
      await crearPlanesIniciales();
      await asignarPlanATiendasAntiguas();
      await crearSuperadmin();
      preparado = true;
    }
  } catch (err) {
    const porIp = /whitelist|IP that isn't|ip access list/i.test(err.message);
    console.error(porIp
      ? 'No se pudo conectar a MongoDB Atlas: la IP de este equipo no está autorizada. Agrégala en Atlas → Security → Network Access. Reintentando en 15 s…'
      : `No se pudo conectar a MongoDB (${err.message.slice(0, 160)}). Reintentando en 15 s…`);
    await mongoose.disconnect().catch(() => {});
    setTimeout(conectar, 15000);
  }
}
conectar();

// Mientras no haya base de datos, responder de inmediato con un mensaje claro (no dejar la página colgada)
app.use('/api', (req, res, next) => {
  if (mongoose.connection.readyState === 1 && preparado) return next();
  res.status(503).json({ error: 'El sistema no tiene conexión con la base de datos en este momento. Intenta de nuevo en unos segundos.', codigo: 'SIN_BASE_DE_DATOS' });
});

// Rutas públicas: login y buscador de productos en tiendas cercanas
app.use('/api/auth', require('./rutas/auth'));
app.use('/api/publico', require('./rutas/publico'));

// Dueño de la plataforma: tiendas, suscripciones y pagos
app.use('/api/plataforma', verificarToken, permitir('superadmin'), require('./rutas/plataforma'));

// Administrador de la tienda: su suscripción (funciona aunque esté vencida, para poder pagar)
app.use('/api/suscripcion', verificarToken, permitir('admin'), require('./rutas/suscripcion'));

// Admin y empleado: ver inventario/categorías y registrar ventas
// (crear, editar y borrar productos o categorías se limita a admin dentro de cada ruta)
const personal = [verificarToken, permitir('admin', 'employee')];
app.use('/api/productos', personal, require('./rutas/producto'));
app.use('/api/categorias', personal, require('./rutas/categoria'));
app.use('/api/configuracion', personal, require('./rutas/configuracion'));
app.use('/api/portal', verificarToken, permitir('customer'), require('./rutas/portal'));
app.use('/api/ventas', verificarToken, permitir('admin', 'employee'), require('./rutas/venta'));
app.use('/api/fiados', verificarToken, permitir('admin', 'employee'), require('./rutas/fiado'));

// Solo administrador
const soloAdmin = [verificarToken, permitir('admin')];
app.use('/api/transacciones', soloAdmin, require('./rutas/transaccion'));
app.use('/api/clientes', soloAdmin, require('./rutas/cliente'));
app.use('/api/proveedores', soloAdmin, require('./rutas/proveedor'));
app.use('/api/usuarios', soloAdmin, require('./rutas/usuario'));
app.use('/api/caja', soloAdmin, require('./rutas/caja'));

// Ruta de la API que no existe -> 404 en JSON (no la página web)
app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// En producción (Hostinger) el mismo servidor entrega la página web compilada (frontend/dist)
const path = require('path');
const fs = require('fs');
const carpetaWeb = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(carpetaWeb)) {
  app.use(express.static(carpetaWeb, { index: false, maxAge: '7d' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(carpetaWeb, 'index.html'));
  });
}

// Traduce el primer error de validación de Mongoose a un mensaje claro para el usuario
const NOMBRES_CAMPOS = {
  name: 'nombre', price: 'precio', cost: 'costo', quantity: 'stock', amount: 'monto',
  username: 'usuario', password: 'contraseña', description: 'descripción', type: 'tipo',
  category: 'categoría', role: 'rol', nombre: 'nombre',
  nombreTienda: 'nombre de la tienda', prefijoFactura: 'prefijo', siguienteFactura: 'siguiente número de factura',
  porcentajeIva: 'IVA', stockMinimo: 'stock mínimo', diasAlertaVencimiento: 'días de alerta', limiteFiado: 'límite de fiado', mensajePie: 'mensaje'
};
function mensajeValidacion(err) {
  const e = Object.values(err.errors || {})[0];
  if (!e) return 'Datos inválidos';
  const campo = NOMBRES_CAMPOS[e.path] || e.path;
  if (e.kind === 'required') return `El campo ${campo} es obligatorio`;
  if (e.kind === 'min') return `El campo ${campo} no puede ser menor que ${e.properties?.min}`;
  if (e.kind === 'max') return `El campo ${campo} no puede ser mayor que ${e.properties?.max}`;
  if (e.kind === 'enum') return `Valor no permitido para ${campo}`;
  if (e.name === 'CastError') return `El campo ${campo} tiene un formato inválido`;
  return `Dato inválido en ${campo}`;
}

// Errores no controlados -> respuesta JSON en vez de colgar la petición
app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ error: 'Ese registro ya existe' });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Identificador inválido' });
  if (err.name === 'ValidationError') return res.status(400).json({ error: mensajeValidacion(err) });
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Error del servidor' });
});

if (!process.env.JWT_SECRET) {
  console.warn('Aviso: falta JWT_SECRET en backend/.env; se usa un secreto de desarrollo.');
}

const PUERTO = process.env.PORT || 5000;
app.listen(PUERTO, () => {
  console.log(`Servidor corriendo en puerto ${PUERTO}`);
});
