// Panel del superadministrador
import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  Building2, Plus, LogOut, Wallet, AlertTriangle, CalendarClock, Store, MapPin, Phone, Pencil, Banknote, KeyRound,
  History, Power, Package, Users, TrendingUp, Eye, EyeOff, RefreshCw, CheckCircle2, Globe, Crown, Gift,
  Shield, LayoutGrid, Sparkles, Check, AtSign, UserRound, StickyNote, Lock, Wand2, ArrowRight, Copy, ShieldCheck,
  CreditCard, FlaskConical, HandCoins, Search, ListPlus, Minus, X,
} from 'lucide-react';
import { useStore } from '../store';
import { api, sesionInvalida } from '../api';
import type { EstadoSuscripcion, Plan, TiendaPlataforma } from '../types';
import { detallesPlan } from './Suscripcion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { BrandMark, EmptyState, Field, IconTile, MoneyInput, Pill, StatCard, SearchInput, todayLabel, formatoMiles, type Tone } from '@/components/ui/kit';
import { UbicacionPicker, type Coordenadas } from '@/components/ui/ubicacion-picker';
import { ThemeToggle } from './ThemeToggle';
import Asistente from './Asistente';
import { cn } from '@/lib/utils';

const dinero = (n: number) => `$${n.toLocaleString('es-CO')}`;
const fecha = (d?: string | null) => d ? new Date(d).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const diasHasta = (d?: string | null) => d ? Math.ceil((new Date(d).getTime() - Date.now()) / 86400000) : null;

const ESTADOS: Record<EstadoSuscripcion, { label: string; tone: Tone }> = {
  al_dia: { label: 'Al día', tone: 'success' },
  por_vencer: { label: 'Por vencer', tone: 'warning' },
  en_gracia: { label: 'Vencida (en gracia)', tone: 'danger' },
  vencida: { label: 'Vencida · bloqueada', tone: 'danger' },
  suspendida: { label: 'Suspendida', tone: 'neutral' },
};

type Modal =
  | { tipo: 'nueva' }
  | { tipo: 'editar'; t: TiendaPlataforma }
  | { tipo: 'pago'; t: TiendaPlataforma }
  | { tipo: 'admin'; t: TiendaPlataforma }
  | { tipo: 'pagos'; t: TiendaPlataforma }
  | null;

