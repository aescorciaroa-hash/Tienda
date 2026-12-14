// Catálogo y saldo del cliente
import { useEffect, useMemo, useState } from 'react';
import { BookOpen, LogOut, MapPin, MessageCircle, Package, PackageSearch, Phone, RefreshCw, ShoppingBag, Store, Wallet } from 'lucide-react';
import { useStore } from '../store';
import { api, sesionInvalida } from '../api';
import type { CustomerDebt } from '../types';
import { Button } from '@/components/ui/button';
import { Pill, SearchInput, EmptyState, Eyebrow } from '@/components/ui/kit';
import { ThemeToggle } from './ThemeToggle';
import Asistente from './Asistente';
import { Anotacion, numeroWhatsApp } from './CustomersTab';
import { cn } from '@/lib/utils';

type Tienda = {
  nombreTienda: string; logo: string; direccion: string; telefono: string; email: string;
  moduloFiados: boolean; limiteFiado: number;
};
type ProductoCatalogo = {
  id: string; name: string; price: number; category?: string; imagen?: string;
  disponibilidad: 'disponible' | 'pocas' | 'agotado';
};

const dinero = (n: number) => `$${n.toLocaleString('es-CO')}`;

/** Lo que ve un cliente al iniciar sesión: su cuenta de fiados y los productos de la tienda */
export default function PortalCliente() {
  const { state, logout } = useStore();
  const [tienda, setTienda] = useState<Tienda | null>(null);
  const [cuenta, setCuenta] = useState<CustomerDebt | null>(null);
  const [catalogo, setCatalogo] = useState<ProductoCatalogo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [vista, setVista] = useState<'cuenta' | 'productos'>('productos');

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const [t, p] = await Promise.all([api.get<Tienda>('/portal/tienda'), api.get<ProductoCatalogo[]>('/portal/catalogo')]);
      setTienda(t);
      setCatalogo(p);
      if (t.moduloFiados) {
        setCuenta(await api.get<CustomerDebt>('/portal/cuenta').catch(() => null));
      }
    } catch (e) {
      if (sesionInvalida(e)) return logout();
      setError(e instanceof Error ? e.message : 'No se pudo cargar la información');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const nombre = state.currentUser?.name?.split(' ')[0] ?? '';
  const conFiados = !!tienda?.moduloFiados && !!cuenta;

  return (
    <div className="thin-scrollbar h-full w-full overflow-y-auto bg-background">
      {/* Encabezado */}
      <header className="sticky top-0 z-20 border-b border-border bg-card/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4 sm:h-20 sm:px-6">
          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary text-white shadow-md shadow-primary/25 sm:size-11">
            {tienda?.logo ? <img src={tienda.logo} alt="" className="size-full bg-white object-contain p-1" /> : <Store className="size-5" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-heading text-base font-black sm:text-lg">{tienda?.nombreTienda ?? 'Mi Tienda'}</p>
            <p className="truncate text-xs text-muted-foreground">Hola, {nombre} 👋</p>
          </div>
          {tienda && !error && !cargando && <Asistente perfil="cliente" fiados={conFiados} />}
          <ThemeToggle className="size-10 rounded-xl" />
          <Button variant="outline" size="icon" className="size-10 rounded-xl text-destructive hover:text-destructive" onClick={logout} title="Cerrar sesión">
            <LogOut />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
            {error}
            <Button size="sm" variant="outline" onClick={cargar}><RefreshCw /> Reintentar</Button>
          </div>
        )}

        {/* Saldo */}
        {conFiados && (
          <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-ink via-ink to-[#1E3A78] p-6 text-ink-foreground shadow-lift sm:p-8">
            <div className="relative flex flex-wrap items-end justify-between gap-4">
              <div>
                <Eyebrow className="text-ink-foreground/60">Tu saldo pendiente</Eyebrow>
                <p className="mt-1 font-heading text-4xl font-black tracking-tight tabular-nums sm:text-5xl">{dinero(cuenta!.amount)}</p>
                <p className="mt-2 text-sm text-ink-foreground/70">
                  {cuenta!.amount > 0 ? 'Puedes abonar cuando pases por la tienda.' : '¡Estás al día! Gracias por cumplir.'}
                </p>
              </div>
              {cuenta!.amount > 0 ? <Pill tone="lime">Debes</Pill> : <Pill tone="success" dot>Al día</Pill>}
            </div>
          </section>
        )}

        {/* Pestañas */}
        {conFiados && (
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
            {([
              { v: 'productos', label: 'Productos', icon: <ShoppingBag className="size-4" /> },
              { v: 'cuenta', label: 'Mi cuaderno', icon: <BookOpen className="size-4" /> },
            ] as const).map(t => (
              <button key={t.v} type="button" onClick={() => setVista(t.v)}
                className={cn('flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all',
                  vista === t.v ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>
        )}

        {cargando ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-56 animate-pulse rounded-[22px] bg-muted" />)}
          </div>
        ) : vista === 'cuenta' && conFiados ? (
          <MiCuaderno cuenta={cuenta!} />
        ) : (
          <Catalogo productos={catalogo} />
        )}

        {/* Contacto de la tienda */}
        {tienda && (tienda.direccion || tienda.telefono) && (
          <section className="flex flex-col gap-3 rounded-[22px] border border-border bg-card p-5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 space-y-1.5 text-sm">
              <p className="font-heading font-black">{tienda.nombreTienda}</p>
              {tienda.direccion && <p className="flex items-center gap-2 text-muted-foreground"><MapPin className="size-4 shrink-0" /> {tienda.direccion}</p>}
              {tienda.telefono && <p className="flex items-center gap-2 text-muted-foreground"><Phone className="size-4 shrink-0" /> {tienda.telefono}</p>}
            </div>
            {tienda.telefono && (
              <Button variant="success" className="h-11" onClick={() => window.open(`https://wa.me/${numeroWhatsApp(tienda.telefono)}?text=${encodeURIComponent(`Hola, soy ${state.currentUser?.name}. `)}`, '_blank')}>
                <MessageCircle /> Escribir a la tienda
              </Button>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

function Catalogo({ productos }: { productos: ProductoCatalogo[] }) {
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todas');
  const categorias = useMemo(() => ['Todas', ...Array.from(new Set(productos.map(p => p.category).filter(Boolean) as string[])).sort()], [productos]);
  const q = busqueda.toLowerCase();
  const lista = productos
    .filter(p => (categoria === 'Todas' || p.category === categoria) && p.name.toLowerCase().includes(q))
    .sort((a, b) => Number(a.disponibilidad === 'agotado') - Number(b.disponibilidad === 'agotado'));

  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-heading text-xl font-black tracking-tight">¿Qué hay hoy?</h2>
        <p className="text-sm text-muted-foreground">Mira si está lo que buscas antes de ir a la tienda.</p>
      </div>
      <SearchInput placeholder="Buscar producto, ej. arroz, leche…" value={busqueda} onChange={e => setBusqueda(e.target.value)} />
      {categorias.length > 2 && (
        <div className="hide-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {categorias.map(c => (
            <button key={c} type="button" onClick={() => setCategoria(c)}
              className={cn('h-9 shrink-0 rounded-full px-4 text-[13px] font-bold transition-all',
                categoria === c ? 'bg-primary text-white shadow-md shadow-primary/25' : 'bg-card text-muted-foreground ring-1 ring-border hover:text-foreground')}>
              {c}
            </button>
          ))}
        </div>
      )}

      {lista.length === 0 ? (
        <EmptyState icon={<PackageSearch />} title="No lo encontramos">Prueba con otro nombre o pregunta en la tienda.</EmptyState>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {lista.map(p => (
            <article key={p.id} className={cn('flex flex-col overflow-hidden rounded-[22px] border border-border bg-card transition-all hover:-translate-y-0.5 hover:shadow-md', p.disponibilidad === 'agotado' && 'opacity-60')}>
              <div className="relative aspect-square bg-gradient-to-br from-primary/10 to-primary/[0.02]">
                {p.imagen
                  ? <img src={p.imagen} alt={p.name} className="size-full object-cover" />
                  : <div className="flex size-full items-center justify-center text-primary/40"><Package className="size-12" strokeWidth={1.5} /></div>}
                <div className="absolute top-2.5 left-2.5">
                  {p.disponibilidad === 'disponible' && <Pill tone="success" dot className="bg-card/90 backdrop-blur">Disponible</Pill>}
                  {p.disponibilidad === 'pocas' && <Pill tone="warning" dot className="bg-card/90 backdrop-blur">Quedan pocas</Pill>}
                  {p.disponibilidad === 'agotado' && <Pill tone="danger" className="bg-card/90 backdrop-blur">Agotado</Pill>}
                </div>
              </div>
              <div className="flex flex-1 flex-col p-3.5">
                <p className="line-clamp-2 text-sm leading-snug font-bold">{p.name}</p>
                {p.category && <p className="mt-0.5 text-xs text-muted-foreground">{p.category}</p>}
                <p className="mt-auto pt-2 font-heading text-lg font-black text-primary tabular-nums">{dinero(p.price)}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function MiCuaderno({ cuenta }: { cuenta: CustomerDebt }) {
  const historial = cuenta.history ?? [];
  const fiado = historial.filter(h => h.type === 'fiado').reduce((s, h) => s + h.amount, 0);
  const abonado = historial.filter(h => h.type === 'abono').reduce((s, h) => s + h.amount, 0);
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[22px] border border-border bg-card p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground"><BookOpen className="size-3.5" /> Total fiado</p>
          <p className="mt-1 font-heading text-xl font-black tabular-nums">{dinero(fiado)}</p>
        </div>
        <div className="rounded-[22px] border border-border bg-card p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground"><Wallet className="size-3.5" /> Total abonado</p>
          <p className="mt-1 font-heading text-xl font-black text-success tabular-nums">{dinero(abonado)}</p>
        </div>
      </div>
      <div>
        <h2 className="font-heading text-xl font-black tracking-tight">Mi cuaderno</h2>
        <p className="text-sm text-muted-foreground">Toca un fiado para ver qué llevaste y cuánto valió cada cosa.</p>
      </div>
      {historial.length === 0
        ? <EmptyState icon={<BookOpen />}>Aún no tienes anotaciones.</EmptyState>
        : <div className="space-y-2">{historial.map(h => <Anotacion key={h.id} h={h} />)}</div>}
    </section>
  );
}
