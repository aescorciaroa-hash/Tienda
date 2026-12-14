// Revisa el cierre de caja
const Usuario = require('../modelos/Usuario');
const servicio = require('../servicios/caja');
const atomico = require('../servicios/atomico');

// GET /api/caja  -> { baseEfectivo }
exports.obtenerCaja = async (req, res) => {
  const caja = await servicio.obtener();
  res.json({ baseEfectivo: caja.baseEfectivo });
};

// GET /api/caja/cierres -> últimos 30 cierres
exports.obtenerCierres = async (req, res) => {
  res.json(await servicio.listarCierres());
};

// POST /api/caja/cierre  { efectivoContado, nuevaBase }
exports.cerrarCaja = async (req, res) => {
  const efectivoContado = Number(req.body.efectivoContado);
  const nuevaBase = Number(req.body.nuevaBase);
  if (!Number.isFinite(efectivoContado) || efectivoContado < 0) {
    return res.status(400).json({ error: 'Escribe el efectivo contado en caja' });
  }
  if (!Number.isFinite(nuevaBase) || nuevaBase < 0) {
    return res.status(400).json({ error: 'Escribe la base para el siguiente turno' });
  }
  if (nuevaBase > efectivoContado) {
    return res.status(400).json({ error: 'La base no puede ser mayor que el efectivo contado' });
  }
  const quien = await Usuario.findById(req.usuario.id);
  const cierre = await atomico(() => servicio.cerrar({ efectivoContado, nuevaBase, usuario: quien?.name }));
  res.status(201).json(cierre);
};