/** Pantalla del dueño de la plataforma: tiendas suscritas, cobros y estado */
export default function PanelPlataforma() {
  const { state, logout } = useStore();
  const [tiendas, setTiendas] = useState<TiendaPlataforma[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<'todas' | 'cobrar' | 'suspendidas'>('todas');
  const [modal, setModal] = useState<Modal>(null);
  const [vista, setVista] = useState<'tiendas' | 'planes'>('tiendas');
  const [planes, setPlanes] = useState<Plan[]>([]);
  const [planEditando, setPlanEditando] = useState<Plan | 'nuevo' | null>(null);
  const cerrar = () => setModal(null);

  const cargar = async () => {
    setCargando(true);
    try {
      const [ts, ps] = await Promise.all([
        api.get<TiendaPlataforma[]>('/plataforma/tiendas'),
        api.get<Plan[]>('/plataforma/planes'),
      ]);
      setTiendas(ts);
      setPlanes(ps);
    } catch (e) {
      if (sesionInvalida(e)) return logout();
      toast.error(e instanceof Error ? e.message : 'No se pudieron cargar las tiendas');
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => { cargar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Reemplaza una tienda en la lista con la versión que devolvió el servidor
  const actualizarLista = (t: TiendaPlataforma) =>
    setTiendas(ts => ts.some(x => x.id === t.id) ? ts.map(x => x.id === t.id ? t : x) : [t, ...ts]);

  const activas = tiendas.filter(t => t.estado !== 'suspendida' && t.estado !== 'vencida');
  const mensual = activas.reduce((s, t) => s + t.valorMensual, 0);
  const porCobrar = tiendas.filter(t => ['por_vencer', 'en_gracia', 'vencida'].includes(t.estado));
  const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const cobradoMes = tiendas.flatMap(t => t.pagos).filter(p => new Date(p.fecha) >= inicioMes).reduce((s, p) => s + p.monto, 0);

  const lista = useMemo(() => {
    const q = busqueda.toLowerCase();
    return tiendas
      .filter(t => filtro === 'todas' || (filtro === 'cobrar' ? porCobrar.includes(t) : t.estado === 'suspendida'))
      .filter(t => t.nombre.toLowerCase().includes(q) || t.ciudad.toLowerCase().includes(q) || (t.administrador?.username ?? '').includes(q));
  }, [tiendas, busqueda, filtro]); // eslint-disable-line react-hooks/exhaustive-deps

  const suspendidas = tiendas.filter(t => t.estado === 'suspendida');
  const enPrueba = tiendas.filter(t => t.enPrueba).length;
  const nombre = state.currentUser?.name?.split(' ')[0] ?? '';

  // Cuánto aporta cada plan al ingreso mensual (solo tiendas activas)
  const porPlan = planes
    .map((p, i) => {
      const ts = activas.filter(t => t.plan?.id === p.id);
      return { plan: p, tiendas: ts.length, total: ts.reduce((s, t) => s + t.valorMensual, 0), color: COLORES_PLAN[i % COLORES_PLAN.length] };
    })
    .filter(x => x.tiendas > 0);

  return (
    <div className="thin-scrollbar h-full w-full overflow-y-auto bg-background">
      {/* Encabezado */}
      <header className="sticky top-0 z-20 border-b border-border bg-card/80 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-[1440px] items-center gap-3 px-4 sm:px-8 md:h-24">
          <BrandMark subtitle="Panel de la plataforma" className="flex-1" />

          <div className="flex items-center gap-1 rounded-2xl border border-input/60 bg-muted/80 p-1">
            <Asistente perfil="superadmin" />
            <button type="button" onClick={cargar} title="Actualizar"
              className="flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-all hover:bg-card hover:text-primary hover:shadow-sm md:size-10">
              <RefreshCw className={cn('size-[18px]', cargando && 'animate-spin')} />
            </button>
            <ThemeToggle className="size-9 rounded-xl border-transparent bg-transparent shadow-none hover:bg-card hover:text-primary hover:shadow-sm md:size-10" />
            <button type="button" onClick={logout} title="Cerrar sesión"
              className="flex size-9 items-center justify-center rounded-xl text-destructive transition-all hover:bg-card hover:shadow-sm md:size-10">
              <LogOut className="size-[18px]" />
            </button>
          </div>

          <div className="hidden items-center gap-3 rounded-2xl border border-input/70 bg-card py-1.5 pr-4 pl-1.5 lg:flex">
            <div className="relative shrink-0">
              <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-blue-700 text-white shadow-md shadow-primary/25">
                <Shield className="size-[18px]" />
              </div>
              <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-card bg-success" />
            </div>
            <div className="leading-tight">
              <p className="max-w-[180px] truncate text-[13px] font-black">{state.currentUser?.name}</p>
              <p className="text-[11px] font-semibold text-muted-foreground">Administrador general · en línea</p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 animate-in fade-in slide-in-from-bottom-2 duration-300 sm:px-8 lg:space-y-8 lg:py-8">
        {/* Bienvenida */}
        <section className="relative overflow-hidden rounded-[28px] border border-border bg-gradient-to-br from-white via-blue-50 to-blue-100 text-foreground shadow-sm dark:border-transparent dark:from-gray-900 dark:via-stone-900 dark:to-[#0b1a3d] dark:text-white dark:shadow-xl dark:shadow-gray-900/10">

          <div className="relative grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
            <div className="flex flex-col justify-center">
              <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-primary/15 bg-white/70 px-3 py-1 text-[11px] font-bold tracking-wide dark:border-white/10 dark:bg-white/10">
                <LayoutGrid className="size-3.5 text-primary dark:text-blue-400" /> MiTienda PRO · <span className="first-letter:uppercase">{todayLabel()}</span>
              </span>
              <h2 className="mt-4 font-heading text-3xl leading-tight font-black tracking-tight sm:text-4xl">¡Hola, {nombre}! 👋</h2>
              <p className="mt-2 max-w-lg text-sm text-muted-foreground sm:text-base dark:text-white/70">
                Las tiendas se registran solas y pagan en línea. Aquí ves quién está al día y cuánto entra cada mes.
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                <button type="button" onClick={() => setModal({ tipo: 'nueva' })} className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/30 transition-all hover:bg-blue-700 active:scale-[0.97]">
                  <Plus className="size-4" /> Nueva tienda
                </button>
                <button type="button" onClick={() => { setVista('planes'); setPlanEditando('nuevo'); }} className={BOTON_CLARO}>
                  <Crown className="size-4" /> Nuevo plan
                </button>
              </div>

              <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white/70 px-3 py-1.5 dark:border-white/10 dark:bg-white/5">
                  <Wallet className="size-3.5 text-primary dark:text-blue-400" /> Cobrado este mes: <span className="tabular-nums">{dinero(cobradoMes)}</span>
                </span>
                {porCobrar.length > 0 ? (
                  <button type="button" onClick={() => { setVista('tiendas'); setFiltro('cobrar'); }} className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-1.5 text-destructive transition-colors hover:bg-destructive/15">
                    <span className="size-1.5 rounded-full bg-destructive" /> {porCobrar.length} tienda{porCobrar.length === 1 ? '' : 's'} por cobrar
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-success/25 bg-success/10 px-3 py-1.5 text-success">
                    <span className="size-1.5 rounded-full bg-success" /> Todas las tiendas al día
                  </span>
                )}
                {enPrueba > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white/70 px-3 py-1.5 dark:border-white/10 dark:bg-white/5">
                    <Gift className="size-3.5 text-primary dark:text-blue-400" /> {enPrueba} en prueba gratis
                  </span>
                )}
              </div>
            </div>

            {/* Ingreso mensual por plan */}
            <div className="flex flex-col rounded-3xl border border-white/80 bg-white/70 p-5 shadow-sm backdrop-blur sm:p-6 dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.14em] text-muted-foreground uppercase dark:text-white/60">Ingreso mensual recurrente</p>
                  <p className="mt-1 font-heading text-4xl leading-none font-black tracking-tight tabular-nums">{dinero(mensual)}</p>
                  <p className="mt-2 text-xs font-semibold text-muted-foreground dark:text-white/60">≈ {dinero(mensual * 12)} al año · {activas.length} tienda{activas.length === 1 ? '' : 's'} activa{activas.length === 1 ? '' : 's'}</p>
                </div>
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-blue-700 text-white shadow-md shadow-primary/30">
                  <TrendingUp className="size-5" />
                </div>
              </div>

              <div className="mt-5 flex h-2.5 overflow-hidden rounded-full bg-blue-100 dark:bg-white/10">
                {porPlan.map(x => (
                  <div key={x.plan.id} className={cn('h-full first:rounded-l-full last:rounded-r-full', x.color)} style={{ width: `${mensual ? (x.total / mensual) * 100 : 0}%` }} />
                ))}
              </div>

              <ul className="mt-4 flex-1 space-y-2.5">
                {porPlan.length === 0 && <li className="text-sm text-muted-foreground dark:text-white/60">Aún no hay tiendas activas con plan.</li>}
                {porPlan.map(x => (
                  <li key={x.plan.id} className="flex items-center gap-3 text-sm">
                    <span className={cn('size-2.5 shrink-0 rounded-full', x.color)} />
                    <span className="font-bold">{x.plan.nombre}</span>
                    <span className="text-xs text-muted-foreground dark:text-white/60">{x.tiendas} tienda{x.tiendas === 1 ? '' : 's'}</span>
                    <span className="ml-auto font-black tabular-nums">{dinero(x.total)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Métricas */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <StatCard label="Tiendas activas" value={`${activas.length} de ${tiendas.length}`} icon={<Building2 />} tone="primary" chip={enPrueba ? `${enPrueba} en prueba` : undefined} />
          <StatCard label="Ingreso mensual" value={dinero(mensual)} icon={<TrendingUp />} tone="success" chip={activas.length ? `${dinero(Math.round(mensual / activas.length))} c/u` : undefined} />
          <StatCard label="Cobrado este mes" value={dinero(cobradoMes)} icon={<Wallet />} tone="primary" chip="Este mes" chipTone="neutral" />
          <StatCard label="Por cobrar" value={porCobrar.length} icon={<AlertTriangle />} tone="danger" valueClassName={porCobrar.length ? 'text-destructive' : ''} chip={porCobrar.length ? 'Revisar' : 'Al día'} chipTone={porCobrar.length ? 'danger' : 'success'} />
        </div>

        {/* Pestañas de sección */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            {([['tiendas', 'Tiendas', Building2, tiendas.length], ['planes', 'Planes', Crown, planes.length]] as const).map(([v, l, Icono, n]) => (
              <button key={v} type="button" onClick={() => setVista(v)}
                className={cn('inline-flex h-12 items-center gap-2.5 rounded-[16px] px-5 text-[15px] font-bold transition-all',
                  vista === v ? 'bg-primary text-white shadow-lg shadow-primary/25' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                <Icono className="size-5" /> {l}
                <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums', vista === v ? 'bg-white/20' : 'bg-muted-foreground/10')}>{n}</span>
              </button>
            ))}
          </div>

          {vista === 'tiendas' ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="inline-flex h-12 items-center gap-1 rounded-2xl border border-input/60 bg-muted/80 p-1">
                {([['todas', 'Todas', tiendas.length], ['cobrar', 'Por cobrar', porCobrar.length], ['suspendidas', 'Suspendidas', suspendidas.length]] as const).map(([v, l, n]) => (
                  <button key={v} type="button" onClick={() => setFiltro(v)}
                    className={cn('inline-flex h-full flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 text-[13px] font-bold whitespace-nowrap transition-all',
                      filtro === v ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
                    {l}
                    {n > 0 && <span className={cn('min-w-5 rounded-full px-1.5 text-[10px] font-black tabular-nums',
                      v === 'cobrar' ? 'bg-destructive text-white' : filtro === v ? 'bg-primary/10 text-primary' : 'bg-muted-foreground/10')}>{n}</span>}
                  </button>
                ))}
              </div>
              <SearchInput wrapperClassName="w-full sm:w-72" className="h-12 rounded-2xl" placeholder="Buscar tienda, ciudad o usuario..." value={busqueda} onChange={e => setBusqueda(e.target.value)} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Lo que ofreces en la página de precios. Los cambios aplican de inmediato.</p>
          )}
        </div>

        {vista === 'planes' ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {planes.map(p => {
              const usan = tiendas.filter(t => t.plan?.id === p.id);
              const ingreso = usan.filter(t => activas.includes(t)).reduce((s, t) => s + t.valorMensual, 0);
              return <TarjetaPlanAdmin key={p.id} plan={p} tiendas={usan.length} ingreso={ingreso} onEditar={() => setPlanEditando(p)} />;
            })}
            <button type="button" onClick={() => setPlanEditando('nuevo')}
              className="group flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-[24px] border-2 border-dashed border-border text-muted-foreground transition-all hover:border-primary/40 hover:bg-primary/[0.03] hover:text-primary">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-muted transition-all group-hover:scale-110 group-hover:bg-primary group-hover:text-white group-hover:shadow-lg group-hover:shadow-primary/30">
                <Plus className="size-6" />
              </span>
              <span className="font-heading font-black">Crear un plan nuevo</span>
            </button>
          </div>
        ) : cargando && tiendas.length === 0 ? (
          <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">{[0, 1, 2].map(i => <div key={i} className="h-80 animate-pulse rounded-[24px] bg-muted" />)}</div>
        ) : lista.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-border bg-card">
            <EmptyState icon={<Building2 />} title={tiendas.length ? 'Sin resultados' : 'Aún no hay tiendas'} className="py-16">
              {tiendas.length ? 'Ninguna tienda coincide con el filtro.' : 'Crea la primera tienda para empezar a alquilar el sistema.'}
            </EmptyState>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {lista.map(t => (
              <TarjetaTienda key={t.id} t={t}
                onPago={() => setModal({ tipo: 'pago', t })}
                onEditar={() => setModal({ tipo: 'editar', t })}
                onAdmin={() => setModal({ tipo: 'admin', t })}
                onPagos={() => setModal({ tipo: 'pagos', t })}
                onCambio={actualizarLista}
              />
            ))}
          </div>
        )}
      </main>

      <TiendaDialog open={modal?.tipo === 'nueva' || modal?.tipo === 'editar'} tienda={modal?.tipo === 'editar' ? modal.t : null} planes={planes} onClose={cerrar} onGuardada={actualizarLista} />
      <PlanDialog plan={planEditando} onClose={() => setPlanEditando(null)} onGuardado={cargar} />
      <PagoDialog tienda={modal?.tipo === 'pago' ? modal.t : null} onClose={cerrar} onGuardada={actualizarLista} />
      <AdminDialog tienda={modal?.tipo === 'admin' ? modal.t : null} onClose={cerrar} onGuardada={cargar} />
      <PagosDialog tienda={modal?.tipo === 'pagos' ? modal.t : null} onClose={cerrar} />
    </div>
  );
}

const COLORES_PLAN = ['bg-primary', 'bg-success', 'bg-primary/45', 'bg-success/45', 'bg-primary/20'];
const BOTON_CLARO = 'inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-bold text-foreground shadow-sm transition-all hover:border-primary/40 hover:text-primary active:scale-[0.97] dark:border-white/15 dark:bg-white/10 dark:text-white dark:shadow-none dark:hover:bg-white/20 dark:hover:text-white';

const iniciales = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';

/* ---------------- Tarjeta de tienda ---------------- */

function TarjetaTienda({ t, onPago, onEditar, onAdmin, onPagos, onCambio }: {
  t: TiendaPlataforma;
  onPago: () => void; onEditar: () => void; onAdmin: () => void; onPagos: () => void;
  onCambio: (t: TiendaPlataforma) => void;
}) {
  const e = ESTADOS[t.estado];
  const dias = diasHasta(t.pagadoHasta);
  const [cambiando, setCambiando] = useState(false);

  // Avance del periodo pagado: desde el último pago (o 30 días) hasta "pagado hasta"
  const ultimo = [...t.pagos].sort((a, b) => new Date(b.hasta).getTime() - new Date(a.hasta).getTime())[0];
  const totalDias = ultimo ? Math.max(1, Math.round((new Date(ultimo.hasta).getTime() - new Date(ultimo.desde).getTime()) / 86400000)) : 30;
  const restante = dias === null ? 0 : Math.max(0, Math.min(1, dias / totalDias));
  const colorBarra = dias === null ? 'bg-muted-foreground/30' : dias < 0 ? 'bg-destructive' : dias <= 5 ? 'bg-warning' : 'bg-primary';
  const alerta = t.estado === 'vencida' || t.estado === 'en_gracia';

  const [confirmar, setConfirmar] = useState(false);

  const alternarSuspension = async () => {
    const suspender = t.activa;
    setConfirmar(false);
    setCambiando(true);
    try {
      onCambio(await api.put<TiendaPlataforma>(`/plataforma/tiendas/${t.id}`, { activa: !suspender }));
      toast.success(suspender ? 'Tienda suspendida' : 'Tienda reactivada');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo cambiar el estado');
    } finally { setCambiando(false); }
  };

  const iconoAccion = 'flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-all hover:bg-card hover:text-primary hover:shadow-sm disabled:opacity-50 [&_svg]:size-[18px]';

  return (
    <article className={cn('group flex flex-col overflow-hidden rounded-[24px] border bg-card shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift',
      alerta ? 'border-destructive/40' : t.estado === 'por_vencer' ? 'border-warning/40' : 'border-border',
      t.estado === 'suspendida' && 'opacity-70 grayscale-[40%]')}>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {/* Encabezado */}
        <div className="flex items-start gap-3.5">
          <div className="relative shrink-0">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-blue-700 font-heading text-base font-black text-white shadow-md shadow-primary/25">
              {iniciales(t.nombre)}
            </div>
            {t.publica && t.ubicacion && (
              <span title="Aparece en el buscador" className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-card bg-success text-white">
                <Globe className="size-2.5" />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-heading text-lg leading-tight font-black">{t.nombre}</h3>
            <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
              <MapPin className="size-3 shrink-0" /> {[t.ciudad, t.direccion].filter(Boolean).join(' · ') || 'Sin dirección'}
            </p>
          </div>
          <Pill tone={e.tone} dot>{e.label}</Pill>
        </div>

        {/* Suscripción */}
        <div className="mt-5 rounded-2xl border border-border bg-muted/40 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                <Crown className="size-3 text-primary" /> Plan {t.plan?.nombre ?? '—'}
              </p>
              <p className="mt-1 font-heading text-2xl leading-none font-black tracking-tight tabular-nums">
                {dinero(t.valorMensual)}<span className="ml-0.5 text-xs font-semibold text-muted-foreground">/mes</span>
              </p>
            </div>
            {t.enPrueba && <Pill tone="primary"><Gift /> En prueba</Pill>}
          </div>

          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-muted-foreground">
                {t.pagadoHasta ? <>Pagado hasta <strong className="font-bold text-foreground">{fecha(t.pagadoHasta)}</strong></> : 'Sin cobro (cortesía)'}
              </span>
              {dias !== null && (
                <span className={cn('font-bold whitespace-nowrap', dias < 0 ? 'text-destructive' : dias <= 5 ? 'text-warning' : 'text-primary')}>
                  {dias < 0 ? `Venció hace ${-dias} día${dias === -1 ? '' : 's'}` : dias === 0 ? 'Vence hoy' : `${dias} día${dias === 1 ? '' : 's'}`}
                </span>
              )}
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-border">
              <div className={cn('h-full rounded-full transition-all', colorBarra)} style={{ width: `${dias === null ? 100 : Math.max(dias < 0 ? 100 : 4, restante * 100)}%` }} />
            </div>
          </div>
        </div>

        {/* Números de la tienda */}
        <div className="mt-3 grid grid-cols-3 divide-x divide-border rounded-2xl border border-border">
          {[
            { icon: <Package />, v: t.productos.toLocaleString('es-CO'), l: 'Productos', c: 'text-primary' },
            { icon: <Users />, v: t.clientes.toLocaleString('es-CO'), l: 'Clientes', c: 'text-success' },
            { icon: <TrendingUp />, v: dinero(t.ventasMes), l: 'Ventas mes', c: 'text-primary' },
          ].map(x => (
            <div key={x.l} className="flex min-w-0 flex-col items-center px-2 py-3 text-center">
              <span className={cn('[&_svg]:size-4', x.c)}>{x.icon}</span>
              <p className="mt-1 max-w-full truncate text-sm font-black tabular-nums">{x.v}</p>
              <p className="text-[10px] font-semibold text-muted-foreground">{x.l}</p>
            </div>
          ))}
        </div>

        {/* Datos de contacto */}
        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1"><KeyRound className="size-3" /> {t.administrador?.username ?? 'sin administrador'}</span>
          {t.telefono && <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1"><Phone className="size-3" /> {t.telefono}</span>}
          <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1"><Globe className="size-3" /> {t.publica && t.ubicacion ? 'En el buscador' : t.ubicacion ? 'Oculta del buscador' : 'Sin ubicación'}</span>
        </div>
      </div>

      {/* Acciones */}
      <div className="flex items-center gap-2 border-t border-border bg-muted/30 px-5 py-3 sm:px-6">
        <Button className="h-10 flex-1 rounded-xl" variant={alerta || t.estado === 'por_vencer' ? 'default' : 'outline'} onClick={onPago}
          title="Para pagos en efectivo o transferencia; los pagos en línea se registran solos">
          <Banknote /> Pago manual
        </Button>
        <div className="flex items-center gap-0.5 rounded-xl border border-input/60 bg-muted/80 p-0.5">
          <button type="button" className={iconoAccion} onClick={onEditar} title="Editar tienda"><Pencil /></button>
          <button type="button" className={iconoAccion} onClick={onPagos} title="Historial de pagos"><History /></button>
          <button type="button" className={iconoAccion} onClick={onAdmin} title="Acceso del administrador"><KeyRound /></button>
          <button type="button" onClick={() => t.activa ? setConfirmar(true) : alternarSuspension()} disabled={cambiando} title={t.activa ? 'Suspender' : 'Reactivar'}
            className={cn(iconoAccion, t.activa ? 'text-destructive hover:text-destructive' : 'text-success hover:text-success')}>
            <Power />
          </button>
        </div>
      </div>

      {/* Confirmación para suspender */}
      <Dialog open={confirmar} onOpenChange={setConfirmar}>
        <DialogContent className="sm:max-w-[440px]">
          <Cabecera tono="danger" icon={<Power />} titulo="¿Suspender esta tienda?" desc="Nadie de la tienda podrá entrar hasta que la reactives. Sus datos no se borran." />
          <ResumenTienda t={t} />
          <DialogFooter className="mt-1">
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="button" variant="destructive" onClick={alternarSuspension} disabled={cambiando}><Power /> Suspender tienda</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}

/* ---------------- Tarjeta de plan (vista del dueño) ---------------- */

function TarjetaPlanAdmin({ plan, tiendas, ingreso, onEditar }: { plan: Plan; tiendas: number; ingreso: number; onEditar: () => void }) {
  return (
    <article className={cn('relative flex flex-col overflow-hidden rounded-[24px] border bg-card shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift',
      plan.destacado ? 'border-primary/40 ring-4 ring-primary/10' : 'border-border',
      !plan.activo && 'opacity-60')}>
      <div className={cn('relative p-6', plan.destacado && 'bg-gradient-to-br from-primary/10 via-primary/[0.03] to-transparent')}>
        <div className="flex items-start justify-between gap-3">
          <div className={cn('flex size-11 items-center justify-center rounded-2xl [&_svg]:size-5',
            plan.destacado ? 'bg-gradient-to-br from-primary to-blue-700 text-white shadow-md shadow-primary/30' : 'bg-muted text-primary')}>
            <Crown />
          </div>
          <div className="flex flex-wrap justify-end gap-1.5">
            {plan.destacado && (
              <span className="inline-flex h-6 items-center gap-1 rounded-full bg-primary px-2.5 text-[11px] font-black text-white shadow-md shadow-primary/30">
                <Sparkles className="size-3" /> Más popular
              </span>
            )}
            {plan.activo ? <Pill tone="success" dot>Se ofrece</Pill> : <Pill tone="neutral">No se ofrece</Pill>}
          </div>
        </div>
        <h3 className="mt-4 font-heading text-2xl font-black tracking-tight">{plan.nombre}</h3>
        {plan.descripcion && <p className="mt-1 min-h-10 text-sm text-muted-foreground">{plan.descripcion}</p>}
        <p className="mt-4 font-heading text-[40px] leading-none font-black tracking-tight tabular-nums">
          {dinero(plan.precioMensual)}<span className="ml-1 text-sm font-semibold text-muted-foreground">/mes</span>
        </p>
      </div>

      <div className="mx-6 grid grid-cols-2 divide-x divide-border rounded-2xl border border-border bg-muted/40">
        <div className="px-4 py-3">
          <p className="text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">Tiendas</p>
          <p className="font-heading text-lg font-black tabular-nums">{tiendas}</p>
        </div>
        <div className="px-4 py-3">
          <p className="text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">Ingreso / mes</p>
          <p className="font-heading text-lg font-black tabular-nums">{dinero(ingreso)}</p>
        </div>
      </div>

      <ul className="flex-1 space-y-2.5 p-6 text-sm">
        {detallesPlan(plan).map(d => (
          <li key={d} className="flex items-start gap-2.5">
            <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Check className="size-3" strokeWidth={3} /></span>
            <span>{d}</span>
          </li>
        ))}
      </ul>

      <div className="px-6 pb-6">
        <Button variant="outline" className="h-11 w-full rounded-xl" onClick={onEditar}><Pencil /> Editar plan</Button>
      </div>
    </article>
  );
}

/* ---------------- Piezas de los formularios ---------------- */

/** Encabezado de modal con ícono en cuadro azul degradado */
function Cabecera({ icon, titulo, desc, tono = 'primary' }: { icon: React.ReactNode; titulo: React.ReactNode; desc?: React.ReactNode; tono?: 'primary' | 'danger' }) {
  return (
    <DialogHeader>
      <div data-slot="dialog-icon" className={cn('flex size-12 items-center justify-center rounded-2xl text-white shadow-lg [&_svg]:size-[22px]',
        tono === 'danger' ? 'bg-destructive shadow-destructive/25' : 'bg-gradient-to-br from-primary to-blue-700 shadow-primary/30')}>
        {icon}
      </div>
      <DialogTitle>{titulo}</DialogTitle>
      {desc && <DialogDescription>{desc}</DialogDescription>}
    </DialogHeader>
  );
}

/** Sección numerada: ① DATOS DE LA TIENDA ───── */
function Seccion({ n, titulo, desc, children }: { n: number; titulo: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-black text-primary">{n}</span>
        <div className="min-w-0">
          <p className="text-xs font-black tracking-wider text-primary uppercase">{titulo}</p>
          {desc && <p className="text-xs text-muted-foreground">{desc}</p>}
        </div>
        <div className="h-px flex-1 bg-border" />
      </div>
      {children}
    </section>
  );
}

/** Campo con ícono a la izquierda */
function ConIcono({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative [&>input]:pl-11">
      <span className="pointer-events-none absolute inset-y-0 left-4 z-10 flex items-center text-muted-foreground [&_svg]:size-4">{icon}</span>
      {children}
    </div>
  );
}

/** Tarjeta seleccionable (planes, meses, periodos) */
function Opcion({ activo, onClick, children, className }: { activo: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activo}
      className={cn('relative rounded-2xl border px-3.5 py-3 text-left transition-all',
        activo ? 'border-primary bg-primary/5 ring-4 ring-primary/10' : 'border-border bg-card hover:border-primary/30 hover:bg-muted/40', className)}>
      <span className={cn('absolute top-2.5 right-2.5 flex size-5 items-center justify-center rounded-full border transition-all',
        activo ? 'border-primary bg-primary text-white' : 'border-input bg-card text-transparent')}>
        <Check className="size-3" strokeWidth={3} />
      </span>
      {children}
    </button>
  );
}

/** Fila con interruptor, estilo ajustes */
function FilaSwitch({ icon, titulo, desc, checked, onChange }: { icon: React.ReactNode; titulo: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40">
      <IconTile icon={icon} tone={checked ? 'primary' : 'neutral'} size="sm" />
      <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{titulo}</span><span className="block text-xs text-muted-foreground">{desc}</span></span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

const generarClave = () => {
  const letras = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const n = crypto.getRandomValues(new Uint32Array(8));
  return Array.from(n, x => letras[x % letras.length]).join('');
};

/** Contraseña con botón para ver y para generar una segura */
function CampoClave({ value, onChange, required, placeholder }: { value: string; onChange: (v: string) => void; required?: boolean; placeholder?: string }) {
  const [ver, setVer] = useState(false);
  return (
    <div className="relative [&>input]:pr-[104px] [&>input]:pl-11">
      <span className="pointer-events-none absolute inset-y-0 left-4 z-10 flex items-center text-muted-foreground"><Lock className="size-4" /></span>
      <Input required={required} minLength={6} type={ver ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} autoComplete="new-password" />
      <div className="absolute inset-y-0 right-1.5 flex items-center gap-0.5">
        <button type="button" title="Generar una contraseña segura" onClick={() => { onChange(generarClave()); setVer(true); }}
          className="flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-bold text-primary transition-colors hover:bg-primary/10">
          <Wand2 className="size-3.5" /> Crear
        </button>
        <button type="button" title={ver ? 'Ocultar' : 'Mostrar'} onClick={() => setVer(v => !v)}
          className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          {ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </div>
  );
}

/** Resumen de la tienda en la parte de arriba de un modal */
function ResumenTienda({ t }: { t: TiendaPlataforma }) {
  const e = ESTADOS[t.estado];
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-muted/40 p-3">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-blue-700 font-heading text-sm font-black text-white shadow-md shadow-primary/25">
        {iniciales(t.nombre)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-heading font-black">{t.nombre}</p>
        <p className="truncate text-xs text-muted-foreground">
          Plan {t.plan?.nombre ?? '—'} · {dinero(t.valorMensual)}/mes · {t.pagadoHasta ? `hasta ${fecha(t.pagadoHasta)}` : 'sin cobro'}
        </p>
      </div>
      <Pill tone={e.tone} dot className="hidden sm:inline-flex">{e.label}</Pill>
    </div>
  );
}

/* ---------------- Nueva / editar tienda ---------------- */

function TiendaDialog({ open, tienda, planes, onClose, onGuardada }: {
  open: boolean; tienda: TiendaPlataforma | null; planes: Plan[]; onClose: () => void; onGuardada: (t: TiendaPlataforma) => void;
}) {
  const [d, setD] = useState({ nombre: '', ciudad: '', direccion: '', telefono: '', planId: '', mesesGratis: '1', notas: '', publica: true });
  const [ubicacion, setUbicacion] = useState<Coordenadas | null>(null);
  const [admin, setAdmin] = useState({ name: '', username: '', password: '' });
  const [guardando, setGuardando] = useState(false);
  const [abiertoAntes, setAbiertoAntes] = useState(false);
  if (open !== abiertoAntes) {
    setAbiertoAntes(open);
    if (open) {
      setD({
        nombre: tienda?.nombre ?? '', ciudad: tienda?.ciudad ?? '', direccion: tienda?.direccion ?? '', telefono: tienda?.telefono ?? '',
        planId: tienda?.plan?.id ?? planes.find(p => p.destacado)?.id ?? planes[0]?.id ?? '', mesesGratis: '1', notas: tienda?.notas ?? '', publica: tienda?.publica ?? true,
      });
      setUbicacion(tienda?.ubicacion ?? null);
      setAdmin({ name: '', username: '', password: '' });
    }
  }
  const set = (k: keyof typeof d, v: string | boolean) => setD(x => ({ ...x, [k]: v }));
  const planElegido = planes.find(p => p.id === d.planId);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const comun = {
        nombre: d.nombre, ciudad: d.ciudad, direccion: d.direccion, telefono: d.telefono, notas: d.notas,
        planId: d.planId || null, lat: ubicacion?.lat ?? null, lng: ubicacion?.lng ?? null,
      };
      const t = tienda
        ? await api.put<TiendaPlataforma>(`/plataforma/tiendas/${tienda.id}`, { ...comun, publica: d.publica })
        : await api.post<TiendaPlataforma>('/plataforma/tiendas', { ...comun, mesesGratis: Number(d.mesesGratis) || 0, admin });
      onGuardada(t);
      toast.success(tienda ? 'Tienda actualizada' : `Tienda creada. El administrador entra con "${admin.username}"`);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally { setGuardando(false); }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[680px]">
        <Cabecera icon={<Building2 />} titulo={tienda ? 'Editar tienda' : 'Nueva tienda'}
          desc={tienda ? 'Datos de la tienda y de su suscripción.' : 'Abre una tienda en la plataforma y crea la cuenta de su dueño.'} />

        <form onSubmit={guardar} className="flex flex-col gap-7">
          <Seccion n={1} titulo="Datos de la tienda">
            <Field label="Nombre de la tienda">
              <ConIcono icon={<Store />}><Input required autoFocus maxLength={80} value={d.nombre} onChange={e => set('nombre', e.target.value)} placeholder="Ej. Tienda Doña Rosa" /></ConIcono>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Ciudad">
                <ConIcono icon={<Building2 />}><Input maxLength={60} value={d.ciudad} onChange={e => set('ciudad', e.target.value)} placeholder="Ej. Bogotá" /></ConIcono>
              </Field>
              <Field label="Teléfono">
                <ConIcono icon={<Phone />}><Input type="tel" maxLength={40} value={d.telefono} onChange={e => set('telefono', e.target.value)} placeholder="Ej. 320 456 7890" /></ConIcono>
              </Field>
            </div>
            <Field label="Dirección">
              <ConIcono icon={<MapPin />}><Input maxLength={120} value={d.direccion} onChange={e => set('direccion', e.target.value)} placeholder="Ej. Calle 12 #34-56" /></ConIcono>
            </Field>
            <Field label="Ubicación en el mapa" hint="Necesaria para que la tienda aparezca en el buscador de productos cercanos.">
              <UbicacionPicker value={ubicacion} onChange={setUbicacion} />
            </Field>
            {tienda && (
              <div className="overflow-hidden rounded-2xl border border-border">
                <FilaSwitch icon={<Globe />} titulo="Aparecer en el buscador público" desc="Las personas pueden encontrar sus productos." checked={d.publica} onChange={v => set('publica', v)} />
              </div>
            )}
          </Seccion>

          <Seccion n={2} titulo="Plan y suscripción">
            <div className="grid gap-2.5 sm:grid-cols-3">
              {planes.map(p => (
                <Opcion key={p.id} activo={d.planId === p.id} onClick={() => set('planId', p.id)} className={cn(!p.activo && 'opacity-60')}>
                  <span className="flex items-center gap-1.5 pr-6 text-sm font-black">
                    {p.nombre}
                  </span>
                  <span className="mt-1 block font-heading text-lg font-black tabular-nums">{dinero(p.precioMensual)}<span className="text-xs font-semibold text-muted-foreground">/mes</span></span>
                  {p.destacado && <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-black text-white"><Sparkles className="size-2.5" /> Más popular</span>}
                </Opcion>
              ))}
            </div>
            {!tienda && (
              <Field label="Primer periodo" hint="Tiempo de prueba gratis (o ya pagado) antes del primer cobro.">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[['0', 'Sin prueba', 'Cobra ya'], ['1', '1 mes', 'Gratis'], ['3', '3 meses', 'Gratis'], ['12', '1 año', 'Gratis']].map(([m, l, s]) => (
                    <Opcion key={m} activo={d.mesesGratis === m} onClick={() => set('mesesGratis', m)} className="py-2.5">
                      <span className="block pr-6 text-sm font-black">{l}</span>
                      <span className="block text-[11px] text-muted-foreground">{s}</span>
                    </Opcion>
                  ))}
                </div>
              </Field>
            )}
            <Field label="Notas internas (opcional)">
              <ConIcono icon={<StickyNote />}><Input maxLength={300} value={d.notas} onChange={e => set('notas', e.target.value)} placeholder="Ej. Paga por Nequi los 5 de cada mes" /></ConIcono>
            </Field>
          </Seccion>

          {!tienda && (
            <Seccion n={3} titulo="Cuenta del dueño" desc="Con estos datos el dueño entra a administrar su tienda.">
              <Field label="Nombre completo">
                <ConIcono icon={<UserRound />}><Input required maxLength={80} value={admin.name} onChange={e => setAdmin({ ...admin, name: e.target.value })} placeholder="Ej. Rosa Martínez" /></ConIcono>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Usuario">
                  <ConIcono icon={<AtSign />}><Input required maxLength={40} value={admin.username} onChange={e => setAdmin({ ...admin, username: e.target.value.replace(/\s/g, '') })} placeholder="Ej. rosa.martinez" autoComplete="off" /></ConIcono>
                </Field>
                <Field label="Contraseña" hint="Mínimo 6 caracteres.">
                  <CampoClave required value={admin.password} onChange={v => setAdmin({ ...admin, password: v })} />
                </Field>
              </div>
            </Seccion>
          )}

          <DialogFooter className="mt-1 sm:items-center">
            {planElegido && (
              <p className="mr-auto hidden text-xs text-muted-foreground sm:block">
                Plan <strong className="text-foreground">{planElegido.nombre}</strong> · {dinero(planElegido.precioMensual)}/mes
              </p>
            )}
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : tienda ? 'Guardar cambios' : <><Plus /> Crear tienda</>}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Registrar pago ---------------- */

const MEDIOS = ['Nequi', 'Daviplata', 'Transferencia', 'Efectivo'];

function PagoDialog({ tienda, onClose, onGuardada }: { tienda: TiendaPlataforma | null; onClose: () => void; onGuardada: (t: TiendaPlataforma) => void }) {
  const [meses, setMeses] = useState(1);
  const [monto, setMonto] = useState('');
  const [nota, setNota] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [idAntes, setIdAntes] = useState<string | null>(null);
  if ((tienda?.id ?? null) !== idAntes) {
    setIdAntes(tienda?.id ?? null);
    setMeses(1); setMonto(tienda ? String(tienda.valorMensual) : ''); setNota('');
  }

  const elegirMeses = (m: number) => { setMeses(m); if (tienda) setMonto(String(tienda.valorMensual * m)); };
  const vigente = !!tienda?.pagadoHasta && new Date(tienda.pagadoHasta) > new Date();
  const base = vigente ? new Date(tienda!.pagadoHasta!) : new Date();
  const nuevaFecha = new Date(base); nuevaFecha.setMonth(nuevaFecha.getMonth() + meses);
  const esperado = tienda ? tienda.valorMensual * meses : 0;
  const valor = Number(monto) || 0;

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tienda) return;
    setGuardando(true);
    try {
      onGuardada(await api.post<TiendaPlataforma>(`/plataforma/tiendas/${tienda.id}/pagos`, { meses, monto: valor, nota }));
      toast.success(`Pago registrado. ${tienda.nombre} queda al día hasta el ${fecha(nuevaFecha.toISOString())}`);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo registrar el pago');
    } finally { setGuardando(false); }
  };

  return (
    <Dialog open={!!tienda} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        <Cabecera icon={<Banknote />} titulo="Registrar pago" desc="Para pagos en efectivo o transferencia. Los pagos en línea se registran solos." />
        {tienda && <ResumenTienda t={tienda} />}

        <form onSubmit={guardar} className="flex flex-col gap-6">
          <Seccion n={1} titulo="¿Cuántos meses paga?">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[1, 3, 6, 12].map(m => (
                <Opcion key={m} activo={meses === m} onClick={() => elegirMeses(m)} className="py-2.5">
                  <span className="block pr-6 text-sm font-black">{m === 12 ? '1 año' : `${m} ${m === 1 ? 'mes' : 'meses'}`}</span>
                  <span className="block text-[11px] text-muted-foreground tabular-nums">{dinero((tienda?.valorMensual ?? 0) * m)}</span>
                </Opcion>
              ))}
            </div>
          </Seccion>

          <Seccion n={2} titulo="Valor y medio de pago">
            <Field label="Valor recibido" hint={valor !== esperado && esperado > 0 ? `El valor del plan por ${meses} ${meses === 1 ? 'mes' : 'meses'} es ${dinero(esperado)}.` : undefined}>
              <MoneyInput required min="0" value={monto} onChange={e => setMonto(e.target.value)} className="h-16 rounded-2xl text-2xl font-black" />
            </Field>
            <Field label="¿Cómo pagó?">
              <div className="flex flex-wrap gap-2">
                {MEDIOS.map(m => (
                  <button key={m} type="button" onClick={() => setNota(nota === m ? '' : m)}
                    className={cn('h-9 rounded-full border px-3.5 text-[13px] font-bold transition-all',
                      nota === m ? 'border-primary bg-primary text-white shadow-md shadow-primary/25' : 'border-border text-muted-foreground hover:border-primary/40 hover:text-primary')}>
                    {m}
                  </button>
                ))}
              </div>
              <ConIcono icon={<StickyNote />}><Input maxLength={160} value={nota} onChange={e => setNota(e.target.value)} placeholder="Otro medio o una nota (opcional)" /></ConIcono>
            </Field>
          </Seccion>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <div>
              <p className="text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">{vigente ? 'Pagado hasta' : 'Desde'}</p>
              <p className="font-heading text-sm font-black">{vigente ? fecha(tienda!.pagadoHasta) : 'Hoy'}</p>
            </div>
            <span className="flex size-8 items-center justify-center rounded-full bg-primary text-white"><ArrowRight className="size-4" /></span>
            <div className="text-right">
              <p className="text-[10px] font-bold tracking-[0.12em] text-primary uppercase">Quedará hasta</p>
              <p className="font-heading text-sm font-black text-primary">{fecha(nuevaFecha.toISOString())}</p>
            </div>
            {tienda && !tienda.activa && <p className="col-span-3 text-xs font-semibold text-primary">La tienda se reactivará al registrar el pago.</p>}
          </div>

          <DialogFooter className="mt-1">
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={guardando}><CheckCircle2 /> {guardando ? 'Guardando…' : `Registrar ${dinero(valor)}`}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Acceso del administrador ---------------- */

function AdminDialog({ tienda, onClose, onGuardada }: { tienda: TiendaPlataforma | null; onClose: () => void; onGuardada: () => void }) {
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [idAntes, setIdAntes] = useState<string | null>(null);
  if ((tienda?.id ?? null) !== idAntes) {
    setIdAntes(tienda?.id ?? null);
    setUsuario(tienda?.administrador?.username ?? ''); setClave('');
  }

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(`Usuario: ${usuario}${clave ? `\nContraseña: ${clave}` : ''}`);
      toast.success('Datos de acceso copiados');
    } catch { toast.error('No se pudo copiar'); }
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tienda) return;
    setGuardando(true);
    try {
      await api.put(`/plataforma/tiendas/${tienda.id}/administrador`, { username: usuario, password: clave || undefined });
      toast.success('Acceso del administrador actualizado');
      onGuardada();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally { setGuardando(false); }
  };

  return (
    <Dialog open={!!tienda} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <Cabecera icon={<KeyRound />} titulo="Acceso del administrador" desc="Útil si el dueño olvidó su usuario o contraseña." />
        {tienda && <ResumenTienda t={tienda} />}
        <form onSubmit={guardar} className="flex flex-col gap-4">
          <Field label="Usuario">
            <ConIcono icon={<AtSign />}><Input required value={usuario} onChange={e => setUsuario(e.target.value.replace(/\s/g, ''))} autoComplete="off" /></ConIcono>
          </Field>
          <Field label="Nueva contraseña" hint="Déjala vacía para no cambiarla. Mínimo 6 caracteres.">
            <CampoClave value={clave} onChange={setClave} placeholder="Sin cambios" />
          </Field>
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-muted/40 px-4 py-3">
            <ShieldCheck className="size-5 shrink-0 text-primary" />
            <p className="flex-1 text-xs text-muted-foreground">Envía los datos al dueño por un medio de confianza, como WhatsApp.</p>
            <Button type="button" variant="outline" size="sm" className="shrink-0 rounded-lg" onClick={copiar}><Copy /> Copiar</Button>
          </div>
          <DialogFooter className="mt-1">
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar acceso'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Historial de pagos ---------------- */

const METODOS: Record<string, { label: string; tone: Tone; icon: React.ReactNode }> = {
  wompi: { label: 'En línea · Wompi', tone: 'primary', icon: <CreditCard /> },
  demo: { label: 'Demostración', tone: 'warning', icon: <FlaskConical /> },
  manual: { label: 'Manual', tone: 'neutral', icon: <Banknote /> },
};

function PagosDialog({ tienda, onClose }: { tienda: TiendaPlataforma | null; onClose: () => void }) {
  const pagos = [...(tienda?.pagos ?? [])].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  const total = pagos.reduce((s, p) => s + p.monto, 0);
  return (
    <Dialog open={!!tienda} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[580px]">
        <Cabecera icon={<History />} titulo="Historial de pagos" desc={tienda?.nombre} />

        <div className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-muted/40">
          {[
            { l: 'Total recibido', v: dinero(total) },
            { l: 'Pagos', v: pagos.length },
            { l: 'Cliente desde', v: fecha(tienda?.creadaEl) },
          ].map(x => (
            <div key={x.l} className="min-w-0 px-4 py-3">
              <p className="text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">{x.l}</p>
              <p className="truncate font-heading text-base font-black tabular-nums sm:text-lg">{x.v}</p>
            </div>
          ))}
        </div>

        {pagos.length === 0 ? (
          <EmptyState icon={<CalendarClock />} title="Sin pagos todavía" className="py-8">Cuando la tienda pague, en línea o en persona, aparecerá aquí.</EmptyState>
        ) : (
          <div className="thin-scrollbar -mx-1 max-h-[50vh] space-y-2 overflow-y-auto px-1">
            {pagos.map(p => {
              const m = METODOS[p.metodo ?? 'manual'] ?? METODOS.manual;
              return (
                <div key={p.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 transition-colors hover:bg-muted/30">
                  <IconTile size="sm" tone={m.tone} icon={m.icon} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{p.meses === 12 ? '1 año' : `${p.meses} ${p.meses === 1 ? 'mes' : 'meses'}`} <span className="font-normal text-muted-foreground">· {fecha(p.desde)} → {fecha(p.hasta)}</span></p>
                    <p className="truncate text-xs text-muted-foreground">Pagado el {fecha(p.fecha)}{p.nota && ` · ${p.nota}`}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="font-heading font-black tabular-nums">{dinero(p.monto)}</span>
                    <Pill tone={m.tone} className="h-5 px-2 text-[10px]">{m.label}</Pill>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Crear / editar plan ---------------- */

function PlanDialog({ plan, onClose, onGuardado }: { plan: Plan | 'nuevo' | null; onClose: () => void; onGuardado: () => void }) {
  const abierto = plan !== null;
  const existente = plan && plan !== 'nuevo' ? plan : null;
  const [d, setD] = useState({
    nombre: '', descripcion: '', precioMensual: '', limiteProductos: '', limiteUsuarios: '',
    fiados: false, buscador: false, destacado: false, activo: true, orden: '0',
  });
  const [extras, setExtras] = useState<string[]>([]);
  const [nuevoExtra, setNuevoExtra] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [antes, setAntes] = useState<Plan | 'nuevo' | null>(null);
  if (plan !== antes) {
    setAntes(plan);
    if (plan) {
      const p = existente;
      setD({
        nombre: p?.nombre ?? '', descripcion: p?.descripcion ?? '', precioMensual: p ? String(p.precioMensual) : '',
        limiteProductos: p?.limiteProductos == null ? '' : String(p.limiteProductos),
        limiteUsuarios: p?.limiteUsuarios == null ? '' : String(p.limiteUsuarios),
        fiados: p?.fiados ?? false, buscador: p?.buscador ?? false, destacado: p?.destacado ?? false, activo: p?.activo ?? true,
        orden: String(p?.orden ?? 0),
      });
      setExtras(p?.caracteristicas ?? []);
      setNuevoExtra('');
    }
  }
  const set = (k: keyof typeof d, v: string | boolean) => setD(x => ({ ...x, [k]: v }));
  const soloNumeros = (v: string) => v.replace(/\D/g, '').replace(/^0+(?=\d)/, '');

  const agregarExtra = () => {
    const x = nuevoExtra.trim();
    if (!x) return;
    if (!extras.some(e => e.toLowerCase() === x.toLowerCase())) setExtras([...extras, x]);
    setNuevoExtra('');
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const pendiente = nuevoExtra.trim();
      const cuerpo = {
        ...d,
        precioMensual: Number(d.precioMensual) || 0,
        limiteProductos: d.limiteProductos === '' ? null : Number(d.limiteProductos),
        limiteUsuarios: d.limiteUsuarios === '' ? null : Number(d.limiteUsuarios),
        orden: Number(d.orden) || 0,
        caracteristicas: pendiente && !extras.includes(pendiente) ? [...extras, pendiente] : extras,
      };
      if (existente) await api.put(`/plataforma/planes/${existente.id}`, cuerpo);
      else await api.post('/plataforma/planes', cuerpo);
      toast.success(existente ? 'Plan actualizado' : 'Plan creado');
      onGuardado();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally { setGuardando(false); }
  };

  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[640px]">
        <Cabecera icon={<Crown />} titulo={existente ? `Editar plan ${existente.nombre}` : 'Nuevo plan'} desc="Las tiendas ven estos datos en la página de precios y al renovar." />

        <form onSubmit={guardar} className="flex flex-col gap-7">
          <Seccion n={1} titulo="Nombre y precio">
            <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
              <Field label="Nombre del plan">
                <ConIcono icon={<Crown />}><Input required maxLength={40} autoFocus value={d.nombre} onChange={e => set('nombre', e.target.value)} placeholder="Ej. Profesional" /></ConIcono>
              </Field>
              <Field label="Precio mensual"><MoneyInput required min="0" value={d.precioMensual} onChange={e => set('precioMensual', e.target.value)} className="font-bold" /></Field>
            </div>
            <Field label="Descripción corta">
              <Input maxLength={160} value={d.descripcion} onChange={e => set('descripcion', e.target.value)} placeholder="Ej. Para la tienda de barrio que fía" />
            </Field>
          </Seccion>

          <Seccion n={2} titulo="Límites" desc="Déjalo vacío para que sea ilimitado.">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Productos">
                <ConIcono icon={<Package />}><Input inputMode="numeric" value={formatoMiles(d.limiteProductos)} onChange={e => set('limiteProductos', soloNumeros(e.target.value))} placeholder="Ilimitados" /></ConIcono>
              </Field>
              <Field label="Usuarios">
                <ConIcono icon={<Users />}><Input inputMode="numeric" value={d.limiteUsuarios} onChange={e => set('limiteUsuarios', soloNumeros(e.target.value))} placeholder="Ilimitados" /></ConIcono>
              </Field>
              <Field label="Posición en la página">
                <div className="flex h-12 items-center rounded-xl border border-input bg-card">
                  <button type="button" onClick={() => set('orden', String(Math.max(0, (Number(d.orden) || 0) - 1)))} className="flex h-full w-11 items-center justify-center text-muted-foreground transition-colors hover:text-primary"><Minus className="size-4" /></button>
                  <span className="flex-1 text-center font-heading text-base font-black tabular-nums">{d.orden || 0}</span>
                  <button type="button" onClick={() => set('orden', String((Number(d.orden) || 0) + 1))} className="flex h-full w-11 items-center justify-center text-muted-foreground transition-colors hover:text-primary"><Plus className="size-4" /></button>
                </div>
              </Field>
            </div>
          </Seccion>

          <Seccion n={3} titulo="Funciones y visibilidad">
            <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
              <FilaSwitch icon={<HandCoins />} titulo="Base de Fiados" desc="Cuaderno de fiados y portal para clientes" checked={d.fiados} onChange={v => set('fiados', v)} />
              <FilaSwitch icon={<Search />} titulo="Buscador público" desc="La tienda aparece en la búsqueda de productos cercanos" checked={d.buscador} onChange={v => set('buscador', v)} />
              <FilaSwitch icon={<Sparkles />} titulo="Destacado" desc="Muestra la etiqueta “Más popular”" checked={d.destacado} onChange={v => set('destacado', v)} />
              <FilaSwitch icon={<Eye />} titulo="Se ofrece" desc="Si lo apagas, las tiendas que ya lo tienen lo conservan" checked={d.activo} onChange={v => set('activo', v)} />
            </div>
          </Seccion>

          <Seccion n={4} titulo="Características extra" desc="Los límites y funciones de arriba ya se muestran solos.">
            <div className="flex gap-2">
              <ConIcono icon={<ListPlus />}>
                <Input value={nuevoExtra} onChange={e => setNuevoExtra(e.target.value)} maxLength={80} placeholder="Ej. Soporte prioritario"
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); agregarExtra(); } }} />
              </ConIcono>
              <Button type="button" variant="outline" className="h-12 shrink-0 rounded-xl" onClick={agregarExtra} disabled={!nuevoExtra.trim()}><Plus /> Agregar</Button>
            </div>
            {extras.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {extras.map(x => (
                  <span key={x} className="inline-flex items-center gap-1.5 rounded-xl border border-primary/15 bg-primary/5 py-1.5 pr-1.5 pl-3 text-[13px] font-semibold">
                    <Check className="size-3.5 text-primary" strokeWidth={3} /> {x}
                    <button type="button" title="Quitar" onClick={() => setExtras(extras.filter(e => e !== x))}
                      className="flex size-6 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">
                      <X className="size-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Aún no hay características extra.</p>
            )}
          </Seccion>

          <DialogFooter className="mt-1">
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : existente ? 'Guardar plan' : <><Plus /> Crear plan</>}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
