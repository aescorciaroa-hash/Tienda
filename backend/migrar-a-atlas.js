// Copia todos los datos de tu MongoDB local a MongoDB Atlas.
// Uso:  node migrar-a-atlas.js "mongodb+srv://USUARIO:CLAVE@cluster0.xxxxx.mongodb.net/Tienda"
const { MongoClient } = require('mongoose').mongo;

const ORIGEN = 'mongodb://localhost:27017/Tienda';
const DESTINO = process.argv[2];

if (!DESTINO) {
  console.error('Falta la URL de Atlas. Ejemplo:\n  node migrar-a-atlas.js "mongodb+srv://usuario:clave@cluster0.xxxxx.mongodb.net/Tienda"');
  process.exit(1);
}

(async () => {
  const local = await MongoClient.connect(ORIGEN);
  const atlas = await MongoClient.connect(DESTINO);
  const dbLocal = local.db();
  const dbAtlas = atlas.db();
  console.log(`Copiando "${dbLocal.databaseName}" -> Atlas "${dbAtlas.databaseName}"`);

  const colecciones = await dbLocal.listCollections({ type: 'collection' }).toArray();
  for (const { name } of colecciones) {
    if (name.startsWith('system.')) continue;
    const docs = await dbLocal.collection(name).find().toArray();
    const destino = dbAtlas.collection(name);
    await destino.deleteMany({});
    if (docs.length) await destino.insertMany(docs);
    console.log(`  ✔ ${name}: ${docs.length} documentos`);
  }

  await local.close();
  await atlas.close();
  console.log('¡Listo! Datos copiados a Atlas.');
})().catch((e) => { console.error('Error:', e.message); process.exit(1); });
