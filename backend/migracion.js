// Pasa los datos de cuando el sistema era de una sola tienda al modelo multi-tienda.
// Es seguro ejecutarla en cada arranque: si ya está hecha, no cambia nada.
const mongoose = require('mongoose');
const Tienda = require('./modelos/Tienda');

const COLECCIONES = ['cajas', 'categorias', 'cierres', 'clientes', 'configuracion', 'productos', 'proveedores', 'transacciones'];

module.exports = async function migrarAMultitienda() {
  const db = mongoose.connection.db;

  // ¿Hay datos sin tienda asignada?
  let pendientes = 0;
  for (const c of COLECCIONES) pendientes += await db.collection(c).countDocuments({ tiendaId: { $exists: false } });
  pendientes += await db.collection('usuarios').countDocuments({ role: { $ne: 'superadmin' }, tiendaId: { $exists: false } });

  if (pendientes > 0) {
    // La tienda que ya existía pasa a ser la primera tienda de la plataforma
    let tienda = await Tienda.findOne().sort({ creadaEl: 1 });
    if (!tienda) {
      const config = await db.collection('configuracion').findOne({ tiendaId: { $exists: false } });
      tienda = await Tienda.create({
        nombre: config?.nombreTienda || 'Mi Tienda',
        direccion: config?.direccion || '',
        telefono: config?.telefono || '',
        notas: 'Tienda original (antes de la plataforma)',
      });
      console.log(`Migración: datos existentes asignados a la tienda "${tienda.nombre}"`);
    }
    for (const c of COLECCIONES) {
      await db.collection(c).updateMany({ tiendaId: { $exists: false } }, { $set: { tiendaId: tienda._id } });
    }
    await db.collection('usuarios').updateMany(
      { role: { $ne: 'superadmin' }, tiendaId: { $exists: false } },
      { $set: { tiendaId: tienda._id } }
    );
  }

  // El nombre de categoría ahora es único por tienda, no en todo el sistema
  const indices = await db.collection('categorias').indexes().catch(() => []);
  if (indices.some((i) => i.name === 'nombre_1')) {
    await db.collection('categorias').dropIndex('nombre_1');
    console.log('Migración: índice antiguo de categorías eliminado');
  }
  await mongoose.model('Categoria').syncIndexes();
  await Tienda.syncIndexes();
};
