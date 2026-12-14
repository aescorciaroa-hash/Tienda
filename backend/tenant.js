// Separa los datos de cada tienda
// Multi-tienda: cada petición corre "dentro" de una tienda y todas las consultas
// a los modelos de tienda se filtran solas por esa tienda. Así es imposible que
// una tienda vea o modifique datos de otra por un olvido en el código.
const { AsyncLocalStorage } = require('node:async_hooks');
const mongoose = require('mongoose');

const almacen = new AsyncLocalStorage();

// Ejecuta fn dentro de una tienda (o de todas, con { global: true }).
// El "await" va dentro: las consultas de Mongoose son perezosas y se ejecutan al esperarlas,
// así que deben esperarse todavía dentro del contexto.
exports.ejecutarEn = (contexto, fn) => almacen.run(contexto, async () => await fn());
exports.tiendaActual = () => almacen.getStore()?.tiendaId ?? null;

function contexto() {
  const ctx = almacen.getStore();
  if (!ctx) {
    // Fallar fuerte es más seguro que devolver datos de todas las tiendas
    throw Object.assign(new Error('Operación sin tienda asignada'), { status: 500 });
  }
  return ctx;
}

const CONSULTAS = [
  'find', 'findOne', 'countDocuments', 'distinct',
  'updateOne', 'updateMany', 'replaceOne',
  'deleteOne', 'deleteMany',
  'findOneAndUpdate', 'findOneAndDelete', 'findOneAndReplace',
];

/** Plugin para los esquemas que pertenecen a una tienda */
exports.porTienda = (schema) => {
  schema.add({ tiendaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tienda', required: true, index: true } });

  schema.pre(CONSULTAS, function () {
    const ctx = contexto();
    if (ctx.global) return;
    this.where({ tiendaId: ctx.tiendaId });
  });

  schema.pre('aggregate', function () {
    const ctx = contexto();
    if (ctx.global) return;
    this.pipeline().unshift({ $match: { tiendaId: new mongoose.Types.ObjectId(String(ctx.tiendaId)) } });
  });

  schema.pre('validate', function () {
    const ctx = contexto();
    if (this.isNew && !this.tiendaId && !ctx.global) this.tiendaId = ctx.tiendaId;
    if (!ctx.global && String(this.tiendaId) !== String(ctx.tiendaId)) {
      throw Object.assign(new Error('No puedes guardar datos de otra tienda'), { status: 403 });
    }
  });

  schema.pre('insertMany', function () {
    throw new Error('insertMany no está permitido en modelos de tienda; usa create()');
  });
};
