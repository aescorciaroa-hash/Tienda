import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../store';
import { Transaction, Product } from '../types';
import { UsersTab } from './UsersTab';
import {
  Package, Users, Truck, AlertTriangle, TrendingUp, TrendingDown, WalletCards, BarChart3, Printer, ShoppingCart, Store,
  ArrowLeft, ArrowRight, ArrowUpRight, X, Trash2, LogOut, LayoutGrid, HandCoins, Menu, Clock, Receipt, Sparkles,
  CalendarClock, CheckCircle2, Tags, Shield, Plus, Wallet, Calculator, Settings, type LucideIcon,
  MapPin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { ImageUpload } from '@/components/ui/image-upload';
import { ProductoVentaFila, FotoProducto, dinero } from './ProductoVenta';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import FastSale from './FastSale';
import { ThemeToggle } from './ThemeToggle';
import Asistente from './Asistente';
import { InventoryList } from './InventoryList';
import { CustomersTab } from './CustomersTab';
import { FinancesTab } from './FinancesTab';
import { SuppliersTab } from './SuppliersTab';
import { ReportsTab } from './ReportsTab';
import { SettingsTab } from './SettingsTab';
import {
  BrandMark, Eyebrow, IconTile, Pill, StatCard, Panel, Field, MoneyInput, EmptyState, Segmented, todayLabel, useChartTheme,
} from '@/components/ui/kit';
import { cn } from '@/lib/utils';

type TabId = 'home' | 'inventory' | 'finances' | 'customers' | 'suppliers' | 'reports' | 'users' | 'settings';

const NAV: { group: string; items: { id: TabId; label: string; icon: LucideIcon }[] }[] = [
  {
    group: 'Principal',
    items: [
      { id: 'home', label: 'Tablero General', icon: LayoutGrid },
      { id: 'inventory', label: 'Inventario', icon: Package },
      { id: 'finances', label: 'Finanzas', icon: WalletCards },
      { id: 'customers', label: 'Base de Fiados', icon: HandCoins },
      { id: 'suppliers', label: 'Proveedores', icon: Truck },
      { id: 'reports', label: 'Estadísticas', icon: BarChart3 },
    ],
  },
  {
    group: 'Sistema',
    items: [
      { id: 'users', label: 'Empleados', icon: Users },
      { id: 'settings', label: 'Configuración', icon: Settings },
    ],
  },
];

const ALL_ITEMS = NAV.flatMap(g => g.items);

const HERO_IMAGE = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80';

export default function DashboardTabs() {
  const { state, updateProductCategory, updateProduct, removeProduct, removeTransaction, addCategory, removeCategory, logout } = useStore();
  const [mainView, setMainView] = useState<'menu' | 'pos' | 'dashboard'>(state.currentUser?.role === 'employee' ? 'pos' : 'menu');
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [inventorySearch, setInventorySearch] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [newCategory, setNewCategory] = useState('');
  const [showCategorySettings, setShowCategorySettings] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [addCatInput, setAddCatInput] = useState('');
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [transactionToDelete, setTransactionToDelete] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [abrirEnAjustes, setAbrirEnAjustes] = useState<'mapa' | null>(null);
  const [avisoMapaCerrado, setAvisoMapaCerrado] = useState(() => sessionStorage.getItem('aviso_mapa_cerrado') === '1');
  const hasNotified = useRef(false);

  useEffect(() => {
    if (!hasNotified.current) {
      hasNotified.current = true;

      const expiringItems = state.inventory.filter(item => {
        if (!item.expiryDate) return false;
        const expDate = new Date(item.expiryDate);
        const weekFromNow = new Date();
        weekFromNow.setDate(new Date().getDate() + state.config.diasAlertaVencimiento);
        return expDate <= weekFromNow;
      });

      if (expiringItems.length > 0) {
        toast.warning(`Tienes ${expiringItems.length} productos cerca a vencer!`, {
          description: "Revisa la pestaña de Resumen para más detalles."
        });
      }

      const highDebtCustomers = state.config.moduloFiados ? state.customerDebts.filter(d => d.amount > state.config.limiteFiado) : [];
      if (highDebtCustomers.length > 0) {
        toast.error(`Tienes ${highDebtCustomers.length} clientes con alta deuda`, {
          description: 'Límite superado: $' + state.config.limiteFiado.toLocaleString('es-CO') + ' COP'
        });
      }
    }
  }, [state]);

  const totalIncome = state.transactions
    .filter(t => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);


  const totalCustomerDebt = state.customerDebts.reduce((acc, d) => acc + d.amount, 0);
  const totalSupplierDebt = state.supplierDebts.reduce((acc, d) => acc + d.amount, 0);

  // KPIs
  const totalInventoryValue = state.inventory.reduce((acc, item) => acc + (item.cost * item.quantity), 0);

  // Daily Margin
  const todayTransactions = state.transactions.filter(t => {
     const tDate = new Date(t.date);
     return tDate.toDateString() === new Date().toDateString();
  });
  const todayIncome = todayTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const todayExpense = todayTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const profitMargin = todayIncome > 0 ? ((todayIncome - todayExpense) / todayIncome * 100).toFixed(1) : "0.0";

  // Check simple expiries
  const today = new Date();
  const weekFromNow = new Date();
  weekFromNow.setDate(today.getDate() + state.config.diasAlertaVencimiento);

  const expiringItems = state.inventory.filter(item => {
    if (!item.expiryDate) return false;
    const expDate = new Date(item.expiryDate);
    return expDate <= weekFromNow;
  });

  const filteredInventory = state.inventory.filter(item =>
    item.name.toLowerCase().includes(inventorySearch.toLowerCase()) ||
    (item.category && item.category.toLowerCase().includes(inventorySearch.toLowerCase()))
  );

  const inventoryByCategory = filteredInventory.reduce((acc, item) => {
    const cat = item.category || 'Sin Categoría';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {} as Record<string, typeof state.inventory>);

  const firstName = state.currentUser?.name?.split(' ')[0] || 'Usuario';
  const roleLabel = state.currentUser?.role === 'admin' ? 'Administrador' : 'Empleado';
  const asistente = <Asistente perfil={state.currentUser?.role === 'admin' ? 'admin' : 'employee'} fiados={state.config.moduloFiados} />;

  /* ================== MENÚ DE MÓDULOS ================== */
  if (mainView === 'menu') {
    return (
      <div className="h-full overflow-y-auto bg-background text-foreground">
        <div className="pointer-events-none fixed inset-0 bg-dots opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />

        <div className="relative mx-auto flex min-h-full max-w-6xl flex-col px-4 py-5 sm:px-8 sm:py-8">
          <header className="flex items-center justify-between rounded-full border border-border bg-card/80 py-2 pr-2 pl-3 shadow-soft backdrop-blur-xl">
            <BrandMark />
            <div className="flex items-center gap-2">
              {asistente}
              <ThemeToggle />
              <Button variant="outline" onClick={() => logout()} className="text-destructive hover:text-destructive">
                <LogOut /> <span className="hidden sm:inline">Salir</span>
              </Button>
            </div>
          </header>

          <div className="flex flex-1 flex-col justify-center py-10 sm:py-14">
            <div className="mb-10 text-center">
              <Eyebrow>Panel · {todayLabel()}</Eyebrow>
              <h1 className="mt-3 font-heading text-4xl font-black tracking-tight sm:text-6xl">Mi Tienda</h1>
              <p className="mx-auto mt-3 max-w-lg text-base text-muted-foreground sm:text-lg">
                Hola, <span className="font-semibold text-foreground">{state.currentUser?.name}</span>. Selecciona un módulo para acceder.
              </p>
            </div>

            <div className={cn('grid gap-5', state.currentUser?.role === 'admin' ? 'md:grid-cols-2' : 'mx-auto w-full max-w-md')}>
              <ModuleCard
                dark
                icon={<ShoppingCart />}
                title="Punto de Venta"
                description="Sistema rápido para cobrar y registrar ventas."
                items={['Buscador de productos', 'Carrito de compras veloz', 'Emisión de tickets']}
                onClick={() => setMainView('pos')}
              />
              {state.currentUser?.role === 'admin' && (
                <ModuleCard
                  icon={<Store />}
                  title="Administración"
                  description="Gestiona tu negocio y revisa estadísticas globales."
                  items={['Inventario y Proveedores', 'Finanzas y Reportes', 'Gestión de Empleados y Deudas']}
                  onClick={() => setMainView('dashboard')}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ================== PUNTO DE VENTA ================== */
  if (mainView === 'pos') {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background text-foreground">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card/80 px-3 py-3 backdrop-blur-xl sm:px-6">
          <Button variant="outline" onClick={() => setMainView('menu')}>
            <ArrowLeft /> <span>Volver</span>
          </Button>
          <div className="min-w-0 text-center">
            <Eyebrow className="hidden sm:block">Caja · {todayLabel()}</Eyebrow>
            <h1 className="truncate font-heading text-lg font-black tracking-tight sm:text-xl">Punto de Venta</h1>
          </div>
          <div className="flex items-center gap-2">
            {asistente}
            <ThemeToggle />
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-hidden p-2 sm:p-4">
          <FastSale />
        </div>
      </div>
    );
  }

  /* ================== ADMINISTRACIÓN ================== */
  // La Base de Fiados solo aparece si está activada en Configuración → Módulos
  const fiadosActivo = state.config.moduloFiados;
  const NAV_ITEMS = ALL_ITEMS.filter(i => fiadosActivo || i.id !== 'customers');
  const current = NAV_ITEMS.find(i => i.id === activeTab) ?? NAV_ITEMS[0];
  const CurrentIcon = current.icon;

  const lowStockCount = state.inventory.filter(i => i.quantity <= state.config.stockMinimo).length;
  const isAdmin = state.currentUser?.role === 'admin';

  const profileAvatar = (size: 'sm' | 'md') => (
    <div className="relative shrink-0">
      <div className={cn(
        'flex items-center justify-center bg-gradient-to-br from-primary to-blue-700 text-white shadow-md shadow-primary/25',
        size === 'md' ? 'size-10 rounded-xl' : 'size-9 rounded-xl'
      )}>
        {isAdmin ? <Shield className="size-[18px]" /> : <Users className="size-[18px]" />}
      </div>
      <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-card bg-success" />
    </div>
  );

  // En el computador la barra queda cerrada (solo íconos) y se abre al pasar el mouse.
  // En el celular se usa completa dentro del cajón.
  const renderSidebar = (desktop: boolean) => {
    const fade = desktop ? 'opacity-0 transition-opacity duration-200 group-hover/side:opacity-100' : '';
    return (
      <div className="flex h-full w-[280px] flex-col">
        <div className="flex h-24 shrink-0 items-center justify-between gap-3 border-b border-sidebar-border pr-5 pl-[26px]">
          <button type="button" onClick={() => setMainView('menu')} title="Menú de módulos" className="text-left transition-opacity hover:opacity-80">
            <BrandMark className={cn('[&>div:last-child]:whitespace-nowrap', desktop && '[&>div:last-child]:opacity-0 [&>div:last-child]:transition-opacity [&>div:last-child]:duration-200 group-hover/side:[&>div:last-child]:opacity-100')} />
          </button>
          {!desktop && (
            <button type="button" onClick={() => setNavOpen(false)} className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted">
              <X className="size-5" />
            </button>
          )}
        </div>

        <nav className="thin-scrollbar min-h-0 flex-1 space-y-2 overflow-x-hidden overflow-y-auto px-3 py-5">
          {NAV_ITEMS.map(item => (
            <SidebarItem
              key={item.id}
              icon={<item.icon />}
              label={item.label}
              active={activeTab === item.id}
              fade={fade}
              badge={item.id === 'inventory' ? state.inventory.length.toString() : undefined}
              onClick={() => { setActiveTab(item.id); setNavOpen(false); }}
            />
          ))}
        </nav>

        <div className="shrink-0 space-y-3 border-t border-sidebar-border px-3 py-5">
          {/* Perfil (en pantallas grandes va en la barra de arriba) */}
          <div className="flex items-center gap-3 px-3 xl:hidden">
            {profileAvatar('md')}
            <div className={cn('min-w-0 leading-tight whitespace-nowrap', fade)}>
              <p className="truncate text-sm font-black">{state.currentUser?.name}</p>
              <p className="text-[11px] font-semibold text-muted-foreground">{roleLabel} · en línea</p>
            </div>
          </div>
          <button type="button" onClick={() => logout()} title="Cerrar Sesión" className="flex w-full items-center gap-4 rounded-[16px] px-5 py-3 text-sm font-bold text-destructive transition-colors hover:bg-destructive/10">
            <LogOut className="size-6 shrink-0" />
            <span className={cn('whitespace-nowrap', fade)}>Cerrar Sesión</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen max-h-screen w-full overflow-hidden bg-background font-sans text-foreground">
      {/* Barra lateral (computador): cerrada con íconos, al pasar el mouse se abre y empuja el contenido */}
      <aside className="group/side sticky top-0 z-20 hidden h-screen w-[88px] shrink-0 overflow-hidden border-r border-sidebar-border bg-sidebar shadow-[4px_0_24px_rgba(0,0,0,0.02)] transition-[width] duration-300 ease-out select-none hover:w-[280px] md:block">
        {renderSidebar(true)}
      </aside>

      {/* Barra lateral (celular): cajón que entra por la izquierda */}
      {navOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50 animate-in fade-in" onClick={() => setNavOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-sidebar shadow-2xl animate-in slide-in-from-left duration-200">
            {renderSidebar(false)}
          </aside>
        </div>
      )}

      {/* Área principal */}
      <main className="flex h-screen max-h-screen min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-10 flex min-h-[70px] shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-3 border-b border-border bg-card/80 px-4 py-3 backdrop-blur-xl md:h-24 md:flex-nowrap md:px-8 md:py-0">
          {/* Izquierda: menú (celular) + sección actual + fecha */}
          <div className="flex min-w-0 flex-1 items-center gap-3 md:flex-none md:gap-4">
            <button type="button" onClick={() => setNavOpen(true)} className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted md:hidden">
              <Menu className="size-6" />
            </button>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-blue-500/5 text-primary ring-1 ring-primary/20 ring-inset sm:size-12 [&>svg]:size-5 sm:[&>svg]:size-[22px]">
              <CurrentIcon />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[10px] leading-tight font-bold tracking-[0.1em] text-muted-foreground/80 uppercase md:text-[11px] md:tracking-[0.14em]">
                Panel · <span className="tracking-normal normal-case first-letter:uppercase">{todayLabel()}</span>
              </p>
              <h1 className="truncate font-heading text-[17px] leading-tight font-black tracking-tight md:text-[22px]">{current.label}</h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 md:gap-3">
            {/* Ventas del día */}
            <div className="hidden items-center gap-2.5 rounded-2xl border border-input bg-muted/60 py-2 pr-4 pl-3 xl:flex">
              <span className="relative flex size-2.5">
                {todayTransactions.length > 0 && <span className="absolute inset-0 animate-ping rounded-full bg-success opacity-60" />}
                <span className={cn('relative size-2.5 rounded-full', todayTransactions.length > 0 ? 'bg-success' : 'bg-muted-foreground/40')} />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-black">Ventas de hoy</p>
                <p className="text-[10px] font-semibold text-muted-foreground tabular-nums">${todayIncome.toLocaleString('es-CO')} · {todayTransactions.filter(t => t.type === 'income').length} ventas</p>
              </div>
            </div>

            {/* Atajo: nueva venta (abre el punto de venta) */}
            <Button variant="ink" className="h-11 rounded-2xl px-3 md:px-4" onClick={() => setMainView('pos')} title="Nueva venta">
              <Plus /> <span className="hidden lg:inline">Nueva venta</span>
            </Button>

            {/* Acciones agrupadas */}
            <div className="flex items-center gap-1 rounded-2xl border border-input/60 bg-muted/80 p-1">
              {lowStockCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('inventory')}
                  title={`${lowStockCount} producto(s) con stock bajo`}
                  className="relative flex size-9 items-center justify-center rounded-xl text-destructive transition-all hover:bg-card hover:shadow-sm md:size-10"
                >
                  <AlertTriangle className="size-5" />
                  <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-muted bg-destructive px-1 text-[10px] font-black text-white">
                    {lowStockCount}
                  </span>
                </button>
              )}
              {asistente}
              <ThemeToggle className="size-9 rounded-xl border-transparent bg-transparent shadow-none hover:bg-card hover:text-primary hover:shadow-sm md:size-10" />
            </div>

            {/* Perfil */}
            <div className="hidden items-center gap-3 rounded-2xl border border-input/70 bg-card py-1.5 pr-4 pl-1.5 xl:flex">
              {profileAvatar('sm')}
              <div className="leading-tight">
                <p className="max-w-[160px] truncate text-[13px] font-black">{state.currentUser?.name}</p>
                <p className="text-[11px] font-semibold text-muted-foreground">{roleLabel} · en línea</p>
              </div>
            </div>
          </div>
        </header>

        {/* Aviso: la tienda no aparece en el buscador porque le falta la ubicación (solo si su plan lo incluye) */}
        {isAdmin && !avisoMapaCerrado && state.config.publica !== false && !state.config.ubicacion && state.config.plan?.buscador !== false && (
          <div className="flex shrink-0 items-center gap-3 border-b border-primary/20 bg-primary/10 px-4 py-2.5 text-sm text-primary md:px-8">
            <MapPin className="size-4 shrink-0" />
            <p className="min-w-0 font-semibold">
              Tu tienda no aparece en el buscador de productos cercanos porque no tiene ubicación.
              <span className="hidden font-normal opacity-80 sm:inline"> Agrégala para que los vecinos encuentren lo que vendes.</span>
            </p>
            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              <Button size="sm" onClick={() => { setActiveTab('settings'); setAbrirEnAjustes('mapa'); }}>
                <MapPin /> Agregar ahora
              </Button>
              <button type="button" title="Ocultar por ahora" aria-label="Ocultar aviso"
                onClick={() => { sessionStorage.setItem('aviso_mapa_cerrado', '1'); setAvisoMapaCerrado(true); }}
                className="flex size-8 items-center justify-center rounded-lg text-primary/70 transition-colors hover:bg-primary/10 hover:text-primary">
                <X className="size-4" />
              </button>
            </div>
          </div>
        )}

        {/* Aviso de suscripción (solo cuando está por vencer o ya venció) */}
        {(() => {
          const sus = state.config.suscripcion;
          if (!sus || !sus.pagadoHasta || !['por_vencer', 'en_gracia'].includes(sus.estado)) return null;
          const dias = Math.ceil((new Date(sus.pagadoHasta).getTime() - Date.now()) / 86400000);
          const vencida = sus.estado === 'en_gracia';
          return (
            <div className={cn('flex shrink-0 items-center gap-3 border-b px-4 py-2.5 text-sm md:px-8',
              vencida ? 'border-destructive/20 bg-destructive/10 text-destructive' : 'border-warning/20 bg-warning/10 text-warning')}>
              <AlertTriangle className="size-4 shrink-0" />
              <p className="font-semibold">
                {vencida
                  ? `Tu suscripción venció hace ${-dias} día${dias === -1 ? '' : 's'}. Renuévala pronto o el sistema se bloqueará.`
                  : dias <= 0 ? 'Tu suscripción vence hoy.' : `Tu suscripción vence en ${dias} día${dias === 1 ? '' : 's'}.`}
              </p>
              <Button size="sm" variant={vencida ? 'destructive' : 'outline'} className="ml-auto shrink-0" onClick={() => setActiveTab('settings')}>
                Renovar ahora
              </Button>
            </div>
          );
        })()}

        <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">

          {activeTab === 'home' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300 lg:space-y-8">
              {/* Bienvenida */}
              <section className="relative overflow-hidden rounded-[28px] border border-border bg-gradient-to-br from-white via-blue-50 to-blue-100 text-foreground shadow-sm dark:border-transparent dark:from-gray-900 dark:via-stone-900 dark:to-[#0b1a3d] dark:text-white dark:shadow-xl dark:shadow-gray-900/10">

                <div className="relative grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
                  <div className="flex flex-col justify-center">
                    <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-primary/15 bg-white/70 px-3 py-1 text-[11px] font-bold tracking-wide dark:border-white/10 dark:bg-white/10">
                      <LayoutGrid className="size-3.5 text-primary dark:text-blue-400" /> MiTienda PRO · Panel del administrador
                    </span>
                    <h2 className="mt-4 font-heading text-3xl leading-tight font-black tracking-tight sm:text-4xl">¡Hola, {firstName}! 👋</h2>
                    <p className="mt-2 max-w-lg text-sm text-muted-foreground sm:text-base dark:text-white/70">
                      Métricas en tiempo real de la actividad de tu negocio para el día de hoy.
                    </p>

                    <div className="mt-6 flex flex-wrap gap-2.5">
                      <button type="button" onClick={() => setMainView('pos')} className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/30 transition-all hover:bg-blue-700 active:scale-[0.97]">
                        <Plus className="size-4" /> Nueva venta
                      </button>
                      <button type="button" onClick={() => setActiveTab('inventory')} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-bold text-foreground shadow-sm transition-all hover:border-primary/40 hover:text-primary active:scale-[0.97] dark:border-white/15 dark:bg-white/10 dark:text-white dark:shadow-none dark:hover:bg-white/20 dark:hover:text-white">
                        <Package className="size-4" /> Inventario
                      </button>
                      <button type="button" onClick={() => setActiveTab('finances')} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-bold text-foreground shadow-sm transition-all hover:border-primary/40 hover:text-primary active:scale-[0.97] dark:border-white/15 dark:bg-white/10 dark:text-white dark:shadow-none dark:hover:bg-white/20 dark:hover:text-white">
                        <Calculator className="size-4" /> Cierre de caja
                      </button>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white/70 px-3 py-1.5 dark:border-white/10 dark:bg-white/5">
                        <Wallet className="size-3.5 text-primary dark:text-blue-400" /> Ventas de hoy: <span className="tabular-nums">${todayIncome.toLocaleString('es-CO')}</span>
                      </span>
                      {expiringItems.length > 0 ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-1.5 text-destructive">
                          <span className="size-1.5 rounded-full bg-destructive" /> {expiringItems.length} producto(s) por vencer
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-success/25 bg-success/10 px-3 py-1.5 text-success">
                          <span className="size-1.5 rounded-full bg-success" /> Sin vencimientos próximos
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="relative h-52 overflow-hidden rounded-3xl bg-blue-100 sm:h-60 lg:h-auto lg:min-h-[270px] dark:bg-gradient-to-br dark:from-stone-800 dark:to-[#0b1a3d]">
                    <img src={HERO_IMAGE} alt="Productos de la tienda" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent dark:from-black/85 dark:via-black/30 dark:to-black/10" />
                    <div className="absolute inset-x-0 bottom-0 grid grid-cols-4 gap-2 p-3">
                      <HeroStat icon={<Receipt />} color="text-primary" value={todayTransactions.length.toString()} label="Transacciones" onClick={() => setActiveTab('finances')} />
                      <HeroStat icon={<Package />} color="text-primary" value={state.inventory.length.toString()} label="Productos" onClick={() => setActiveTab('inventory')} />
                      {fiadosActivo
                        ? <HeroStat icon={<HandCoins />} color="text-success" value={state.customerDebts.length.toString()} label="Clientes fiados" onClick={() => setActiveTab('customers')} />
                        : <HeroStat icon={<AlertTriangle />} color="text-destructive" value={lowStockCount.toString()} label="Stock bajo" onClick={() => setActiveTab('inventory')} />}
                      <HeroStat icon={<ArrowUpRight />} color="text-success" value={`${profitMargin}%`} label="Margen hoy" onClick={() => setActiveTab('reports')} />
                    </div>
                  </div>
                </div>
              </section>

              {/* KPIs */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <StatCard label="Ingresos Brutos" value={`$${totalIncome.toLocaleString('es-CO')}`} icon={<TrendingUp />} tone="success" />
                <StatCard label="Transacciones Hoy" value={todayTransactions.length.toString()} icon={<Receipt />} tone="info" chip="Alta dem." chipTone="success" />
                <StatCard label="Efectivo En Caja" value={`$${state.baseEfectivo.toLocaleString('es-CO')}`} icon={<WalletCards />} tone="primary" />
                {fiadosActivo
                  ? <StatCard label="Cuentas X Cobrar" value={`$${totalCustomerDebt.toLocaleString('es-CO')}`} icon={<AlertTriangle />} tone="danger" chip={`${state.customerDebts.length} clientes`} />
                  : <StatCard label="Por Agotarse" value={lowStockCount.toString()} icon={<AlertTriangle />} tone="danger" chip={`≤ ${state.config.stockMinimo} uds`} />}
              </div>

              <div className="grid gap-6 xl:grid-cols-3">
                <Panel
                  className="xl:col-span-2"
                  title="Flujo de Ventas"
                  description="Evolución en tiempo real de las ventas de hoy."
                  icon={<TrendingUp />}
                  inlineActions
                  actions={<Pill tone="success" dot className="hidden sm:inline-flex">En vivo</Pill>}
                >
                  <TodaySalesChart />
                </Panel>

                <Panel
                  title="Top Categorías"
                  description="Participación en ingresos."
                  icon={<BarChart3 />}
                  iconTone="lime"
                  inlineActions
                  actions={
                    <Button variant="secondary" size="icon-sm" onClick={() => setActiveTab('reports')} title="Ver estadísticas">
                      <ArrowUpRight />
                    </Button>
                  }
                >
                  <div className="space-y-4">
                    {(() => {
                      const cats = state.transactions.filter(t => t.type === 'income').reduce((acc, t) => {
                        const c = t.category || 'Otros';
                        acc[c] = (acc[c] || 0) + t.amount;
                        return acc;
                      }, {} as Record<string, number>);
                      let top = Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,3);
                      const total = top.reduce((a,b)=>a+b[1], 0) || 1;
                      if (top.length === 0) {
                        return <EmptyState icon={<BarChart3 />}>No hay datos de ventas.</EmptyState>;
                      }
                      return top.map(([name, val], i) => {
                        const p = Math.round((val / total) * 100);
                        return (
                          <div key={name} className="flex items-center gap-3.5">
                            <div className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl font-heading text-sm font-black', i === 0 ? 'bg-ink text-lime' : 'bg-muted text-muted-foreground')}>
                              {i + 1}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="mb-2 flex items-center justify-between gap-2 text-sm font-semibold">
                                <span className="truncate capitalize">{name.replace('_', ' ')}</span>
                                <span className="tabular-nums text-primary">{p}%</span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                <div className="h-full rounded-full bg-primary" style={{ width: `${p}%` }} />
                              </div>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </Panel>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <Panel title="Alertas de Vencimiento" description={'Productos que vencen en los próximos ' + state.config.diasAlertaVencimiento + ' días.'} icon={<CalendarClock />} iconTone="danger">
                  {expiringItems.length > 0 ? (
                    <div className="divide-y divide-border">
                      {expiringItems.map(item => (
                        <div key={item.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{item.name}</p>
                            <p className="text-xs text-muted-foreground">Cant: {item.quantity}</p>
                          </div>
                          <Pill tone="danger">{new Date(item.expiryDate!).toLocaleDateString()}</Pill>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState icon={<CheckCircle2 />} title="Todo en orden">No hay productos por vencer pronto.</EmptyState>
                  )}
                </Panel>

                <Panel
                  title="Últimas Transacciones"
                  description="Los 5 movimientos más recientes."
                  icon={<Receipt />}
                  iconTone="info"
                  inlineActions
                  actions={
                    <Button variant="ghost" size="sm" onClick={() => setActiveTab('finances')} className="text-primary hover:text-primary">
                      Ver Todo <ArrowRight />
                    </Button>
                  }
                >
                  <div className="divide-y divide-border">
                    {state.transactions.slice(-5).reverse().map(t => (
                      <div key={t.id} className="flex items-center gap-3 py-3 text-sm first:pt-0 last:pb-0">
                        <IconTile
                          size="sm"
                          tone={t.type === 'income' ? 'success' : 'danger'}
                          icon={t.type === 'income' ? <TrendingUp /> : <TrendingDown />}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold">{t.description}</p>
                          <p className="text-xs capitalize text-muted-foreground">{t.category.replace('_', ' ')}</p>
                        </div>
                        <span className={cn('font-heading font-black tabular-nums', t.type === 'income' ? 'text-success' : 'text-destructive')}>
                          {t.type === 'income' ? '+' : '-'}${t.amount.toLocaleString('es-CO')}
                        </span>
                      </div>
                    ))}
                    {state.transactions.length === 0 && <EmptyState icon={<Receipt />}>No hay transacciones hoy.</EmptyState>}
                  </div>
                </Panel>
              </div>
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <InventoryList
                onEdit={setEditingProduct}
                onAdd={() => setShowAddProduct(true)}
                onManageCategories={() => setShowCategorySettings(true)}
              />
            </div>
          )}

          {activeTab === 'finances' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <FinancesTab />
            </div>
          )}

          {activeTab === 'customers' && fiadosActivo && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <CustomersTab />
            </div>
          )}

          {activeTab === 'suppliers' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <SuppliersTab />
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <ReportsTab />
            </div>
          )}

          {activeTab === 'users' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <UsersTab />
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <SettingsTab abrirAlEntrar={abrirEnAjustes} onAbierto={() => setAbrirEnAjustes(null)} />
            </div>
          )}
          </div>
        </div>
      </main>

      <AddProductDialog open={showAddProduct} onOpenChange={setShowAddProduct} />

      <EditProductModal
        product={editingProduct}
        onClose={() => setEditingProduct(null)}
        onRequestDelete={(id) => setProductToDelete(id)}
      />

      <Dialog open={!!productToDelete} onOpenChange={(open) => !open && setProductToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Eliminar Producto</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que quieres eliminar este producto? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProductToDelete(null)}>Cancelar</Button>
            <Button variant="danger" onClick={() => {
              if (productToDelete) {
                removeProduct(productToDelete);
                setProductToDelete(null);
              }
            }}>Eliminar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!transactionToDelete} onOpenChange={(open) => !open && setTransactionToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Eliminar Transacción</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que quieres eliminar esta transacción? La caja no será modificada, pero la transacción se borrará del historial y de los reportes.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTransactionToDelete(null)}>Cancelar</Button>
            <Button variant="danger" onClick={() => {
              if (transactionToDelete) {
                removeTransaction(transactionToDelete);
                setTransactionToDelete(null);
              }
            }}>Eliminar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showCategorySettings} onOpenChange={setShowCategorySettings}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Configuración de Categorías</DialogTitle>
            <DialogDescription>
              Administra las categorías de productos disponibles en tu tienda.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2">
            <Input
              value={addCatInput}
              onChange={e => setAddCatInput(e.target.value)}
              placeholder="Nueva categoría..."
              onKeyDown={(e) => {
                if (e.key === 'Enter' && addCatInput.trim()) {
                   addCategory(addCatInput.trim()).then(ok => { if (ok) setAddCatInput(''); });
                }
              }}
            />
            <Button className="h-11" onClick={() => {
              if (addCatInput.trim()) {
                 addCategory(addCatInput.trim()).then(ok => { if (ok) setAddCatInput(''); });
              }
            }}>Añadir</Button>
          </div>
          <div className="grid max-h-[300px] gap-2 overflow-y-auto">
            {state.categories.length === 0 ? (
               <p className="py-4 text-center text-sm text-muted-foreground">No hay categorías configuradas.</p>
            ) : (
               state.categories.map(cat => (
                 <div key={cat} className="flex items-center justify-between rounded-2xl border border-border bg-muted/40 py-2 pr-2 pl-4">
                   <span className="font-medium">{cat} <span className="ml-1 text-xs text-muted-foreground">({state.inventory.filter(p => p.category === cat).length})</span></span>
                   <Button variant="destructive" size="icon-sm" title="Eliminar categoría" onClick={() => {
                     const usados = state.inventory.filter(p => p.category === cat).length;
                     const aviso = usados > 0 ? `
${usados} producto(s) la usan y la conservarán en su ficha, pero ya no aparecerá en la lista para elegir.` : '';
                     if (window.confirm(`¿Eliminar la categoría "${cat}"?${aviso}`)) removeCategory(cat);
                   }}>
                     <X />
                   </Button>
                 </div>
               ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ModuleCard({ icon, title, description, items, onClick, dark = false }: {
  icon: React.ReactNode; title: string; description: string; items: string[]; onClick: () => void; dark?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-[32px] p-7 text-left transition-all duration-300 hover:-translate-y-1 sm:p-9',
        dark
          ? 'bg-ink text-ink-foreground shadow-lift dark:ring-1 dark:ring-white/10'
          : 'border border-border bg-card shadow-soft hover:shadow-lift'
      )}
    >
      {dark && <div className="ink-glow pointer-events-none absolute inset-0" />}
      <div className="relative flex items-start justify-between">
        <div className={cn('flex size-16 items-center justify-center rounded-[20px] [&_svg]:size-7', dark ? 'bg-lime text-lime-foreground' : 'bg-primary/10 text-primary')}>
          {icon}
        </div>
        <span className={cn('flex size-11 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1', dark ? 'bg-ink-foreground/10 text-lime' : 'bg-muted text-foreground')}>
          <ArrowUpRight className="size-5" />
        </span>
      </div>
      <h2 className="relative mt-8 font-heading text-3xl font-black tracking-tight">{title}</h2>
      <p className={cn('relative mt-2 text-[15px]', dark ? 'text-ink-foreground/70' : 'text-muted-foreground')}>{description}</p>
      <div className={cn('relative mt-8 rounded-[20px] p-5', dark ? 'bg-ink-foreground/5 ring-1 ring-ink-foreground/10' : 'bg-muted/60')}>
        <p className={cn('mb-3 text-[11px] font-bold tracking-[0.16em] uppercase', dark ? 'text-ink-foreground/50' : 'text-muted-foreground')}>Contiene:</p>
        <ul className="space-y-2.5 text-sm font-medium">
          {items.map(it => (
            <li key={it} className="flex items-center gap-2.5">
              <CheckCircle2 className={cn('size-4 shrink-0', dark ? 'text-lime' : 'text-primary')} /> {it}
            </li>
          ))}
        </ul>
      </div>
    </button>
  );
}

function HeroStat({ icon, value, label, color, onClick }: { icon: React.ReactNode; value: string; label: string; color: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-w-0 cursor-pointer rounded-2xl border border-white/70 bg-white/85 p-2 text-left text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-white sm:p-2.5 dark:border-white/10 dark:bg-white/10 dark:text-white dark:shadow-none dark:hover:bg-white/20"
    >
      <span className={cn('flex [&_svg]:size-4', color)}>{icon}</span>
      <p className="mt-1.5 font-heading text-2xl leading-none font-black tabular-nums">{value}</p>
      <p className="mt-0.5 truncate text-[9px] leading-tight font-semibold text-muted-foreground sm:text-[10px] dark:text-white/70">{label}</p>
    </button>
  );
}

function SidebarItem({ icon, label, active, onClick, badge, fade = '' }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void, badge?: string, fade?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={cn(
        'flex w-full items-center gap-4 rounded-[16px] px-[22px] py-3 text-[14px] font-bold transition-colors',
        active
          ? 'bg-primary text-white shadow-md shadow-primary/20'
          : 'text-foreground/65 hover:bg-sidebar-accent hover:text-foreground'
      )}
    >
      <span className="shrink-0 [&>svg]:size-5">{icon}</span>
      <span className={cn('flex-1 truncate text-left whitespace-nowrap', fade)}>{label}</span>
      {badge && (
        <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums', active ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground', fade)}>
          {badge}
        </span>
      )}
    </button>
  )
}

function AddProductDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return <ProductoDialog open={open} product={null} onClose={() => onOpenChange(false)} />;
}

function EditProductModal({ product, onClose, onRequestDelete }: { product: Product | null, onClose: () => void, onRequestDelete: (id: string) => void }) {
  return <ProductoDialog open={!!product} product={product} onClose={onClose} onRequestDelete={onRequestDelete} />;
}

/** Modal para crear (product = null) o editar un producto, con vista previa de cómo se verá en ventas */
function ProductoDialog({ open, product, onClose, onRequestDelete }: {
  open: boolean;
  product: Product | null;
  onClose: () => void;
  onRequestDelete?: (id: string) => void;
}) {
  const { addProduct, updateProduct, state } = useStore();
  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [expiryDate, setExpiryDate] = useState('');
  const [imagen, setImagen] = useState('');
  const editando = !!product;

  // Al abrir: carga el producto a editar, o deja el formulario vacío para uno nuevo
  useEffect(() => {
    if (!open) return;
    setName(product?.name ?? '');
    setCost(product ? product.cost.toString() : '');
    setPrice(product ? product.price.toString() : '');
    setQuantity(product ? product.quantity.toString() : '');
    setCategory(product?.category);
    setExpiryDate(product?.expiryDate ?? '');
    setImagen(product?.imagen ?? '');
  }, [open, product]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !cost || !price || !quantity) return;
    const datos = {
      name,
      cost: Number(cost),
      price: Number(price),
      quantity: Number(quantity),
      category: category === 'none' ? '' : category,
      expiryDate: expiryDate || undefined,
      imagen,
    };
    const ok = product ? await updateProduct({ ...product, ...datos }) : await addProduct(datos);
    if (ok) onClose();
  };

  const margen = Number(price) > 0 && cost !== '' ? ((Number(price) - Number(cost)) / Number(price)) * 100 : null;
  const ganancia = Number(price) - Number(cost);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="gap-0 p-0 sm:max-w-[920px] sm:p-0">
        <div className="grid md:grid-cols-[minmax(0,1fr)_320px]">
          {/* Formulario */}
          <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-4 p-6 sm:p-7">
            <DialogHeader>
              <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Package />} tone="primary" /></div>
              <DialogTitle>{editando ? 'Editar Producto' : 'Registrar Nuevo Producto'}</DialogTitle>
              <DialogDescription>
                {editando ? 'Modifica la información del producto.' : 'Agrega un producto a tu inventario con sus detalles financieros.'}
              </DialogDescription>
            </DialogHeader>

            <Field label="Nombre del Producto">
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ej. Arroz Diana 500g" required autoFocus={!editando} />
            </Field>

            <Field label="Foto del producto (opcional)">
              <ImageUpload value={imagen} onChange={setImagen} titulo="Sube una foto del producto" max={240} transparente={false} />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Categoría">
                <Select value={category || "none"} onValueChange={setCategory} items={{ none: 'Ninguna', ...Object.fromEntries(state.categories.map(c => [c, c])) }}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Seleccionar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none" className="italic text-muted-foreground">Ninguna</SelectItem>
                    {state.categories.map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label={editando ? 'Cantidad' : 'Stock Inicial'}>
                <Input type="number" min={0} value={quantity} onChange={e => setQuantity(e.target.value)} className="tabular-nums" placeholder="0" required />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Precio Costo">
                <MoneyInput value={cost} onChange={e => setCost(e.target.value)} placeholder="0" required />
              </Field>
              <Field label="Precio Venta">
                <MoneyInput value={price} onChange={e => setPrice(e.target.value)} placeholder="0" required />
              </Field>
            </div>

            <Field label="Vencimiento (opcional)">
              <DatePicker value={expiryDate} onChange={setExpiryDate} placeholder="Sin fecha de vencimiento" />
            </Field>

            <DialogFooter className={cn('mt-2 md:rounded-br-none', editando && 'sm:justify-between')}>
              {editando && onRequestDelete && product && (
                <Button type="button" variant="destructive" onClick={() => { onRequestDelete(product.id); onClose(); }} className="w-full sm:w-auto">
                  <Trash2 /> Eliminar
                </Button>
              )}
              <div className="flex w-full gap-2 sm:w-auto">
                <Button type="button" variant="outline" onClick={onClose} className="flex-1 sm:flex-none">Cancelar</Button>
                <Button type="submit" className="flex-1 sm:flex-none">{editando ? 'Guardar Cambios' : 'Agregar Producto'}</Button>
              </div>
            </DialogFooter>
          </form>

          {/* Vista previa */}
          <aside className="flex flex-col gap-5 border-t border-border bg-muted/40 p-6 sm:p-7 md:rounded-r-[32px] md:border-t-0 md:border-l">
            <div>
              <Eyebrow>Vista previa</Eyebrow>
              <p className="mt-1 text-sm text-muted-foreground">Así lo verá quien cobre en la Caja.</p>
            </div>

            <div className="rounded-[22px] border border-border bg-card p-3 shadow-soft">
              <p className="mb-2 px-1 text-[11px] font-black tracking-wider text-primary uppercase">1. Seleccione un producto</p>
              <ProductoVentaFila
                nombre={name}
                categoria={category === 'none' ? undefined : category}
                precio={Number(price) || 0}
                stock={Number(quantity) || 0}
                imagen={imagen}
                stockMinimo={state.config.stockMinimo}
                seleccionado
              />
            </div>

            <div className="flex flex-col items-center gap-3 rounded-[22px] border border-border bg-card p-5 text-center shadow-soft">
              <FotoProducto imagen={imagen} nombre={name} className="size-24 rounded-2xl" />
              <div className="min-w-0">
                <p className="truncate font-heading text-base font-black">{name || 'Nombre del producto'}</p>
                <p className="text-xs text-muted-foreground">{(category && category !== 'none') ? category : 'General'}</p>
              </div>
              <p className="font-heading text-2xl font-black text-primary tabular-nums">{dinero(Number(price) || 0)}</p>
            </div>

            <div className="space-y-2.5 rounded-[22px] border border-border bg-card p-4 text-sm shadow-soft">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Ganancia por unidad</span>
                <span className={cn('font-bold tabular-nums', ganancia < 0 ? 'text-destructive' : 'text-foreground')}>{price && cost ? dinero(ganancia) : '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Margen</span>
                {margen !== null
                  ? <Pill tone={margen >= 30 ? 'success' : margen >= 15 ? 'warning' : 'danger'}>{margen.toFixed(1)}%</Pill>
                  : <span className="text-muted-foreground">—</span>}
              </div>
            </div>
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TodaySalesChart() {
  const { state } = useStore();
  const c = useChartTheme();

  const today = new Date().toLocaleDateString('es-CO');
  const todaySales = state.transactions.filter(t => t.type === 'income' && new Date(t.date).toLocaleDateString('es-CO') === today);

  const hourlySales = todaySales.reduce((acc, t) => {
    const hour = new Date(t.date).getHours();
    const timeKey = `${hour.toString().padStart(2, '0')}:00`;
    acc[timeKey] = (acc[timeKey] || 0) + t.amount;
    return acc;
  }, {} as Record<string, number>);

  const data = Object.keys(hourlySales).length > 0 ? Object.entries(hourlySales).map(([time, ventas]) => ({ time, ventas })).sort((a,b) => a.time.localeCompare(b.time)) : [];

  return (
    <div className="relative h-[300px] w-full">
      {data.length === 0 && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <EmptyState icon={<TrendingUp />} title="Aún no hay ventas hoy">Cuando registres ventas verás aquí su evolución por hora.</EmptyState>
        </div>
      )}
      <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
        <AreaChart data={data} margin={{ top: 10, right: 4, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.primary} stopOpacity={0.28}/>
              <stop offset="100%" stopColor={c.primary} stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={c.grid} />
          <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: c.tick, fontSize: 12}} dy={10} minTickGap={20} />
          <YAxis axisLine={false} tickLine={false} tick={{fill: c.tick, fontSize: 12}} tickFormatter={(value) => `$${value}`} />
          <Tooltip
            cursor={{ stroke: c.grid, strokeWidth: 1, strokeDasharray: '4 4' }}
            contentStyle={c.tooltip}
            itemStyle={{color: c.primary, fontWeight: 700}}
            formatter={(value: number) => [`$${value.toLocaleString('es-CO')}`, "Ventas"]}
            labelStyle={{color: c.tick, marginBottom: '4px'}}
          />
          <Area type="monotone" dataKey="ventas" stroke={c.primary} strokeWidth={3} fillOpacity={1} fill="url(#colorVentas)" activeDot={{r: 6, fill: c.primary, stroke: c.tooltip.backgroundColor, strokeWidth: 3}} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
