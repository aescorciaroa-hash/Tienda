import React, { useEffect, useState } from 'react';
import { api } from '../api';
import type { Plan } from '../types';
import { TarjetaPlan } from './Suscripcion';
import {
  Store, ShieldCheck, BarChart3, ArrowRight, CheckCircle2, ShoppingCart, Zap, LayoutGrid, Settings, Search, Package,
  Star, ArrowUpRight, Menu, X, MapPin, Clock, Phone, Mail, Send, Instagram, Facebook, Youtube, PlayCircle,
  TrendingUp, AlertTriangle, Minus, Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { ThemeToggle } from './ThemeToggle';
import Asistente from './Asistente';
import DemoSistema from './DemoSistema';
import { BrandMark, IconTile, Field } from '@/components/ui/kit';
import { cn } from '@/lib/utils';

/* ---------- Datos de la tienda (edítalos aquí) ---------- */
const CONTACT = {
  address: 'Calle Principal #123, Centro',
  // ⚠️ agrega tu ciudad para que el mapa ubique la tienda (ej: 'Calle Principal #123, Centro, Medellín, Colombia')
  mapQuery: 'Calle Principal #123, Centro, Colombia',
  phone: '320-456-7890',
  whatsapp: '573204567890',
  email: 'contacto@mitienda.co',          // ⚠️ el sistema no tiene email registrado: reemplázalo
  hours: 'Lun – Sáb · 7:00 a. m. – 9:00 p. m.', // ⚠️ horario de ejemplo: reemplázalo
};

const IMG = {
  hero: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=2000&q=80',
  cashier: 'https://images.unsplash.com/photo-1556740758-90de374c12ad?auto=format&fit=crop&w=900&q=80',
  store: 'https://images.unsplash.com/photo-1580913428735-bd3c269d6a82?auto=format&fit=crop&w=700&q=80',
  customer: 'https://images.unsplash.com/photo-1534452203293-494d7ddbf7e0?auto=format&fit=crop&w=700&q=80',
  produce: 'https://images.unsplash.com/photo-1583258292688-d0213dc5a3a8?auto=format&fit=crop&w=900&q=80',
};

const NAV_LINKS = [
  { href: '#inicio', label: 'Inicio' },
  { href: '#features', label: 'Características' },
  { href: '#about', label: 'Nosotros' },
  { href: '#planes', label: 'Planes' },
  { href: '#testimonios', label: 'Testimonios' },
  { href: '#contacto', label: 'Contacto' },
];

/* ---------- Piezas internas ---------- */

function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Etiqueta + título grande centrado + subtítulo */
function SectionHeader({ label, title, subtitle, dark = false }: { label: string; title: React.ReactNode; subtitle?: string; dark?: boolean }) {
  return (
    <Reveal className="mx-auto mb-12 max-w-3xl text-center sm:mb-16">
      <span className={cn(
        'inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-bold tracking-[0.18em] uppercase',
        dark ? 'border border-ink-foreground/10 bg-ink-foreground/5 text-lime' : 'bg-lime/35 text-lime-ink dark:bg-lime/10'
      )}>
        <span className="size-1.5 rounded-full bg-current" /> {label}
      </span>
      <h2 className={cn('mt-5 font-heading text-[2.1rem] leading-[1.08] font-black tracking-tight sm:text-5xl', dark && 'text-ink-foreground')}>{title}</h2>
      {subtitle && <p className={cn('mx-auto mt-4 max-w-2xl text-base sm:text-lg', dark ? 'text-ink-foreground/65' : 'text-muted-foreground')}>{subtitle}</p>}
    </Reveal>
  );
}

const darkOutline = 'border-ink-foreground/15 bg-ink-foreground/5 text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground';

export default function Landing({ onLoginClick, onBuscarClick, onRegistro }: {
  onLoginClick: () => void;
  onBuscarClick: () => void;
  onRegistro: (planId: string | null) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  // La barra usa letras blancas mientras está encima de la foto de portada
  const [sobreFoto, setSobreFoto] = useState(true);
  useEffect(() => {
    const revisar = () => {
      const portada = document.getElementById('inicio');
      // Cambia antes de llegar al difuminado de abajo (que es claro): alto del difuminado + alto de la barra
      const difuminado = window.innerWidth >= 640 ? 256 : 192;
      setSobreFoto(!!portada && portada.getBoundingClientRect().bottom > difuminado + 96);
    };
    revisar();
    window.addEventListener('scroll', revisar, { passive: true });
    window.addEventListener('resize', revisar);
    return () => { window.removeEventListener('scroll', revisar); window.removeEventListener('resize', revisar); };
  }, []);
  const [planes, setPlanes] = useState<Plan[]>([]);
  const [diasPrueba, setDiasPrueba] = useState(14);
  useEffect(() => {
    api.get<{ planes: Plan[]; diasPrueba: number }>('/publico/planes')
      .then(r => { setPlanes(r.planes); setDiasPrueba(r.diasPrueba); })
      .catch(() => {});
  }, []);
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [contactOpen, setContactOpen] = useState(false);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [subEmail, setSubEmail] = useState('');

  const [enviando, setEnviando] = useState(false);
  const enviarFormulario = async (ruta: string, datos: object) => {
    if (enviando) return false;
    setEnviando(true);
    try {
      await api.post(ruta, datos);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar. Intenta de nuevo.');
      return false;
    } finally { setEnviando(false); }
  };

  const handleContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!await enviarFormulario('/publico/contacto', form)) return;
    const body = `${form.message}\n\n— ${form.name} (${form.email})`;
    window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent('Contacto desde la web - ' + form.name)}&body=${encodeURIComponent(body)}`;
    toast.success('Mensaje registrado. También puedes enviarlo por correo.');
    setForm({ name: '', email: '', message: '' });
    setContactOpen(false);
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!await enviarFormulario('/publico/boletin', { email: subEmail })) return;
    toast.success('¡Gracias por suscribirte!');
    setSubEmail('');
    setSubscribeOpen(false);
  };

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT.mapQuery)}`;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-background font-sans text-foreground">

      {/* 1. NAVBAR */}
      <Asistente perfil="inicio" />
      <div className={cn('fixed top-3 z-50 flex w-full justify-center px-3 sm:top-5 sm:px-4', sobreFoto && 'dark')}>
        <div className="w-full max-w-7xl">
          <nav className={'flex h-16 items-center justify-between gap-2 rounded-full border pr-2 pl-3 shadow-[0_8px_32px_-12px_rgb(16_24_40/0.25)] backdrop-blur-md backdrop-saturate-150 transition-colors duration-300 sm:pl-4 ' +
            (sobreFoto ? 'border-white/15 bg-black/35' : 'border-border bg-white/75 dark:border-white/10 dark:bg-black/50')}>
            <a href="#inicio" onClick={() => setMenuOpen(false)} className="shrink-0"><BrandMark /></a>

            {/* Enlaces: solo en pantallas anchas; en las demás van dentro del menú ☰ */}
            <div className="hidden min-w-0 items-center gap-0.5 xl:flex">
              {NAV_LINKS.map(l => (
                <a key={l.href} href={l.href} className="rounded-full px-3 py-2 text-sm font-semibold whitespace-nowrap text-foreground/80 transition-colors hover:bg-white/30 hover:text-foreground dark:hover:bg-white/10">
                  {l.label}
                </a>
              ))}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle className="hidden border-white/40 bg-white/20 shadow-none backdrop-blur-md hover:bg-white/40 sm:inline-flex dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10" />
              <Button onClick={onBuscarClick} variant="outline" className="h-11 rounded-full border-white/40 bg-white/20 px-3.5 shadow-none backdrop-blur-md hover:bg-white/40 2xl:px-4 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10" title="Buscar productos en tiendas cercanas" aria-label="Buscar productos">
                <Search className="size-4" /> <span className="hidden 2xl:inline">Buscar productos</span>
              </Button>
              <Button onClick={onLoginClick} variant="lime" className="h-11 shrink-0 pr-1.5 pl-5">
                Ingresar
                <span className="flex size-8 items-center justify-center rounded-full bg-ink text-lime"><ArrowRight className="size-4" /></span>
              </Button>
              <Button variant="outline" size="icon" className="border-white/40 bg-white/20 shadow-none backdrop-blur-md hover:bg-white/40 xl:hidden dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10" onClick={() => setMenuOpen(o => !o)} aria-label="Menú">
                {menuOpen ? <X /> : <Menu />}
              </Button>
            </div>
          </nav>

          {menuOpen && (
            <div className="mt-2 rounded-[28px] border border-border bg-card/95 p-3 shadow-lift backdrop-blur-xl animate-in fade-in slide-in-from-top-2 xl:hidden">
              <button type="button" onClick={() => { setMenuOpen(false); onBuscarClick(); }}
                className="mb-1 flex w-full items-center justify-between rounded-2xl bg-primary/10 px-4 py-3 text-[15px] font-bold text-primary hover:bg-primary/15">
                <span className="flex items-center gap-2"><Search className="size-4" /> Buscar productos cerca de mí</span> <ArrowUpRight className="size-4" />
              </button>
              {NAV_LINKS.map(l => (
                <a key={l.href} href={l.href} onClick={() => setMenuOpen(false)} className="flex items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-semibold hover:bg-muted">
                  {l.label} <ArrowUpRight className="size-4 text-muted-foreground" />
                </a>
              ))}
              <div className="mt-2 flex items-center justify-between border-t border-border px-2 pt-3">
                <span className="text-sm text-muted-foreground">Tema</span>
                <ThemeToggle />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. HERO a pantalla completa */}
      <section id="inicio" className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#060A14]">
        {/* Foto visible con una capa oscura translúcida (igual en modo claro y oscuro) para que el texto blanco se lea */}
        <img src={IMG.hero} alt="Pasillo de una tienda" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />
        {/* Una sola capa oscura pareja: la foto se ve natural y el texto blanco se lee */}
        <div className="absolute inset-0 bg-[#0B1220]/60" />
        {/* Difuminado abajo: la foto se funde con el fondo de la página en vez de cortarse en seco */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent via-background/60 to-background sm:h-64" />

        <div className="dark relative z-10 mx-auto max-w-5xl px-5 pt-32 pb-40 text-center text-ink-foreground sm:pb-48 [text-shadow:0_2px_24px_rgba(0,0,0,0.35)]">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-ink-foreground/15 bg-ink-foreground/5 px-4 py-1.5 text-xs font-bold tracking-[0.14em] backdrop-blur-md">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-lime" />
            </span>
            SISTEMA POS 2.0 ONLINE
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }}
            className="mt-7 font-heading text-[2.7rem] leading-[1.02] font-black tracking-tight sm:text-6xl lg:text-[5.2rem]">
            Administración de Tiendas{' '}
            <span className="text-primary">Simplificada e Inteligente</span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }}
            className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-ink-foreground/75 sm:text-xl">
            Optimiza tus operaciones, reduce tiempos de espera y aumenta la rentabilidad de tu negocio con herramientas diseñadas por expertos del sector.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button onClick={() => onRegistro(null)} variant="lime" size="lg" className="h-14 w-full pr-2 pl-7 text-base sm:w-auto">
              Prueba gratis
              <span className="flex size-10 items-center justify-center rounded-full bg-ink text-lime"><ArrowRight className="size-5" /></span>
            </Button>
            <Button variant="outline" size="lg" className={cn('h-14 w-full px-7 text-base backdrop-blur-md sm:w-auto', darkOutline)}
              onClick={onBuscarClick}>
              <Search className="size-5" /> Buscar productos cerca de mí
            </Button>
          </motion.div>
        </div>
      </section>

      {/* 3. BENEFICIOS (debajo de la portada) */}
      <section id="features" className="relative z-20 mt-10 scroll-mt-28 px-4 sm:mt-14 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-6xl">
          {/* Un solo panel dividido en 4 columnas */}
          <div className="relative overflow-hidden rounded-[32px] border border-border bg-card/95 shadow-soft backdrop-blur-xl">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
            {/* gap-px sobre fondo de borde = líneas divisorias finas en cualquier tamaño de pantalla */}
            <div className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: <ShoppingCart />, t: 'Facturación inmediata', d: 'Cobra rápido con teclado o pantalla táctil y entrega el ticket al instante.' },
                { icon: <Zap />, t: 'Stock en vivo', d: 'El inventario se descuenta solo con cada venta. Nunca vendas algo agotado.' },
                { icon: <BarChart3 />, t: 'Métricas clave', d: 'Descubre qué productos dejan más ganancia y a qué horas vendes más.' },
                { icon: <ShieldCheck />, t: 'Protección total', d: 'Permisos por rol, datos cifrados y copias de seguridad automáticas.' },
              ].map((b, i) => (
                <div key={b.t} className="group relative bg-card p-6 transition-colors duration-300 hover:bg-[color-mix(in_oklab,var(--card),var(--primary)_4%)] sm:p-8">
                  <div className="flex items-center justify-between">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 text-primary ring-1 ring-primary/15 transition-all duration-300 group-hover:scale-110 group-hover:bg-primary group-hover:text-white [&_svg]:size-5">
                      {b.icon}
                    </div>
                    <span className="font-heading text-sm font-black text-muted-foreground/40 tabular-nums">0{i + 1}</span>
                  </div>
                  <h3 className="mt-5 font-heading text-lg font-black tracking-tight">{b.t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{b.d}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* 4. VISTA PREVIA (sección oscura de borde a borde) */}
      <section id="preview" className="bg-fade-ink relative mt-8 scroll-mt-0 overflow-hidden py-32 text-ink-foreground sm:mt-12 sm:py-40">
        <div className="ink-glow mask-fade-y pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <SectionHeader dark label="Demo en vivo" title="Pruébalo tú mismo, aquí mismo" subtitle="Todos los módulos del sistema funcionando: Tablero, Caja, Inventario, Finanzas, Fiados, Proveedores, Reportes y Empleados." />

          <Reveal>
            <DemoSistema />
          </Reveal>
        </div>
      </section>

      {/* 5. NOSOTROS */}
      <section id="about" className="relative scroll-mt-16 py-24 sm:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:px-8">
          <Reveal className="relative">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-3 sm:space-y-4">
                <img src={IMG.cashier} alt="Cajera atendiendo con el sistema POS" referrerPolicy="no-referrer" className="h-56 w-full rounded-[28px] object-cover shadow-soft sm:h-72" />
                <img src={IMG.customer} alt="Cliente con sus compras" referrerPolicy="no-referrer" className="h-40 w-full rounded-[28px] object-cover shadow-soft sm:h-52" />
              </div>
              <div className="space-y-3 pt-10 sm:space-y-4 sm:pt-16">
                <img src={IMG.store} alt="Interior de una tienda" referrerPolicy="no-referrer" className="h-40 w-full rounded-[28px] object-cover shadow-soft sm:h-52" />
                <img src={IMG.produce} alt="Frutas en góndola" referrerPolicy="no-referrer" className="h-56 w-full rounded-[28px] object-cover shadow-soft sm:h-72" />
              </div>
            </div>
            <div className="absolute top-1/2 left-1/2 flex size-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-lime text-lime-foreground shadow-lift ring-8 ring-background sm:size-28">
              <Store className="size-10 sm:size-12" strokeWidth={2} />
            </div>
          </Reveal>

          <div>
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full bg-lime/35 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.18em] text-lime-ink uppercase dark:bg-lime/10">
                <span className="size-1.5 rounded-full bg-current" /> Nosotros
              </span>
              <h2 className="mt-5 font-heading text-[2.1rem] leading-[1.08] font-black tracking-tight sm:text-5xl">
                Hecho para la tienda de barrio que quiere <span className="text-primary">crecer</span>.
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
                MiTienda nació para que dueños de minimercados, abarrotes y bodegas dejen el cuaderno y la calculadora. Diseñado para operar en la vida real: rápido, seguro y siempre disponible, con ventas, inventario, fiados, proveedores y finanzas en un solo lugar.
              </p>
            </Reveal>
            <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4">
              {[
                { v: '+5,000', l: 'Tiendas activas' },
                { v: '99.9%', l: 'Uptime garantizado' },
                { v: '24/7', l: 'Soporte técnico' },
                { v: '1M+', l: 'Ventas procesadas' },
              ].map((s, i) => (
                <Reveal key={s.l} delay={i * 0.08}>
                  <div className="rounded-[24px] border border-border bg-card p-5 shadow-soft transition-transform duration-300 hover:-translate-y-1 sm:p-6">
                    <div className="font-heading text-4xl font-black tracking-tight text-primary sm:text-5xl">{s.v}</div>
                    <div className="mt-2 text-sm font-medium text-muted-foreground">{s.l}</div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PLANES */}
      {planes.length > 0 && (
        <section id="planes" className="relative scroll-mt-16 px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
          <SectionHeader label="Planes" title={<>Un plan para cada <span className="text-primary">tienda</span></>}
            subtitle={`Empieza con ${diasPrueba} días gratis, sin tarjeta. Paga en línea con tarjeta, PSE o Nequi y cambia de plan cuando quieras.`} />
          <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-3">
            {planes.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.08} className="h-full">
                <TarjetaPlan
                  plan={p}
                  accion={
                    <Button className="h-12 w-full" variant={p.destacado ? 'default' : 'outline'} onClick={() => onRegistro(p.id)}>
                      Probar {diasPrueba} días gratis
                    </Button>
                  }
                />
              </Reveal>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-muted-foreground">Pagando 12 meses te regalamos 2. Precios en pesos colombianos.</p>
        </section>
      )}

      {/* 6. TESTIMONIOS */}
      <section id="testimonios" className="bg-fade-muted relative scroll-mt-0 py-32 sm:py-40">
        <div className="bg-dots mask-fade-y pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader label="Testimonios" title="Lo que dicen nuestros clientes" subtitle="Dueños de negocios de todos los tamaños confían en MiTienda para operar su día a día de forma eficiente." />
          <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-3">
            {[
              { q: '"Implementar este sistema fue un antes y un después. Ya no pierdo horas cuadrando la caja al final del día. Todo es exacto y muy rápido de usar."', n: 'María Jiménez', s: 'Minimarket "El Sol"', i: 'MJ' },
              { q: '"Lo que más me gusta es el control de inventario en vivo. Ya no tengo que adivinar qué me falta comprar al proveedor, el sistema me lo dice."', n: 'Carlos Romero', s: 'Abarrotes "Don Carlos"', i: 'CR', featured: true },
              { q: '"Es tan fácil que mis empleados nuevos lo aprenden a usar el primer día. Las estadísticas que me da son buenísimas para saber qué se vende más."', n: 'Ana Vargas', s: 'Bodega "Central"', i: 'AV' },
            ].map((t, idx) => (
              <Reveal key={t.n} delay={idx * 0.1}>
                <div className={cn(
                  'relative flex flex-col overflow-hidden rounded-[32px] p-7 transition-all duration-300 hover:-translate-y-1.5 sm:p-8',
                  t.featured ? 'bg-ink text-ink-foreground shadow-lift md:py-12 dark:ring-1 dark:ring-ink-foreground/10' : 'border border-border bg-card shadow-soft'
                )}>
                  {t.featured && <div className="ink-glow pointer-events-none absolute inset-0" />}
                  <div className={cn('relative mb-6 flex gap-0.5', t.featured ? 'text-lime' : 'text-primary')}>
                    {[1, 2, 3, 4, 5].map(star => <Star key={star} className="size-4 fill-current" />)}
                  </div>
                  <p className={cn('relative mb-8 text-[17px] leading-relaxed font-medium', !t.featured && 'text-foreground/85')}>{t.q}</p>
                  <div className="relative mt-auto flex items-center gap-3">
                    <div className={cn('flex size-12 items-center justify-center rounded-full font-heading font-black', t.featured ? 'bg-lime text-lime-foreground' : 'bg-ink text-lime')}>{t.i}</div>
                    <div>
                      <div className="font-bold">{t.n}</div>
                      <div className={cn('text-sm', t.featured ? 'text-ink-foreground/60' : 'text-muted-foreground')}>{t.s}</div>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CONTACTO (sección oscura) */}
      <section id="contacto" className="bg-fade-ink relative scroll-mt-0 overflow-hidden py-32 text-ink-foreground sm:py-40">
        <div className="ink-glow mask-fade-y pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader dark label="Contacto" title="Contáctanos" subtitle="¿Tienes preguntas o quieres una demostración? Escríbenos y te respondemos el mismo día." />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: <MapPin />, t: 'Dirección', d: CONTACT.address, link: { href: mapsUrl, label: 'Ver en Google Maps' } },
              { icon: <Clock />, t: 'Horario', d: CONTACT.hours },
              { icon: <Phone />, t: 'Teléfono / WhatsApp', d: CONTACT.phone, link: { href: `https://wa.me/${CONTACT.whatsapp}`, label: 'Escribir por WhatsApp' } },
              { icon: <Mail />, t: 'Email', d: CONTACT.email, link: { href: `mailto:${CONTACT.email}`, label: 'Enviar correo' } },
            ].map((c, i) => (
              <Reveal key={c.t} delay={i * 0.08}>
                <div className="group h-full rounded-[28px] border border-ink-foreground/10 bg-ink-foreground/5 p-6 transition-all duration-300 hover:-translate-y-1 hover:bg-ink-foreground/[0.08]">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-lime text-lime-foreground [&_svg]:size-5">{c.icon}</div>
                  <h3 className="mt-5 font-heading text-lg font-black">{c.t}</h3>
                  <p className="mt-1 text-sm break-words text-ink-foreground/70">{c.d}</p>
                  {c.link && (
                    <a href={c.link.href} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-lime hover:underline">
                      {c.link.label} <ArrowUpRight className="size-4" />
                    </a>
                  )}
                </div>
              </Reveal>
            ))}
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Reveal>
              <div className="flex h-full flex-col justify-between gap-6 rounded-[32px] bg-card p-6 text-card-foreground shadow-lift sm:p-8">
                <div>
                  <IconTile icon={<Send />} tone="primary" size="lg" />
                  <h3 className="mt-5 font-heading text-2xl font-black tracking-tight">Envíanos un mensaje</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Cuéntanos sobre tu negocio y te contactaremos pronto, normalmente el mismo día.</p>
                </div>
                <Button type="button" variant="lime" size="lg" className="h-14 w-full text-base" onClick={() => setContactOpen(true)}>
                  <Send className="size-5" /> Escribir mensaje
                </Button>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="relative h-full min-h-[360px] overflow-hidden rounded-[32px] border border-ink-foreground/10 shadow-lift">
                <iframe
                  title="Mapa de ubicación"
                  src={`https://www.google.com/maps?q=${encodeURIComponent(CONTACT.mapQuery)}&z=15&output=embed`}
                  className="absolute inset-0 h-full w-full grayscale-[0.4] dark:[filter:invert(0.9)_hue-rotate(180deg)_grayscale(0.3)]"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <div className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-ink/85 px-3.5 py-2 text-xs font-semibold backdrop-blur-md">
                  <MapPin className="size-3.5 text-lime" /> {CONTACT.address}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 8. BANNER FINAL (CTA) */}
      <section className="px-4 py-24 sm:px-6 sm:py-28 lg:px-8">
        <Reveal>
          <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 overflow-hidden rounded-[40px] bg-gradient-to-br from-ink via-ink to-blue-100 dark:to-[#1E3A78] p-8 text-ink-foreground shadow-lift sm:p-14 lg:flex-row lg:items-center dark:ring-1 dark:ring-ink-foreground/10">
            <div className="relative max-w-2xl">
              <h2 className="font-heading text-4xl leading-[1.05] font-black tracking-tight md:text-5xl">
                ¿Listo para transformar tu <span className="text-lime">negocio</span>?
              </h2>
              <p className="mt-4 text-lg text-ink-foreground/70">
                Únete a miles de tiendas que ya optimizaron sus operaciones con nuestro sistema de Punto de Venta.
              </p>
            </div>
            <div className="relative flex w-full flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col xl:flex-row">
              <Button onClick={onLoginClick} variant="lime" size="lg" className="h-14 pr-2 pl-7 text-base">
                Ingresar al sistema
                <span className="flex size-10 items-center justify-center rounded-full bg-ink text-lime"><ArrowRight className="size-5" /></span>
              </Button>
              <Button variant="outline" size="lg" className={cn('h-14 px-7 text-base', darkOutline)}
                onClick={() => setContactOpen(true)}>
                Contactar Ventas
              </Button>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Ventanas (modales) de los formularios */}
      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Send />} tone="primary" /></div>
            <DialogTitle>Envíanos un mensaje</DialogTitle>
            <DialogDescription>Completa el formulario y te contactaremos pronto.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleContact} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre" htmlFor="c-name">
                <Input id="c-name" required maxLength={120} autoFocus value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Tu nombre" />
              </Field>
              <Field label="Correo" htmlFor="c-email">
                <Input id="c-email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="tu@correo.com" />
              </Field>
            </div>
            <Field label="Mensaje" htmlFor="c-msg">
              <textarea
                id="c-msg" required maxLength={3000} rows={5} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })}
                placeholder="Cuéntanos sobre tu negocio..."
                className="w-full resize-none rounded-[18px] border border-input bg-muted/45 px-4 py-3 text-sm outline-none transition-all placeholder:text-muted-foreground/80 focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/15"
              />
            </Field>
            <DialogFooter className="mt-2">
              <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
              <Button type="submit" disabled={enviando}><Send /> Enviar mensaje</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={subscribeOpen} onOpenChange={setSubscribeOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Mail />} tone="primary" /></div>
            <DialogTitle>Suscríbete</DialogTitle>
            <DialogDescription>Novedades y consejos para tu tienda, una vez al mes.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubscribe} className="flex flex-col gap-4">
            <Field label="Correo" htmlFor="sub-email">
              <Input id="sub-email" type="email" required autoFocus value={subEmail} onChange={e => setSubEmail(e.target.value)} placeholder="tu@correo.com" />
            </Field>
            <DialogFooter className="mt-2">
              <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
              <Button type="submit" disabled={enviando}>Suscribirme</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 9. FOOTER */}
      <footer className="bg-fade-ink-top pt-16 text-ink-foreground">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-16 pb-10 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.5fr] lg:px-8">
          <div>
            <BrandMark inverted subtitle="Sistema POS" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-ink-foreground/60">
              Plataforma de Punto de Venta e Inventario para tiendas de barrio, minimercados y bodegas.
            </p>
          </div>
          {[
            { t: 'Producto', links: [['Características', '#features'], ['Vista previa', '#preview'], ['Ingresar', '#']] },
            { t: 'Compañía', links: [['Nosotros', '#about'], ['Testimonios', '#testimonios'], ['Contacto', '#contacto']] },
            { t: 'Legal', links: [['Términos', '#'], ['Privacidad', '#'], ['Cookies', '#']] },
          ].map(col => (
            <div key={col.t}>
              <p className="text-[11px] font-bold tracking-[0.18em] text-ink-foreground/45 uppercase">{col.t}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <a
                      href={href}
                      onClick={label === 'Ingresar' ? (e) => { e.preventDefault(); onLoginClick(); } : href === '#' ? (e) => { e.preventDefault(); toast.info(label + ': documento en preparación', { description: 'Si lo necesitas, escríbenos desde la sección Contacto.' }); } : undefined}
                      className="text-sm text-ink-foreground/75 transition-colors hover:text-lime"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="text-[11px] font-bold tracking-[0.18em] text-ink-foreground/45 uppercase">Suscríbete</p>
            <p className="mt-4 text-sm text-ink-foreground/60">Novedades y consejos para tu tienda, una vez al mes.</p>
            <Button type="button" variant="lime" className="mt-4 h-11 pr-1.5 pl-5" onClick={() => setSubscribeOpen(true)}>
              Suscribirme
              <span className="flex size-8 items-center justify-center rounded-full bg-ink text-lime"><ArrowRight className="size-4" /></span>
            </Button>
          </div>
        </div>
        <div className="relative before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-ink-foreground/15 before:to-transparent">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6 lg:px-8">
            <p className="text-sm text-ink-foreground/50">© {new Date().getFullYear()} MiTienda · Todos los derechos reservados.</p>
            <div className="flex items-center gap-2">
              {[
                { icon: <Instagram />, label: 'Instagram' },
                { icon: <Facebook />, label: 'Facebook' },
                { icon: <Youtube />, label: 'YouTube' },
                { icon: <Phone />, label: 'WhatsApp', href: `https://wa.me/${CONTACT.whatsapp}` },
              ].map(s => (
                <a key={s.label} href={'href' in s ? s.href : '#'} target={'href' in s ? '_blank' : undefined} rel="noreferrer" aria-label={s.label} onClick={'href' in s ? undefined : (e) => { e.preventDefault(); toast.info('Muy pronto estaremos en ' + s.label); }} className="flex size-10 items-center justify-center rounded-full border border-ink-foreground/10 bg-ink-foreground/5 text-ink-foreground/70 transition-colors hover:bg-lime hover:text-lime-foreground [&_svg]:size-4">
                  {s.icon}
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
