// Muestra productos en caja
import { Package } from 'lucide-react';
import { Pill } from '@/components/ui/kit';
import { cn } from '@/lib/utils';

export const dinero = (n: number) => `$${n.toLocaleString('es-CO', { maximumFractionDigits: 2 })}`;

/** Foto del producto, o sus iniciales si no tiene */
export function FotoProducto({ imagen, nombre, className }: { imagen?: string; nombre: string; className?: string }) {
  const iniciales = nombre.trim().split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase()).join('');
  return (
    <div className={cn('flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-primary/15 to-primary/5 text-primary ring-1 ring-border', className)}>
      {imagen
        ? <img src={imagen} alt={nombre} className="size-full object-cover" />
        : iniciales
          ? <span className="font-heading text-sm font-black">{iniciales}</span>
          : <Package className="size-5" />}
    </div>
  );
}

/** Fila de producto tal como se ve en la Caja de Cobro (también se usa como vista previa) */
export function ProductoVentaFila({
  nombre,
  categoria,
  precio,
  stock,
  imagen,
  stockMinimo,
  seleccionado = false,
  onClick,
}: {
  nombre: string;
  categoria?: string;
  precio: number;
  stock: number;
  imagen?: string;
  stockMinimo: number;
  seleccionado?: boolean;
  onClick?: () => void;
}) {
  const critico = stock <= stockMinimo;
  const bajo = !critico && stock <= stockMinimo * 3;
  return (
    <div
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 rounded-2xl border p-2.5 pr-3 transition-all',
        onClick && 'cursor-pointer',
        seleccionado
          ? 'border-primary bg-primary/5 ring-4 ring-primary/10'
          : 'border-transparent bg-muted/45 hover:border-border hover:bg-card'
      )}
    >
      <FotoProducto imagen={imagen} nombre={nombre} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold">{nombre || <span className="text-muted-foreground">Nombre del producto</span>}</div>
        <div className="mt-0.5 truncate text-xs text-muted-foreground">
          {categoria || 'General'} · Stock: <span className="font-semibold text-foreground/80 tabular-nums">{stock} u</span>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <div className="font-heading text-sm font-black text-primary tabular-nums">{dinero(precio)}</div>
        {critico ? (
          <Pill tone="danger" className="h-5 px-2 text-[10px]">Crítico</Pill>
        ) : bajo ? (
          <Pill tone="warning" className="h-5 px-2 text-[10px]">Stock Bajo</Pill>
        ) : (
          <Pill tone="success" className="h-5 px-2 text-[10px]">Abundante</Pill>
        )}
      </div>
    </div>
  );
}
