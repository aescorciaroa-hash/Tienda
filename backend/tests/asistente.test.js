// Prueba el chat y los informes
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const contexto = require('../servicios/contextoChat');
const planes = require('../servicios/planes');
const router = require('../rutas/asistente');

test('API del chat con transporte de Anthropic simulado', async t => {
  const app = express();
  app.use(express.json(), router);
  const server = app.listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  t.after(() => server.close());
  const local = fetch;
  const post = (ruta, body) => local('http://127.0.0.1:' + server.address().port + ruta, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  delete process.env.ANTHROPIC_API_KEY;
  assert.equal((await post('/', { pregunta: 'ventas' })).status, 401);
  assert.equal((await post('/informe', { rol: 'superadmin' })).status, 401);
  assert.equal((await post('/publico', { pregunta: 'hola' })).status, 503);
  process.env.ANTHROPIC_API_KEY = 'clave-simulada';
  process.env.CLAUDE_MAX_TOKENS = '450';
  assert.equal((await post('/publico', { pregunta: ' ' })).status, 400);
  t.mock.method(planes, 'listar', async () => []);
  let solicitud;
  t.mock.method(global, 'fetch', async (url, opciones) => {
    solicitud = { url, ...opciones };
    return Response.json({ content: [{ type: 'text', text: 'Hola' }], usage: { input_tokens: 90, output_tokens: 2 } });
  });
  const respuesta = await post('/publico', { pregunta: 'otra', rol: 'admin', historial: [{ pregunta: 'hola', respuesta: 'Hola' }] });
  assert.deepEqual(await respuesta.json(), { respuesta: 'Hola', entrada: 90, salida: 2, incompleta: false });
  assert.equal(solicitud.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(solicitud.headers['x-api-key'], 'clave-simulada');
  const body = JSON.parse(solicitud.body);
  assert.match(body.system, /Perfil: visitante/);
  assert.equal(body.max_tokens, 450);
  assert.deepEqual(body.messages.map(m => m.role), ['user', 'assistant', 'user']);
});

test('el contexto limita el saldo, las existencias y las finanzas por perfil', async t => {
  t.mock.method(require('../servicios/configuracion'), 'obtener', async () => ({ moduloFiados: true, stockMinimo: 5 }));
  t.mock.method(require('../modelos/Producto'), 'find', () => ({
    sort: () => ({ lean: async () => [{ name: 'Café', price: 900, quantity: 4, cost: 300 }] }),
  }));
  t.mock.method(require('../modelos/Cliente'), 'findById', async id => {
    assert.equal(id, 'propio');
    return { amount: 800 };
  });
  const cliente = await contexto({ rol: 'customer', clienteId: 'propio' }, 'cafe');
  assert.equal(cliente.saldoPersonal, 800);
  assert.deepEqual(cliente.muestraProductos, [{ nombre: 'Café', precio: 900, existencia: 'pocas' }]);
  const empleado = await contexto({ rol: 'employee' }, 'ventas');
  assert.equal(empleado.muestraProductos[0].existencia, 4);
  assert.equal(empleado.saldoPersonal, undefined);
  for (const datos of [cliente, empleado]) {
    assert.equal(datos.finanzas, undefined);
    assert.equal(datos.fiadosPorCobrar, undefined);
  }
  t.mock.method(require('../modelos/Transaccion'), 'aggregate', async () => [{ hoy: [{ ventas: 123 }], ayer: [], esteMes: [] }]);
  t.mock.method(require('../modelos/Cliente'), 'aggregate', async () => [{ total: 900 }]);
  const admin = await contexto({ rol: 'admin' }, 'ventas');
  assert.equal(admin.finanzas.hoy.ventas, 123);
  assert.equal(admin.fiadosPorCobrar, 900);
});

test('informe global separa cobros, estimados y ventas y omite datos personales', async t => {
  const base = { plan: { nombre: 'Pro' }, valorMensual: 100, ventasMes: 500, pagos: [],
    administrador: { username: 'privado' }, telefono: 'privado', notas: 'privado' };
  t.mock.method(require('../servicios/plataforma'), 'listar', async () => [
    { ...base, nombre: 'A', estado: 'en_gracia', pagos: [
      { fecha: '2026-12-01T04:59:00Z', monto: 30 }, { fecha: '2026-12-01T05:00:00Z', monto: 60 },
    ] },
    { ...base, nombre: 'B', estado: 'vencida' },
    { ...base, nombre: 'C', estado: 'suspendida' },
  ]);
  const datos = await contexto({ rol: 'superadmin' }, 'informe', new Date('2026-12-14T15:00:00Z'));
  assert.equal(datos.activas, 1);
  assert.equal(datos.porCobrar, 2);
  assert.equal(datos.cobradoMes, 60);
  assert.equal(datos.mensualEstimado, 100);
  assert.equal(datos.ventasTiendasMes, 1500);
  assert.doesNotMatch(JSON.stringify(datos), /privado/);
  const texto = require('../servicios/informeChat')(datos, 'superadmin');
  assert.match(texto, /Suscripciones cobradas este mes: \$60/);
  assert.match(texto, /Pro · 1 · \$100/);
});

test('informe de tienda separa ventas del flujo neto', () => {
  const texto = require('../servicios/informeChat')({
    fecha: '2026-12-14', finanzas: { hoy: { movimientos: 3, ingresos: 800, ventas: 600, gastos: 300 } },
    totalProductos: 12, totalPorReponer: 3, stockMinimo: 5, fiadosActivos: false,
  }, 'admin');
  assert.match(texto, /Flujo neto: \$500/);
  assert.match(texto, /Ventas: \$600/);
  assert.doesNotMatch(texto, /Fiados|plataforma/);
});
