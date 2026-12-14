import React, { useState, useMemo } from 'react';
import { useStore } from '../store';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TrendingUp, TrendingDown, DollarSign, WalletCards, PlusCircle, MinusCircle, Trash2, Lock, Receipt, Info, History } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Transaction } from '../types';
import { StatCard, Panel, Pill, SearchInput, EmptyState, Field, MoneyInput, IconTile, Segmented } from '@/components/ui/kit';
import { cn } from '@/lib/utils';
import { ShoppingBag, Sparkles, Package, Truck, Zap, Users, MoreHorizontal, type LucideIcon } from 'lucide-react';
import type { TransactionCategory } from '../types';

const CATEGORIAS_INGRESO: { value: TransactionCategory; label: string; icon: LucideIcon }[] = [
  { value: 'venta', label: 'Venta', icon: ShoppingBag },
  { value: 'otro_ingreso', label: 'Otro ingreso', icon: Sparkles },
];
const CATEGORIAS_GASTO: { value: TransactionCategory; label: string; icon: LucideIcon }[] = [
  { value: 'compra_inventario', label: 'Compra inventario', icon: Package },
  { value: 'pago_proveedor', label: 'Pago proveedor', icon: Truck },
  { value: 'servicio_publico', label: 'Servicio público', icon: Zap },
  { value: 'nomina', label: 'Nómina', icon: Users },
  { value: 'otro_gasto', label: 'Otro gasto', icon: MoreHorizontal },
];

