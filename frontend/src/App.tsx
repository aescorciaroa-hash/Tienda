// Elige qué pantalla mostrar
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { api } from './api';
import DashboardTabs from './components/DashboardTabs';
import PortalCliente from './components/PortalCliente';
import PanelPlataforma from './components/PanelPlataforma';
import Buscador from './components/Buscador';
import Registro from './components/Registro';
import PantallaRenovar from './components/PantallaRenovar';
import Login from './components/Login';
import Landing from './components/Landing';
import { StoreProvider, useStore } from './store';
import { Toaster } from '@/components/ui/sonner';
import { ThemeProvider } from './components/theme-provider';

/**
 * Regreso desde Wompi: la pasarela devuelve a /pago?id=<transacción>.
 * Se confirma el pago con el servidor (que lo consulta directamente a Wompi) y se limpia la dirección.
 */
function useRetornoPago() {
  const { state, refrescarSesion } = useStore();
  const hecho = useRef(false);
  useEffect(() => {
    const url = new URL(window.location.href);
    const id = url.searchParams.get('id');
    if (hecho.current || url.pathname !== '/pago' || !id || state.currentUser?.role !== 'admin') return;
    hecho.current = true;
    window.history.replaceState(null, '', '/');
    api.post<{ estado: string }>('/suscripcion/confirmar', { id })
      .then(async (r) => {
        if (r.estado === 'aprobado') {
          toast.success('¡Pago aprobado! Tu suscripción quedó al día.');
          await refrescarSesion();
        } else if (r.estado === 'rechazado') {
          toast.error('El pago fue rechazado. No se hizo ningún cobro.');
        } else {
          toast.info('Tu pago está en proceso. Se activará solo cuando Wompi lo apruebe.');
        }
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : 'No se pudo confirmar el pago'));
  }, [state.currentUser, refrescarSesion]);
}

function AppContent() {
  const { state } = useStore();
  const [showLogin, setShowLogin] = useState(false);
  const [showBuscador, setShowBuscador] = useState(false);
  const [registro, setRegistro] = useState<{ plan: string | null } | null>(null);
  useRetornoPago();

  if (state.currentUser) {
    if (state.currentUser.role === 'superadmin') return <PanelPlataforma />;
    if (state.currentUser.role === 'admin' && state.currentUser.suscripcionVencida) return <PantallaRenovar />;
    return state.currentUser.role === 'customer' ? <PortalCliente /> : <DashboardTabs />;
  }

  if (showLogin) {
    return (
      <div className="flex-1 w-full h-full overflow-y-auto">
        <Login onBack={() => setShowLogin(false)} />
      </div>
    );
  }

  if (registro) {
    return <Registro planInicial={registro.plan} onBack={() => setRegistro(null)} onLoginClick={() => { setRegistro(null); setShowLogin(true); }} />;
  }

  if (showBuscador) {
    return (
      <Buscador
        onBack={() => setShowBuscador(false)}
        onLoginClick={() => { setShowBuscador(false); setShowLogin(true); }}
        onRegistro={() => { setShowBuscador(false); setRegistro({ plan: null }); }}
      />
    );
  }

  return (
    <div className="flex-1 w-full h-full overflow-y-auto">
      <Landing onLoginClick={() => setShowLogin(true)} onBuscarClick={() => setShowBuscador(true)} onRegistro={(plan) => setRegistro({ plan })} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <StoreProvider>
        <div className="h-screen max-h-screen w-full bg-background flex flex-col overflow-hidden font-sans">
          <AppContent />
        </div>
        <Toaster />
      </StoreProvider>
    </ThemeProvider>
  );
}
