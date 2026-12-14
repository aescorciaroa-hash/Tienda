// Comprueba que los datos se conserven
// Ejecutar con MONGOD_BIN apuntando al ejecutable local. Nunca se usa la URI de .env.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { setTimeout: esperar } = require('node:timers/promises');
const { MongoClient } = require('mongoose').mongo;

async function puertoLibre() {
  const servidor = require('node:net').createServer().listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  const puerto = servidor.address().port;
  servidor.close();
  return puerto;
}

test('persistencia de Tienda+ en MongoDB local aislado', { skip: !process.env.MONGOD_BIN }, async t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'tiendaplus-test-'));
  const puerto = await puertoLibre();
  const host = '127.0.0.1:' + puerto;
  const mongo = spawn(process.env.MONGOD_BIN, ['--dbpath', dir, '--bind_ip', '127.0.0.1', '--port', String(puerto), '--replSet', 'localtest', '--oplogSize', '50'], { windowsHide: true, stdio: 'ignore' });
  const uri = 'mongodb://' + host + '/pruebas?directConnection=true';
  const cliente = new MongoClient(uri, { serverSelectionTimeoutMS: 12000 });
  let app;
  async function parar(p) {
    if (p && p.exitCode === null && p.signalCode === null) {
      const fin = once(p, 'exit');
      p.kill();
      await fin;
    }
  }
  t.after(async () => {
    await parar(app);
    await cliente.close();
    await parar(mongo);
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  });
  await cliente.connect();
  await cliente.db('admin').command({ replSetInitiate: { _id: 'localtest', members: [{ _id: 0, host }] } });
  for (let i = 0; i < 100 && !(await cliente.db().command({ hello: 1 })).isWritablePrimary; i++) await esperar(100);
  const port = await puertoLibre();
  const password = require('node:crypto').randomUUID();
  const base = 'http://127.0.0.1:' + port + '/api';
  async function iniciar() {
    app = spawn(process.execPath, [path.resolve(__dirname, '../server.js')], {
      cwd: dir, windowsHide: true, stdio: ['ignore', 'ignore', 'inherit'],
      env: { ...process.env, PORT: String(port), MONGODB_URI: uri, JWT_SECRET: require('node:crypto').randomUUID(),
        SUPERADMIN_USUARIO: 'pruebaplataforma', SUPERADMIN_CLAVE: password, ANTHROPIC_API_KEY: '' },
    });
    for (let i = 0; i < 120; i++) {
      if (app.exitCode !== null) throw Error('El servidor de prueba terminó');
      if ((await fetch(base + '/publico/planes').catch(() => null))?.ok) return;
      await esperar(150);
    }
    throw Error('El servidor no inició');
  }
  await iniciar();
  let token = '';
  async function api(ruta, datos, method = datos ? 'POST' : 'GET', esperado) {
    const r = await fetch(base + ruta, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(datos) });
    const body = await r.json();
    assert.ok(esperado ? r.status === esperado : r.ok, method + ' ' + ruta + ' ' + r.status + ' ' + body.error);
    return body;
  }
  const login = async username => { token = (await api('/auth/login', { username, password })).token; };
  const email = 'prueba@example.com';
  await api('/publico/contacto', { email, name: 'Juan', message: 'Mensaje de prueba' });
  await api('/publico/boletin', { email });
  await api('/publico/boletin', { email: email.toUpperCase() });
  await login('pruebaplataforma');
  const plan = await api('/plataforma/planes', { nombre: 'Plan local', precioMensual: 45000 });
  await api('/plataforma/planes/' + plan.id, { precioMensual: 46000 }, 'PUT');
  const planId = (await api('/publico/planes')).planes.find(p => p.fiados).id;
  for (const username of ['tiendauno', 'tiendados']) {
    const tienda = await api('/plataforma/tiendas', { nombre: username, mesesGratis: 2, planId, admin: { name: 'Prueba', username, password } });
    if (username === 'tiendauno') await api('/plataforma/tiendas/' + tienda.id + '/pagos', { meses: 1, monto: 50000, nota: 'Local' });
  }
  await login('tiendauno');
  await api('/configuracion', { stockMinimo: 8, moduloFiados: true, ciudad: 'Bogotá', ubicacion: { lat: 4.65, lng: -74.1 } }, 'PUT');
  await api('/categorias', { nombre: 'Pruebas' });
  const p = await api('/productos', { name: 'Café', category: 'Pruebas', quantity: 10, cost: 500, price: 1000 });
  await api('/productos/' + p.id, { name: 'Café molido', price: 1200 }, 'PUT');
  await api('/usuarios', { name: 'Empleado', username: 'cajero', role: 'employee', password });
  const c = await api('/fiados/clientes', { name: 'Cliente', saldoAnterior: 100 });
  await api('/clientes/' + c.id, { name: 'Cliente editado', telefono: '1234567' }, 'PUT');
  await api('/clientes/' + c.id + '/acceso', { username: 'comprador', password }, 'PUT');
  await login('cajero');
  const items = [{ productId: p.id, quantity: 2 }];
  await api('/ventas', { items, amountReceived: 1 }, 'POST', 400);
  assert.equal((await api('/productos'))[0].quantity, 10);
  await api('/ventas', { items, amountReceived: 3000 });
  await api('/ventas', { items: [{ productId: p.id, quantity: 99 }] }, 'POST', 409);
  await api('/fiados/clientes/' + c.id, { productos: items, nota: 'Prueba' });
  await api('/asistente/informe', {}, 'POST', 403);
  await login('tiendauno');
  await api('/clientes/' + c.id + '/abonos', { amount: 500 });
  const s = await api('/proveedores', { name: 'Proveedor', notas: 'Prueba' });
  await api('/proveedores/' + s.id, { name: 'Proveedor editado', notas: 'Actualizado' }, 'PUT');
  await api('/proveedores/' + s.id + '/compras', { amount: 400, descripcion: 'Compra' });
  await api('/transacciones', { type: 'expense', category: 'otro_gasto', amount: 100, description: 'Gasto' });
  assert.equal((await api('/caja')).baseEfectivo, 2400);
  await api('/caja/cierre', { efectivoContado: 2400, nuevaBase: 300 });
  await parar(app);
  await iniciar();
  await login('tiendauno');
  assert.equal((await api('/configuracion')).stockMinimo, 8);
  assert.equal((await api('/configuracion')).ciudad, 'Bogotá');
  assert.deepEqual((await api('/configuracion')).ubicacion, { lat: 4.65, lng: -74.1 });
  assert.ok((await api('/categorias')).includes('Pruebas'));
  const [producto] = await api('/productos');
  assert.equal(producto.quantity, 6);
  assert.equal(producto.name, 'Café molido');
  assert.equal((await api('/clientes'))[0].amount, 2000);
  assert.equal((await api('/clientes'))[0].telefono, '1234567');
  assert.equal((await api('/proveedores'))[0].notas, 'Actualizado');
  assert.equal((await api('/proveedores'))[0].history[0].amount, 400);
  const movimientos = await api('/transacciones');
  assert.equal(movimientos.length, 4);
  assert.equal(movimientos[0].amountReceived, 3000);
  assert.equal(movimientos[0].change, 600);
  assert.equal(movimientos[0].items[0].price, 1200);
  assert.equal(await cliente.db().collection('boletin').countDocuments({ email }), 1);
  assert.equal((await cliente.db().collection('contactos').findOne({ email })).message, 'Mensaje de prueba');
  assert.equal((await api('/caja')).baseEfectivo, 300);
  assert.equal((await api('/caja/cierres'))[0].diferencia, 0);
  assert.match((await api('/asistente/informe', {})).respuesta, /2\.400/);
  await login('comprador');
  assert.equal((await api('/portal/cuenta')).amount, 2000);
  await login('tiendados');
  assert.deepEqual(await api('/productos'), []);
  assert.deepEqual(await api('/clientes'), []);
  await login('pruebaplataforma');
  assert.equal((await api('/plataforma/planes')).find(p => p.id === plan.id).precioMensual, 46000);
  assert.equal((await api('/plataforma/tiendas')).find(t => t.nombre === 'tiendauno').pagos[0].monto, 50000);
  assert.match((await api('/asistente/informe', {})).respuesta, /2 de 2/);
});