export function FinancesTab() {
  const { state, addTransaction, removeTransaction } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newType, setNewType] = useState<'income' | 'expense'>('income');
  const [newAmount, setNewAmount] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<import('../types').TransactionCategory>('otro_ingreso');
  const [isCloseRegisterOpen, setIsCloseRegisterOpen] = useState(false);

  const incomes = state.transactions.filter(t => t.type === 'income');
  const expenses = state.transactions.filter(t => t.type === 'expense');

  const totalIncome = incomes.reduce((acc, curr) => acc + curr.amount, 0);
  const totalExpense = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const netProfit = totalIncome - totalExpense;

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAmount || !newDesc) return;

    if (!await addTransaction({
      type: newType,
      category: newCategory,
      amount: Number(newAmount),
      description: newDesc,
      date: new Date().toISOString()
    })) return;

    setNewAmount('');
    setNewDesc('');
    setIsAddOpen(false);
  };

  const filteredTransactions = useMemo(() => {
    return state.transactions.filter(t => {
      const matchSearch = t.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchType = filterType === 'all' || t.type === filterType;
      return matchSearch && matchType;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [state.transactions, searchTerm, filterType]);

  const getCategoryLabel = (category: string) => {
    const categories: Record<string, string> = {
      venta: 'Venta',
      otro_ingreso: 'Otro Ingreso',
      compra_inventario: 'Compra Inventario',
      pago_proveedor: 'Pago Proveedor',
      compra_proveedor: 'Compra a Proveedor',
      abono_fiado: 'Abono de Fiado',
      gasto_operativo: 'Gasto Operativo',
      servicio_publico: 'Servicios',
      nomina: 'Nómina',
      otro_gasto: 'Otro Gasto'
    };
    return categories[category] || category;
  };

  const positive = netProfit >= 0;

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total Ingresos" value={`$${totalIncome.toLocaleString('es-CO')}`} icon={<TrendingUp />} tone="success" hint="Entradas registradas" />
        <StatCard label="Total Gastos" value={`$${totalExpense.toLocaleString('es-CO')}`} icon={<TrendingDown />} tone="danger" hint="Salidas registradas" />
        <StatCard
          label="Balance Neto"
          value={`$${netProfit.toLocaleString('es-CO')}`}
          icon={<DollarSign />}
          tone={positive ? 'success' : 'danger'}
          valueClassName={positive ? 'text-success' : 'text-destructive'}
          hint="Ingresos - Gastos"
        />

        {/* Efectivo en caja: bloque "tinta" destacado */}
        <div className="relative flex flex-col gap-6 overflow-hidden rounded-[28px] bg-ink p-5 text-ink-foreground shadow-lift sm:p-6 dark:ring-1 dark:ring-white/10">
          <div className="ink-glow pointer-events-none absolute inset-0" />
          <div className="relative flex items-start justify-between">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-lime text-lime-foreground">
              <WalletCards className="size-5" />
            </div>
            <span className="rounded-full bg-ink-foreground/10 px-2.5 py-1 text-xs font-semibold text-lime">Caja</span>
          </div>
          <div className="relative">
            <p className="text-sm font-medium text-ink-foreground/70">Efectivo en Caja</p>
            <p className="mt-2 font-heading text-[28px] leading-none font-black tracking-tight tabular-nums sm:text-[32px]">${state.baseEfectivo.toLocaleString('es-CO')}</p>
            <p className="mt-2.5 text-xs font-medium text-ink-foreground/55">Dinero físico disponible</p>
            <Button variant="lime" size="sm" onClick={() => setIsCloseRegisterOpen(true)} className="mt-4 w-full">
              <Lock /> Hacer Cierre
            </Button>
          </div>
        </div>

        <CloseRegisterDialog open={isCloseRegisterOpen} onOpenChange={setIsCloseRegisterOpen} />
      </div>

      {/* Historial */}
      <Panel
        title="Historial de Transacciones"
        description="Seguimiento de todos los ingresos y gastos."
        icon={<Receipt />}
        iconTone="success"
        bodyClassName="p-0 sm:p-0"
        headerClassName="xl:flex-row xl:items-center lg:flex-col lg:items-stretch"
        actions={
          <>
            <SearchInput
              wrapperClassName="w-full sm:w-60"
              placeholder="Buscar transacción..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Segmented
              className="w-full sm:w-auto"
              value={filterType}
              onChange={setFilterType}
              options={[
                { value: 'all', label: 'Todos' },
                { value: 'income', label: 'Entradas', activeClassName: 'text-success' },
                { value: 'expense', label: 'Salidas', activeClassName: 'text-destructive' },
              ]}
            />

            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
              <DialogTrigger render={
                <Button className="h-11 w-full sm:w-auto">
                  <PlusCircle /> Nueva
                </Button>
              } />
              <DialogContent className="sm:max-w-[460px]">
                 <DialogHeader>
                   <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<WalletCards />} tone="primary" /></div>
                   <DialogTitle>Añadir Transacción</DialogTitle>
                   <DialogDescription>
                     Registra una entrada o salida de dinero manual.
                   </DialogDescription>
                 </DialogHeader>
                 <form onSubmit={handleAddTransaction} className="space-y-4">
                   <div className="grid grid-cols-2 gap-3">
                     <TypeChoice
                       active={newType === 'income'}
                       tone="success"
                       icon={<PlusCircle />}
                       label="Entró Dinero"
                       onClick={() => setNewType('income')}
                     />
                     <TypeChoice
                       active={newType === 'expense'}
                       tone="danger"
                       icon={<MinusCircle />}
                       label="Salió Dinero"
                       onClick={() => setNewType('expense')}
                     />
                   </div>

                   <Field label="Categoría">
                      <div className="grid grid-cols-2 gap-2">
                        {(newType === 'income' ? CATEGORIAS_INGRESO : CATEGORIAS_GASTO).map(({ value, label, icon: Icono }) => {
                          const activa = newCategory === value;
                          return (
                            <button
                              key={value}
                              type="button"
                              onClick={() => setNewCategory(value)}
                              className={cn(
                                'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] font-semibold transition-all',
                                activa
                                  ? newType === 'income'
                                    ? 'border-success bg-success/10 text-success ring-4 ring-success/10'
                                    : 'border-destructive bg-destructive/10 text-destructive ring-4 ring-destructive/10'
                                  : 'border-border bg-card text-foreground/80 hover:border-foreground/20 hover:bg-muted/50'
                              )}
                            >
                              <Icono className="size-4 shrink-0" />
                              <span className="truncate">{label}</span>
                            </button>
                          );
                        })}
                      </div>
                   </Field>

                   <Field label="Descripción">
                     <Input required value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="Ej. Pago recibo luz" />
                   </Field>

                   <Field label="Monto ($)">
                     <MoneyInput required min="0" value={newAmount} onChange={e => setNewAmount(e.target.value)} placeholder="0" />
                   </Field>

                   <DialogFooter className="mt-2">
                     <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancelar</Button>
                     <Button type="submit" variant={newType === 'income' ? 'success' : 'danger'}>
                       Guardar {newType === 'income' ? 'Entrada' : 'Salida'}
                     </Button>
                   </DialogFooter>
                 </form>
              </DialogContent>
            </Dialog>
          </>
        }
      >
        <div className="overflow-x-auto border-t border-border">
           <Table>
             <TableHeader>
               <TableRow className="hover:bg-transparent">
                 <TableHead className="pl-6">Fecha</TableHead>
                 <TableHead>Descripción</TableHead>
                 <TableHead>Categoría</TableHead>
                 <TableHead className="text-right">Monto</TableHead>
                 <TableHead className="w-[80px] pr-6 text-center">Acciones</TableHead>
               </TableRow>
             </TableHeader>
             <TableBody>
               {filteredTransactions.length === 0 ? (
                 <TableRow className="hover:bg-transparent">
                   <TableCell colSpan={5}>
                     <EmptyState icon={<Receipt />}>No se encontraron transacciones.</EmptyState>
                   </TableCell>
                 </TableRow>
               ) : (
                 filteredTransactions.map(t => (
                   <TableRow key={t.id}>
                     <TableCell className="py-4 pl-6 text-sm whitespace-nowrap">
                       <div className="font-semibold">{new Date(t.date).toLocaleDateString()}</div>
                       <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">{new Date(t.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                     </TableCell>
                     <TableCell>
                       <div className="flex items-center gap-3">
                         <IconTile size="sm" tone={t.type === 'income' ? 'success' : 'danger'} icon={t.type === 'income' ? <TrendingUp /> : <TrendingDown />} className="hidden sm:flex" />
                         <span className="text-[15px] font-bold">{t.description}</span>
                       </div>
                     </TableCell>
                     <TableCell>
                       <Pill tone="neutral" className="capitalize">{getCategoryLabel(t.category)}</Pill>
                     </TableCell>
                     <TableCell className={cn('text-right font-heading text-lg font-black tabular-nums', t.type === 'income' ? 'text-success' : 'text-destructive')}>
                       {t.type === 'income' ? '+' : '-'}${t.amount.toLocaleString('es-CO')}
                     </TableCell>
                     <TableCell className="pr-6 text-center">
                       <Button variant="destructive" size="icon-sm" onClick={() => {
                         if(confirm("¿Eliminar transacción seleccionada?")) removeTransaction(t.id);
                       }}>
                         <Trash2 />
                       </Button>
                     </TableCell>
                   </TableRow>
                 ))
               )}
             </TableBody>
           </Table>
        </div>
      </Panel>

      <CashCloseHistory />
    </div>
  );
}

