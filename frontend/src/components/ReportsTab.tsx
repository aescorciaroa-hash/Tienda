import React, { useMemo } from 'react';
import { useStore } from '../store';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import { BarChart3, Download, TrendingUp, Package, DollarSign, Lightbulb, AlertTriangle, PieChart as PieIcon, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Panel, PageIntro, EmptyState, useChartTheme } from '@/components/ui/kit';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export function ReportsTab() {
  const { state } = useStore();
  const c = useChartTheme();

  const totalIncome = state.transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = state.transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

  // Group by date
  const chartDataMap = state.transactions.reduce((acc, t) => {
    const d = new Date(t.date).toLocaleDateString('es-CO', { month: 'short', day: 'numeric' });
    if (!acc[d]) acc[d] = { name: d, ventas: 0, gastos: 0 };
    if (t.type === 'income') acc[d].ventas += t.amount;
    if (t.type === 'expense') acc[d].gastos += t.amount;
    return acc;
  }, {} as Record<string, { name: string, ventas: number, gastos: number }>);

  const activityData = Object.values(chartDataMap);

  // Calculate top categories for pie chart
  const categoriesMap = state.transactions.filter(t => t.type === 'income').reduce((acc, t) => {
     let cat = t.category || 'Otros';
     if(cat === 'venta') cat = 'Ventas Varios';
     acc[cat] = (acc[cat] || 0) + t.amount;
     return acc;
  }, {} as Record<string, number>);

  let topCategories = Object.entries(categoriesMap).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 4);

  const topProductsMap = state.transactions.reduce((acc, t) => {
    if (t.type === 'income' && t.category === 'venta' && t.items) {
      t.items.forEach(item => {
        if (!acc[item.productId]) {
          acc[item.productId] = { name: item.name, quantity: 0 };
        }
        acc[item.productId].quantity += item.quantity;
      });
    }
    return acc;
  }, {} as Record<string, { name: string, quantity: number }>);

  const topProducts = Object.values(topProductsMap).sort((a,b) => b.quantity - a.quantity).slice(0, 5);

  const COLORS = c.series;

  // AI-like Insights Generator
  const generateInsights = () => {
    const insights = [];
    if (topProducts.length > 0) {
      insights.push(`Tu producto estrella es "${topProducts[0].name}", con ${topProducts[0].quantity} unidades vendidas recientes. ¡Asegúrate de mantenerlo en stock!`);
    } else {
      insights.push("Aún no tienes suficientes ventas para determinar un producto estrella.");
    }

    if (totalExpense > totalIncome && totalIncome > 0) {
      insights.push("Tus gastos actuales superan tus ingresos. Revisa tus egresos para mejorar la rentabilidad.");
    } else if (totalIncome > totalExpense) {
      insights.push(`Mantienes un flujo de caja positivo (${((totalExpense/totalIncome)*100).toFixed(0)}% de gastos vs ingresos). ¡Excelente manejo!`);
    }

    const lowStockItems = state.inventory.filter(i => i.quantity <= state.config.stockMinimo);
    if (lowStockItems.length > 0) {
      insights.push(`Atención: Tienes ${lowStockItems.length} producto(s) por debajo o cerca del nivel de stock mínimo permitido.`);
    } else {
      insights.push("Tu inventario parece estar muy sano, sin alertas graves de agotamiento.");
    }

    return insights;
  };

  const insights = generateInsights();

  // Descarga el reporte como CSV (separado por ";" y con BOM para que Excel lo abra bien en español)
  const handleExport = () => {
    const celda = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const fila = (...vals: (string | number)[]) => vals.map(celda).join(';');
    const lineas: string[] = [
      fila('REPORTE MI TIENDA', new Date().toLocaleString('es-CO')),
      '',
      fila('RESUMEN'),
      fila('Total ingresos', totalIncome),
      fila('Total gastos', totalExpense),
      fila('Balance neto', totalIncome - totalExpense),
      '',
      fila('FLUJO POR DÍA'),
      fila('Día', 'Ventas', 'Gastos'),
      ...activityData.map(d => fila(d.name, d.ventas, d.gastos)),
      '',
      fila('INGRESOS POR CATEGORÍA'),
      fila('Categoría', 'Monto'),
      ...topCategories.map(c => fila(c.name.replace('_', ' '), c.value)),
      '',
      fila('PRODUCTOS MÁS VENDIDOS'),
      fila('Producto', 'Unidades'),
      ...topProducts.map(p => fila(p.name, p.quantity)),
    ];
    const blob = new Blob(['﻿' + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporte-mitienda-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success('Reporte descargado', { description: 'Puedes abrirlo con Excel.' });
  };

  return (
    <div className="space-y-6">
      <PageIntro
        title="Análisis y Estadísticas"
        description="Métricas clave, crecimiento y distribución del negocio."
        actions={
          <Button variant="outline" onClick={handleExport}>
            <Download /> Exportar Reporte
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
           <Panel
             title="Flujo de Caja Histórico"
             description="Comparativa de ingresos y gastos recientes."
             icon={<BarChart3 />}
             inlineActions
             actions={
               <div className="hidden items-center gap-4 text-xs font-semibold text-muted-foreground sm:flex">
                 <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: c.primary }} /> Ventas</span>
                 <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: c.expense }} /> Gastos</span>
               </div>
             }
           >
              <div className="relative h-[320px]">
                {activityData.length === 0 && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center">
                    <EmptyState icon={<BarChart3 />}>No hay datos suficientes.</EmptyState>
                  </div>
                )}
                <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                  <BarChart data={activityData} barGap={6}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={c.grid} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: c.tick, fontSize: 12}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: c.tick, fontSize: 12}} tickFormatter={(value) => `$${value/1000}k`} dx={-6} />
                    <RechartsTooltip cursor={{fill: c.cursor}} contentStyle={c.tooltip} formatter={(value: number) => [`$${value.toLocaleString('es-CO')}`, "Monto"]} />
                    <Bar dataKey="ventas" fill={c.primary} radius={[8, 8, 0, 0]} name="Ventas" maxBarSize={36} />
                    <Bar dataKey="gastos" fill={c.expense} radius={[8, 8, 0, 0]} name="Gastos" maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
           </Panel>

           <Panel title="Inteligencia de Negocio" description="Recomendaciones automáticas." icon={<Lightbulb />} iconTone="lime">
              <div className="grid gap-3 md:grid-cols-3">
                {insights.map((insight, idx) => {
                  const isAlert = insight.includes("Atención");
                  return (
                    <div
                      key={idx}
                      className={cn(
                        'flex flex-col gap-3 rounded-[20px] p-4 text-sm',
                        isAlert ? 'bg-destructive/10 ring-1 ring-destructive/15' : 'bg-muted/55'
                      )}
                    >
                      {isAlert ? (
                        <AlertTriangle className="size-5 shrink-0 text-destructive" />
                      ) : (
                        <Lightbulb className="size-5 shrink-0 text-lime-ink" />
                      )}
                      <p className="leading-relaxed font-medium text-foreground/85">{insight}</p>
                    </div>
                  );
                })}
              </div>
           </Panel>
        </div>

        <div className="space-y-6">
           <Panel title="Ingresos por Categoría" description="Distribución de ventas." icon={<PieIcon />} iconTone="info">
              <div className="relative h-[200px]">
                {topCategories.length > 0 && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">Total</span>
                    <span className="font-heading text-lg font-black tabular-nums">${topCategories.reduce((s, x) => s + x.value, 0).toLocaleString('es-CO')}</span>
                  </div>
                )}
                <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                  <PieChart>
                    <Pie
                      data={topCategories}
                      cx="50%"
                      cy="50%"
                      innerRadius={66}
                      outerRadius={88}
                      paddingAngle={4}
                      cornerRadius={8}
                      dataKey="value"
                      stroke="none"
                    >
                      {topCategories.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={c.tooltip} formatter={(value: number) => `$${value.toLocaleString('es-CO')}`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-5 space-y-2">
                {topCategories.map((cat, i) => (
                   <div key={cat.name} className="flex items-center justify-between rounded-2xl bg-muted/50 px-4 py-3 text-sm">
                     <div className="flex items-center gap-3">
                       <div className="size-3 rounded-full" style={{backgroundColor: COLORS[i % COLORS.length]}}></div>
                       <span className="font-medium capitalize">{cat.name.replace('_', ' ')}</span>
                     </div>
                     <span className="font-bold tabular-nums">${cat.value.toLocaleString('es-CO')}</span>
                   </div>
                ))}
                {topCategories.length === 0 && (
                   <p className="mt-4 text-center text-sm text-muted-foreground">No hay datos suficientes.</p>
                )}
              </div>
           </Panel>

           <Panel title="Productos Más Vendidos" description="Tu Top 5 por unidades vendidas." icon={<Trophy />} iconTone="warning">
              <div className="space-y-2">
                {topProducts.map((p, i) => (
                   <div key={p.name} className="flex items-center justify-between gap-3 rounded-2xl bg-muted/50 px-3 py-2.5 text-sm">
                     <div className="flex min-w-0 items-center gap-3">
                       <div className={cn('flex size-8 shrink-0 items-center justify-center rounded-xl font-heading text-xs font-black', i === 0 ? 'bg-ink text-lime' : 'bg-card text-muted-foreground')}>
                         {i + 1}
                       </div>
                       <span className="truncate font-medium capitalize">{p.name}</span>
                     </div>
                     <span className="shrink-0 font-bold tabular-nums">{p.quantity} uds.</span>
                   </div>
                ))}
                {topProducts.length === 0 && (
                   <EmptyState icon={<Package />} className="py-6">No hay datos suficientes.</EmptyState>
                )}
              </div>
           </Panel>
        </div>
      </div>
    </div>
  );
}
