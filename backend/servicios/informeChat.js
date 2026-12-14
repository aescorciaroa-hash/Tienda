// Prepara informes sin usar IA
const cop = n => '$' + n.toLocaleString('es-CO');

module.exports = function informeChat(d, rol) {
  const encabezado = 'Tienda+ · ' + d.fecha + ' · COP';
  if (rol === 'superadmin') {
    return [
      'Informe de la plataforma', encabezado, '',
      'Tiendas activas: ' + d.activas + ' de ' + d.total,
      'En prueba: ' + d.enPrueba,
      'Suspendidas: ' + d.estados.suspendida,
      'Seguimiento de cobro: ' + d.porCobrar,
      'Por vencer: ' + d.estados.por_vencer + ' · En gracia: ' + d.estados.en_gracia + ' · Vencidas: ' + d.estados.vencida,
      '', 'Ingreso mensual estimado: ' + cop(d.mensualEstimado),
      'Suscripciones cobradas este mes: ' + cop(d.cobradoMes),
      'Ventas de las tiendas este mes: ' + cop(d.ventasTiendasMes),
      '', 'Tiendas activas por plan',
      ...d.porPlan.map(p => p.nombre + ' · ' + p.activas + ' · ' + cop(p.mensual) + '/mes'),
    ].join('\n');
  }
  const periodos = { hoy: 'Hoy', ayer: 'Ayer', ultimos7dias: 'Últimos 7 días', esteMes: 'Mes en curso' };
  const lineas = ['Informe de la tienda', encabezado, 'Las ventas están incluidas en los ingresos.'];
  for (const [k, f] of Object.entries(d.finanzas)) {
    lineas.push('', periodos[k] + ' · ' + f.movimientos + ' movimientos',
      'Ventas: ' + cop(f.ventas), 'Ingresos: ' + cop(f.ingresos) + ' · Gastos: ' + cop(f.gastos),
      'Flujo neto: ' + cop(f.ingresos - f.gastos));
  }
  lineas.push('', 'Inventario actual: ' + d.totalProductos + ' productos',
    'Por reponer: ' + d.totalPorReponer + ' (hasta ' + d.stockMinimo + ' unidades)');
  if (d.fiadosActivos) lineas.push('Fiados por cobrar: ' + cop(d.fiadosPorCobrar));
  return lineas.join('\n');
};