function TypeChoice({ active, tone, icon, label, onClick }: {
  active: boolean; tone: 'success' | 'danger'; icon: React.ReactNode; label: string; onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex flex-col items-center gap-2 rounded-[20px] border-2 px-3 py-4 text-sm font-semibold transition-all [&_svg]:size-6',
        active
          ? tone === 'success'
            ? 'border-success bg-success/10 text-success'
            : 'border-destructive bg-destructive/10 text-destructive'
          : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'
      )}
    >
      {icon} {label}
    </button>
  );
}

const money = (n: number) => `$${n.toLocaleString('es-CO')}`;

/** Cierre de caja: compara lo esperado con lo contado y deja la base para el siguiente turno */
function CloseRegisterDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { state, closeRegister } = useStore();
  const [contado, setContado] = useState('');
  const [base, setBase] = useState('');
  const [saving, setSaving] = useState(false);

  // Movimientos desde el último cierre (o desde siempre si nunca se ha cerrado)
  const ultimo = state.cierres[0];
  const desde = ultimo ? new Date(ultimo.date).getTime() : 0;
  const movimientos = state.transactions.filter(t => new Date(t.date).getTime() > desde);
  const ingresos = movimientos.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const gastos = movimientos.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const esperado = state.baseEfectivo;
  const contadoNum = contado === '' ? null : Number(contado);
  const baseNum = base === '' ? 0 : Number(base);
  const diferencia = contadoNum === null ? null : contadoNum - esperado;
  const retirado = contadoNum === null ? null : contadoNum - baseNum;
  const baseInvalida = contadoNum !== null && baseNum > contadoNum;

  const handleOpenChange = (o: boolean) => {
    if (o) { setContado(String(esperado)); setBase(''); }
    onOpenChange(o);
  };

  React.useEffect(() => {
    if (open) { setContado(String(esperado)); setBase(''); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (contadoNum === null || baseInvalida) return;
    setSaving(true);
    try {
      const cierre = await closeRegister(contadoNum, baseNum);
      toast.success('Cierre de caja guardado', {
        description: `Se retiran ${money(cierre.retirado)} · la caja queda con ${money(cierre.nuevaBase)}`,
      });
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar el cierre');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Lock />} tone="ink" /></div>
          <DialogTitle>Cierre de Caja</DialogTitle>
          <DialogDescription>
            Cuenta el efectivo físico, compáralo con lo esperado y deja la base para el siguiente turno.
            {ultimo && <> Último cierre: {new Date(ultimo.date).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })}.</>}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleConfirm} className="space-y-4">
          <div className="space-y-2.5 rounded-[20px] border border-border p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Ingresos desde el último cierre:</span>
              <span className="font-bold text-success tabular-nums">{money(ingresos)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Gastos desde el último cierre:</span>
              <span className="font-bold text-destructive tabular-nums">{money(gastos)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-2.5">
              <span className="font-bold">Efectivo esperado:</span>
              <span className="font-heading text-2xl font-black text-primary tabular-nums">{money(esperado)}</span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Efectivo contado" hint="Lo que hay físicamente en la caja.">
              <MoneyInput required min="0" value={contado} onChange={e => setContado(e.target.value)} placeholder="0" />
            </Field>
            <Field label="Base para el siguiente turno" hint="Lo que queda en caja para dar vueltas.">
              <MoneyInput min="0" value={base} onChange={e => setBase(e.target.value)} placeholder="0" />
            </Field>
          </div>

          {diferencia !== null && (
            <div className="grid grid-cols-2 gap-3">
              <div className={cn('rounded-2xl p-3.5', diferencia === 0 ? 'bg-success/10' : diferencia > 0 ? 'bg-info/10' : 'bg-destructive/10')}>
                <p className="text-xs font-medium text-muted-foreground">
                  {diferencia === 0 ? 'Cuadra exacto' : diferencia > 0 ? 'Sobrante' : 'Faltante'}
                </p>
                <p className={cn('mt-1 font-heading text-lg font-black tabular-nums', diferencia === 0 ? 'text-success' : diferencia > 0 ? 'text-info' : 'text-destructive')}>
                  {diferencia > 0 ? '+' : ''}{money(diferencia)}
                </p>
              </div>
              <div className="rounded-2xl bg-muted/60 p-3.5">
                <p className="text-xs font-medium text-muted-foreground">Dinero que se retira</p>
                <p className="mt-1 font-heading text-lg font-black tabular-nums">{retirado !== null && retirado >= 0 ? money(retirado) : '—'}</p>
              </div>
            </div>
          )}

          {baseInvalida ? (
            <div className="flex gap-2.5 rounded-2xl bg-destructive/10 p-3.5 text-xs leading-relaxed text-destructive">
              <Info className="mt-0.5 size-4 shrink-0" />
              La base no puede ser mayor que el efectivo contado.
            </div>
          ) : (
            <div className="flex gap-2.5 rounded-2xl bg-warning/10 p-3.5 text-xs leading-relaxed text-warning">
              <Info className="mt-0.5 size-4 shrink-0" />
              Al confirmar se guarda el cierre y el efectivo en caja pasa a ser la base que indicaste.
            </div>
          )}

          <DialogFooter className="mt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" variant="ink" disabled={saving || contadoNum === null || baseInvalida}>
              {saving ? 'Guardando…' : 'Confirmar Cierre'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Lista de los últimos cierres guardados */
function CashCloseHistory() {
  const { state } = useStore();
  return (
    <Panel
      title="Historial de Cierres"
      description="Últimos cierres de caja registrados."
      icon={<History />}
      iconTone="ink"
      bodyClassName="p-0 sm:p-0"
    >
      <div className="overflow-x-auto border-t border-border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-6">Fecha</TableHead>
              <TableHead>Responsable</TableHead>
              <TableHead className="text-right">Esperado</TableHead>
              <TableHead className="text-right">Contado</TableHead>
              <TableHead className="text-right">Diferencia</TableHead>
              <TableHead className="text-right">Retirado</TableHead>
              <TableHead className="pr-6 text-right">Base</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {state.cierres.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7}>
                  <EmptyState icon={<Lock />}>Aún no has hecho ningún cierre de caja.</EmptyState>
                </TableCell>
              </TableRow>
            ) : (
              state.cierres.map(c => (
                <TableRow key={c.id}>
                  <TableCell className="py-4 pl-6 text-sm whitespace-nowrap">
                    <div className="font-semibold">{new Date(c.date).toLocaleDateString()}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">{new Date(c.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  </TableCell>
                  <TableCell className="font-medium">{c.usuario || '—'}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(c.efectivoEsperado)}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{money(c.efectivoContado)}</TableCell>
                  <TableCell className="text-right">
                    <Pill tone={c.diferencia === 0 ? 'success' : c.diferencia > 0 ? 'info' : 'danger'} className="tabular-nums">
                      {c.diferencia > 0 ? '+' : ''}{money(c.diferencia)}
                    </Pill>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{money(c.retirado)}</TableCell>
                  <TableCell className="pr-6 text-right font-heading font-black tabular-nums">{money(c.nuevaBase)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Panel>
  );
}
