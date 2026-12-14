// Registro de tiendas
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Gift, Loader2, ShieldCheck, Store, UserRound } from 'lucide-react';
import { api } from '../api';
import { useStore } from '../store';
import type { Plan, User } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BrandMark, Field } from '@/components/ui/kit';
import { ThemeToggle } from './ThemeToggle';
import { TarjetaPlan } from './Suscripcion';
import { Turnstile } from '@/components/ui/turnstile';
import { cn } from '@/lib/utils';

/** Registro de una tienda nueva: elige plan → datos de la tienda → cuenta del dueño. Empieza con prueba gratis. */
export default function Registro({ planInicial, onBack, onLoginClick }: { planInicial?: string | null; onBack: () => void; onLoginClick: () => void }) {
  const { iniciarSesion } = useStore();
  const [planes, setPlanes] = useState<Plan[]>([]);
  const [diasPrueba, setDiasPrueba] = useState(14);
  const [paso, setPaso] = useState<1 | 2>(planInicial ? 2 : 1);
  const [planId, setPlanId] = useState<string | null>(planInicial ?? null);
  const [tienda, setTienda] = useState({ nombre: '', ciudad: '', telefono: '', direccion: '' });
  const [admin, setAdmin] = useState({ name: '', username: '', password: '' });
  const [ver, setVer] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  // Verificación anti-robots
  const [llaveSitio, setLlaveSitio] = useState('');
  const [tokenHumano, setTokenHumano] = useState<string | null>(null);
  const [intento, setIntento] = useState(0); // cambia para reiniciar el widget tras un error
  const [sitioWeb, setSitioWeb] = useState(''); // trampa: campo invisible que solo llenan los robots
  const iniciadoEn = useRef(Date.now());

  useEffect(() => {
    api.get<{ planes: Plan[]; diasPrueba: number; turnstileSiteKey: string }>('/publico/planes')
      .then(r => { setPlanes(r.planes); setDiasPrueba(r.diasPrueba); setLlaveSitio(r.turnstileSiteKey); setPlanId(id => id ?? r.planes.find(p => p.destacado)?.id ?? r.planes[0]?.id ?? null); })
      .catch((e) => setError(e instanceof Error ? e.message : 'No se pudieron cargar los planes'));
  }, []);

  const plan = planes.find(p => p.id === planId);

  const registrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError('');
    try {
      const r = await api.post<{ token: string; usuario: User }>('/publico/registro', {
        planId, tienda, admin, verificacion: tokenHumano, sitioWeb, iniciadoEn: iniciadoEn.current,
      });
      await iniciarSesion(r.token, r.usuario);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la tienda');
      setEnviando(false);
      // Cada verificación sirve una sola vez: se pide otra
      setTokenHumano(null);
      setIntento(n => n + 1);
    }
  };

  return (
    <div className="thin-scrollbar h-full w-full overflow-y-auto bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-card/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4 sm:h-20 sm:px-6">
          <Button variant="ghost" size="icon" className="size-10 rounded-xl" onClick={paso === 2 && !planInicial ? () => setPaso(1) : onBack} title="Volver"><ArrowLeft /></Button>
          <BrandMark className="flex-1" />
          <ThemeToggle className="size-10 rounded-xl" />
          <Button variant="outline" className="h-10 rounded-xl" onClick={onLoginClick}>Ya tengo cuenta</Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-success/10 px-4 py-1.5 text-sm font-bold text-success"><Gift className="size-4" /> {diasPrueba} días gratis, sin tarjeta</span>
          <h1 className="mt-4 font-heading text-3xl font-black tracking-tight sm:text-4xl">{paso === 1 ? 'Elige el plan para tu tienda' : 'Crea tu tienda'}</h1>
          <p className="mt-2 text-muted-foreground">{paso === 1 ? 'Puedes cambiar de plan cuando quieras desde tu panel.' : 'En un minuto tienes tu sistema listo para vender.'}</p>
        </div>

        {/* Pasos */}
        <div className="mx-auto mt-6 flex max-w-xs items-center gap-2">
          {[1, 2].map(n => (
            <div key={n} className={cn('h-1.5 flex-1 rounded-full transition-colors', paso >= n ? 'bg-primary' : 'bg-border')} />
          ))}
        </div>

        {error && <p className="mx-auto mt-6 max-w-2xl rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</p>}

        {paso === 1 ? (
          <div className="mt-8">
            <div className="grid gap-4 md:grid-cols-3">
              {planes.length === 0
                ? [0, 1, 2].map(i => <div key={i} className="h-96 animate-pulse rounded-[22px] bg-muted" />)
                : planes.map(p => <TarjetaPlan key={p.id} plan={p} elegido={p.id === planId} onElegir={() => setPlanId(p.id)} />)}
            </div>
            <div className="mt-8 flex justify-center">
              <Button size="lg" className="h-14 px-10 text-base" disabled={!planId} onClick={() => setPaso(2)}>
                Continuar con {plan?.nombre ?? 'el plan'} <ArrowRight />
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={registrar} className="mx-auto mt-8 grid max-w-4xl gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-6 rounded-[28px] border border-border bg-card p-6 shadow-soft sm:p-8">
              <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0">
                <label>Sitio web <input tabIndex={-1} autoComplete="off" value={sitioWeb} onChange={e => setSitioWeb(e.target.value)} name="sitio_web" /></label>
              </div>
              <fieldset className="space-y-4">
                <legend className="mb-4 flex items-center gap-2 font-heading text-lg font-bold"><Store className="size-5 text-primary" /> Tu tienda</legend>
                <Field label="Nombre de la tienda"><Input required autoFocus maxLength={80} value={tienda.nombre} onChange={e => setTienda({ ...tienda, nombre: e.target.value })} placeholder="Ej. Tienda Doña Rosa" /></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Ciudad"><Input required maxLength={60} value={tienda.ciudad} onChange={e => setTienda({ ...tienda, ciudad: e.target.value })} placeholder="Ej. Bogotá" /></Field>
                  <Field label="Teléfono / WhatsApp"><Input type="tel" required maxLength={40} value={tienda.telefono} onChange={e => setTienda({ ...tienda, telefono: e.target.value })} placeholder="Ej. 320 456 7890" /></Field>
                </div>
                <Field label="Dirección (opcional)"><Input maxLength={120} value={tienda.direccion} onChange={e => setTienda({ ...tienda, direccion: e.target.value })} placeholder="Ej. Calle 12 #34-56" /></Field>
              </fieldset>
              <fieldset className="space-y-4 border-t border-border pt-6">
                <legend className="mb-4 flex items-center gap-2 font-heading text-lg font-bold"><UserRound className="size-5 text-primary" /> Tu cuenta</legend>
                <Field label="Tu nombre"><Input required maxLength={80} value={admin.name} onChange={e => setAdmin({ ...admin, name: e.target.value })} placeholder="Ej. Rosa Martínez" /></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Usuario para entrar"><Input required maxLength={40} value={admin.username} onChange={e => setAdmin({ ...admin, username: e.target.value.replace(/\s/g, '').toLowerCase() })} placeholder="Ej. rosa.martinez" /></Field>
                  <Field label="Contraseña" hint="Mínimo 6 caracteres.">
                    <div className="relative">
                      <Input required minLength={6} type={ver ? 'text' : 'password'} value={admin.password} onChange={e => setAdmin({ ...admin, password: e.target.value })} className="pr-12" />
                      <button type="button" onClick={() => setVer(v => !v)} className="absolute top-1/2 right-3 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
                        {ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </Field>
                </div>
              </fieldset>
            </div>

            <aside className="h-fit space-y-4 rounded-[28px] border border-border bg-card p-6 shadow-soft lg:sticky lg:top-24">
              <p className="text-[11px] font-bold tracking-[0.14em] text-muted-foreground uppercase">Tu plan</p>
              <div className="flex items-center justify-between">
                <p className="font-heading text-2xl font-black">{plan?.nombre}</p>
                {!planInicial && <button type="button" onClick={() => setPaso(1)} className="text-sm font-bold text-primary hover:underline">Cambiar</button>}
              </div>
              <div className="space-y-2 rounded-2xl bg-muted/60 p-4 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Hoy pagas</span><strong className="text-success">$0</strong></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Después de {diasPrueba} días</span><strong>${plan?.precioMensual.toLocaleString('es-CO')}/mes</strong></div>
              </div>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                {['Sin tarjeta para empezar', 'Cancela cuando quieras', 'Pagas en línea con tarjeta, PSE o Nequi'].map(t => (
                  <li key={t} className="flex items-center gap-2"><Check className="size-4 text-success" /> {t}</li>
                ))}
              </ul>
              <div className="space-y-2 border-t border-border pt-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><ShieldCheck className="size-3.5 text-success" /> Verificación de seguridad</p>
                {llaveSitio && <Turnstile key={intento} siteKey={llaveSitio} onToken={setTokenHumano} />}
              </div>
              <Button type="submit" size="lg" className="h-14 w-full text-base" disabled={enviando || !planId || !tokenHumano}>
                {enviando ? <Loader2 className="animate-spin" /> : <>Crear mi tienda gratis <ArrowRight /></>}
              </Button>
            </aside>
          </form>
        )}
      </main>
    </div>
  );
}
