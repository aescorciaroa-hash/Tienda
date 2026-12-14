// Planes y pagos
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Check, CreditCard, Sparkles, ShieldCheck, Loader2, History, FlaskConical, X, CalendarCheck, Crown } from 'lucide-react';
import { api } from '../api';
import { precioPlan, type Plan, type ResumenSuscripcion, type EstadoSuscripcion } from '../types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { IconTile, Pill, type Tone } from '@/components/ui/kit';
import { cn } from '@/lib/utils';

const dinero = (n: number) => `$${n.toLocaleString('es-CO')}`;
const fecha = (d?: string | null) => d ? new Date(d).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

const ESTADO: Record<EstadoSuscripcion, { label: string; tone: Tone }> = {
  al_dia: { label: 'Al día', tone: 'success' },
  por_vencer: { label: 'Por vencer', tone: 'warning' },
  en_gracia: { label: 'Vencida · en días de gracia', tone: 'danger' },
  vencida: { label: 'Vencida', tone: 'danger' },
  suspendida: { label: 'Suspendida', tone: 'neutral' },
};

const PERIODOS = [
  { meses: 1, label: '1 mes' },
  { meses: 3, label: '3 meses' },
  { meses: 6, label: '6 meses' },
  { meses: 12, label: '12 meses', extra: '2 gratis' },
];

/** Texto de los límites y funciones de un plan */
export function detallesPlan(p: Plan) {
  const lista = [
    p.limiteProductos === null ? 'Productos ilimitados' : `Hasta ${p.limiteProductos.toLocaleString('es-CO')} productos`,
    p.limiteUsuarios === null ? 'Usuarios ilimitados' : `${p.limiteUsuarios} usuario${p.limiteUsuarios === 1 ? '' : 's'}`,
    ...(p.fiados ? ['Cuaderno de fiados'] : []),
    ...(p.buscador ? ['Aparece en el buscador'] : []),
    ...p.caracteristicas,
  ];
  // Evita repetidos (p. ej. "Productos ilimitados" escrito también como característica extra)
  const vistos = new Set<string>();
  return lista.filter(x => { const k = x.trim().toLowerCase(); if (vistos.has(k)) return false; vistos.add(k); return true; });
}

