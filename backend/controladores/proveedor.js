// Recibe compras y datos del proveedor
const servicio = require('../servicios/proveedor');
const atomico = require('../servicios/atomico');

exports.obtenerProveedores = async (req, res) => {
  res.json(await servicio.listar());
};

// POST /api/proveedores  { name, telefono?, notas? }
exports.crearProveedor = async (req, res) => {
  const { name, telefono, notas } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Escribe el nombre del proveedor' });
  res.status(201).json(await servicio.crear({ name: name.trim(), telefono, notas }));
};

// POST /api/proveedores/:id/compras  { amount, descripcion? }  (pagada de contado)
exports.registrarCompra = async (req, res) => {
  const monto = Number(req.body.amount);
  if (!(monto > 0)) return res.status(400).json({ error: 'Escribe el valor de la compra' });
  const proveedor = await atomico(async () => servicio.registrarCompra(req.params.id, monto, String(req.body.descripcion || '').trim()));
  if (!proveedor) return res.status(404).json({ error: 'Proveedor no encontrado' });
  res.json(proveedor);
};

// PUT /api/proveedores/:id  { name, telefono?, notas? }
exports.actualizarProveedor = async (req, res) => {
  const { name, telefono, notas } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Escribe el nombre del proveedor' });
  const proveedor = await servicio.actualizar(req.params.id, { name, telefono, notas });
  if (!proveedor) return res.status(404).json({ error: 'Proveedor no encontrado' });
  res.json(proveedor);
};

// DELETE /api/proveedores/:id
exports.eliminarProveedor = async (req, res) => {
  const proveedor = await servicio.eliminar(req.params.id);
  if (!proveedor) return res.status(404).json({ error: 'Proveedor no encontrado' });
  res.json({ mensaje: 'Proveedor eliminado' });
};
