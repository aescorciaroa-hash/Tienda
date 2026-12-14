// Muestra fiados y abonos
import React, { useMemo, useState } from 'react';
import { useStore } from '../store';
import type { CustomerDebt, CustomerHistoryEntry, Product } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Plus, Minus, BookOpen, MessageCircle, SearchX, Pencil, Trash2, Phone, Users, Wallet, NotebookPen,
  Banknote, PackageSearch, X, PenLine, CalendarDays, AlertTriangle, ChevronDown, Receipt, StickyNote, KeyRound, Smartphone, Eye, EyeOff,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { StatCard, Panel, SearchInput, EmptyState, Field, MoneyInput, IconTile, Pill, Eyebrow } from '@/components/ui/kit';
import { FotoProducto } from './ProductoVenta';
import { cn } from '@/lib/utils';

export const dinero = (n: number) => `$${n.toLocaleString('es-CO')}`;
const fechaLarga = (d: string) => new Date(d).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
const fechaCorta = (d: string) => new Date(d).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
const iniciales = (n: string) => n.trim().split(/\s+/).slice(0, 2).map(x => x[0]?.toUpperCase()).join('');

/** Número para WhatsApp: si tiene 10 dígitos se asume celular de Colombia */
export const numeroWhatsApp = (tel: string) => {
  const d = tel.replace(/\D/g, '');
  return d.length === 10 ? `57${d}` : d;
};

const esteMes = (fecha: string) => {
  const d = new Date(fecha);
  const hoy = new Date();
  return d.getMonth() === hoy.getMonth() && d.getFullYear() === hoy.getFullYear();
};

type Modal =
  | { tipo: 'nuevo' }
  | { tipo: 'editar'; cliente: CustomerDebt }
  | { tipo: 'fiar'; cliente: CustomerDebt }
  | { tipo: 'abonar'; cliente: CustomerDebt }
  | { tipo: 'cuaderno'; cliente: CustomerDebt }
  | { tipo: 'eliminar'; cliente: CustomerDebt }
  | { tipo: 'acceso'; cliente: CustomerDebt }
  | null;

