// Muestra proveedores y compras
import React, { useMemo, useState } from 'react';
import { useStore } from '../store';
import type { SupplierDebt, SupplierInput } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Truck, Plus, History, MessageCircle, SearchX, ShoppingBasket, Pencil, Trash2, Phone, CalendarDays, Wallet, Receipt, StickyNote, Banknote } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { StatCard, Panel, SearchInput, EmptyState, Field, MoneyInput, IconTile, Pill } from '@/components/ui/kit';
import { cn } from '@/lib/utils';

const dinero = (n: number) => `$${n.toLocaleString('es-CO')}`;
const fechaCorta = (d?: string) =>
  d ? new Date(d).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

/** Compras del proveedor (ignora movimientos antiguos de crédito) */
const compras = (p: SupplierDebt) => (p.history ?? []).filter(h => h.type === 'compra');

const esteMes = (fecha: string) => {
  const d = new Date(fecha);
  const hoy = new Date();
  return d.getMonth() === hoy.getMonth() && d.getFullYear() === hoy.getFullYear();
};

/** Número para WhatsApp: si tiene 10 dígitos se asume celular de Colombia */
const numeroWhatsApp = (tel: string) => {
  const d = tel.replace(/\D/g, '');
  return d.length === 10 ? `57${d}` : d;
};

type Modal =
  | { tipo: 'nuevo' }
  | { tipo: 'editar'; proveedor: SupplierDebt }
  | { tipo: 'compra'; proveedor: SupplierDebt }
  | { tipo: 'historial'; proveedor: SupplierDebt }
  | { tipo: 'eliminar'; proveedor: SupplierDebt }
  | null;

export function SuppliersTab() {
  const { state } = useStore();
  const [busqueda, setBusqueda] = useState('');
  const [modal, setModal] = useState<Modal>(null);
  const cerrar = () => setModal(null);

  const proveedores = state.supplierDebts || [];
  const comprasMes = proveedores.flatMap(compras).filter(c => esteMes(c.date));
  const totalMes = comprasMes.reduce((s, c) => s + c.amount, 0);

  const filtrados = useMemo(() => {
    const q = busqueda.toLowerCase();
    return proveedores
      .filter(p => p.name.toLowerCase().includes(q) || (p.notas ?? '').toLowerCase().includes(q))
      .sort((a, b) => new Date(b.dueDate ?? 0).getTime() - new Date(a.dueDate ?? 0).getTime());
  }, [proveedores, busqueda]);

  // Mantiene los datos del proveedor del modal al día después de guardar
  const actual = (p: SupplierDebt) => proveedores.find(x => x.id === p.id) ?? p;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard label="Proveedores" value={proveedores.length} icon={<Truck />} tone="info" hint="Tu directorio de distribuidores" />
        <StatCard label="Comprado este mes" value={dinero(totalMes)} icon={<Wallet />} tone="primary" hint="Pagado de contado, sale de la caja" />
        <StatCard label="Compras este mes" value={comprasMes.length} icon={<Receipt />} tone="success" hint="Pedidos registrados" />
      </div>

      <Panel
        title="Proveedores"
        description="Tus distribuidores y las compras que les pagas de contado."
        icon={<Truck />}
        iconTone="info"
        actions={
          <>
            <SearchInput
              wrapperClassName="w-full sm:w-64"
              placeholder="Buscar proveedor..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <Button className="h-11 w-full sm:w-auto" onClick={() => setModal({ tipo: 'nuevo' })}>
              <Plus /> Nuevo Proveedor
            </Button>
          </>
        }
      >
        {filtrados.length === 0 ? (
          <EmptyState icon={proveedores.length ? <SearchX /> : <Truck />} title={proveedores.length ? 'Sin resultados' : 'Aún no tienes proveedores'}>
            {proveedores.length ? 'Ningún proveedor coincide con la búsqueda.' : 'Registra a tus distribuidores para llevar el control de lo que les compras.'}
          </EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {filtrados.map(p => (
              <TarjetaProveedor
                key={p.id}
                proveedor={p}
                onCompra={() => setModal({ tipo: 'compra', proveedor: p })}
                onHistorial={() => setModal({ tipo: 'historial', proveedor: p })}
                onEditar={() => setModal({ tipo: 'editar', proveedor: p })}
                onEliminar={() => setModal({ tipo: 'eliminar', proveedor: p })}
              />
            ))}
          </div>
        )}
      </Panel>

      <ProveedorDialog
        open={modal?.tipo === 'nuevo' || modal?.tipo === 'editar'}
        proveedor={modal?.tipo === 'editar' ? modal.proveedor : null}
        onClose={cerrar}
      />
      <CompraDialog proveedor={modal?.tipo === 'compra' ? modal.proveedor : null} onClose={cerrar} />
      <HistorialDialog proveedor={modal?.tipo === 'historial' ? actual(modal.proveedor) : null} onClose={cerrar} />
      <EliminarDialog proveedor={modal?.tipo === 'eliminar' ? modal.proveedor : null} onClose={cerrar} />
    </div>
  );
}

