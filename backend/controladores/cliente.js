// Recibe fiados y abonos
const servicio = require('../servicios/cliente');
const atomico = require('../servicios/atomico');
const Usuario = require('../modelos/Usuario');
const acceso = require('../servicios/acceso');

const quien = async (req) => (await Usuario.findById(req.usuario.id))?.name;

exports.obtenerClientes = async (req, res) => {
  res.json(await servicio.listar());
};

// GET /api/fiados/clientes  (admin y empleado: para fiar desde la Caja)
exports.obtenerResumen = async (req, res) => {
  res.json(await servicio.listarResumen());
};

// POST /api/clientes  { name, telefono?, saldoAnterior? }
exports.crearCliente = async (req, res) => {
  const { name, telefono, saldoAnterior } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Escribe el nombre del cliente' });
  res.status(201).json(await servicio.crear({ name: name.trim(), telefono, saldoAnterior, usuario: await quien(req) }));
};

// POST /api/fiados/clientes/:id  { productos: [{productId, quantity}], otros: [{name, quantity, price}], nota? }
exports.fiar = async (req, res) => {
  const { productos, otros, nota } = req.body;
  res.json(await atomico(async () => servicio.fiar(req.params.id, { productos, otros, nota, usuario: await quien(req) })));
};

// POST /api/clientes/:id/abonos  { amount }
exports.abonar = async (req, res) => {
  res.json(await atomico(async () => servicio.abonar(req.params.id, req.body.amount, await quien(req))));
};

// PUT /api/clientes/:id  { name, telefono? }
exports.actualizarCliente = async (req, res) => {
  const { name, telefono } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Escribe el nombre del cliente' });
  const cliente = await servicio.actualizar(req.params.id, { name, telefono });
  if (!cliente) return res.status(404).json({ error: 'Cliente no encontrado' });
  res.json(cliente);
};

// DELETE /api/clientes/:id
exports.eliminarCliente = async (req, res) => {
  const cliente = await atomico(async () => servicio.eliminar(req.params.id));
  if (!cliente) return res.status(404).json({ error: 'Cliente no encontrado' });
  res.json({ mensaje: 'Cliente eliminado' });
};

// PUT /api/clientes/:id/acceso  { username, password? }  -> crea o cambia el acceso del cliente a la app
exports.guardarAcceso = async (req, res) => {
  res.json(await acceso.guardar(req.params.id, req.body));
};

// DELETE /api/clientes/:id/acceso
exports.quitarAcceso = async (req, res) => {
  await acceso.quitar(req.params.id);
  res.json({ mensaje: 'Acceso eliminado' });
};
