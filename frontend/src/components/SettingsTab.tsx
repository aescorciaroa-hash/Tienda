// Ajustes de la tienda
import React, { useState } from 'react';
import { Store, LayoutGrid, Camera, MapPin, Phone, Mail, Plus, ChevronRight, ReceiptText, PackageSearch, Pencil, Hash, Percent, MessageSquareText, UserRound, Barcode, CalendarClock, HandCoins, Boxes, Globe, Map as MapIcon, Building2, CreditCard, CalendarCheck, Crown, Lock } from 'lucide-react';
import { useStore } from '../store';
import { Config, formatoFactura } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ImageUpload } from '@/components/ui/image-upload';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { Field, IconTile, MoneyInput, Pill, type Tone } from '@/components/ui/kit';
import { Ticket } from './Ticket';
import { Suscripcion } from './Suscripcion';
import { UbicacionPicker, type Coordenadas } from '@/components/ui/ubicacion-picker';
import { cn } from '@/lib/utils';

export type Seccion = 'negocio' | 'factura' | 'inventario' | 'modulos' | 'mapa' | 'suscripcion';

const ESTADO_SUSCRIPCION = {
  al_dia: { label: 'Al día', tone: 'success' },
  por_vencer: { label: 'Por vencer', tone: 'warning' },
  en_gracia: { label: 'Vencida · pocos días de gracia', tone: 'danger' },
  vencida: { label: 'Vencida', tone: 'danger' },
  suspendida: { label: 'Suspendida', tone: 'neutral' },
} as const;

const EJEMPLO = [
  { name: 'Arroz Diana 500g', quantity: 2, price: 3200 },
  { name: 'Leche Alquería 1L', quantity: 1, price: 4800 },
  { name: 'Coca-Cola 400ml', quantity: 3, price: 2500 },
];

