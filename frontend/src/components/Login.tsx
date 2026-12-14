// Inicio de sesión
import React, { useState } from 'react';
import { useStore } from '../store';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ShieldCheck, User, Lock, EyeOff, Eye, ArrowRight, ArrowLeft, ShoppingCart, Package, BarChart3 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { ThemeToggle } from './ThemeToggle';
import { BrandMark, Eyebrow } from '@/components/ui/kit';
import { toast } from 'sonner';

const LOGIN_IMAGE = 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80';

export default function Login({ onBack }: { onBack?: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [recordar, setRecordar] = useState(true);
  const { login } = useStore();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError('');
      await login(username, password, recordar);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Credenciales incorrectas');
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f6f6f4] px-3 py-4 font-sans sm:px-6 sm:py-8 dark:bg-background">
      <div className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:radial-gradient(#d6d3d1_1px,transparent_1px)] [background-size:22px_22px] dark:opacity-[0.08]" />

      <div className="relative z-10 m-auto grid w-full max-w-[1040px] overflow-hidden rounded-[36px] bg-card shadow-[0_30px_80px_-24px_rgba(0,0,0,0.20)] lg:min-h-[640px] lg:grid-cols-2 dark:shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)] dark:ring-1 dark:ring-white/5">

        {/* Lado izquierdo: marca */}
        <div className="relative hidden flex-col overflow-hidden bg-ink p-12 text-ink-foreground lg:flex">
          <div className="ink-glow pointer-events-none absolute inset-0" />
          <div className="relative flex flex-1 flex-col">
            <BrandMark inverted subtitle="Sistema POS" />

            <div className="mt-12">
              <h1 className="font-heading text-[44px] leading-[1.05] font-black tracking-tight">
                El futuro del control de tiendas <span className="text-lime">inteligente</span>
              </h1>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-foreground/70">
                Gestione de forma integral sus existencias, ventas y finanzas. Agilice el cobro para sus clientes y mantenga el control total de su negocio en tiempo real.
              </p>
            </div>

            <div className="relative mt-8 min-h-[180px] flex-1 overflow-hidden rounded-[24px] ring-1 ring-ink-foreground/10">
              <img src={LOGIN_IMAGE} alt="Punto de venta" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/20 to-transparent" />
              <div className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl border border-ink-foreground/10 bg-ink/80 p-3 backdrop-blur-md">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-lime text-lime-foreground">
                  <ShieldCheck className="size-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold">Control de Inventario & Stock</h4>
                  <p className="text-xs text-ink-foreground/65">Monitoreo activo local y facturación veloz para su negocio.</p>
                </div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                { icon: <ShoppingCart />, t: 'Ventas', s: 'Cobro rápido' },
                { icon: <Package />, t: 'Inventario', s: 'Stock en vivo' },
                { icon: <BarChart3 />, t: 'Reportes', s: 'Métricas clave' },
              ].map(f => (
                <div key={f.t} className="rounded-2xl border border-ink-foreground/10 bg-ink-foreground/5 p-3">
                  <div className="text-lime [&_svg]:size-4">{f.icon}</div>
                  <p className="mt-2 text-sm font-bold">{f.t}</p>
                  <p className="text-[11px] text-ink-foreground/55">{f.s}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Lado derecho: formulario */}
        <div className="relative flex flex-col bg-card p-6 sm:p-10 lg:p-12">
          <div className="flex items-center justify-between gap-3">
            {onBack ? (
              <Button variant="outline" size="sm" onClick={onBack} type="button">
                <ArrowLeft /> Volver
              </Button>
            ) : <span />}
            <ThemeToggle />
          </div>

          <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">
            <BrandMark className="mb-8 lg:hidden" subtitle="Sistema POS" />
            <Eyebrow>Bienvenido de nuevo</Eyebrow>
            <h2 className="mt-2 font-heading text-[34px] leading-tight font-black tracking-tight">Iniciar Sesión</h2>
            <p className="mt-1.5 text-[15px] text-muted-foreground">Ingresa tus credenciales para continuar</p>

            <form onSubmit={handleLogin} className="mt-8 space-y-5">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-[13px] font-semibold text-foreground/85">Nombre de Usuario</Label>
                <div className="group relative">
                  <User className="absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                  <Input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ej. admin"
                    className="h-12 pl-11 text-[15px]"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-[13px] font-semibold text-foreground/85">Contraseña</Label>
                  <a
                    href="#"
                    onClick={(e) => { e.preventDefault(); toast.info('Pídele al administrador que te asigne una nueva contraseña', { description: 'Lo hace desde Administración → Empleados → Editar.' }); }}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    ¿Olvidaste tu contraseña?
                  </a>
                </div>
                <div className="group relative">
                  <Lock className="absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={showPassword ? "Tu contraseña" : "••••••••"}
                    className={`h-12 pr-12 pl-11 text-[15px] ${!showPassword && password ? 'font-mono tracking-widest' : ''}`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute top-1/2 right-3 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none"
                  >
                    {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <Checkbox id="remember" checked={recordar} onCheckedChange={(v) => setRecordar(!!v)} />
                <label
                  htmlFor="remember"
                  className="cursor-pointer text-sm font-medium text-muted-foreground select-none"
                >
                  Recordar mi sesión en este equipo
                </label>
              </div>

              {error && (
                <div className="rounded-2xl bg-destructive/10 p-3 text-center text-sm font-medium text-destructive">
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" variant="ink" className="h-[52px] w-full justify-between pr-2 pl-6 text-[15px]">
                Entrar al Sistema
                <span className="flex size-9 items-center justify-center rounded-full bg-white/20 text-white">
                  <ArrowRight className="size-[18px]" />
                </span>
              </Button>
            </form>

            <div className="mt-8 rounded-2xl bg-muted/60 p-4 text-center">
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                ¿Aún no tienes una cuenta en el sistema?<br/>
                <a
                  href="#"
                  onClick={(e) => { e.preventDefault(); toast.info('Las cuentas las crea el administrador', { description: 'Pídele que te registre desde Administración → Empleados.' }); }}
                  className="font-bold text-foreground underline-offset-2 hover:underline"
                >Contacta al administrador</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