/** Panel de la suscripción de la tienda: plan actual, cambio de plan y pago en línea */
export function Suscripcion({ onPagado }: { onPagado?: () => void }) {
  const [datos, setDatos] = useState<ResumenSuscripcion | null>(null);
  const [planId, setPlanId] = useState<string | null>(null);
  const [meses, setMeses] = useState(1);
  const [pagando, setPagando] = useState(false);
  const [demo, setDemo] = useState<{ referencia: string; monto: number; plan: string; meses: number } | null>(null);

  const cargar = async () => {
    try {
      const d = await api.get<ResumenSuscripcion>('/suscripcion');
      setDatos(d);
      setPlanId(id => id ?? d.plan?.id ?? d.planes[0]?.id ?? null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo cargar la suscripción');
    }
  };
  useEffect(() => { cargar(); }, []);

  if (!datos) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>;
  }

  const planes = datos.planes.some(p => p.id === datos.plan?.id) || !datos.plan ? datos.planes : [datos.plan, ...datos.planes];
  const elegido = planes.find(p => p.id === planId) ?? null;
  const total = elegido ? precioPlan(elegido, meses) : 0;
  const cambiaPlan = !!elegido && elegido.id !== datos.plan?.id;
  const e = ESTADO[datos.estado];

  const pagar = async () => {
    if (!elegido) return;
    setPagando(true);
    try {
      const r = await api.post<{ modo: 'wompi' | 'demo'; url?: string; referencia: string; monto: number; plan: string; meses: number }>(
        '/suscripcion/pagar', { planId: elegido.id, meses, urlRetorno: `${window.location.origin}/pago` });
      if (r.modo === 'wompi' && r.url) {
        window.location.href = r.url; // Wompi devuelve a /pago?id=… y allí se confirma
        return;
      }
      setDemo({ referencia: r.referencia, monto: r.monto, plan: elegido.nombre, meses });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo iniciar el pago');
    } finally {
      setPagando(false);
    }
  };

  const resolverDemo = async (aprobado: boolean) => {
    if (!demo) return;
    try {
      const r = await api.post<{ estado: string }>('/suscripcion/simular', { referencia: demo.referencia, aprobado });
      setDemo(null);
      if (r.estado === 'aprobado') {
        toast.success('¡Pago aprobado! Tu suscripción quedó al día.');
        await cargar();
        onPagado?.();
      } else {
        toast.error('El pago fue rechazado. No se hizo ningún cobro.');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo procesar');
    }
  };

  return (
    <div className="space-y-6">
      {/* Estado actual */}
      <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-ink via-ink to-[#1E3A78] p-6 text-ink-foreground">
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-ink-foreground/60 uppercase">Tu plan</p>
            <p className="mt-1 flex items-center gap-2 font-heading text-3xl font-black tracking-tight">
              <Crown className="size-6 text-lime" /> {datos.plan?.nombre ?? 'Sin plan'}
            </p>
            <p className="mt-2 text-sm text-ink-foreground/75">
              {datos.enPrueba ? 'Prueba gratis hasta el ' : datos.estado === 'vencida' || datos.estado === 'en_gracia' ? 'Venció el ' : 'Pagado hasta el '}
              <strong className="text-ink-foreground">{datos.pagadoHasta ? fecha(datos.pagadoHasta) : 'sin fecha de cobro'}</strong>
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Pill tone={datos.enPrueba ? 'lime' : e.tone} dot>{datos.enPrueba ? 'En prueba gratis' : e.label}</Pill>
            {datos.plan && <p className="text-sm text-ink-foreground/70">{dinero(datos.plan.precioMensual)} / mes</p>}
          </div>
        </div>
      </div>

      {/* Elegir plan */}
      <section>
        <h3 className="mb-3 font-heading text-lg font-bold">{datos.enPrueba || datos.estado !== 'al_dia' ? 'Elige tu plan' : 'Renueva o cambia de plan'}</h3>
        <div className="grid gap-3 md:grid-cols-3">
          {planes.map(p => (
            <TarjetaPlan key={p.id} plan={p} actual={p.id === datos.plan?.id} elegido={p.id === planId} onElegir={() => setPlanId(p.id)} />
          ))}
        </div>
      </section>

      {/* Periodo y pago */}
      <section className="rounded-[24px] border border-border bg-card p-5 sm:p-6">
        <h3 className="mb-3 font-heading text-lg font-bold">¿Cuánto tiempo quieres pagar?</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PERIODOS.map(p => (
            <button key={p.meses} type="button" onClick={() => setMeses(p.meses)}
              className={cn('relative rounded-2xl border px-3 py-3 text-left transition-all',
                meses === p.meses ? 'border-primary bg-primary/5 ring-4 ring-primary/10' : 'border-border hover:border-foreground/20')}>
              <span className="block text-sm font-black">{p.label}</span>
              <span className="block text-xs text-muted-foreground tabular-nums">{elegido ? dinero(precioPlan(elegido, p.meses)) : '—'}</span>
              {p.extra && <span className="absolute -top-2 right-2 rounded-full bg-success px-2 py-0.5 text-[10px] font-black text-white">{p.extra}</span>}
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">
              {elegido?.nombre} · {meses} {meses === 1 ? 'mes' : 'meses'}{cambiaPlan && <span className="font-semibold text-primary"> · cambias de plan</span>}
            </p>
            <p className="font-heading text-3xl font-black tabular-nums">{dinero(total)}</p>
          </div>
          <Button size="lg" className="h-14 px-8 text-base" onClick={pagar} disabled={!elegido || pagando}>
            {pagando ? <Loader2 className="animate-spin" /> : <CreditCard />} Pagar {dinero(total)}
          </Button>
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 shrink-0 text-success" />
          {datos.pasarela === 'wompi'
            ? 'Pago seguro con Wompi (Bancolombia): tarjeta, PSE, Nequi o botón Bancolombia. Tu suscripción se actualiza sola al aprobarse.'
            : 'Modo demostración: aún no hay pasarela de pago conectada, así que el pago se simula y no se cobra nada.'}
        </p>
      </section>

      {/* Historial */}
      {datos.pagos.length > 0 && (
        <section>
          <h3 className="mb-3 flex items-center gap-2 font-heading text-lg font-bold"><History className="size-5" /> Tus pagos</h3>
          <div className="divide-y divide-border overflow-hidden rounded-[24px] border border-border bg-card">
            {datos.pagos.map(p => (
              <div key={p.id} className="flex items-center gap-3 px-5 py-3.5">
                <IconTile size="sm" tone="success" icon={<CalendarCheck />} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{p.nota || `${p.meses} ${p.meses === 1 ? 'mes' : 'meses'}`}</p>
                  <p className="text-xs text-muted-foreground">{fecha(p.fecha)} · cubre hasta {fecha(p.hasta)}</p>
                </div>
                <span className="font-heading font-black tabular-nums">{dinero(p.monto)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Simulación de pago (modo demostración) */}
      <Dialog open={!!demo} onOpenChange={(o) => !o && setDemo(null)}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<FlaskConical />} tone="warning" /></div>
            <DialogTitle>Pago de demostración</DialogTitle>
            <DialogDescription>Así funcionará cuando conectes Wompi: aquí el cliente pagaría con tarjeta, PSE o Nequi. Ahora no se cobra nada.</DialogDescription>
          </DialogHeader>
          <div className="rounded-2xl bg-muted/60 p-4 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Plan</span><strong>{demo?.plan} · {demo?.meses} {demo?.meses === 1 ? 'mes' : 'meses'}</strong></div>
            <div className="mt-2 flex justify-between"><span className="text-muted-foreground">Total</span><strong className="font-heading text-lg">{demo ? dinero(demo.monto) : ''}</strong></div>
            <div className="mt-2 flex justify-between gap-3"><span className="text-muted-foreground">Referencia</span><span className="truncate font-mono text-xs">{demo?.referencia}</span></div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => resolverDemo(false)}><X /> Simular rechazo</Button>
            <Button variant="success" onClick={() => resolverDemo(true)}><Check /> Simular pago aprobado</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Tarjeta de un plan (se usa en la suscripción, la página de precios y el registro) */
export function TarjetaPlan({ plan, actual, elegido, onElegir, accion }: {
  plan: Plan;
  actual?: boolean;
  elegido?: boolean;
  onElegir?: () => void;
  accion?: React.ReactNode;
}) {
  return (
    <div
      role={onElegir ? 'button' : undefined}
      tabIndex={onElegir ? 0 : undefined}
      onClick={onElegir}
      onKeyDown={(ev) => { if (onElegir && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); onElegir(); } }}
      className={cn('relative flex flex-col rounded-[22px] border bg-card p-5 text-left transition-all',
        onElegir && 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md',
        elegido ? 'border-primary ring-4 ring-primary/15' : plan.destacado ? 'border-primary/40' : 'border-border')}
    >
      {plan.destacado && (
        <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-[11px] font-black text-white shadow-md shadow-primary/30">
          <Sparkles className="size-3" /> Más popular
        </span>
      )}
      <div className="flex items-start justify-between gap-2">
        <p className="font-heading text-xl font-black">{plan.nombre}</p>
        {actual && <Pill tone="info">Tu plan</Pill>}
        {elegido && !actual && <span className="flex size-6 items-center justify-center rounded-full bg-primary text-white"><Check className="size-4" /></span>}
      </div>
      {plan.descripcion && <p className="mt-1 text-sm text-muted-foreground">{plan.descripcion}</p>}
      <p className="mt-4 font-heading text-3xl font-black tracking-tight tabular-nums">
        {dinero(plan.precioMensual)}<span className="text-sm font-semibold text-muted-foreground"> /mes</span>
      </p>
      <ul className="mt-4 flex-1 space-y-2 text-sm">
        {detallesPlan(plan).map(d => (
          <li key={d} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" /> <span>{d}</span></li>
        ))}
      </ul>
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  );
}