export function SettingsTab({ abrirAlEntrar, onAbierto }: { abrirAlEntrar?: Seccion | null; onAbierto?: () => void } = {}) {
  const { state, refrescarSesion } = useStore();
  const c = state.config;
  const [abierta, setAbierta] = useState<Seccion | null>(abrirAlEntrar ?? null);
  // Si llega una petición nueva para abrir una sección (ej. desde un aviso), se abre y se avisa que ya se usó
  React.useEffect(() => {
    if (abrirAlEntrar) { setAbierta(abrirAlEntrar); onAbierto?.(); }
  }, [abrirAlEntrar]); // eslint-disable-line react-hooks/exhaustive-deps
  const abrir = (s: Seccion) => () => setAbierta(s);
  const completos = [c.nit, c.direccion, c.telefono, c.email, c.logo].filter(Boolean).length;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
      <div className="space-y-6">
        {/* Perfil de la tienda */}
        <section className="relative overflow-hidden rounded-[28px] border border-border bg-card shadow-soft">
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-br from-primary via-primary to-blue-400 dark:to-blue-900" />
          <div className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-white/15 blur-2xl" />
          <div className="relative flex flex-col gap-5 px-6 pt-14 pb-6 sm:flex-row sm:items-end sm:px-8">
            <button
              type="button"
              onClick={abrir('negocio')}
              title="Cambiar logo"
              className="group relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-[26px] border-4 border-card bg-white shadow-lift"
            >
              {c.logo
                ? <img src={c.logo} alt="Logo" className="max-h-[80%] max-w-[80%] object-contain" />
                : <span className="flex size-full items-center justify-center bg-primary text-white"><Store className="size-10" /></span>}
              <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100">
                <Camera className="size-6" />
              </span>
            </button>
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-heading text-2xl font-black tracking-tight">{c.nombreTienda}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {c.nit ? `NIT ${c.nit}` : 'Completa los datos que salen en tus facturas'}
              </p>
            </div>
            <Button variant="outline" className="h-11 shrink-0" onClick={abrir('negocio')}>
              <Pencil /> Editar perfil
            </Button>
          </div>
          <div className="grid gap-2 border-t border-border p-3 sm:grid-cols-3">
            <DatoContacto icon={<MapPin />} valor={c.direccion} vacio="Agregar dirección" onClick={abrir('negocio')} />
            <DatoContacto icon={<Phone />} valor={c.telefono} vacio="Agregar teléfono" onClick={abrir('negocio')} />
            <DatoContacto icon={<Mail />} valor={c.email} vacio="Agregar correo" onClick={abrir('negocio')} />
          </div>
          {completos < 5 && (
            <div className="flex items-center gap-3 border-t border-border bg-muted/40 px-6 py-3 sm:px-8">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(completos / 5) * 100}%` }} />
              </div>
              <span className="text-xs font-bold text-muted-foreground">Perfil {Math.round((completos / 5) * 100)}% completo</span>
            </div>
          )}
        </section>

        <Grupo titulo="Factura y ticket" descripcion="Numeración, impuestos y lo que se imprime en cada venta.">
          <Fila icon={<Hash />} tone="info" label="Próxima factura" onClick={abrir('factura')}
            valor={<span className="rounded-lg bg-muted px-2.5 py-1 font-mono text-[13px] font-bold">{formatoFactura(c, c.siguienteFactura)}</span>} />
          <Fila icon={<Percent />} tone="info" label="IVA" onClick={abrir('factura')}
            valor={c.mostrarIva ? <Estado activo texto={`${c.porcentajeIva}% incluido`} /> : <Estado activo={false} texto="No se muestra" />} />
          <Fila icon={<UserRound />} tone="info" label="Operador en el ticket" onClick={abrir('factura')} valor={<Estado activo={c.mostrarOperador} />} />
          <Fila icon={<Barcode />} tone="info" label="Código de barras" onClick={abrir('factura')} valor={<Estado activo={c.mostrarCodigoBarras} />} />
          <Fila icon={<MessageSquareText />} tone="info" label="Mensaje al pie" onClick={abrir('factura')}
            valor={c.mensajePie ? <span className="block max-w-[220px] truncate text-sm text-muted-foreground">“{c.mensajePie}”</span> : <Agregar />} />
        </Grupo>

        <Grupo titulo="Tu tienda en el mapa" descripcion="Para que las personas cercanas encuentren tus productos en el buscador.">
          <Fila icon={<MapIcon />} tone="primary" label="Ubicación" onClick={abrir('mapa')}
            valor={c.ubicacion ? <Estado activo texto="Configurada" /> : <Agregar />} />
          <Fila icon={<Building2 />} tone="primary" label="Ciudad" onClick={abrir('mapa')}
            valor={c.ciudad ? <span className="text-sm font-bold">{c.ciudad}</span> : <Agregar />} />
          <Fila icon={<Globe />} tone="primary" label="Aparecer en el buscador" descripcion="Muestra tus productos disponibles y su precio" onClick={abrir('mapa')}
            valor={<Estado activo={!!c.publica && !!c.ubicacion} texto={!c.ubicacion ? 'Falta ubicación' : c.publica ? 'Visible' : 'Oculta'} />} />
        </Grupo>

        {c.suscripcion && (
          <Grupo titulo="Suscripción" descripcion="Tu plan, tus pagos y la renovación en línea.">
            <Fila icon={<Crown />} tone="info" label="Plan" onClick={abrir('suscripcion')}
              valor={<span className="text-sm font-bold">{c.plan?.nombre ?? 'Sin plan'}</span>} />
            <Fila icon={<CreditCard />} tone="info" label="Estado" onClick={abrir('suscripcion')}
              valor={<Pill tone={ESTADO_SUSCRIPCION[c.suscripcion.estado].tone} dot>{ESTADO_SUSCRIPCION[c.suscripcion.estado].label}</Pill>} />
            <Fila icon={<CalendarCheck />} tone="info" label={c.suscripcion.enPrueba ? 'Prueba gratis hasta' : 'Pagado hasta'} onClick={abrir('suscripcion')}
              valor={<span className="text-sm font-bold">{c.suscripcion.pagadoHasta ? new Date(c.suscripcion.pagadoHasta).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Sin fecha de cobro'}</span>} />
            {c.suscripcion.valorMensual > 0 && (
              <Fila icon={<HandCoins />} tone="info" label="Valor mensual" onClick={abrir('suscripcion')}
                valor={<span className="text-sm font-bold tabular-nums">${c.suscripcion.valorMensual.toLocaleString('es-CO')}</span>} />
            )}
          </Grupo>
        )}

        <Grupo titulo="Módulos" descripcion="Activa solo lo que usa tu tienda; lo demás no aparece en el menú.">
          <Fila icon={<HandCoins />} tone="success" label="Base de Fiados" descripcion="Clientes que compran fiado y sus abonos" onClick={abrir('modulos')}
            valor={<Estado activo={c.moduloFiados} texto={c.moduloFiados ? 'Activo' : 'Desactivado'} />} />
        </Grupo>

        <Grupo titulo="Inventario y alertas" descripcion="Cuándo debe avisarte el sistema.">
          <Fila icon={<Boxes />} tone="warning" label="Stock bajo desde" onClick={abrir('inventario')}
            valor={<span className="text-sm font-bold tabular-nums">{c.stockMinimo} unidades</span>} />
          <Fila icon={<CalendarClock />} tone="warning" label="Aviso de vencimiento" onClick={abrir('inventario')}
            valor={<span className="text-sm font-bold tabular-nums">{c.diasAlertaVencimiento} días antes</span>} />
          {c.moduloFiados && (
            <Fila icon={<HandCoins />} tone="warning" label="Límite de fiado por cliente" onClick={abrir('inventario')}
              valor={<span className="text-sm font-bold tabular-nums">${c.limiteFiado.toLocaleString('es-CO')}</span>} />
          )}
        </Grupo>
      </div>

      {/* Vista previa del ticket */}
      <section className="overflow-hidden rounded-[28px] border border-border bg-card shadow-soft xl:sticky xl:top-0">
        <header className="flex items-center justify-between gap-3 px-6 pt-6 pb-4">
          <div>
            <h3 className="font-heading text-lg leading-tight font-bold">Vista previa</h3>
            <p className="text-sm text-muted-foreground">Así se verá tu ticket impreso.</p>
          </div>
          <Pill tone="success" dot>En vivo</Pill>
        </header>
        <div className="relative flex justify-center bg-muted/50 px-5 pt-6 pb-8">
          <div className="bg-dots pointer-events-none absolute inset-0 opacity-70" />
          <Ticket
            config={c}
            lineas={EJEMPLO}
            numero={formatoFactura(c, c.siguienteFactura)}
            operador={state.currentUser?.name}
          />
        </div>
      </section>

      <NegocioDialog open={abierta === 'negocio'} onClose={() => setAbierta(null)} />
      <FacturaDialog open={abierta === 'factura'} onClose={() => setAbierta(null)} />
      <InventarioDialog open={abierta === 'inventario'} onClose={() => setAbierta(null)} />
      <ModulosDialog open={abierta === 'modulos'} onClose={() => setAbierta(null)} />
      <MapaDialog open={abierta === 'mapa'} onClose={() => setAbierta(null)} />
      <Dialog open={abierta === 'suscripcion'} onOpenChange={(o) => !o && setAbierta(null)}>
        <DialogContent className="sm:max-w-[920px]">
          <DialogHeader>
            <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Crown />} tone="info" /></div>
            <DialogTitle>Mi suscripción</DialogTitle>
            <DialogDescription>Paga en línea, renueva o cambia de plan. El pago se registra solo.</DialogDescription>
          </DialogHeader>
          <Suscripcion onPagado={() => refrescarSesion()} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ---------------- Piezas de la pantalla ---------------- */

function DatoContacto({ icon, valor, vacio, onClick }: { icon: React.ReactNode; valor: string; vacio: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex min-w-0 items-center gap-2.5 rounded-2xl px-3.5 py-3 text-left text-sm transition-colors [&>svg]:size-4 [&>svg]:shrink-0',
        valor ? 'text-foreground hover:bg-muted/60 [&>svg]:text-muted-foreground' : 'text-primary hover:bg-primary/5'
      )}
    >
      {valor ? icon : <Plus />}
      <span className={cn('truncate', valor ? 'font-medium' : 'font-bold')}>{valor || vacio}</span>
    </button>
  );
}

function Grupo({ titulo, descripcion, children }: { titulo: string; descripcion: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 px-1">
        <h3 className="font-heading text-lg leading-tight font-bold">{titulo}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">{descripcion}</p>
      </div>
      <div className="divide-y divide-border overflow-hidden rounded-[24px] border border-border bg-card shadow-soft">
        {children}
      </div>
    </section>
  );
}

function Fila({ icon, tone, label, descripcion, valor, onClick }: {
  icon: React.ReactNode;
  tone: Tone;
  label: string;
  descripcion?: string;
  valor: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-muted/40 sm:px-6">
      <IconTile icon={icon} tone={tone} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold">{label}</p>
        {descripcion && <p className="truncate text-xs text-muted-foreground">{descripcion}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {valor}
        <ChevronRight className="size-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-muted-foreground" />
      </div>
    </button>
  );
}

function Estado({ activo, texto }: { activo: boolean; texto?: string }) {
  return activo
    ? <Pill tone="success" dot>{texto ?? 'Visible'}</Pill>
    : <Pill tone="neutral">{texto ?? 'Oculto'}</Pill>;
}

function Agregar() {
  return <span className="text-sm font-bold text-primary">Agregar</span>;
}

/* ---------------- Modales ---------------- */

/** Copia editable de la configuración que se reinicia cada vez que se abre el modal */
function useBorrador(open: boolean) {
  const { state, updateConfig } = useStore();
  const [borrador, setBorrador] = useState<Config>(state.config);
  const [abiertoAntes, setAbiertoAntes] = useState(open);
  if (open !== abiertoAntes) {
    setAbiertoAntes(open);
    if (open) setBorrador(state.config);
  }
  const set = <K extends keyof Config>(k: K, v: Config[K]) => setBorrador(b => ({ ...b, [k]: v }));
  return { borrador, set, updateConfig };
}

function ModalSeccion({ open, onClose, icon, tone, title, description, onSubmit, children, wide }: {
  open: boolean;
  onClose: () => void;
  icon: React.ReactNode;
  tone: Tone;
  title: string;
  description: string;
  onSubmit: () => Promise<void>;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const [guardando, setGuardando] = useState(false);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await onSubmit();
      onClose();
    } catch {
      // El error ya se mostró; el modal queda abierto para corregir
    } finally {
      setGuardando(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={wide ? 'sm:max-w-[560px]' : 'sm:max-w-[480px]'}>
        <DialogHeader>
          <div data-slot="dialog-icon" className="mb-2"><IconTile icon={icon} tone={tone} /></div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} className="flex flex-col gap-4">
          {children}
          <DialogFooter className="mt-2">
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar cambios'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NegocioDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { borrador: b, set, updateConfig } = useBorrador(open);
  return (
    <ModalSeccion
      open={open} onClose={onClose} icon={<Store />} tone="primary" wide
      title="Datos del negocio" description="Esta información aparece en el encabezado de tus facturas."
      onSubmit={() => updateConfig({ nombreTienda: b.nombreTienda, logo: b.logo, nit: b.nit, direccion: b.direccion, telefono: b.telefono, email: b.email })}
    >
      <Field label="Nombre de la tienda">
        <Input value={b.nombreTienda} onChange={e => set('nombreTienda', e.target.value)} required maxLength={80} autoFocus placeholder="Ej. Tienda Doña Rosa" />
      </Field>
      <Field label="Logo de la tienda" hint="PNG, JPG, WebP o SVG. Se ajusta automáticamente; se ve mejor con fondo transparente.">
        <ImageUpload value={b.logo} onChange={v => set('logo', v)} titulo="Sube tu logo" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="NIT">
          <Input value={b.nit} onChange={e => set('nit', e.target.value)} maxLength={40} placeholder="Ej. 901.423.881-2" />
        </Field>
        <Field label="Teléfono">
          <Input value={b.telefono} onChange={e => set('telefono', e.target.value)} maxLength={40} placeholder="Ej. 320 456 7890" />
        </Field>
      </div>
      <Field label="Dirección">
        <Input value={b.direccion} onChange={e => set('direccion', e.target.value)} maxLength={120} placeholder="Ej. Calle 12 #34-56, Centro" />
      </Field>
      <Field label="Correo">
        <Input type="email" value={b.email} onChange={e => set('email', e.target.value)} maxLength={80} placeholder="tienda@correo.com" />
      </Field>
    </ModalSeccion>
  );
}

function FacturaDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useStore();
  const { borrador: b, set, updateConfig } = useBorrador(open);
  const bajaNumero = b.siguienteFactura < state.config.siguienteFactura;
  return (
    <ModalSeccion
      open={open} onClose={onClose} icon={<ReceiptText />} tone="info" wide
      title="Factura y ticket" description="Numeración, impuestos y lo que se imprime en cada venta."
      onSubmit={() => updateConfig({
        prefijoFactura: b.prefijoFactura.trim(), siguienteFactura: b.siguienteFactura, mostrarIva: b.mostrarIva,
        porcentajeIva: b.porcentajeIva, mensajePie: b.mensajePie, mostrarOperador: b.mostrarOperador, mostrarCodigoBarras: b.mostrarCodigoBarras,
      })}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prefijo">
          <Input value={b.prefijoFactura} onChange={e => set('prefijoFactura', e.target.value.toUpperCase())} maxLength={10} placeholder="FAC" autoFocus />
        </Field>
        <Field label="Siguiente número">
          <Input type="number" min={1} value={b.siguienteFactura} onChange={e => set('siguienteFactura', Math.max(1, Math.floor(Number(e.target.value) || 1)))} className="tabular-nums" required />
        </Field>
      </div>
      <div className="-mt-1 flex items-center gap-2 rounded-2xl bg-muted/60 px-4 py-3 text-sm">
        <Hash className="size-4 text-muted-foreground" />
        <span className="text-muted-foreground">La próxima factura será</span>
        <span className="font-mono font-bold">{formatoFactura(b, b.siguienteFactura)}</span>
      </div>
      {bajaNumero && (
        <p className="rounded-2xl bg-warning/10 px-4 py-3 text-sm font-medium text-warning">
          Estás bajando la numeración. Podrías repetir números de facturas que ya emitiste.
        </p>
      )}

      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
        <Opcion icon={<Percent />} title="Mostrar IVA" description="Desglosa el IVA incluido en el precio." checked={b.mostrarIva} onChange={v => set('mostrarIva', v)}>
          {b.mostrarIva && (
            <div className="relative mt-3 w-32">
              <Input type="number" min={0} max={100} value={b.porcentajeIva} onChange={e => set('porcentajeIva', Math.min(100, Math.max(0, Number(e.target.value) || 0)))} className="h-10 pr-9 tabular-nums" />
              <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-semibold text-muted-foreground">%</span>
            </div>
          )}
        </Opcion>
        <Opcion icon={<UserRound />} title="Mostrar operador" description="Nombre de quien hizo la venta." checked={b.mostrarOperador} onChange={v => set('mostrarOperador', v)} />
        <Opcion icon={<Barcode />} title="Código de barras" description="Decoración al final del ticket." checked={b.mostrarCodigoBarras} onChange={v => set('mostrarCodigoBarras', v)} />
      </div>

      <Field label="Mensaje al pie" hint={`${b.mensajePie.length}/200`}>
        <div className="relative">
          <MessageSquareText className="pointer-events-none absolute top-3.5 left-4 size-4 text-muted-foreground" />
          <textarea
            rows={3} maxLength={200} value={b.mensajePie} onChange={e => set('mensajePie', e.target.value)}
            placeholder="Ej. ¡Gracias por su compra! Vuelva pronto."
            className="w-full resize-none rounded-xl border border-input bg-card py-3 pr-4 pl-10 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 focus:border-primary focus:ring-4 focus:ring-primary/15"
          />
        </div>
      </Field>
    </ModalSeccion>
  );
}

function InventarioDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { borrador: b, set, updateConfig } = useBorrador(open);
  return (
    <ModalSeccion
      open={open} onClose={onClose} icon={<PackageSearch />} tone="warning"
      title="Inventario y alertas" description="Define cuándo el sistema te debe avisar."
      onSubmit={() => updateConfig({ stockMinimo: b.stockMinimo, diasAlertaVencimiento: b.diasAlertaVencimiento, limiteFiado: b.limiteFiado })}
    >
      <Field label="Stock bajo desde" hint="Un producto con estas unidades o menos se marca como “por agotarse”.">
        <ConSufijo icon={<Boxes />} sufijo="unidades">
          <Input type="number" min={0} value={b.stockMinimo} onChange={e => set('stockMinimo', Math.max(0, Math.floor(Number(e.target.value) || 0)))} className="pr-24 pl-10 tabular-nums" required autoFocus />
        </ConSufijo>
      </Field>
      <Field label="Avisar vencimiento con" hint="Días de anticipación para las alertas de productos por vencer.">
        <ConSufijo icon={<CalendarClock />} sufijo="días antes">
          <Input type="number" min={1} max={365} value={b.diasAlertaVencimiento} onChange={e => set('diasAlertaVencimiento', Math.min(365, Math.max(1, Math.floor(Number(e.target.value) || 1))))} className="pr-24 pl-10 tabular-nums" required />
        </ConSufijo>
      </Field>
      {b.moduloFiados && <Field label="Límite de fiado por cliente" hint="Te avisamos al entrar si un cliente supera este valor.">
        <div className="relative">
          <HandCoins className="pointer-events-none absolute inset-y-0 right-4 my-auto size-4 text-muted-foreground" />
          <MoneyInput min={0} value={b.limiteFiado} onChange={e => set('limiteFiado', Math.max(0, Number(e.target.value) || 0))} required />
        </div>
      </Field>}
    </ModalSeccion>
  );
}

function ConSufijo({ icon, sufijo, children }: { icon: React.ReactNode; sufijo: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted-foreground [&_svg]:size-4">{icon}</span>
      {children}
      <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-medium text-muted-foreground">{sufijo}</span>
    </div>
  );
}

function Opcion({ icon, title, description, checked, onChange, children, bloqueado = false }: {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  children?: React.ReactNode;
  bloqueado?: boolean;
}) {
  return (
    <div className="bg-card px-4 py-3.5">
      <label className="flex cursor-pointer items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground [&_svg]:size-4">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">{title}</span>
          <span className="block text-xs text-muted-foreground">{description}</span>
        </span>
        {bloqueado
          ? <span className="flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground" title="No incluido en tu plan"><Lock className="size-4" /></span>
          : <Switch checked={checked} onCheckedChange={onChange} />}
      </label>
      {children && <div className="pl-12">{children}</div>}
    </div>
  );
}

function ModulosDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { borrador: b, set, updateConfig } = useBorrador(open);
  const { state } = useStore();
  const planSinFiados = state.config.plan ? !state.config.plan.fiados : false;
  return (
    <ModalSeccion
      open={open} onClose={onClose} icon={<LayoutGrid />} tone="success"
      title="Módulos" description="Activa o desactiva partes del sistema según cómo trabaja tu tienda."
      onSubmit={() => updateConfig({ moduloFiados: b.moduloFiados })}
    >
      <div className="overflow-hidden rounded-2xl border border-border">
        <Opcion
          icon={<HandCoins />}
          title="Base de Fiados"
          description={planSinFiados ? 'No está incluida en tu plan. Mejóralo en Suscripción.' : 'Lleva las cuentas de los clientes que compran fiado y sus abonos.'}
          checked={b.moduloFiados && !planSinFiados}
          onChange={v => set('moduloFiados', v)}
          bloqueado={planSinFiados}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Si lo desactivas, los clientes y sus deudas no se borran: solo se ocultan hasta que lo vuelvas a activar.
      </p>
    </ModalSeccion>
  );
}

function MapaDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, updateConfig } = useStore();
  const [ubicacion, setUbicacion] = useState<Coordenadas | null>(null);
  const [ciudad, setCiudad] = useState('');
  const [publica, setPublica] = useState(true);
  const [abiertoAntes, setAbiertoAntes] = useState(false);
  const planSinBuscador = state.config.plan ? !state.config.plan.buscador : false;
  if (open !== abiertoAntes) {
    setAbiertoAntes(open);
    if (open) {
      setUbicacion(state.config.ubicacion ?? null);
      setCiudad(state.config.ciudad ?? '');
      setPublica(state.config.publica ?? true);
    }
  }
  return (
    <ModalSeccion
      open={open} onClose={onClose} icon={<MapIcon />} tone="primary" wide
      title="Tu tienda en el mapa" description="Con tu ubicación, quien busque un producto cerca te encontrará si lo tienes disponible."
      onSubmit={() => updateConfig(planSinBuscador ? { ubicacion, ciudad } : { ubicacion, ciudad, publica })}
    >
      <Field label="Ubicación">
        <UbicacionPicker value={ubicacion} onChange={setUbicacion} />
      </Field>
      <Field label="Ciudad">
        <Input value={ciudad} onChange={e => setCiudad(e.target.value)} maxLength={60} placeholder="Ej. Bogotá" />
      </Field>
      <div className="overflow-hidden rounded-2xl border border-border">
        <Opcion
          icon={<Globe />}
          title="Aparecer en el buscador público"
          description={planSinBuscador ? 'No está incluido en tu plan. Mejóralo en Suscripción.' : 'Solo se muestra el nombre, precio y disponibilidad. Nunca tus costos ni cantidades.'}
          checked={publica && !planSinBuscador}
          onChange={setPublica}
          bloqueado={planSinBuscador}
        />
      </div>
    </ModalSeccion>
  );
}