export function CustomersTab() {
  const { state } = useStore();
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<'todos' | 'deben'>('todos');
  const [modal, setModal] = useState<Modal>(null);
  const cerrar = () => setModal(null);

  const clientes = state.customerDebts || [];
  const totalDeuda = clientes.reduce((s, c) => s + c.amount, 0);
  const conDeuda = clientes.filter(c => c.amount > 0).length;
  const fiadoMes = clientes
    .flatMap(c => c.history ?? [])
    .filter(h => h.type === 'fiado' && esteMes(h.date))
    .reduce((s, h) => s + h.amount, 0);

  const filtrados = useMemo(() => {
    const q = busqueda.toLowerCase();
    return clientes
      .filter(c => (filtro === 'todos' || c.amount > 0) && (c.name.toLowerCase().includes(q) || (c.telefono ?? '').includes(q)))
      .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
  }, [clientes, busqueda, filtro]);

  // Datos al día del cliente abierto en un modal
  const actual = (c: CustomerDebt) => clientes.find(x => x.id === c.id) ?? c;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard label="Por cobrar" value={dinero(totalDeuda)} icon={<Wallet />} tone="danger" hint="Lo que te deben en total" />
        <StatCard label="Clientes que deben" value={`${conDeuda} de ${clientes.length}`} icon={<Users />} tone="info" hint="Con saldo pendiente" />
        <StatCard label="Fiado este mes" value={dinero(fiadoMes)} icon={<NotebookPen />} tone="warning" hint="Mercancía entregada a crédito" />
      </div>

      <Panel
        title="Cuaderno de Fiados"
        description="Anota lo que cada cliente se lleva fiado y registra sus abonos."
        icon={<BookOpen />}
        actions={
          <>
            <SearchInput
              wrapperClassName="w-full sm:w-60"
              placeholder="Buscar cliente..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <div className="inline-flex h-11 items-center gap-1 rounded-xl bg-muted p-1">
              {(['todos', 'deben'] as const).map(f => (
                <button key={f} type="button" onClick={() => setFiltro(f)}
                  className={cn('h-full rounded-lg px-3.5 text-[13px] font-bold transition-all', filtro === f ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
                  {f === 'todos' ? 'Todos' : 'Deben'}
                </button>
              ))}
            </div>
            <Button className="h-11 w-full sm:w-auto" onClick={() => setModal({ tipo: 'nuevo' })}>
              <Plus /> Nuevo Cliente
            </Button>
          </>
        }
      >
        {filtrados.length === 0 ? (
          <EmptyState icon={clientes.length ? <SearchX /> : <BookOpen />} title={clientes.length ? 'Sin resultados' : 'El cuaderno está vacío'}>
            {clientes.length ? 'Ningún cliente coincide con la búsqueda.' : 'Registra a tus clientes para empezar a anotar lo que se llevan fiado.'}
          </EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {filtrados.map(c => (
              <TarjetaCliente
                key={c.id}
                cliente={c}
                limite={state.config.limiteFiado}
                onFiar={() => setModal({ tipo: 'fiar', cliente: c })}
                onAbonar={() => setModal({ tipo: 'abonar', cliente: c })}
                onCuaderno={() => setModal({ tipo: 'cuaderno', cliente: c })}
                onEditar={() => setModal({ tipo: 'editar', cliente: c })}
                onEliminar={() => setModal({ tipo: 'eliminar', cliente: c })}
                onAcceso={() => setModal({ tipo: 'acceso', cliente: c })}
              />
            ))}
          </div>
        )}
      </Panel>

      <ClienteDialog open={modal?.tipo === 'nuevo' || modal?.tipo === 'editar'} cliente={modal?.tipo === 'editar' ? modal.cliente : null} onClose={cerrar} />
      <FiarDialog cliente={modal?.tipo === 'fiar' ? actual(modal.cliente) : null} onClose={cerrar} />
      <AbonarDialog cliente={modal?.tipo === 'abonar' ? actual(modal.cliente) : null} onClose={cerrar} />
      <CuadernoDialog
        cliente={modal?.tipo === 'cuaderno' ? actual(modal.cliente) : null}
        onClose={cerrar}
        onFiar={(c) => setModal({ tipo: 'fiar', cliente: c })}
        onAbonar={(c) => setModal({ tipo: 'abonar', cliente: c })}
      />
      <EliminarDialog cliente={modal?.tipo === 'eliminar' ? modal.cliente : null} onClose={cerrar} />
      <AccesoDialog cliente={modal?.tipo === 'acceso' ? actual(modal.cliente) : null} onClose={cerrar} />
    </div>
  );
}

/* ---------------- Tarjeta ---------------- */

function TarjetaCliente({ cliente: c, limite, onFiar, onAbonar, onCuaderno, onEditar, onEliminar, onAcceso }: {
  cliente: CustomerDebt;
  limite: number;
  onFiar: () => void;
  onAbonar: () => void;
  onCuaderno: () => void;
  onEditar: () => void;
  onEliminar: () => void;
  onAcceso: () => void;
}) {
  const ultima = c.history?.[0];
  const pasado = limite > 0 && c.amount > limite;

  return (
    <article className="group flex flex-col rounded-[22px] border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start gap-3">
        <div className={cn(
          'flex size-12 shrink-0 items-center justify-center rounded-2xl font-heading text-sm font-black ring-1',
          c.amount > 0 ? 'bg-gradient-to-br from-warning/20 to-warning/5 text-warning ring-warning/15' : 'bg-gradient-to-br from-success/20 to-success/5 text-success ring-success/15'
        )}>
          {iniciales(c.name) || <Users className="size-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="truncate font-heading text-base font-black">{c.name}</h4>
          {c.telefono
            ? <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Phone className="size-3" /> {c.telefono}</p>
            : <p className="mt-0.5 text-xs text-muted-foreground/60 italic">Sin teléfono</p>}
          {c.acceso && <Pill tone="info" className="mt-1.5 h-5 px-2 text-[10px]"><Smartphone /> Usa la app</Pill>}
        </div>
        <div className="flex gap-1 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
          <button type="button" onClick={onAcceso} title="Acceso a la app" className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><KeyRound className="size-4" /></button>
          <button type="button" onClick={onEditar} title="Editar" className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil className="size-4" /></button>
          <button type="button" onClick={onEliminar} title="Eliminar" className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="size-4" /></button>
        </div>
      </div>

      <button type="button" onClick={onCuaderno} className="mt-4 rounded-2xl bg-muted/50 px-4 py-3 text-left transition-colors hover:bg-muted">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">Debe</p>
          {c.amount <= 0 ? <Pill tone="success" dot>Al día</Pill> : pasado ? <Pill tone="danger"><AlertTriangle /> Pasó el límite</Pill> : null}
        </div>
        <p className={cn('mt-0.5 font-heading text-2xl font-black tabular-nums', c.amount > 0 ? 'text-foreground' : 'text-muted-foreground')}>{dinero(c.amount)}</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {ultima
            ? <>Última anotación: {ultima.type === 'fiado' ? 'fiado' : 'abono'} de {dinero(ultima.amount)} · {fechaCorta(ultima.date)}</>
            : 'Sin anotaciones todavía'}
        </p>
      </button>

      <div className="mt-4 flex gap-2">
        <Button className="h-10 flex-1" onClick={onFiar}>
          <NotebookPen /> Fiar
        </Button>
        <Button variant="success" className="h-10 flex-1" onClick={onAbonar} disabled={c.amount <= 0}>
          <Banknote /> Abonar
        </Button>
        <Button variant="outline" size="icon" className="size-10" onClick={onCuaderno} title="Ver cuaderno">
          <BookOpen />
        </Button>
      </div>
    </article>
  );
}

/* ---------------- Nuevo / editar cliente ---------------- */

function ClienteDialog({ open, cliente, onClose }: { open: boolean; cliente: CustomerDebt | null; onClose: () => void }) {
  const { addCustomer, updateCustomer } = useStore();
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [saldo, setSaldo] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [abiertoAntes, setAbiertoAntes] = useState(false);
  if (open !== abiertoAntes) {
    setAbiertoAntes(open);
    if (open) { setNombre(cliente?.name ?? ''); setTelefono(cliente?.telefono ?? ''); setSaldo(''); }
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    if (cliente) {
      if (await updateCustomer(cliente.id, { name: nombre, telefono })) onClose();
      return;
    }
    setGuardando(true);
    try {
      await addCustomer({ name: nombre, telefono, saldoAnterior: Number(saldo) || 0 });
      onClose();
    } catch { /* el error ya se mostró */ } finally { setGuardando(false); }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Users />} tone="primary" /></div>
          <DialogTitle>{cliente ? 'Editar cliente' : 'Nuevo cliente'}</DialogTitle>
          <DialogDescription>{cliente ? 'Datos de contacto del cliente.' : 'Abre una hoja en el cuaderno para este cliente.'}</DialogDescription>
        </DialogHeader>
        <form onSubmit={guardar} className="flex flex-col gap-4">
          <Field label="Nombre">
            <Input required autoFocus maxLength={80} value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Ej. Doña María" />
          </Field>
          <Field label="Teléfono / WhatsApp (opcional)" hint="Para enviarle su cuenta o recordarle el pago.">
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="tel" maxLength={40} value={telefono} onChange={e => setTelefono(e.target.value)} placeholder="Ej. 320 456 7890" className="pl-10" />
            </div>
          </Field>
          {!cliente && (
            <Field label="¿Ya te debía algo? (opcional)" hint="Si lo tenías anotado en el cuaderno de papel, escribe el total aquí.">
              <MoneyInput value={saldo} onChange={e => setSaldo(e.target.value)} placeholder="0" />
            </Field>
          )}
          <DialogFooter className="mt-2">
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={guardando}>{cliente ? 'Guardar cambios' : 'Abrir cuaderno'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Anotar fiado ---------------- */

type Linea =
  | { clave: string; tipo: 'producto'; producto: Product; cantidad: number }
  | { clave: string; tipo: 'otro'; nombre: string; precio: number; cantidad: number };

const precioLinea = (l: Linea) => (l.tipo === 'producto' ? l.producto.price : l.precio);

function FiarDialog({ cliente, onClose }: { cliente: CustomerDebt | null; onClose: () => void }) {
  const { state, fiar } = useStore();
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [nota, setNota] = useState('');
  const [otroNombre, setOtroNombre] = useState('');
  const [otroPrecio, setOtroPrecio] = useState('');
  const [verOtro, setVerOtro] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [idAntes, setIdAntes] = useState<string | null>(null);
  const id = cliente?.id ?? null;
  if (id !== idAntes) {
    setIdAntes(id);
    setLineas([]); setBusqueda(''); setNota(''); setOtroNombre(''); setOtroPrecio(''); setVerOtro(false);
  }

  const enHoja = (pid: string) => lineas.find(l => l.tipo === 'producto' && l.producto.id === pid)?.cantidad ?? 0;
  const productos = state.inventory
    .filter(p => p.name.toLowerCase().includes(busqueda.toLowerCase()) || (p.category ?? '').toLowerCase().includes(busqueda.toLowerCase()))
    .slice(0, 40);

  const agregarProducto = (p: Product) => {
    if (enHoja(p.id) >= p.quantity) return;
    setLineas(ls => ls.some(l => l.tipo === 'producto' && l.producto.id === p.id)
      ? ls.map(l => l.tipo === 'producto' && l.producto.id === p.id ? { ...l, cantidad: l.cantidad + 1 } : l)
      : [...ls, { clave: p.id, tipo: 'producto', producto: p, cantidad: 1 }]);
  };

  const cambiar = (clave: string, delta: number) =>
    setLineas(ls => ls.flatMap(l => {
      if (l.clave !== clave) return [l];
      const max = l.tipo === 'producto' ? l.producto.quantity : Infinity;
      const n = Math.min(max, l.cantidad + delta);
      return n <= 0 ? [] : [{ ...l, cantidad: n }];
    }));

  const agregarOtro = () => {
    const precio = Number(otroPrecio);
    if (!otroNombre.trim() || !(precio > 0)) return;
    setLineas(ls => [...ls, { clave: `otro-${Date.now()}`, tipo: 'otro', nombre: otroNombre.trim(), precio, cantidad: 1 }]);
    setOtroNombre(''); setOtroPrecio(''); setVerOtro(false);
  };

  const total = lineas.reduce((s, l) => s + precioLinea(l) * l.cantidad, 0);

  const guardar = async () => {
    if (!cliente || lineas.length === 0) return;
    setGuardando(true);
    try {
      await fiar(cliente.id, {
        productos: lineas.flatMap(l => l.tipo === 'producto' ? [{ productId: l.producto.id, quantity: l.cantidad }] : []),
        otros: lineas.flatMap(l => l.tipo === 'otro' ? [{ name: l.nombre, quantity: l.cantidad, price: l.precio }] : []),
        nota: nota.trim(),
      });
      onClose();
    } catch { /* el error ya se mostró; la hoja queda como estaba */ } finally { setGuardando(false); }
  };

  return (
    <Dialog open={!!cliente} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="gap-0 p-0 sm:max-w-[960px] sm:p-0">
        <div className="grid md:grid-cols-[minmax(0,1fr)_360px]">
          {/* Productos */}
          <div className="flex min-w-0 flex-col gap-4 p-6 sm:p-7">
            <DialogHeader>
              <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<NotebookPen />} tone="primary" /></div>
              <DialogTitle>Fiar a {cliente?.name}</DialogTitle>
              <DialogDescription>Toca los productos que se lleva. Se descuentan del inventario.</DialogDescription>
            </DialogHeader>
            <SearchInput placeholder="Buscar producto..." value={busqueda} onChange={e => setBusqueda(e.target.value)} autoFocus />
            <div className="thin-scrollbar -mx-1 grid max-h-[340px] grid-cols-1 gap-1.5 overflow-y-auto px-1 sm:grid-cols-2">
              {productos.length === 0 && (
                <EmptyState icon={<PackageSearch />} className="py-6 sm:col-span-2">No hay productos con ese nombre.</EmptyState>
              )}
              {productos.map(p => {
                const agotado = enHoja(p.id) >= p.quantity;
                const cant = enHoja(p.id);
                return (
                  <button
                    key={p.id} type="button" onClick={() => agregarProducto(p)} disabled={agotado}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-45',
                      cant > 0 ? 'border-primary bg-primary/5' : 'border-transparent bg-muted/45 hover:border-border hover:bg-card'
                    )}
                  >
                    <FotoProducto imagen={p.imagen} nombre={p.name} className="size-10" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{p.name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">{dinero(p.price)} · {p.quantity - cant} disp.</p>
                    </div>
                    {cant > 0
                      ? <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-black text-white tabular-nums">{cant}</span>
                      : <Plus className="size-4 shrink-0 text-muted-foreground" />}
                  </button>
                );
              })}
            </div>

            {/* Algo que no está en el inventario */}
            {verOtro ? (
              <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-border p-3 sm:flex-row">
                <Input autoFocus value={otroNombre} onChange={e => setOtroNombre(e.target.value)} placeholder="¿Qué se llevó? Ej. 2 huevos sueltos" className="h-11 flex-1"
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); agregarOtro(); } }} />
                <div className="sm:w-36">
                  <MoneyInput value={otroPrecio} onChange={e => setOtroPrecio(e.target.value)} placeholder="Valor" className="h-11"
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); agregarOtro(); } }} />
                </div>
                <div className="flex gap-2">
                  <Button type="button" className="h-11 flex-1" onClick={agregarOtro} disabled={!otroNombre.trim() || !(Number(otroPrecio) > 0)}>Agregar</Button>
                  <Button type="button" variant="ghost" size="icon" className="size-11" onClick={() => setVerOtro(false)}><X /></Button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setVerOtro(true)} className="flex items-center gap-2 self-start rounded-xl px-3 py-2 text-sm font-bold text-primary transition-colors hover:bg-primary/5">
                <PenLine className="size-4" /> Anotar algo que no está en el inventario
              </button>
            )}
          </div>

          {/* Hoja del cuaderno */}
          <aside className="flex flex-col border-t border-border bg-[#FFFDF6] text-[#1d2433] md:rounded-r-[32px] md:border-t-0 md:border-l dark:bg-[#1b1a16] dark:text-[#ece8dc]">
            <div className="flex items-center gap-3 border-b border-dashed border-[#e4dcc4] px-6 pt-6 pb-4 dark:border-white/10">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[#f3ead0] font-heading text-sm font-black text-[#8a6a12] dark:bg-white/10 dark:text-[#e9cf86]">{iniciales(cliente?.name ?? '')}</div>
              <div className="min-w-0">
                <p className="truncate font-heading font-black">{cliente?.name}</p>
                <p className="text-xs opacity-60">{new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
              </div>
            </div>

            <div className="thin-scrollbar min-h-[180px] flex-1 overflow-y-auto bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_43px,rgba(160,140,90,0.18)_43px,rgba(160,140,90,0.18)_44px)] px-6 py-2">
              {lineas.length === 0 ? (
                <p className="pt-10 text-center text-sm opacity-50">La hoja está en blanco.<br />Toca un producto para anotarlo.</p>
              ) : lineas.map(l => (
                <div key={l.clave} className="flex h-11 items-center gap-2 text-sm">
                  <div className="flex items-center rounded-lg bg-black/5 dark:bg-white/10">
                    <button type="button" onClick={() => cambiar(l.clave, -1)} className="flex size-7 items-center justify-center rounded-lg hover:bg-black/10 dark:hover:bg-white/10"><Minus className="size-3" /></button>
                    <span className="w-5 text-center text-xs font-black tabular-nums">{l.cantidad}</span>
                    <button type="button" onClick={() => cambiar(l.clave, 1)} className="flex size-7 items-center justify-center rounded-lg hover:bg-black/10 dark:hover:bg-white/10"><Plus className="size-3" /></button>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{l.tipo === 'producto' ? l.producto.name : l.nombre}</p>
                    <p className="text-[10px] leading-none opacity-55 tabular-nums">{dinero(precioLinea(l))} c/u{l.tipo === 'otro' && ' · fuera de inventario'}</p>
                  </div>
                  <span className="font-mono font-bold tabular-nums">{dinero(precioLinea(l) * l.cantidad)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-dashed border-[#e4dcc4] px-6 pt-4 pb-6 dark:border-white/10">
              <div className="relative">
                <StickyNote className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 opacity-50" />
                <input value={nota} onChange={e => setNota(e.target.value)} maxLength={200} placeholder="Nota (opcional): lo recogió su hijo…"
                  className="h-10 w-full rounded-xl border border-[#e4dcc4] bg-white/70 pr-3 pl-9 text-sm outline-none placeholder:opacity-60 focus:border-primary focus:ring-4 focus:ring-primary/15 dark:border-white/10 dark:bg-white/5" />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="opacity-60">Debía</span>
                <span className="font-mono tabular-nums">{dinero(cliente?.amount ?? 0)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-heading font-black">Este fiado</span>
                <span className="font-heading text-2xl font-black text-primary tabular-nums">{dinero(total)}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-black/5 px-3 py-2 text-sm dark:bg-white/5">
                <span className="font-semibold">Quedará debiendo</span>
                <span className="font-mono font-black tabular-nums">{dinero((cliente?.amount ?? 0) + total)}</span>
              </div>
              {state.config.limiteFiado > 0 && (cliente?.amount ?? 0) + total > state.config.limiteFiado && (
                <p className="flex items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
                  <AlertTriangle className="size-4 shrink-0" /> Supera el límite de fiado ({dinero(state.config.limiteFiado)}).
                </p>
              )}
              <div className="flex gap-2 pt-1">
                <DialogClose render={<Button type="button" variant="outline" className="flex-1" />}>Cancelar</DialogClose>
                <Button type="button" className="flex-[2]" onClick={guardar} disabled={lineas.length === 0 || guardando}>
                  <NotebookPen /> {guardando ? 'Anotando…' : `Anotar ${dinero(total)}`}
                </Button>
              </div>
            </div>
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Abonar ---------------- */

function AbonarDialog({ cliente, onClose }: { cliente: CustomerDebt | null; onClose: () => void }) {
  const { abonar } = useStore();
  const [monto, setMonto] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [idAntes, setIdAntes] = useState<string | null>(null);
  const id = cliente?.id ?? null;
  if (id !== idAntes) { setIdAntes(id); setMonto(''); }

  const deuda = cliente?.amount ?? 0;
  const valor = Number(monto) || 0;

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cliente || !(valor > 0) || valor > deuda) return;
    setGuardando(true);
    try {
      await abonar(cliente.id, valor);
      onClose();
    } catch { /* el error ya se mostró */ } finally { setGuardando(false); }
  };

  return (
    <Dialog open={!!cliente} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Banknote />} tone="success" /></div>
          <DialogTitle>Abono de {cliente?.name}</DialogTitle>
          <DialogDescription>Debe <strong className="text-foreground">{dinero(deuda)}</strong>. El dinero entra a la caja.</DialogDescription>
        </DialogHeader>
        <form onSubmit={guardar} className="flex flex-col gap-4">
          <Field label="¿Cuánto paga?">
            <MoneyInput required autoFocus min="1" max={deuda} value={monto} onChange={e => setMonto(e.target.value)} placeholder="0" className="h-14 text-xl font-bold" />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Todo', v: deuda },
              { label: 'La mitad', v: Math.round(deuda / 2) },
              { label: '$10.000', v: Math.min(10000, deuda) },
            ].map(o => (
              <button key={o.label} type="button" onClick={() => setMonto(String(o.v))}
                className="rounded-xl border border-border bg-card px-2 py-2 text-xs font-bold transition-colors hover:border-success/40 hover:bg-success/5 hover:text-success">
                {o.label}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-muted/60 px-4 py-3 text-sm">
            <span className="text-muted-foreground">Quedará debiendo</span>
            <span className={cn('font-heading text-lg font-black tabular-nums', deuda - valor <= 0 ? 'text-success' : '')}>
              {valor > deuda ? '—' : dinero(Math.max(0, deuda - valor))}
            </span>
          </div>
          <DialogFooter className="mt-2">
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" variant="success" disabled={guardando || !(valor > 0) || valor > deuda}>
              {deuda - valor === 0 && valor > 0 ? 'Saldar cuenta' : 'Registrar abono'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Cuaderno (historial con detalle) ---------------- */

function CuadernoDialog({ cliente, onClose, onFiar, onAbonar }: {
  cliente: CustomerDebt | null;
  onClose: () => void;
  onFiar: (c: CustomerDebt) => void;
  onAbonar: (c: CustomerDebt) => void;
}) {
  const { state } = useStore();
  const historial = cliente?.history ?? [];

  const enviar = () => {
    if (!cliente?.telefono) return;
    const tienda = state.config.nombreTienda || 'la tienda';
    const pendientes = historial.slice(0, 15).reverse().map(h => {
      const fecha = new Date(h.date).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
      if (h.type === 'abono') return `• ${fecha} — Abono: -${dinero(h.amount)}`;
      const detalle = h.items?.length
        ? '\n' + h.items.map(i => `   ${i.quantity} x ${i.name} (${dinero(i.price)}) = ${dinero(i.price * i.quantity)}`).join('\n')
        : h.nota ? ` (${h.nota})` : '';
      return `• ${fecha} — Fiado: ${dinero(h.amount)}${detalle}`;
    }).join('\n');
    const msg = `Hola ${cliente.name}, te saluda ${tienda}. Este es el detalle de tu cuenta:\n\n${pendientes}\n\n*Saldo pendiente: ${dinero(cliente.amount)}*\n¡Gracias!`;
    window.open(`https://wa.me/${numeroWhatsApp(cliente.telefono)}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <Dialog open={!!cliente} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<BookOpen />} tone="primary" /></div>
          <DialogTitle>Cuaderno de {cliente?.name}</DialogTitle>
          <DialogDescription>Todo lo que se ha fiado y abonado, con el detalle de cada producto.</DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between rounded-2xl bg-ink px-5 py-4 text-ink-foreground">
          <div>
            <Eyebrow className="text-ink-foreground/60">Saldo pendiente</Eyebrow>
            <p className="font-heading text-3xl font-black tabular-nums">{dinero(cliente?.amount ?? 0)}</p>
          </div>
          <div className="flex gap-2">
            {cliente && <Button size="sm" variant="lime" onClick={() => onFiar(cliente)}><NotebookPen /> Fiar</Button>}
            {cliente && cliente.amount > 0 && <Button size="sm" variant="success" onClick={() => onAbonar(cliente)}><Banknote /> Abonar</Button>}
          </div>
        </div>

        {historial.length === 0 ? (
          <EmptyState icon={<BookOpen />} className="py-8">Todavía no hay anotaciones.</EmptyState>
        ) : (
          <div className="thin-scrollbar max-h-[46vh] space-y-2 overflow-y-auto pr-1">
            {historial.map(h => <Anotacion key={h.id} h={h} />)}
          </div>
        )}

        {cliente?.telefono && historial.length > 0 && (
          <DialogFooter>
            <Button variant="outline" className="text-success hover:text-success" onClick={enviar}>
              <MessageCircle /> Enviar cuenta por WhatsApp
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function Anotacion({ h }: { h: CustomerHistoryEntry }) {
  const [abierta, setAbierta] = useState(false);
  const esFiado = h.type === 'fiado';
  const conDetalle = esFiado && (h.items?.length ?? 0) > 0;
  const unidades = h.items?.reduce((s, i) => s + i.quantity, 0) ?? 0;

  return (
    <div className={cn('overflow-hidden rounded-2xl border bg-card transition-colors', abierta ? 'border-primary/30' : 'border-border')}>
      <button type="button" onClick={() => conDetalle && setAbierta(a => !a)} className={cn('flex w-full items-center gap-3 p-3 text-left', conDetalle && 'hover:bg-muted/40')}>
        <IconTile size="sm" tone={esFiado ? 'warning' : 'success'} icon={esFiado ? <Receipt /> : <Banknote />} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {esFiado
              ? (conDetalle ? `Fiado · ${unidades} producto${unidades === 1 ? '' : 's'}` : (h.nota || 'Fiado'))
              : 'Abono'}
          </p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarDays className="size-3" /> {fechaLarga(h.date)}{h.usuario && ` · ${h.usuario}`}
          </p>
        </div>
        <span className={cn('font-heading font-black tabular-nums', esFiado ? 'text-foreground' : 'text-success')}>
          {esFiado ? '+' : '−'}{dinero(h.amount)}
        </span>
        {conDetalle && <ChevronDown className={cn('size-4 text-muted-foreground transition-transform', abierta && 'rotate-180')} />}
      </button>

      {abierta && conDetalle && (
        <div className="border-t border-dashed border-border bg-muted/30 px-4 py-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                <th className="pb-1.5 text-left font-bold">Producto</th>
                <th className="pb-1.5 text-center font-bold">Cant.</th>
                <th className="pb-1.5 text-right font-bold">Precio</th>
                <th className="pb-1.5 text-right font-bold">Subtotal</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {h.items!.map((i, idx) => (
                <tr key={idx} className="border-t border-border/60">
                  <td className="py-1.5 pr-2 font-medium">{i.name}{!i.productId && <span className="ml-1.5 text-[10px] text-muted-foreground">(fuera de inv.)</span>}</td>
                  <td className="py-1.5 text-center">{i.quantity}</td>
                  <td className="py-1.5 text-right text-muted-foreground">{dinero(i.price)}</td>
                  <td className="py-1.5 text-right font-bold">{dinero(i.price * i.quantity)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border">
                <td colSpan={3} className="pt-2 text-right text-xs font-bold text-muted-foreground uppercase">Total</td>
                <td className="pt-2 text-right font-heading font-black">{dinero(h.amount)}</td>
              </tr>
            </tfoot>
          </table>
          {h.nota && <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><StickyNote className="size-3" /> {h.nota}</p>}
        </div>
      )}
    </div>
  );
}

/* ---------------- Eliminar ---------------- */

function EliminarDialog({ cliente, onClose }: { cliente: CustomerDebt | null; onClose: () => void }) {
  const { removeCustomer } = useStore();
  return (
    <Dialog open={!!cliente} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Trash2 />} tone="danger" /></div>
          <DialogTitle>Eliminar cliente</DialogTitle>
          <DialogDescription>
            ¿Eliminar a <strong className="text-foreground">{cliente?.name}</strong> y su cuaderno?
            {cliente && cliente.amount > 0 && <> Todavía te debe <strong className="text-destructive">{dinero(cliente.amount)}</strong> y esa deuda se perderá.</>}
            {' '}Los abonos ya registrados en Finanzas no se borran.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
          <Button variant="destructive" onClick={() => { if (cliente) removeCustomer(cliente.id); onClose(); }}>
            <Trash2 /> Eliminar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Acceso del cliente a la app ---------------- */

function AccesoDialog({ cliente, onClose }: { cliente: CustomerDebt | null; onClose: () => void }) {
  const { guardarAcceso, quitarAcceso } = useStore();
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [ver, setVer] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [idAntes, setIdAntes] = useState<string | null>(null);
  const id = cliente?.id ?? null;
  if (id !== idAntes) {
    setIdAntes(id);
    // Sugerencia: nombre en minúsculas sin espacios ni tildes
    const sugerido = (cliente?.name ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
    setUsuario(cliente?.acceso ?? sugerido);
    setClave('');
    setVer(false);
  }
  const tiene = !!cliente?.acceso;

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cliente) return;
    setGuardando(true);
    try {
      await guardarAcceso(cliente.id, { username: usuario.trim(), password: clave || undefined });
      onClose();
    } catch { /* el error ya se mostró */ } finally { setGuardando(false); }
  };

  return (
    <Dialog open={!!cliente} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Smartphone />} tone="info" /></div>
          <DialogTitle>Acceso a la app</DialogTitle>
          <DialogDescription>
            Con este usuario, {cliente?.name} puede ver su cuaderno de fiados y los productos disponibles desde su celular.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={guardar} className="flex flex-col gap-4">
          {tiene && <Pill tone="success" dot className="self-start">Ya tiene acceso como “{cliente?.acceso}”</Pill>}
          <Field label="Usuario">
            <Input required autoFocus maxLength={40} value={usuario} onChange={e => setUsuario(e.target.value.replace(/\s/g, ''))} placeholder="Ej. maria.lopez" />
          </Field>
          <Field label={tiene ? 'Nueva contraseña (opcional)' : 'Contraseña'} hint={tiene ? 'Déjala vacía para conservar la actual.' : 'Mínimo 4 caracteres. Entrégasela al cliente.'}>
            <div className="relative">
              <Input type={ver ? 'text' : 'password'} required={!tiene} minLength={4} maxLength={60} value={clave} onChange={e => setClave(e.target.value)} placeholder="••••" className="pr-12" />
              <button type="button" onClick={() => setVer(v => !v)} className="absolute top-1/2 right-3 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted" title={ver ? 'Ocultar' : 'Mostrar'}>
                {ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>
          <DialogFooter className={cn('mt-2', tiene && 'sm:justify-between')}>
            {tiene && cliente && (
              <Button type="button" variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => { quitarAcceso(cliente.id); onClose(); }}>
                <Trash2 /> Quitar acceso
              </Button>
            )}
            <div className="flex gap-2">
              <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
              <Button type="submit" disabled={guardando}><KeyRound /> {tiene ? 'Guardar' : 'Dar acceso'}</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
