// Busca productos cercanos
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft, ArrowRight, Crosshair, Footprints, Loader2, LogIn, MapPin, MessageCircle, Navigation, Package,
  PackageSearch, Search, Store, Trophy, TrendingDown, X,
} from 'lucide-react';
import { api } from '../api';
import { Button } from '@/components/ui/button';
import { BrandMark, Segmented } from '@/components/ui/kit';
import { MapaPunto, pedirUbicacion, type Coordenadas } from '@/components/ui/ubicacion-picker';
import { ThemeToggle } from './ThemeToggle';
import { numeroWhatsApp } from './CustomersTab';
import { cn } from '@/lib/utils';

type ProductoResultado = { id: string; name: string; price: number; category?: string; imagen: string; disponibilidad: 'disponible' | 'pocas' };
type Resultado = {
  tienda: {
    id: string; nombre: string; logo: string; direccion: string; ciudad: string; telefono: string;
    ubicacion: Coordenadas | null; distanciaKm: number | null;
  };
  total: number;
  productos: ProductoResultado[];
};

const dinero = (n: number) => `$${n.toLocaleString('es-CO')}`;
const distancia = (km: number) => (km < 1 ? `${Math.max(10, Math.round(km * 1000 / 10) * 10)} m` : `${km.toLocaleString('es-CO')} km`);
const minutosCaminando = (km: number) => Math.max(1, Math.round((km / 4.8) * 60)); // ~4,8 km/h

const ACCESOS = [
  { q: 'Arroz', emoji: '🍚' },
  { q: 'Leche', emoji: '🥛' },
  { q: 'Huevos', emoji: '🥚' },
  { q: 'Pan', emoji: '🥖' },
  { q: 'Aceite', emoji: '🫒' },
  { q: 'Gaseosa', emoji: '🥤' },
  { q: 'Café', emoji: '☕' },
  { q: 'Jabón', emoji: '🧼' },
];
const RADIOS = [1, 3, 5, 10];

