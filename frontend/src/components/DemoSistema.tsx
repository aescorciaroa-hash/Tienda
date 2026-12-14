// Demostración sin guardar cambios
/**
 * Demostración interactiva de TODO el sistema para la página de inicio.
 * Funciona de verdad pero sin servidor: todos los módulos comparten el mismo estado.
 *  - Una venta en Caja baja el stock (Inventario) y suma en Tablero, Finanzas y Reportes.
 *  - Un abono de un cliente (Fiados) o un pago a un proveedor aparece en Finanzas.
 * Nada se guarda: al recargar la página o con "Reiniciar demo" todo vuelve a empezar.
 */
import { useMemo, useState } from 'react';
import {
  Store, ShoppingCart, Package, BarChart3, Search, Plus, Minus, Trash2, ArrowRight, CheckCircle2,
  RotateCcw, AlertTriangle, Receipt, TrendingUp, TrendingDown, MousePointerClick, Wallet, Boxes,
  LayoutGrid, HandCoins, Truck, Users, ShieldCheck, MessageCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

/* ============================ Datos de ejemplo ============================ */

type Categoria = 'Bebidas' | 'Lácteos' | 'Snacks' | 'Panadería' | 'Despensa';
type Producto = { id: string; name: string; cat: Categoria; price: number; cost: number; stock: number; img: string };
type Venta = { id: number; hora: number; items: { id: string; qty: number }[]; total: number };
type Movimiento = { id: number; tipo: 'ingreso' | 'gasto'; desc: string; cat: string; monto: number; hora: number };
type Cliente = { id: string; name: string; deuda: number };
type Proveedor = { id: string; name: string; saldo: number; vence: string };
type Empleado = { id: string; name: string; usuario: string; rol: 'Administrador' | 'Cajero'; activo: boolean };
type Modulo = 'home' | 'pos' | 'inventory' | 'finances' | 'customers' | 'suppliers' | 'analytics' | 'users';

const foto = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=400&h=300&q=70`;

const PRODUCTOS: Producto[] = [
  { id: 'gaseosa', name: 'Gaseosa cola 400 ml', cat: 'Bebidas', price: 3500, cost: 2300, stock: 24, img: foto('1554866585-cd94860890b7') },
  { id: 'jugo', name: 'Jugo de naranja 300 ml', cat: 'Bebidas', price: 4000, cost: 2500, stock: 12, img: foto('1600271886742-f049cd451bba') },
  { id: 'leche', name: 'Leche entera 1 L', cat: 'Lácteos', price: 4200, cost: 3300, stock: 18, img: foto('1563636619-e9143da7973b') },
  { id: 'papas', name: 'Papas fritas 105 g', cat: 'Snacks', price: 3800, cost: 2600, stock: 4, img: foto('1566478989037-eec170784d0b') },
  { id: 'galletas', name: 'Galletas con chips', cat: 'Snacks', price: 3200, cost: 2100, stock: 15, img: foto('1558961363-fa8fdf82db35') },
  { id: 'chocolatinas', name: 'Chocolatinas surtidas', cat: 'Snacks', price: 2500, cost: 1600, stock: 30, img: foto('1621939514649-280e2ee25f60') },
  { id: 'pan', name: 'Pan artesanal', cat: 'Panadería', price: 6800, cost: 4200, stock: 8, img: foto('1509440159596-0249088772ff') },
  { id: 'huevos', name: 'Huevos AA x12', cat: 'Despensa', price: 9900, cost: 7800, stock: 10, img: foto('1582722872445-44dc5f7e3c8f') },
  { id: 'arroz', name: 'Arroz blanco 500 g', cat: 'Despensa', price: 2900, cost: 2100, stock: 3, img: foto('1586201375761-83865001e31c') },
  { id: 'cafe', name: 'Café molido 250 g', cat: 'Despensa', price: 8500, cost: 6000, stock: 9, img: foto('1559056199-641a0ac8b55e') },
  { id: 'fideos', name: 'Fideos instantáneos', cat: 'Despensa', price: 2200, cost: 1400, stock: 0, img: foto('1612929633738-8fe44f7ec841') },
];
const precioDe = (id: string) => PRODUCTOS.find(p => p.id === id)?.price ?? 0;

// Ventas que ya "ocurrieron" hoy, para que nada empiece vacío
const VENTAS_DEL_DIA: Venta[] = [
  { id: 1, hora: 8, items: [{ id: 'leche', qty: 2 }, { id: 'pan', qty: 1 }] },
  { id: 2, hora: 9, items: [{ id: 'cafe', qty: 1 }, { id: 'huevos', qty: 1 }] },
  { id: 3, hora: 10, items: [{ id: 'gaseosa', qty: 3 }, { id: 'papas', qty: 2 }] },
  { id: 4, hora: 12, items: [{ id: 'arroz', qty: 4 }, { id: 'huevos', qty: 1 }, { id: 'leche', qty: 1 }] },
  { id: 5, hora: 13, items: [{ id: 'jugo', qty: 2 }, { id: 'galletas', qty: 2 }] },
  { id: 6, hora: 15, items: [{ id: 'chocolatinas', qty: 5 }, { id: 'gaseosa', qty: 2 }] },
  { id: 7, hora: 17, items: [{ id: 'pan', qty: 2 }, { id: 'leche', qty: 2 }, { id: 'cafe', qty: 1 }] },
].map(v => ({ ...v, total: v.items.reduce((s, i) => s + precioDe(i.id) * i.qty, 0) }));

const MOVIMIENTOS_INICIALES: Movimiento[] = [
  { id: 1, tipo: 'gasto', desc: 'Compra de pan a la panadería', cat: 'Compra inventario', monto: 48000, hora: 7 },
  { id: 2, tipo: 'gasto', desc: 'Pago recibo de luz', cat: 'Servicios', monto: 85000, hora: 9 },
  { id: 3, tipo: 'ingreso', desc: 'Abono de Carlos Pérez', cat: 'Abono fiado', monto: 10000, hora: 11 },
];
const CLIENTES: Cliente[] = [
  { id: 'marta', name: 'Doña Marta Gómez', deuda: 28500 },
  { id: 'carlos', name: 'Carlos Pérez', deuda: 12000 },
  { id: 'luisa', name: 'Luisa Fernanda', deuda: 0 },
];
const PROVEEDORES: Proveedor[] = [
  { id: 'andina', name: 'Distribuidora Andina', saldo: 340000, vence: '5 dic' },
  { id: 'valle', name: 'Lácteos del Valle', saldo: 125000, vence: '12 dic' },
  { id: 'espiga', name: 'Panadería La Espiga', saldo: 0, vence: '—' },
];
const EMPLEADOS: Empleado[] = [
  { id: 'admin', name: 'Administrador', usuario: 'admin', rol: 'Administrador', activo: true },
  { id: 'ana', name: 'Ana Silva', usuario: 'ana.silva', rol: 'Cajero', activo: true },
  { id: 'jorge', name: 'Jorge Ruiz', usuario: 'jorge.ruiz', rol: 'Cajero', activo: false },
];

const BASE_CAJA = 100000;
const CATEGORIAS: ('Todos' | Categoria)[] = ['Todos', 'Bebidas', 'Lácteos', 'Snacks', 'Panadería', 'Despensa'];
const CARRITO_INICIAL: Record<string, number> = { gaseosa: 1, pan: 1 };
const HORAS = Array.from({ length: 11 }, (_, i) => i + 8); // 8:00 a 18:00

const cop = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('es-CO')}`;
// La demo transcurre a las 5 p. m.: así lo que hagas siempre queda después de las ventas de ejemplo
const horaActual = () => 17;

function estadoStock(stock: number) {
  if (stock <= 0) return { texto: 'Agotado', clase: 'bg-destructive/10 text-destructive' };
  if (stock <= 5) return { texto: `Quedan ${stock}`, clase: 'bg-warning/10 text-warning' };
  return { texto: `Stock ${stock}`, clase: 'bg-success/10 text-success' };
}

const MODULOS: { id: Modulo; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Tablero', icon: <LayoutGrid /> },
  { id: 'pos', label: 'Caja', icon: <ShoppingCart /> },
  { id: 'inventory', label: 'Inventario', icon: <Package /> },
  { id: 'finances', label: 'Finanzas', icon: <Wallet /> },
  { id: 'customers', label: 'Fiados', icon: <HandCoins /> },
  { id: 'suppliers', label: 'Proveedores', icon: <Truck /> },
  { id: 'analytics', label: 'Reportes', icon: <BarChart3 /> },
  { id: 'users', label: 'Empleados', icon: <Users /> },
];

/* ============================ Piezas pequeñas ============================ */

function Kpi({ label, value, icon, tone }: { label: string; value: string; icon: React.ReactNode; tone: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className={cn('mb-2 flex size-8 items-center justify-center rounded-lg bg-muted [&_svg]:size-4', tone)}>{icon}</div>
      <p className="text-xs font-bold text-muted-foreground">{label}</p>
      <p className="font-heading text-lg font-black tabular-nums sm:text-xl">{value}</p>
    </div>
  );
}

function Encabezado({ titulo, texto, children }: { titulo: string; texto: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h3 className="font-heading text-lg font-black sm:text-xl">{titulo}</h3>
        <p className="text-sm text-muted-foreground">{texto}</p>
      </div>
      {children}
    </div>
  );
}

function Buscador({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <input value={value} onChange={e => onChange(e.target.value)} type="text" placeholder={placeholder}
        className="h-10 w-full rounded-xl border border-input bg-card pr-4 pl-10 text-sm outline-none transition-shadow focus:border-primary focus:ring-4 focus:ring-primary/15 sm:w-60" />
    </div>
  );
}

const btnPrimario = 'inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-primary/25 transition-all hover:bg-blue-700 active:scale-[0.97] disabled:opacity-45';
const btnSuave = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-input bg-card px-3 py-2 text-xs font-bold transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-45';

/* ============================ Componente ============================ */

export default function DemoSistema() {
  const [modulo, setModulo] = useState<Modulo>('home');
  const [productos, setProductos] = useState<Producto[]>(PRODUCTOS);
  const [ventas, setVentas] = useState<Venta[]>(VENTAS_DEL_DIA);
  const [movs, setMovs] = useState<Movimiento[]>(MOVIMIENTOS_INICIALES);
  const [clientes, setClientes] = useState<Cliente[]>(CLIENTES);
  const [proveedores, setProveedores] = useState<Proveedor[]>(PROVEEDORES);
  const [empleados, setEmpleados] = useState<Empleado[]>(EMPLEADOS);
  const [carrito, setCarrito] = useState<Record<string, number>>(CARRITO_INICIAL);
  const [categoria, setCategoria] = useState<'Todos' | Categoria>('Todos');
  const [busqueda, setBusqueda] = useState('');
  const [busquedaInv, setBusquedaInv] = useState('');
  const [cobrando, setCobrando] = useState(false);
  const [recibido, setRecibido] = useState('');
  const [ultimaVenta, setUltimaVenta] = useState<{ numero: number; total: number; recibido: number; unidades: number } | null>(null);
  const [gasto, setGasto] = useState({ desc: '', monto: '' });
  const [gastoOpen, setGastoOpen] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; ok: boolean } | null>(null);

  const porId = useMemo(() => Object.fromEntries(productos.map(p => [p.id, p])), [productos]);
  const lineas = Object.entries(carrito).filter(([, q]) => q > 0).map(([id, qty]) => ({ p: porId[id], qty }));
  const total = lineas.reduce((s, l) => s + l.p.price * l.qty, 0);
  const subtotal = Math.round(total / 1.19);
  const numeroTicket = 1000 + ventas.length + 1;
  const recibidoNum = Number(recibido) || 0;
  const cambio = recibidoNum - total;

  const avisar = (texto: string, ok = false) => {
    setAviso({ texto, ok });
    window.setTimeout(() => setAviso(a => (a?.texto === texto ? null : a)), 2400);
  };
  const nuevoMov = (m: Omit<Movimiento, 'id' | 'hora'>) =>
    setMovs(ms => [...ms, { ...m, id: Date.now(), hora: horaActual() }]);

  /* ---------- Caja ---------- */
  const agregar = (p: Producto) => {
    if (ultimaVenta) setUltimaVenta(null);
    const enCarrito = carrito[p.id] ?? 0;
    if (enCarrito >= p.stock) { avisar(p.stock === 0 ? `${p.name} está agotado` : `Solo hay ${p.stock} de ${p.name}`); return; }
    setCarrito(c => ({ ...c, [p.id]: enCarrito + 1 }));
  };
  const cambiarCantidad = (id: string, delta: number) => {
    const p = porId[id];
    const nueva = (carrito[id] ?? 0) + delta;
    if (nueva > p.stock) { avisar(`Solo hay ${p.stock} de ${p.name}`); return; }
    setCarrito(c => { const copia = { ...c }; if (nueva <= 0) delete copia[id]; else copia[id] = nueva; return copia; });
  };
  const abrirCobro = () => { if (!lineas.length) return; setRecibido(String(total)); setCobrando(true); };
  const confirmarCobro = () => {
    if (recibidoNum < total || !lineas.length) return;
    const items = lineas.map(l => ({ id: l.p.id, qty: l.qty }));
    setProductos(ps => ps.map(p => ({ ...p, stock: p.stock - (carrito[p.id] ?? 0) })));
    setVentas(vs => [...vs, { id: vs.length + 1, hora: horaActual(), items, total }]);
    setUltimaVenta({ numero: numeroTicket, total, recibido: recibidoNum, unidades: items.reduce((s, i) => s + i.qty, 0) });
    setCarrito({});
    setCobrando(false);
  };

  /* ---------- Inventario ---------- */
  const cambiarStock = (id: string, delta: number) =>
    setProductos(ps => ps.map(p => (p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p)));

  /* ---------- Fiados y proveedores ---------- */
  const abonar = (c: Cliente, monto: number) => {
    const valor = Math.min(monto, c.deuda);
    if (valor <= 0) return;
    setClientes(cs => cs.map(x => (x.id === c.id ? { ...x, deuda: x.deuda - valor } : x)));
    nuevoMov({ tipo: 'ingreso', desc: `Abono de ${c.name}`, cat: 'Abono fiado', monto: valor });
    avisar(`Abono de ${cop(valor)} registrado`, true);
  };
  const fiar = (c: Cliente, monto: number) => {
    setClientes(cs => cs.map(x => (x.id === c.id ? { ...x, deuda: x.deuda + monto } : x)));
    avisar(`Se cargaron ${cop(monto)} a ${c.name}`, true);
  };
  const pagarProveedor = (p: Proveedor, monto: number) => {
    const valor = Math.min(monto, p.saldo);
    if (valor <= 0) return;
    setProveedores(ps => ps.map(x => (x.id === p.id ? { ...x, saldo: x.saldo - valor } : x)));
    nuevoMov({ tipo: 'gasto', desc: `Pago a ${p.name}`, cat: 'Pago proveedor', monto: valor });
    avisar(`Pago de ${cop(valor)} registrado en Finanzas`, true);
  };

  /* ---------- Finanzas ---------- */
  const registrarGasto = (e: React.FormEvent) => {
    e.preventDefault();
    const monto = Number(gasto.monto);
    if (!gasto.desc.trim() || !(monto > 0)) return;
    nuevoMov({ tipo: 'gasto', desc: gasto.desc.trim(), cat: 'Otro gasto', monto });
    setGasto({ desc: '', monto: '' });
    setGastoOpen(false);
    avisar('Gasto registrado', true);
  };

  const reiniciar = () => {
    setProductos(PRODUCTOS); setVentas(VENTAS_DEL_DIA); setMovs(MOVIMIENTOS_INICIALES); setClientes(CLIENTES);
    setProveedores(PROVEEDORES); setEmpleados(EMPLEADOS); setCarrito(CARRITO_INICIAL); setCategoria('Todos');
    setBusqueda(''); setBusquedaInv(''); setCobrando(false); setUltimaVenta(null); setGasto({ desc: '', monto: '' }); setGastoOpen(false); setModulo('home');
  };

  /* ---------- Cálculos compartidos ---------- */
  const todosMovs: Movimiento[] = [
    ...ventas.map(v => ({ id: 10000 + v.id, tipo: 'ingreso' as const, desc: `Venta #${1000 + v.id}`, cat: 'Venta', monto: v.total, hora: v.hora })),
    ...movs,
  ].sort((a, b) => b.hora - a.hora || b.id - a.id);
  const ingresos = todosMovs.filter(m => m.tipo === 'ingreso').reduce((s, m) => s + m.monto, 0);
  const gastos = todosMovs.filter(m => m.tipo === 'gasto').reduce((s, m) => s + m.monto, 0);
  const efectivo = BASE_CAJA + ingresos - gastos;
  const ventasHoy = ventas.reduce((s, v) => s + v.total, 0);
  const unidades = ventas.reduce((s, v) => s + v.items.reduce((a, i) => a + i.qty, 0), 0);
  const porHora = HORAS.map(h => ventas.filter(v => v.hora === h).reduce((s, v) => s + v.total, 0));
  const maxHora = Math.max(...porHora, 1);
  const vendidos = Object.entries(
    ventas.flatMap(v => v.items).reduce((acc, i) => ({ ...acc, [i.id]: (acc[i.id] ?? 0) + i.qty }), {} as Record<string, number>)
  ).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxVendido = Math.max(...vendidos.map(([, q]) => q), 1);
  const porCobrar = clientes.reduce((s, c) => s + c.deuda, 0);
  const porPagar = proveedores.reduce((s, p) => s + p.saldo, 0);
  const valorInventario = productos.reduce((s, p) => s + p.cost * p.stock, 0);
  const stockBajo = productos.filter(p => p.stock <= 5);
  const inventarioVisible = productos.filter(p => p.name.toLowerCase().includes(busquedaInv.trim().toLowerCase()));
  const visibles = productos.filter(p =>
    (categoria === 'Todos' || p.cat === categoria) && p.name.toLowerCase().includes(busqueda.trim().toLowerCase())
  );

  const graficaPorHora = (alto: string) => (
    <>
      <div className={cn('flex items-end gap-1.5 border-b border-border sm:gap-2.5', alto)}>
        {porHora.map((v, i) => (
          <div key={HORAS[i]} className="group relative flex h-full flex-1 items-end">
            <div title={`${HORAS[i]}:00 · ${cop(v)}`}
              className={cn('w-full rounded-t-lg transition-all duration-500', HORAS[i] === horaActual() ? 'bg-primary' : 'bg-primary/35 group-hover:bg-primary/60')}
              style={{ height: v ? `${Math.max(6, (v / maxHora) * 100)}%` : '3px' }} />
            {v > 0 && (
              <span className="pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded-md bg-foreground px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-background opacity-0 transition-opacity group-hover:opacity-100">{cop(v)}</span>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] font-medium text-muted-foreground"><span>8:00</span><span>11:00</span><span>14:00</span><span>18:00</span></div>
    </>
  );

  return (
    <div>
      {/* Módulos + ayuda */}
      <div className="mb-6 flex flex-col items-center gap-4">
        <div className="hide-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full border border-ink-foreground/10 bg-ink-foreground/5 p-1">
          {MODULOS.map(t => (
            <button key={t.id} type="button" onClick={() => setModulo(t.id)}
              className={cn('flex h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap transition-all [&_svg]:size-4',
                modulo === t.id ? 'bg-lime text-lime-foreground shadow-md shadow-primary/25' : 'text-ink-foreground/70 hover:text-ink-foreground')}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-ink-foreground/10 bg-ink-foreground/5 px-3 py-1.5 text-ink-foreground/75">
            <MousePointerClick className="size-3.5 text-lime" /> Demo interactiva: vende, abona, paga y mira cómo se actualiza todo el sistema
          </span>
          <button type="button" onClick={reiniciar} className="inline-flex items-center gap-1.5 rounded-full border border-ink-foreground/10 bg-ink-foreground/5 px-3 py-1.5 text-ink-foreground/75 transition-colors hover:text-ink-foreground">
            <RotateCcw className="size-3.5" /> Reiniciar demo
          </button>
        </div>
      </div>

      {/* Marco de la app */}
      <div className="rounded-[36px] border border-ink-foreground/10 bg-ink-foreground/5 p-2 shadow-[0_40px_120px_-40px_rgba(37,99,235,0.35)] sm:p-3">
        <div className="relative flex min-h-[660px] overflow-hidden rounded-[28px] bg-background text-foreground">
          {/* Barra lateral de la app */}
          <div className="flex w-14 shrink-0 flex-col items-center gap-2 border-r border-border bg-card py-5 sm:w-20">
            <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary text-white shadow-lg shadow-primary/25"><Store className="size-5" /></div>
            {MODULOS.map(t => (
              <button key={t.id} type="button" onClick={() => setModulo(t.id)} title={t.label}
                className={cn('flex size-10 items-center justify-center rounded-xl transition-colors [&_svg]:size-5',
                  modulo === t.id ? 'bg-primary text-white shadow-md shadow-primary/20' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                {t.icon}
              </button>
            ))}
          </div>

          {/* Aviso flotante */}
          {aviso && (
            <div className={cn('absolute top-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold whitespace-nowrap shadow-lift animate-in fade-in slide-in-from-top-2',
              aviso.ok ? 'border-success/20 text-success' : 'border-warning/20 text-warning')}>
              {aviso.ok ? <CheckCircle2 className="size-4" /> : <AlertTriangle className="size-4" />} {aviso.texto}
            </div>
          )}

          {/* ================= TABLERO ================= */}
          {modulo === 'home' && (
            <div className="min-w-0 flex-1 p-4 sm:p-6">
              <div className="mb-5 flex flex-col justify-between gap-4 rounded-2xl border border-border bg-gradient-to-br from-card via-accent/60 to-accent p-5 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-heading text-xl font-black sm:text-2xl">¡Hola, Administrador! 👋</h3>
                  <p className="text-sm text-muted-foreground">Así va tu tienda hoy. Todo se actualiza con cada venta.</p>
                </div>
                <button type="button" onClick={() => setModulo('pos')} className={cn(btnPrimario, 'px-4 py-2.5 text-sm')}><Plus className="size-4" /> Nueva venta</button>
              </div>
              <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Kpi label="Ventas de hoy" value={cop(ventasHoy)} icon={<TrendingUp />} tone="text-success" />
                <Kpi label="Transacciones" value={String(ventas.length)} icon={<Receipt />} tone="text-primary" />
                <Kpi label="Efectivo en caja" value={cop(efectivo)} icon={<Wallet />} tone="text-info" />
                <Kpi label="Cuentas por cobrar" value={cop(porCobrar)} icon={<HandCoins />} tone="text-destructive" />
              </div>
              <div className="grid gap-3 xl:grid-cols-[1.4fr_1fr]">
                <div className="flex flex-col rounded-2xl border border-border bg-card p-4 sm:p-5">
                  <p className="mb-4 text-sm font-bold">Flujo de ventas de hoy</p>
                  <div className="flex flex-1 flex-col justify-end">{graficaPorHora('h-48 xl:h-64')}</div>
                </div>
                <div className="space-y-3">
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-bold">Stock bajo</p>
                      <button type="button" onClick={() => setModulo('inventory')} className="text-xs font-bold text-primary hover:underline">Ver inventario</button>
                    </div>
                    <div className="space-y-2">
                      {stockBajo.map(p => {
                        const est = estadoStock(p.stock);
                        return (
                          <div key={p.id} className="flex items-center gap-2.5">
                            <img src={p.img} alt="" referrerPolicy="no-referrer" className="size-8 rounded-lg object-cover" />
                            <span className="flex-1 truncate text-sm font-semibold">{p.name}</span>
                            <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', est.clase)}>{est.texto}</span>
                          </div>
                        );
                      })}
                      {stockBajo.length === 0 && <p className="text-sm text-muted-foreground">Todo el inventario está bien surtido.</p>}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="mb-3 text-sm font-bold">Últimos movimientos</p>
                    <div className="space-y-2">
                      {todosMovs.slice(0, 4).map(m => (
                        <div key={m.id} className="flex items-center gap-2.5 text-sm">
                          <span className={cn('flex size-7 items-center justify-center rounded-lg', m.tipo === 'ingreso' ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive')}>
                            {m.tipo === 'ingreso' ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                          </span>
                          <span className="flex-1 truncate">{m.desc}</span>
                          <span className={cn('font-bold tabular-nums', m.tipo === 'ingreso' ? 'text-success' : 'text-destructive')}>{m.tipo === 'ingreso' ? '+' : '-'}{cop(m.monto)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= CAJA ================= */}
          {modulo === 'pos' && (
            <div className="flex min-w-0 flex-1 flex-col lg:flex-row">
              <div className="min-w-0 flex-1 p-4 sm:p-6">
                <Encabezado titulo="Caja Registradora" texto="Toca un producto para agregarlo al ticket">
                  <Buscador value={busqueda} onChange={setBusqueda} placeholder="Buscar producto..." />
                </Encabezado>
                <div className="hide-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
                  {CATEGORIAS.map(c => (
                    <button key={c} type="button" onClick={() => setCategoria(c)}
                      className={cn('rounded-full px-4 py-2 text-xs font-bold whitespace-nowrap transition-colors',
                        categoria === c ? 'bg-primary text-white shadow-md shadow-primary/20' : 'border border-border bg-card text-muted-foreground hover:text-foreground')}>
                      {c}
                    </button>
                  ))}
                </div>
                {visibles.length === 0 ? (
                  <p className="py-16 text-center text-sm text-muted-foreground">No hay productos que coincidan con “{busqueda}”.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                    {visibles.map(p => {
                      const enCarrito = carrito[p.id] ?? 0;
                      const est = estadoStock(p.stock - enCarrito);
                      const agotado = p.stock <= 0;
                      return (
                        <button key={p.id} type="button" onClick={() => agregar(p)}
                          className={cn('group relative flex flex-col overflow-hidden rounded-2xl border bg-card p-2 text-left transition-all',
                            enCarrito > 0 ? 'border-primary ring-4 ring-primary/10' : 'border-border hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md',
                            agotado && 'opacity-60')}>
                          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-muted">
                            <img src={p.img} alt={p.name} loading="lazy" referrerPolicy="no-referrer" className={cn('h-full w-full object-cover transition-transform duration-500 group-hover:scale-105', agotado && 'grayscale')} />
                            <span className={cn('absolute top-2 left-2 rounded-full bg-card/95 px-2 py-0.5 text-[10px] font-bold backdrop-blur', est.clase.split(' ').filter(x => x.startsWith('text-')))}>{est.texto}</span>
                            {enCarrito > 0 && <span className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-primary text-xs font-black text-white shadow-md">{enCarrito}</span>}
                          </div>
                          <div className="px-1 pt-2 pb-1">
                            <p className="line-clamp-1 text-[13px] font-semibold">{p.name}</p>
                            <div className="mt-1 flex items-center justify-between">
                              <span className="font-heading text-sm font-black text-primary">{cop(p.price)}</span>
                              {!agotado && <span className="flex size-6 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white"><Plus className="size-3.5" /></span>}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Ticket */}
              <aside className="flex w-full shrink-0 flex-col border-t border-border bg-card lg:w-[320px] lg:border-t-0 lg:border-l">
                {ultimaVenta ? (
                  <div className="flex flex-1 flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in-95">
                    <div className="flex size-16 items-center justify-center rounded-full bg-success/10 text-success"><CheckCircle2 className="size-9" /></div>
                    <h4 className="mt-4 font-heading text-xl font-black">Venta registrada</h4>
                    <p className="text-sm text-muted-foreground">Ticket #{ultimaVenta.numero} · {ultimaVenta.unidades} unidades</p>
                    <div className="mt-5 w-full space-y-2 rounded-2xl bg-muted/60 p-4 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">Total</span><span className="font-bold">{cop(ultimaVenta.total)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Recibido</span><span className="font-bold">{cop(ultimaVenta.recibido)}</span></div>
                      <div className="flex justify-between border-t border-border pt-2"><span className="font-bold">Cambio</span><span className="font-heading text-lg font-black text-success">{cop(ultimaVenta.recibido - ultimaVenta.total)}</span></div>
                    </div>
                    <p className="mt-4 text-xs text-muted-foreground">El stock ya bajó y la venta aparece en Tablero, Finanzas y Reportes.</p>
                    <div className="mt-4 flex w-full gap-2">
                      <button type="button" onClick={() => setModulo('home')} className={cn(btnSuave, 'flex-1 py-2.5 text-sm')}>Ver tablero</button>
                      <button type="button" onClick={() => setUltimaVenta(null)} className={cn(btnPrimario, 'flex-1 py-2.5 text-sm')}>Nueva venta</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between border-b border-border p-5">
                      <h4 className="font-heading font-black">Ticket #{numeroTicket}</h4>
                      <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-bold text-success">En curso</span>
                    </div>
                    <div className="max-h-[320px] flex-1 space-y-3 overflow-y-auto p-5 lg:max-h-none">
                      {lineas.length === 0 ? (
                        <div className="flex h-full min-h-[120px] flex-col items-center justify-center text-center text-sm text-muted-foreground">
                          <ShoppingCart className="mb-2 size-8 opacity-40" /> El ticket está vacío. Toca un producto para agregarlo.
                        </div>
                      ) : lineas.map(({ p, qty }) => (
                        <div key={p.id} className="flex items-center gap-3">
                          <img src={p.img} alt="" referrerPolicy="no-referrer" className="size-10 shrink-0 rounded-lg object-cover" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{p.name}</p>
                            <div className="mt-1 flex items-center gap-1.5">
                              <button type="button" onClick={() => cambiarCantidad(p.id, -1)} className="flex size-6 items-center justify-center rounded-md bg-muted hover:bg-destructive/10 hover:text-destructive"><Minus className="size-3" /></button>
                              <span className="w-5 text-center text-xs font-black tabular-nums">{qty}</span>
                              <button type="button" onClick={() => cambiarCantidad(p.id, 1)} className="flex size-6 items-center justify-center rounded-md bg-muted hover:bg-primary/10 hover:text-primary"><Plus className="size-3" /></button>
                              <span className="ml-1 text-[11px] text-muted-foreground">× {cop(p.price)}</span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span className="text-sm font-bold tabular-nums">{cop(p.price * qty)}</span>
                            <button type="button" onClick={() => cambiarCantidad(p.id, -qty)} title="Quitar" className="text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="border-t border-border bg-muted/40 p-5">
                          <div className="mb-1.5 flex justify-between text-sm text-muted-foreground"><span>Subtotal</span><span className="tabular-nums">{cop(subtotal)}</span></div>
                          <div className="mb-3 flex justify-between text-sm text-muted-foreground"><span>IVA (19%) incluido</span><span className="tabular-nums">{cop(total - subtotal)}</span></div>
                          <div className="mb-4 flex items-end justify-between">
                            <span className="font-heading text-lg font-black">Total</span>
                            <span className="font-heading text-2xl font-black text-primary tabular-nums">{cop(total)}</span>
                          </div>
                          <button type="button" onClick={abrirCobro} disabled={!lineas.length} className={cn(btnPrimario, 'w-full py-3 text-sm')}>Cobrar <ArrowRight className="size-4" /></button>
                      <Dialog open={cobrando} onOpenChange={setCobrando}>
                        <DialogContent className="sm:max-w-[400px]">
                          <DialogHeader>
                            <DialogTitle>Cobrar {cop(total)}</DialogTitle>
                            <DialogDescription>Ingresa el efectivo que entrega el cliente.</DialogDescription>
                          </DialogHeader>
                          <div className="space-y-3">
                          <div className="relative">
                            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-muted-foreground">$</span>
                            <input type="number" min={0} value={recibido} onChange={e => setRecibido(e.target.value)}
                              className="h-11 w-full rounded-xl border border-input bg-card pr-3 pl-7 text-base font-bold tabular-nums outline-none focus:border-primary focus:ring-4 focus:ring-primary/15" />
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {[total, 20000, 50000, 100000].map((v, i) => (
                              <button key={i} type="button" onClick={() => setRecibido(String(v))} className="rounded-lg border border-input bg-card py-1.5 text-[11px] font-bold hover:border-primary/40 hover:text-primary">
                                {i === 0 ? 'Exacto' : `${v / 1000}k`}
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center justify-between rounded-xl bg-card px-3 py-2.5">
                            <span className="text-sm text-muted-foreground">Cambio</span>
                            <span className={cn('font-heading text-lg font-black tabular-nums', cambio < 0 ? 'text-destructive' : 'text-success')}>{cambio < 0 ? `Faltan ${cop(-cambio)}` : cop(cambio)}</span>
                          </div>
                          <button type="button" onClick={confirmarCobro} disabled={cambio < 0} className={cn(btnPrimario, 'w-full py-3 text-sm')}>Confirmar pago {cop(total)}</button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </>
                )}
              </aside>
            </div>
          )}

          {/* ================= INVENTARIO ================= */}
          {modulo === 'inventory' && (
            <div className="min-w-0 flex-1 p-4 sm:p-6">
              <Encabezado titulo="Inventario de Tienda" texto="Ajusta el stock con − y +; las ventas lo descuentan solas">
                <Buscador value={busquedaInv} onChange={setBusquedaInv} placeholder="Buscar en inventario..." />
              </Encabezado>
              <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Kpi label="Productos" value={String(productos.length)} icon={<Boxes />} tone="text-primary" />
                <Kpi label="Valor (costo)" value={cop(valorInventario)} icon={<Wallet />} tone="text-success" />
                <Kpi label="Por agotarse" value={String(productos.filter(p => p.stock > 0 && p.stock <= 5).length)} icon={<AlertTriangle />} tone="text-warning" />
                <Kpi label="Agotados" value={String(productos.filter(p => p.stock <= 0).length)} icon={<Package />} tone="text-destructive" />
              </div>
              <div className="overflow-hidden rounded-2xl border border-border bg-card">
                <div className="max-h-[400px] overflow-y-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-10 border-b border-border bg-muted/90 text-[13px] text-foreground/70 backdrop-blur">
                      <tr>
                        <th className="p-3 font-bold sm:pl-4">Producto</th>
                        <th className="hidden p-3 font-bold md:table-cell">Categoría</th>
                        <th className="hidden p-3 font-bold sm:table-cell">Precio</th>
                        <th className="hidden p-3 font-bold lg:table-cell">Margen</th>
                        <th className="p-3 text-center font-bold">Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {inventarioVisible.map(p => {
                        const est = estadoStock(p.stock);
                        const margen = Math.round(((p.price - p.cost) / p.price) * 100);
                        return (
                          <tr key={p.id} className="transition-colors hover:bg-muted/40">
                            <td className="p-3 sm:pl-4">
                              <div className="flex items-center gap-3">
                                <img src={p.img} alt="" referrerPolicy="no-referrer" className="size-10 shrink-0 rounded-lg object-cover" />
                                <div className="min-w-0">
                                  <p className="truncate font-semibold">{p.name}</p>
                                  <span className={cn('mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold', est.clase)}>{est.texto}</span>
                                </div>
                              </div>
                            </td>
                            <td className="hidden p-3 md:table-cell"><span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">{p.cat}</span></td>
                            <td className="hidden p-3 font-heading font-black text-primary sm:table-cell">{cop(p.price)}</td>
                            <td className="hidden p-3 lg:table-cell">
                              <span className={cn('rounded-full px-2.5 py-1 text-xs font-bold', margen >= 30 ? 'bg-success/10 text-success' : margen >= 15 ? 'bg-warning/10 text-warning' : 'bg-destructive/10 text-destructive')}>{margen}%</span>
                            </td>
                            <td className="p-3">
                              <div className="mx-auto flex w-fit items-center gap-1 rounded-full bg-muted/70 p-1">
                                <button type="button" onClick={() => cambiarStock(p.id, -1)} className="flex size-7 items-center justify-center rounded-full bg-card hover:text-destructive"><Minus className="size-3" /></button>
                                <span className={cn('w-8 text-center font-heading font-black tabular-nums', p.stock <= 0 ? 'text-destructive' : p.stock <= 5 ? 'text-warning' : '')}>{p.stock}</span>
                                <button type="button" onClick={() => cambiarStock(p.id, 1)} className="flex size-7 items-center justify-center rounded-full bg-primary text-white hover:bg-blue-700"><Plus className="size-3" /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {inventarioVisible.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">No hay productos con ese nombre.</p>}
                </div>
              </div>
            </div>
          )}

          {/* ================= FINANZAS ================= */}
          {modulo === 'finances' && (
            <div className="min-w-0 flex-1 p-4 sm:p-6">
              <Encabezado titulo="Finanzas" texto="Entradas y salidas de dinero del día, con el efectivo en caja" />
              <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Kpi label="Ingresos" value={cop(ingresos)} icon={<TrendingUp />} tone="text-success" />
                <Kpi label="Gastos" value={cop(gastos)} icon={<TrendingDown />} tone="text-destructive" />
                <Kpi label="Balance" value={cop(ingresos - gastos)} icon={<BarChart3 />} tone="text-primary" />
                <Kpi label="Efectivo en caja" value={cop(efectivo)} icon={<Wallet />} tone="text-info" />
              </div>
              <div className="mb-4 flex justify-end">
                <button type="button" onClick={() => setGastoOpen(true)} className={cn(btnPrimario, 'h-10 px-4 text-sm')}><Plus className="size-4" /> Registrar gasto</button>
              </div>
              <Dialog open={gastoOpen} onOpenChange={setGastoOpen}>
                <DialogContent className="sm:max-w-[420px]">
                  <DialogHeader>
                    <DialogTitle>Registrar gasto</DialogTitle>
                    <DialogDescription>Anota una salida de dinero de la caja.</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={registrarGasto} className="flex flex-col gap-4">
                    <label className="grid gap-2 text-[13px] font-semibold">Descripción
                      <input autoFocus required value={gasto.desc} onChange={e => setGasto(g => ({ ...g, desc: e.target.value }))} placeholder="Ej. Bolsas plásticas"
                        className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15 font-normal" />
                    </label>
                    <label className="grid gap-2 text-[13px] font-semibold">Monto
                      <input required value={gasto.monto} onChange={e => setGasto(g => ({ ...g, monto: e.target.value }))} type="number" min={1} placeholder="0"
                        className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15 font-normal tabular-nums" />
                    </label>
                    <DialogFooter className="mt-2">
                      <button type="button" onClick={() => setGastoOpen(false)} className="rounded-xl border border-input px-4 py-2.5 text-sm font-bold hover:bg-muted">Cancelar</button>
                      <button type="submit" className={cn(btnPrimario, 'px-4 py-2.5 text-sm')}><Plus className="size-4" /> Registrar</button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
              <div className="overflow-hidden rounded-2xl border border-border bg-card">
                <div className="max-h-[330px] divide-y divide-border overflow-y-auto">
                  {todosMovs.map(m => (
                    <div key={m.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                      <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', m.tipo === 'ingreso' ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive')}>
                        {m.tipo === 'ingreso' ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{m.desc}</p>
                        <p className="text-xs text-muted-foreground">{m.hora}:00 · {m.cat}</p>
                      </div>
                      <span className={cn('font-heading font-black tabular-nums', m.tipo === 'ingreso' ? 'text-success' : 'text-destructive')}>{m.tipo === 'ingreso' ? '+' : '-'}{cop(m.monto)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= FIADOS ================= */}
          {modulo === 'customers' && (
            <div className="min-w-0 flex-1 p-4 sm:p-6">
              <Encabezado titulo="Base de Fiados" texto="Lo que te deben tus clientes; cada abono entra a Finanzas" />
              <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
                <Kpi label="Total por cobrar" value={cop(porCobrar)} icon={<HandCoins />} tone="text-destructive" />
                <Kpi label="Clientes" value={String(clientes.length)} icon={<Users />} tone="text-primary" />
                <Kpi label="Con deuda" value={String(clientes.filter(c => c.deuda > 0).length)} icon={<AlertTriangle />} tone="text-warning" />
              </div>
              <div className="space-y-3">
                {clientes.map(c => (
                  <div key={c.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center">
                    <div className="flex flex-1 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-heading font-black text-primary">{c.name[0]}</span>
                      <div className="min-w-0">
                        <p className="truncate font-bold">{c.name}</p>
                        <span className={cn('inline-block rounded-full px-2 py-0.5 text-[10px] font-bold', c.deuda > 0 ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success')}>{c.deuda > 0 ? 'Con deuda' : 'Al día'}</span>
                      </div>
                    </div>
                    <span className="font-heading text-lg font-black tabular-nums sm:w-28 sm:text-right">{cop(c.deuda)}</span>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => fiar(c, 5000)} className={btnSuave}><Plus className="size-3.5" /> Fiar $5.000</button>
                      <button type="button" onClick={() => abonar(c, 5000)} disabled={c.deuda <= 0} className={btnSuave}>Abonar $5.000</button>
                      <button type="button" onClick={() => abonar(c, c.deuda)} disabled={c.deuda <= 0} className={btnPrimario}>Pagó todo</button>
                      <button type="button" disabled={c.deuda <= 0} onClick={() => avisar('En el sistema real se abre WhatsApp con el recordatorio', true)} className={cn(btnSuave, 'text-success')} title="Recordar por WhatsApp"><MessageCircle className="size-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= PROVEEDORES ================= */}
          {modulo === 'suppliers' && (
            <div className="min-w-0 flex-1 p-4 sm:p-6">
              <Encabezado titulo="Proveedores" texto="Facturas a crédito con tus distribuidores; cada pago sale de la caja" />
              <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
                <Kpi label="Total por pagar" value={cop(porPagar)} icon={<Truck />} tone="text-destructive" />
                <Kpi label="Proveedores" value={String(proveedores.length)} icon={<Store />} tone="text-primary" />
                <Kpi label="Facturas pendientes" value={String(proveedores.filter(p => p.saldo > 0).length)} icon={<Receipt />} tone="text-warning" />
              </div>
              <div className="space-y-3">
                {proveedores.map(p => (
                  <div key={p.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center">
                    <div className="flex flex-1 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground"><Truck className="size-5" /></span>
                      <div className="min-w-0">
                        <p className="truncate font-bold">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.saldo > 0 ? `Vence: ${p.vence}` : 'Sin facturas pendientes'}</p>
                      </div>
                    </div>
                    <span className="font-heading text-lg font-black tabular-nums sm:w-32 sm:text-right">{cop(p.saldo)}</span>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => pagarProveedor(p, 50000)} disabled={p.saldo <= 0} className={btnSuave}>Abonar $50.000</button>
                      <button type="button" onClick={() => pagarProveedor(p, p.saldo)} disabled={p.saldo <= 0} className={btnPrimario}>Pagar todo</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= REPORTES ================= */}
          {modulo === 'analytics' && (
            <div className="min-w-0 flex-1 p-4 sm:p-6">
              <Encabezado titulo="Reportes del día" texto="Se calculan con las ventas registradas, incluidas las que hagas en la Caja" />
              <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Kpi label="Ventas de hoy" value={cop(ventasHoy)} icon={<TrendingUp />} tone="text-success" />
                <Kpi label="Transacciones" value={String(ventas.length)} icon={<Receipt />} tone="text-primary" />
                <Kpi label="Ticket promedio" value={cop(ventas.length ? ventasHoy / ventas.length : 0)} icon={<Wallet />} tone="text-info" />
                <Kpi label="Unidades vendidas" value={String(unidades)} icon={<Package />} tone="text-warning" />
              </div>
              <div className="grid gap-3 xl:grid-cols-[1.4fr_1fr]">
                <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                  <p className="mb-4 text-sm font-bold">Ingresos por hora</p>
                  {graficaPorHora('h-44')}
                </div>
                <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                  <p className="mb-4 text-sm font-bold">Productos más vendidos</p>
                  <div className="space-y-3">
                    {vendidos.map(([id, qty], i) => (
                      <div key={id} className="flex items-center gap-3">
                        <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-lg text-xs font-black', i === 0 ? 'bg-primary text-white' : 'bg-muted text-muted-foreground')}>{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex justify-between gap-2 text-xs">
                            <span className="truncate font-semibold">{porId[id]?.name}</span>
                            <span className="shrink-0 font-bold tabular-nums">{qty} u</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${(qty / maxVendido) * 100}%` }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= EMPLEADOS ================= */}
          {modulo === 'users' && (
            <div className="min-w-0 flex-1 p-4 sm:p-6">
              <Encabezado titulo="Empleados" texto="Cuentas con acceso al sistema; el cajero solo ve la Caja" />
              <div className="overflow-hidden rounded-2xl border border-border bg-card">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-muted/60 text-[13px] text-foreground/70">
                    <tr>
                      <th className="p-3 font-bold sm:pl-4">Nombre</th>
                      <th className="hidden p-3 font-bold sm:table-cell">Usuario</th>
                      <th className="p-3 font-bold">Rol</th>
                      <th className="p-3 text-center font-bold">Activo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {empleados.map(u => (
                      <tr key={u.id}>
                        <td className="p-3 sm:pl-4">
                          <div className="flex items-center gap-3">
                            <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full font-heading text-sm font-black', u.rol === 'Administrador' ? 'bg-primary text-white' : 'bg-muted text-foreground/80')}>{u.name[0]}</span>
                            <span className="font-bold">{u.name}</span>
                          </div>
                        </td>
                        <td className="hidden p-3 text-muted-foreground sm:table-cell">@{u.usuario}</td>
                        <td className="p-3">
                          <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold', u.rol === 'Administrador' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')}>
                            {u.rol === 'Administrador' && <ShieldCheck className="size-3" />} {u.rol}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <button type="button" role="switch" aria-checked={u.activo} disabled={u.id === 'admin'}
                            onClick={() => { setEmpleados(es => es.map(x => (x.id === u.id ? { ...x, activo: !x.activo } : x))); avisar(`${u.name} ${u.activo ? 'desactivado' : 'activado'}`, true); }}
                            className={cn('relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-60', u.activo ? 'bg-primary' : 'bg-muted-foreground/30')}>
                            <span className={cn('inline-block size-5 rounded-full bg-white shadow transition-transform', u.activo ? 'translate-x-5' : 'translate-x-0.5')} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">La cuenta del administrador no se puede desactivar, para no perder el acceso.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