/* ---------------- Tarjeta ---------------- */

function TarjetaProveedor({ proveedor: p, onCompra, onHistorial, onEditar, onEliminar }: {
  proveedor: SupplierDebt;
  onCompra: () => void;
  onHistorial: () => void;
  onEditar: () => void;
  onEliminar: () => void;
}) {
  const lista = compras(p);
  const delMes = lista.filter(c => esteMes(c.date)).reduce((s, c) => s + c.amount, 0);
  const ultima = lista[0];
  const iniciales = p.name.trim().split(/\s+/).slice(0, 2).map(x => x[0]?.toUpperCase()).join('');

  return (
    <article className="group flex flex-col rounded-[22px] border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-info/20 to-info/5 font-heading text-sm font-black text-info ring-1 ring-info/15">
          {iniciales || <Truck className="size-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="truncate font-heading text-base font-black">{p.name}</h4>
          {p.telefono
            ? <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Phone className="size-3" /> {p.telefono}</p>
            : <p className="mt-0.5 text-xs text-muted-foreground/60 italic">Sin teléfono</p>}
        </div>
        <div className="flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
          <button type="button" onClick={onEditar} title="Editar" className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil className="size-4" /></button>
          <button type="button" onClick={onEliminar} title="Eliminar" className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="size-4" /></button>
        </div>
      </div>

      {p.notas && (
        <p className="mt-3 line-clamp-2 rounded-xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground">{p.notas}</p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-muted/50 px-3 py-2.5">
          <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">Este mes</p>
          <p className="mt-0.5 font-heading text-lg font-black tabular-nums">{dinero(delMes)}</p>
        </div>
        <div className="rounded-xl bg-muted/50 px-3 py-2.5">
          <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">Última compra</p>
          <p className="mt-0.5 text-sm font-bold">{ultima ? fechaCorta(ultima.date) : <span className="font-medium text-muted-foreground">—</span>}</p>
        </div>
      </div>

      {p.amount > 0 && (
        <Pill tone="warning" dot className="mt-3 self-start">Saldo antiguo: {dinero(p.amount)}</Pill>
      )}

      <div className="mt-4 flex gap-2">
        <Button className="h-10 flex-1" onClick={onCompra}>
          <ShoppingBasket /> Registrar compra
        </Button>
        <Button variant="outline" size="icon" className="size-10" onClick={onHistorial} title="Historial de compras">
          <History />
        </Button>
        {p.telefono && (
          <Button
            variant="outline" size="icon" className="size-10 text-success hover:text-success" title="Escribir por WhatsApp"
            onClick={() => window.open(`https://wa.me/${numeroWhatsApp(p.telefono!)}?text=${encodeURIComponent(`Hola ${p.name}, quisiera hacer un pedido.`)}`, '_blank')}
          >
            <MessageCircle />
          </Button>
        )}
      </div>
    </article>
  );
}

/* ---------------- Modales ---------------- */

function ProveedorDialog({ open, proveedor, onClose }: { open: boolean; proveedor: SupplierDebt | null; onClose: () => void }) {
  const { addSupplier, updateSupplier } = useStore();
  const [datos, setDatos] = useState<SupplierInput>({ name: '', telefono: '', notas: '' });
  const [abiertoAntes, setAbiertoAntes] = useState(false);
  if (open !== abiertoAntes) {
    setAbiertoAntes(open);
    if (open) setDatos({ name: proveedor?.name ?? '', telefono: proveedor?.telefono ?? '', notas: proveedor?.notas ?? '' });
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datos.name.trim()) return;
    const ok = proveedor ? await updateSupplier(proveedor.id, datos) : await addSupplier(datos);
    if (ok) onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Truck />} tone="info" /></div>
          <DialogTitle>{proveedor ? 'Editar proveedor' : 'Nuevo proveedor'}</DialogTitle>
          <DialogDescription>Datos de contacto del distribuidor.</DialogDescription>
        </DialogHeader>
        <form onSubmit={guardar} className="flex flex-col gap-4">
          <Field label="Nombre">
            <Input required autoFocus maxLength={80} value={datos.name} onChange={e => setDatos({ ...datos, name: e.target.value })} placeholder="Ej. Distribuidora Coca-Cola" />
          </Field>
          <Field label="Teléfono / WhatsApp (opcional)">
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="tel" maxLength={40} value={datos.telefono} onChange={e => setDatos({ ...datos, telefono: e.target.value })} placeholder="Ej. 320 456 7890" className="pl-10" />
            </div>
          </Field>
          <Field label="Notas (opcional)" hint="Qué le compras, días de visita, nombre del vendedor…">
            <div className="relative">
              <StickyNote className="pointer-events-none absolute top-3.5 left-4 size-4 text-muted-foreground" />
              <textarea
                rows={3} maxLength={200} value={datos.notas} onChange={e => setDatos({ ...datos, notas: e.target.value })}
                placeholder="Ej. Gaseosas y agua. Pasa los martes."
                className="w-full resize-none rounded-xl border border-input bg-card py-3 pr-4 pl-10 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 focus:border-primary focus:ring-4 focus:ring-primary/15"
              />
            </div>
          </Field>
          <DialogFooter className="mt-2">
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit">{proveedor ? 'Guardar cambios' : 'Guardar proveedor'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CompraDialog({ proveedor, onClose }: { proveedor: SupplierDebt | null; onClose: () => void }) {
  const { state, addSupplierPurchase } = useStore();
  const [monto, setMonto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [idAntes, setIdAntes] = useState<string | null>(null);
  const id = proveedor?.id ?? null;
  if (id !== idAntes) {
    setIdAntes(id);
    setMonto('');
    setDescripcion('');
  }

  const valor = Number(monto) || 0;
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proveedor || !(valor > 0)) return;
    if (await addSupplierPurchase(proveedor.id, valor, descripcion.trim())) onClose();
  };

  return (
    <Dialog open={!!proveedor} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<ShoppingBasket />} tone="primary" /></div>
          <DialogTitle>Registrar compra</DialogTitle>
          <DialogDescription>A {proveedor?.name}. Se paga de contado.</DialogDescription>
        </DialogHeader>
        <form onSubmit={guardar} className="flex flex-col gap-4">
          <Field label="Valor pagado">
            <MoneyInput required autoFocus min="1" value={monto} onChange={e => setMonto(e.target.value)} placeholder="0" className="h-14 text-xl font-bold" />
          </Field>
          <Field label="¿Qué compraste? (opcional)">
            <Input maxLength={160} value={descripcion} onChange={e => setDescripcion(e.target.value)} placeholder="Ej. 5 pacas de gaseosa" />
          </Field>
          <div className="flex items-start gap-3 rounded-2xl bg-primary/5 px-4 py-3 text-sm ring-1 ring-primary/15">
            <Banknote className="mt-0.5 size-4 shrink-0 text-primary" />
            <p className="text-muted-foreground">
              Se descontará <strong className="text-foreground">{dinero(valor)}</strong> de la caja
              (hoy tienes {dinero(state.baseEfectivo)}) y quedará como gasto en Finanzas.
            </p>
          </div>
          <DialogFooter className="mt-2">
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit">Pagar y registrar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function HistorialDialog({ proveedor, onClose }: { proveedor: SupplierDebt | null; onClose: () => void }) {
  const historial = proveedor?.history ?? [];
  const total = (proveedor ? compras(proveedor) : []).reduce((s, c) => s + c.amount, 0);
  const nombreTipo = { compra: 'Compra', abono: 'Pago (crédito)', deuda: 'Factura a crédito' } as const;

  return (
    <Dialog open={!!proveedor} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<History />} tone="info" /></div>
          <DialogTitle>Compras a {proveedor?.name}</DialogTitle>
          <DialogDescription>Total comprado: <strong className="text-foreground">{dinero(total)}</strong></DialogDescription>
        </DialogHeader>
        {historial.length === 0 ? (
          <EmptyState icon={<ShoppingBasket />} className="py-8">Aún no hay compras registradas.</EmptyState>
        ) : (
          <div className="thin-scrollbar max-h-[50vh] space-y-2 overflow-y-auto pr-1">
            {historial.map(h => (
              <div key={h.id} className="flex items-center gap-3 rounded-2xl border border-border bg-muted/35 p-3">
                <IconTile size="sm" tone={h.type === 'compra' ? 'primary' : 'neutral'} icon={h.type === 'compra' ? <ShoppingBasket /> : <Receipt />} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{h.descripcion || nombreTipo[h.type]}</p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <CalendarDays className="size-3" />
                    {new Date(h.date).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                </div>
                <span className={cn('font-heading font-black tabular-nums', h.type === 'compra' ? 'text-foreground' : 'text-muted-foreground')}>{dinero(h.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function EliminarDialog({ proveedor, onClose }: { proveedor: SupplierDebt | null; onClose: () => void }) {
  const { removeSupplier } = useStore();
  return (
    <Dialog open={!!proveedor} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Trash2 />} tone="danger" /></div>
          <DialogTitle>Eliminar proveedor</DialogTitle>
          <DialogDescription>
            ¿Eliminar a <strong className="text-foreground">{proveedor?.name}</strong>? Las compras ya registradas en Finanzas no se borran.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
          <Button variant="destructive" onClick={() => { if (proveedor) removeSupplier(proveedor.id); onClose(); }}>
            <Trash2 /> Eliminar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
