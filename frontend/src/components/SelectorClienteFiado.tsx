// Elige a quién fiar
import { useState } from 'react';
import { Check, UserPlus, AlertTriangle } from 'lucide-react';
import { useStore } from '../store';
import { SearchInput } from '@/components/ui/kit';
import { cn } from '@/lib/utils';

const dinero = (n: number) => `$${n.toLocaleString('es-CO')}`;
const iniciales = (n: string) => n.trim().split(/\s+/).slice(0, 2).map(x => x[0]?.toUpperCase()).join('');

/** Buscador de clientes del cuaderno para fiar desde la Caja (permite crear uno nuevo ahí mismo) */
export function SelectorClienteFiado({ clienteId, onChange, total }: {
  clienteId: string | null;
  onChange: (id: string | null) => void;
  total: number;
}) {
  const { state, addCustomer } = useStore();
  const [busqueda, setBusqueda] = useState('');
  const [creando, setCreando] = useState(false);
  const clientes = state.customerDebts ?? [];
  const q = busqueda.trim().toLowerCase();
  const lista = clientes.filter(c => c.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  const existeExacto = clientes.some(c => c.name.toLowerCase() === q);
  const elegido = clientes.find(c => c.id === clienteId);
  const limite = state.config.limiteFiado;

  const crear = async () => {
    if (!busqueda.trim()) return;
    setCreando(true);
    try {
      const nuevo = await addCustomer({ name: busqueda.trim() });
      onChange(nuevo.id);
      setBusqueda('');
    } catch { /* el error ya se mostró */ } finally { setCreando(false); }
  };

  return (
    <div className="space-y-2.5">
      <SearchInput placeholder="Buscar o escribir nombre del cliente..." value={busqueda} onChange={e => setBusqueda(e.target.value)} autoFocus />
      <div className="thin-scrollbar max-h-[220px] space-y-1.5 overflow-y-auto pr-1">
        {lista.map(c => {
          const activo = c.id === clienteId;
          return (
            <button key={c.id} type="button" onClick={() => onChange(activo ? null : c.id)}
              className={cn('flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition-all',
                activo ? 'border-primary bg-primary/5 ring-4 ring-primary/10' : 'border-transparent bg-muted/45 hover:border-border hover:bg-card')}>
              <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl font-heading text-xs font-black',
                activo ? 'bg-primary text-white' : 'bg-card text-foreground/70 ring-1 ring-border')}>
                {activo ? <Check className="size-4" /> : iniciales(c.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{c.name}</span>
                <span className="block text-xs text-muted-foreground">{c.amount > 0 ? `Debe ${dinero(c.amount)}` : 'Al día'}</span>
              </span>
            </button>
          );
        })}
        {q && !existeExacto && (
          <button type="button" onClick={crear} disabled={creando}
            className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-border p-2.5 text-left text-sm font-bold text-primary transition-colors hover:border-primary/50 hover:bg-primary/5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10"><UserPlus className="size-4" /></span>
            {creando ? 'Creando…' : `Nuevo cliente: “${busqueda.trim()}”`}
          </button>
        )}
        {!q && lista.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">Escribe el nombre para crear el primer cliente.</p>
        )}
      </div>
      {elegido && (
        <div className="flex items-center justify-between rounded-2xl bg-muted/60 px-4 py-3 text-sm">
          <span className="text-muted-foreground">{elegido.name} quedará debiendo</span>
          <span className="font-heading text-lg font-black tabular-nums">{dinero(elegido.amount + total)}</span>
        </div>
      )}
      {elegido && limite > 0 && elegido.amount + total > limite && (
        <p className="flex items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
          <AlertTriangle className="size-4 shrink-0" /> Supera el límite de fiado ({dinero(limite)}).
        </p>
      )}
    </div>
  );
}
