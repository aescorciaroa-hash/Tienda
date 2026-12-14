// Pantalla para renovar el plan
import { AlertTriangle, LogOut } from 'lucide-react';
import { useStore } from '../store';
import { Button } from '@/components/ui/button';
import { BrandMark } from '@/components/ui/kit';
import { ThemeToggle } from './ThemeToggle';
import { Suscripcion } from './Suscripcion';

/** Lo único que ve el administrador cuando la suscripción de su tienda está vencida */
export default function PantallaRenovar() {
  const { state, logout, refrescarSesion } = useStore();
  return (
    <div className="thin-scrollbar h-full w-full overflow-y-auto bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-card/80 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-5xl items-center gap-3 px-4 sm:px-6">
          <BrandMark className="flex-1" />
          <ThemeToggle className="size-10 rounded-xl" />
          <Button variant="outline" className="h-10 rounded-xl" onClick={logout}><LogOut /> Salir</Button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex items-start gap-4 rounded-[24px] border border-destructive/25 bg-destructive/10 p-5 sm:p-6">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-destructive text-white"><AlertTriangle className="size-5" /></span>
          <div>
            <h1 className="font-heading text-xl font-black tracking-tight sm:text-2xl">Hola {state.currentUser?.name?.split(' ')[0]}, tu suscripción venció</h1>
            <p className="mt-1 text-sm text-foreground/75">
              Tus productos, ventas y clientes están guardados y seguros. Renueva tu plan para que tú y tus empleados vuelvan a usar el sistema de inmediato.
            </p>
          </div>
        </div>
        <Suscripcion onPagado={refrescarSesion} />
      </main>
    </div>
  );
}