/** Buscador público: "¿quién tiene esto cerca de mí?" (no requiere iniciar sesión) */
export default function Buscador({ onBack, onLoginClick, onRegistro }: { onBack: () => void; onLoginClick: () => void; onRegistro?: () => void }) {
  const [q, setQ] = useState('');
  const [km, setKm] = useState(3);
  const [ubicacion, setUbicacion] = useState<Coordenadas | null>(null);
  const [estadoUbicacion, setEstadoUbicacion] = useState<'pidiendo' | 'ok' | 'negada'>('pidiendo');
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState('');
  const [ultima, setUltima] = useState('');
  const [seleccionada, setSeleccionada] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const zonaResultados = useRef<HTMLDivElement>(null);

  const ubicar = async () => {
    setEstadoUbicacion('pidiendo');
    try {
      setUbicacion(await pedirUbicacion());
      setEstadoUbicacion('ok');
    } catch {
      setEstadoUbicacion('negada');
    }
  };
  useEffect(() => { ubicar(); }, []);

  const buscar = async (texto = q) => {
    const t = texto.trim();
    if (t.length < 2) { entrada.current?.focus(); return; }
    setQ(t);
    setBuscando(true);
    setError('');
    try {
      const p = new URLSearchParams({ q: t, km: String(km) });
      if (ubicacion) { p.set('lat', String(ubicacion.lat)); p.set('lng', String(ubicacion.lng)); }
      const r = await api.get<{ resultados: Resultado[] }>(`/publico/buscar?${p}`);
      setResultados(r.resultados);
      setSeleccionada(r.resultados[0]?.tienda.id ?? null);
      setUltima(t);
      requestAnimationFrame(() => zonaResultados.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo buscar');
    } finally {
      setBuscando(false);
    }
  };

  // Al cambiar el radio o la ubicación, repetir la última búsqueda
  useEffect(() => { if (ultima) buscar(ultima); }, [km, ubicacion?.lat, ubicacion?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Precio más bajo de lo buscado entre todas las tiendas
  const mejorPrecio = useMemo(() => {
    const precios = (resultados ?? []).flatMap(r => r.productos.map(p => p.price));
    return precios.length > 1 ? Math.min(...precios) : null;
  }, [resultados]);

  const tiendaSel = resultados?.find(r => r.tienda.id === seleccionada) ?? resultados?.[0] ?? null;
  const enviar = (e: React.FormEvent) => { e.preventDefault(); buscar(); };

  return (
    <div className="thin-scrollbar h-full w-full overflow-y-auto bg-background">
      {/* ===== Encabezado (igual al resto del sistema) ===== */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:h-20 sm:px-6">
          <Button variant="ghost" size="icon" className="size-10 rounded-xl" onClick={onBack} title="Volver"><ArrowLeft /></Button>
          <BrandMark className="flex-1" />
          <ThemeToggle className="size-10 rounded-xl" />
          <Button variant="outline" className="h-10 rounded-xl" onClick={onLoginClick}><LogIn /> <span className="hidden sm:inline">Ingresar</span></Button>
        </div>
      </header>

      {/* ===== Portada: franja azul de la marca ===== */}
      <section className="px-4 pt-6 sm:px-6 sm:pt-8">
        {/* Mismo estilo que la tarjeta de bienvenida del panel (sin manchas difuminadas) */}
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[28px] border border-border bg-gradient-to-br from-white via-blue-50 to-blue-100 px-5 pt-10 pb-24 text-center text-foreground shadow-sm sm:px-10 sm:pt-14 sm:pb-28 dark:border-transparent dark:from-gray-900 dark:via-stone-900 dark:to-[#0b1a3d] dark:text-white">
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-white/70 px-3 py-1 text-[11px] font-bold tracking-wide dark:border-white/10 dark:bg-white/10">
              <MapPin className="size-3.5 text-primary dark:text-blue-400" /> Tiendas de tu barrio
            </span>
            <h1 className="mx-auto mt-5 max-w-3xl font-heading text-[2rem] leading-[1.08] font-black tracking-tight sm:text-5xl">
              ¿Qué necesitas hoy? 🛒
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-[15px] text-muted-foreground sm:text-lg dark:text-white/70">
              Busca un producto y mira qué tiendas cercanas lo tienen, a qué precio y cómo llegar.
            </p>
          </div>
        </div>

        {/* Tarjeta de búsqueda montada sobre la franja */}
        <div className="relative z-10 mx-auto -mt-16 max-w-3xl">
          <div className="rounded-[28px] border border-border bg-card p-3 shadow-lift sm:p-4">
            <form onSubmit={enviar} className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  ref={entrada} autoFocus value={q} onChange={e => setQ(e.target.value)}
                  placeholder="¿Qué buscas? Ej. arroz, leche, pan…"
                  className="h-14 w-full rounded-2xl border border-input bg-muted/40 pr-10 pl-12 text-base font-medium text-foreground outline-none transition-[border-color,box-shadow,background-color] placeholder:text-muted-foreground/80 focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/15"
                />
                {q && (
                  <button type="button" onClick={() => { setQ(''); entrada.current?.focus(); }} title="Borrar"
                    className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted">
                    <X className="size-4" />
                  </button>
                )}
              </div>
              <Button type="submit" size="lg" className="h-14 shrink-0 rounded-2xl px-5 sm:px-8" disabled={buscando}>
                {buscando ? <Loader2 className="animate-spin" /> : <><span className="hidden sm:inline">Buscar</span><ArrowRight /></>}
              </Button>
            </form>

            <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={ubicar}
                className={cn('inline-flex h-10 items-center gap-2 self-start rounded-xl px-3 text-sm font-semibold transition-colors',
                  estadoUbicacion === 'ok' ? 'text-success' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                {estadoUbicacion === 'pidiendo'
                  ? <Loader2 className="size-4 animate-spin" />
                  : estadoUbicacion === 'ok'
                    ? <span className="relative flex size-2.5"><span className="absolute inset-0 animate-ping rounded-full bg-success opacity-60" /><span className="relative size-2.5 rounded-full bg-success" /></span>
                    : <Crosshair className="size-4" />}
                {estadoUbicacion === 'ok' ? 'Buscando cerca de ti' : estadoUbicacion === 'negada' ? 'Activar mi ubicación' : 'Buscando tu ubicación…'}
              </button>
              {estadoUbicacion === 'ok' && (
                <Segmented
                  className="h-10"
                  value={String(km)}
                  onChange={(v) => setKm(Number(v))}
                  options={RADIOS.map(k => ({ value: String(k), label: `${k} km` }))}
                />
              )}
            </div>
          </div>
          {estadoUbicacion === 'negada' && (
            <p className="mt-2 text-center text-xs text-muted-foreground">Sin tu ubicación no podemos ordenar por cercanía; verás todas las tiendas.</p>
          )}

          {/* Accesos rápidos */}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {ACCESOS.map(a => (
              <button key={a.q} type="button" onClick={() => buscar(a.q)}
                className={cn('inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-sm font-semibold shadow-sm transition-all hover:-translate-y-0.5',
                  ultima.toLowerCase() === a.q.toLowerCase()
                    ? 'border-primary bg-primary text-white shadow-primary/25'
                    : 'border-border bg-card text-foreground/80 hover:border-primary/40 hover:text-primary')}>
                <span className="text-base leading-none">{a.emoji}</span> {a.q}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Resultados ===== */}
      <main ref={zonaResultados} className="relative mx-auto mt-10 max-w-6xl scroll-mt-24 px-4 pb-16 sm:px-6">
        {error && <div className="mb-4 rounded-2xl border border-destructive/20 bg-destructive/10 px-5 py-4 text-sm font-semibold text-destructive">{error}</div>}

        {buscando && !resultados ? (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="space-y-4">{[0, 1, 2].map(i => <div key={i} className="h-64 animate-pulse rounded-[28px] bg-card shadow-soft" />)}</div>
            <div className="hidden h-[420px] animate-pulse rounded-[28px] bg-card shadow-soft lg:block" />
          </div>
        ) : resultados === null ? (
          <ComoFunciona onRegistro={onRegistro} />
        ) : resultados.length === 0 ? (
          <SinResultados busqueda={ultima} km={km} conUbicacion={!!ubicacion} onAmpliar={() => setKm(10)} onBuscar={buscar} onRegistro={onRegistro} />
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2 rounded-[22px] border border-border bg-card/90 px-5 py-4 shadow-soft backdrop-blur">
                <div>
                  <p className="text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">Resultados</p>
                  <p className="font-heading text-xl font-black tracking-tight">
                    {resultados.length} tienda{resultados.length === 1 ? '' : 's'} con “{ultima}”
                  </p>
                </div>
                {ubicacion && <p className="text-sm text-muted-foreground">A menos de {km} km · ordenadas por cercanía</p>}
              </div>
              <AnimatePresence mode="popLayout">
                {resultados.map((r, i) => (
                  <TarjetaResultado key={r.tienda.id} r={r} puesto={i + 1} desde={ubicacion} busqueda={ultima} mejorPrecio={mejorPrecio}
                    activa={r.tienda.id === tiendaSel?.tienda.id} onSeleccionar={() => setSeleccionada(r.tienda.id)} />
                ))}
              </AnimatePresence>
            </div>

            {/* Mapa fijo de la tienda seleccionada */}
            <aside className="lg:sticky lg:top-6">
              <div className="overflow-hidden rounded-[28px] border border-border bg-card shadow-lift">
                {tiendaSel?.tienda.ubicacion
                  ? <MapaPunto punto={tiendaSel.tienda.ubicacion} zoom={0.006} className="h-[300px] rounded-none border-0" />
                  : <div className="flex h-[300px] flex-col items-center justify-center gap-2 bg-muted/50 text-center text-sm text-muted-foreground"><MapPin className="size-6" /> Esta tienda no tiene ubicación en el mapa</div>}
                {tiendaSel && (
                  <div className="space-y-3 p-5">
                    <div className="flex items-center gap-3">
                      <LogoTienda logo={tiendaSel.tienda.logo} />
                      <div className="min-w-0">
                        <p className="truncate font-heading font-black">{tiendaSel.tienda.nombre}</p>
                        <p className="truncate text-xs text-muted-foreground">{[tiendaSel.tienda.direccion, tiendaSel.tienda.ciudad].filter(Boolean).join(', ') || 'Dirección no registrada'}</p>
                      </div>
                    </div>
                    {tiendaSel.tienda.distanciaKm !== null && (
                      <div className="grid grid-cols-2 gap-2 text-center">
                        <div className="rounded-2xl bg-muted/60 px-3 py-2.5"><p className="font-heading text-lg font-black">{distancia(tiendaSel.tienda.distanciaKm)}</p><p className="text-[11px] text-muted-foreground">de distancia</p></div>
                        <div className="rounded-2xl bg-muted/60 px-3 py-2.5"><p className="font-heading text-lg font-black">{minutosCaminando(tiendaSel.tienda.distanciaKm)} min</p><p className="text-[11px] text-muted-foreground">caminando</p></div>
                      </div>
                    )}
                    <Button className="h-11 w-full" onClick={() => window.open(comoLlegar(tiendaSel, ubicacion), '_blank')}><Navigation /> Cómo llegar</Button>
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

/* ---------------- Piezas ---------------- */

const comoLlegar = (r: Resultado, desde: Coordenadas | null) => {
  const t = r.tienda;
  return t.ubicacion
    ? `https://www.google.com/maps/dir/?api=1${desde ? `&origin=${desde.lat},${desde.lng}` : ''}&destination=${t.ubicacion.lat},${t.ubicacion.lng}&travelmode=walking`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${t.nombre} ${t.direccion} ${t.ciudad}`)}`;
};

function LogoTienda({ logo, className }: { logo: string; className?: string }) {
  return (
    <div className={cn('flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-blue-700 text-white shadow-md shadow-primary/25', className)}>
      {logo ? <img src={logo} alt="" className="size-full bg-white object-contain p-1" /> : <Store className="size-5" />}
    </div>
  );
}

function TarjetaResultado({ r, puesto, desde, busqueda, mejorPrecio, activa, onSeleccionar }: {
  r: Resultado; puesto: number; desde: Coordenadas | null; busqueda: string; mejorPrecio: number | null; activa: boolean; onSeleccionar: () => void;
}) {
  const t = r.tienda;
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.3, delay: Math.min(puesto, 6) * 0.04 }}
      onMouseEnter={onSeleccionar}
      onClick={onSeleccionar}
      className={cn('group relative overflow-hidden rounded-[28px] border bg-card shadow-soft transition-all',
        activa ? 'border-primary/50 shadow-lift ring-4 ring-primary/10' : 'border-border hover:border-primary/30')}
    >
      <header className="flex items-center gap-3 p-5 pb-4">
        <div className="relative">
          <LogoTienda logo={t.logo} />
          <span className={cn('absolute -top-2 -left-2 flex size-6 items-center justify-center rounded-full text-[11px] font-black ring-2 ring-card',
            puesto === 1 ? 'bg-primary text-white shadow-md shadow-primary/30' : 'bg-muted text-foreground')}>
            {puesto === 1 ? <Trophy className="size-3" /> : puesto}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-heading text-lg font-black tracking-tight">{t.nombre}</h3>
          <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            <MapPin className="size-3 shrink-0" /> {[t.direccion, t.ciudad].filter(Boolean).join(', ') || 'Dirección no registrada'}
          </p>
        </div>
        {t.distanciaKm !== null && (
          <div className="shrink-0 text-right">
            <p className="font-heading text-lg leading-none font-black text-primary">{distancia(t.distanciaKm)}</p>
            <p className="mt-1 flex items-center justify-end gap-1 text-[11px] font-semibold text-muted-foreground"><Footprints className="size-3" /> {minutosCaminando(t.distanciaKm)} min</p>
          </div>
        )}
      </header>

      <div className="thin-scrollbar flex gap-3 overflow-x-auto px-5 pb-1">
        {r.productos.map(p => {
          const esMejor = mejorPrecio !== null && p.price === mejorPrecio;
          return (
            <div key={p.id} className="w-40 shrink-0 overflow-hidden rounded-2xl border border-border bg-background/60">
              <div className="relative aspect-[4/3] bg-gradient-to-br from-primary/10 to-primary/[0.03]">
                {p.imagen
                  ? <img src={p.imagen} alt={p.name} className="size-full object-cover" />
                  : <div className="flex size-full items-center justify-center text-primary/35"><Package className="size-9" strokeWidth={1.5} /></div>}
                {esMejor && (
                  <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-[10px] font-black text-white shadow">
                    <TrendingDown className="size-3" /> Mejor precio
                  </span>
                )}
              </div>
              <div className="p-3">
                <p className="line-clamp-2 min-h-[2.5rem] text-[13px] leading-tight font-semibold">{p.name}</p>
                <div className="mt-2 flex items-center justify-between gap-1">
                  <span className="font-heading text-base font-black tabular-nums">{dinero(p.price)}</span>
                  <span className={cn('size-2 rounded-full', p.disponibilidad === 'pocas' ? 'bg-primary' : 'bg-success')}
                    title={p.disponibilidad === 'pocas' ? 'Quedan pocas' : 'Disponible'} />
                </div>
                <p className={cn('text-[11px] font-semibold', p.disponibilidad === 'pocas' ? 'text-primary' : 'text-success')}>
                  {p.disponibilidad === 'pocas' ? 'Quedan pocas' : 'Disponible'}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      {r.total > r.productos.length && (
        <p className="px-5 pt-2 text-xs text-muted-foreground">y {r.total - r.productos.length} producto(s) más con “{busqueda}”</p>
      )}

      <footer className="flex flex-col gap-2 p-5 pt-4 sm:flex-row">
        <Button className="h-11 flex-1" onClick={(e) => { e.stopPropagation(); window.open(comoLlegar(r, desde), '_blank'); }}>
          <Navigation /> Cómo llegar
        </Button>
        {t.telefono && (
          <Button variant="outline" className="h-11 flex-1 text-success hover:text-success"
            onClick={(e) => { e.stopPropagation(); window.open(`https://wa.me/${numeroWhatsApp(t.telefono)}?text=${encodeURIComponent(`Hola, ¿todavía tienen ${busqueda}?`)}`, '_blank'); }}>
            <MessageCircle /> Preguntar por WhatsApp
          </Button>
        )}
      </footer>
    </motion.article>
  );
}

function ComoFunciona({ onRegistro }: { onRegistro?: () => void }) {
  const pasos = [
    { icon: <Search />, titulo: 'Busca', texto: 'Escribe lo que necesitas: arroz, leche, pan…' },
    { icon: <MapPin />, titulo: 'Compara', texto: 'Mira qué tiendas cercanas lo tienen y a qué precio.' },
    { icon: <Navigation />, titulo: 'Ve por él', texto: 'Llega caminando o pregunta antes por WhatsApp.' },
  ];
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        {pasos.map((p, i) => (
          <motion.div key={p.titulo} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + i * 0.08 }}
            className="rounded-[26px] border border-border bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary [&_svg]:size-5">{p.icon}</span>
              <span className="font-heading text-4xl font-black text-muted-foreground/20">0{i + 1}</span>
            </div>
            <h3 className="mt-5 font-heading text-lg font-black">{p.titulo}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{p.texto}</p>
          </motion.div>
        ))}
      </div>
      {onRegistro && <InvitarTienda onRegistro={onRegistro} />}
    </div>
  );
}

function SinResultados({ busqueda, km, conUbicacion, onAmpliar, onBuscar, onRegistro }: {
  busqueda: string; km: number; conUbicacion: boolean; onAmpliar: () => void; onBuscar: (q: string) => void; onRegistro?: () => void;
}) {
  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[28px] border border-border bg-card px-6 py-12 text-center shadow-soft sm:py-16">
        <div className="relative mx-auto flex size-20 items-center justify-center rounded-[26px] bg-gradient-to-br from-primary/15 to-primary/5 text-primary ring-1 ring-primary/15">
          <PackageSearch className="size-9" strokeWidth={1.6} />
        </div>
        <h2 className="relative mt-6 font-heading text-2xl font-black tracking-tight sm:text-3xl">No encontramos “{busqueda}”</h2>
        <p className="relative mx-auto mt-2 max-w-md text-muted-foreground">
          {conUbicacion
            ? `Ninguna tienda a ${km} km lo tiene disponible ahora mismo.`
            : 'Ninguna tienda lo tiene disponible ahora mismo.'}
        </p>
        <div className="relative mt-7 flex flex-wrap justify-center gap-2">
          {conUbicacion && km < 10 && <Button size="lg" onClick={onAmpliar}><MapPin /> Buscar a 10 km</Button>}
          {ACCESOS.filter(a => a.q.toLowerCase() !== busqueda.toLowerCase()).slice(0, 4).map(a => (
            <Button key={a.q} size="lg" variant="outline" onClick={() => onBuscar(a.q)}>{a.emoji} {a.q}</Button>
          ))}
        </div>
      </motion.div>
      {onRegistro && <InvitarTienda onRegistro={onRegistro} />}
    </div>
  );
}

function InvitarTienda({ onRegistro }: { onRegistro: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
      className="relative flex flex-col items-start gap-5 overflow-hidden rounded-[28px] border border-border bg-card p-7 shadow-soft sm:flex-row sm:items-center sm:p-8">
      <span className="relative flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/25"><Store className="size-6" /></span>
      <div className="relative flex-1">
        <h3 className="font-heading text-xl font-black tracking-tight">¿Tienes una tienda?</h3>
        <p className="mt-1 text-sm text-muted-foreground">Aparece aquí cuando tus vecinos busquen lo que vendes. Pruébalo gratis.</p>
      </div>
      <Button size="lg" className="relative h-12 shrink-0 px-6" onClick={onRegistro}>
        Registrar mi tienda <ArrowRight />
      </Button>
    </motion.div>
  );
}
