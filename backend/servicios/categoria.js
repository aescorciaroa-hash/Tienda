// Organiza las categorías
const Categoria = require('../modelos/Categoria');

const INICIALES = ['Lácteos', 'Aseo', 'Gaseosas', 'Snacks', 'Panadería', 'Abarrotes', 'Despensa'];

// El frontend trabaja con una lista de nombres, en el orden en que se crearon
exports.listar = async () => (await Categoria.find().sort({ _id: 1 })).map((c) => c.nombre);

// Si ya existe no hace nada (igual que antes)
exports.crear = (nombre) =>
  Categoria.updateOne({ nombre: nombre.trim() }, { $setOnInsert: { nombre: nombre.trim() } }, { upsert: true });

// Igual que antes: los productos conservan el nombre de la categoría borrada
exports.eliminar = (nombre) => Categoria.deleteOne({ nombre });

// Se llama al crear una tienda nueva (dentro del contexto de esa tienda)
exports.crearCategoriasIniciales = async () => {
  if (await Categoria.exists({})) return;
  for (const nombre of INICIALES) await Categoria.create({ nombre });
};
