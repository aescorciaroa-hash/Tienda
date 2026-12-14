// Prepara el recibo
import { Store } from 'lucide-react';
import { Config } from '../types';

export type TicketLinea = { name: string; quantity: number; price: number };

const money = (n: number) => `$${n.toLocaleString('es-CO', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/** Logo de la app (igual al de la barra lateral), con colores fijos para que se imprima bien */
function Logo({ size = 44 }: { size?: number }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center bg-[#1F5BD6] text-white shadow-[0_8px_20px_-8px_rgba(31,91,214,0.6)]"
      style={{ width: size, height: size, borderRadius: size * 0.3, printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      <Store style={{ width: size * 0.5, height: size * 0.5 }} strokeWidth={2.2} />
    </div>
  );
}

/** Código de barras decorativo, siempre igual para el mismo número de factura */
function CodigoBarras({ texto }: { texto: string }) {
  let x = 0;
  const barras: { x: number; w: number }[] = [];
  const semilla = texto + texto.split('').reverse().join('');
  for (let i = 0; i < semilla.length * 3 && x < 190; i++) {
    const c = semilla.charCodeAt(i % semilla.length) + i * 7;
    const w = (c % 3) + 1;
    barras.push({ x, w });
    x += w + ((c >> 2) % 3) + 1;
  }
  return (
    <svg viewBox={`0 0 ${x} 40`} className="h-10 w-[200px]" preserveAspectRatio="none" aria-hidden>
      {barras.map((b, i) => <rect key={i} x={b.x} y={0} width={b.w} height={40} fill="#0D1424" />)}
    </svg>
  );
}

/** Ticket térmico de venta. Se arma con los datos de Configuración. */
export function Ticket({
  config,
  lineas,
  numero,
  operador,
  fecha = new Date(),
  id,
}: {
  config: Config;
  lineas: TicketLinea[];
  numero: string;
  operador?: string;
  fecha?: Date;
  id?: string;
}) {
  const total = lineas.reduce((s, l) => s + l.price * l.quantity, 0);
  const unidades = lineas.reduce((s, l) => s + l.quantity, 0);
  const base = config.mostrarIva ? total / (1 + config.porcentajeIva / 100) : total;
  const iva = total - base;
  const nombre = config.nombreTienda || 'Mi Tienda';
  const contacto = [config.direccion, config.telefono && `Tel. ${config.telefono}`, config.email].filter(Boolean);

  // Borde dentado de papel térmico (arriba y abajo)
  const dientes = 'bg-[radial-gradient(circle_at_6px_6px,transparent_5.5px,white_6px)] bg-[length:12px_12px]';

  return (
    <div
      id={id}
      className="relative z-10 mx-auto w-full max-w-[320px] shrink-0 select-none font-sans text-[#121A2B] drop-shadow-[0_18px_30px_rgba(13,20,36,0.18)]"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      <div className={`h-3 w-full rotate-180 ${dientes}`} />
      <div className="bg-white px-6 pt-4 pb-5">
        {/* Encabezado con logo */}
        <div className="flex flex-col items-center text-center">
          {config.logo
            ? <img src={config.logo} alt={nombre} className="max-h-16 max-w-[160px] object-contain" />
            : <Logo />}
          <h3 className="mt-3 text-[17px] leading-tight font-black tracking-tight break-words">{nombre}</h3>
          {config.nit && <p className="mt-1 text-[10px] font-semibold tracking-wide text-[#5D6880]">NIT {config.nit}</p>}
          {contacto.length > 0 && (
            <p className="mt-1 text-[10px] leading-relaxed break-words text-[#7A869C]">
              {contacto.map((c, i) => <span key={i} className="block">{c}</span>)}
            </p>
          )}
        </div>

        {/* Número de factura */}
        <div className="mt-5 flex items-center justify-between rounded-xl bg-[#EEF3FD] px-3.5 py-2.5">
          <span className="text-[9px] font-black tracking-[0.16em] text-[#1F5BD6] uppercase">Factura de venta</span>
          <span className="font-mono text-[12px] font-bold">{numero}</span>
        </div>

        {/* Datos de la venta */}
        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[10px]">
          <Dato label="Fecha" valor={fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })} />
          <Dato label="Hora" valor={fecha.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })} alinear="derecha" />
          {config.mostrarOperador && <Dato label="Atendió" valor={operador || 'Administrador'} />}
          <Dato label="Artículos" valor={`${unidades}`} alinear={config.mostrarOperador ? 'derecha' : 'izquierda'} />
        </div>

        {/* Productos */}
        <div className="mt-4 border-t border-dashed border-[#C9D1DE] pt-3">
          <div className="mb-2 flex justify-between text-[9px] font-black tracking-[0.14em] text-[#7A869C] uppercase">
            <span>Producto</span>
            <span>Valor</span>
          </div>
          <div className="min-h-[48px] space-y-2.5">
            {lineas.map((l, idx) => (
              <div key={idx} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[12px] leading-tight font-bold">{l.name}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-[#7A869C]">{l.quantity} × {money(l.price)}</p>
                </div>
                <span className="shrink-0 font-mono text-[12px] font-bold">{money(l.price * l.quantity)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Totales */}
        <div className="mt-4 space-y-1.5 border-t border-dashed border-[#C9D1DE] pt-3 text-[11px]">
          {config.mostrarIva && (
            <>
              <div className="flex justify-between text-[#5D6880]"><span>Subtotal</span><span className="font-mono">{money(Math.round(base))}</span></div>
              <div className="flex justify-between text-[#5D6880]"><span>IVA {config.porcentajeIva}%</span><span className="font-mono">{money(Math.round(iva))}</span></div>
            </>
          )}
          <div className="!mt-3 flex items-center justify-between rounded-xl bg-[#0D1424] px-4 py-3 text-white">
            <span className="text-[10px] font-black tracking-[0.16em] uppercase">Total</span>
            <span className="font-mono text-[18px] font-black">{money(total)}</span>
          </div>
        </div>

        {/* Código de barras */}
        {config.mostrarCodigoBarras && (
          <div className="mt-5 flex flex-col items-center">
            <CodigoBarras texto={numero} />
            <span className="mt-1 font-mono text-[9px] tracking-[0.3em] text-[#5D6880]">{numero}</span>
          </div>
        )}

        {/* Pie */}
        {config.mensajePie && (
          <p className="mt-4 text-center text-[11px] leading-relaxed font-semibold break-words whitespace-pre-line text-[#121A2B]">{config.mensajePie}</p>
        )}
        <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-[#EEF1F6] pt-3">
          <Logo size={16} />
          <span className="text-[9px] font-bold text-[#7A869C]">
            Generado con MiTienda<span className="text-[#1F5BD6]">PRO</span>
          </span>
        </div>
      </div>
      <div className={`h-3 w-full ${dientes}`} />
    </div>
  );
}

function Dato({ label, valor, alinear = 'izquierda' }: { label: string; valor: string; alinear?: 'izquierda' | 'derecha' }) {
  return (
    <div className={alinear === 'derecha' ? 'text-right' : ''}>
      <p className="text-[8.5px] font-bold tracking-[0.14em] text-[#9AA4B6] uppercase">{label}</p>
      <p className="mt-0.5 truncate font-semibold">{valor}</p>
    </div>
  );
}
