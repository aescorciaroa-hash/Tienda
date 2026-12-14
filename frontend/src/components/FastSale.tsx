// Carrito y cobro
import { useState } from 'react';
import { useStore, CartItem } from '../store';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { ShoppingCart, Trash2, Printer, Ticket, Clock, ArrowLeftRight, PackageSearch, Plus, ReceiptText, Banknote, NotebookPen } from 'lucide-react';
import { SelectorClienteFiado } from './SelectorClienteFiado';
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from 'sonner';
import { IconTile, Pill, StepLabel, SearchInput, EmptyState, Eyebrow, MoneyInput, Segmented } from '@/components/ui/kit';
import { cn } from '@/lib/utils';
import { Ticket as TicketVenta } from './Ticket';
import { ProductoVentaFila } from './ProductoVenta';
import { formatoFactura } from '../types';

/** Abre el ticket en una ventana aparte (con los estilos de la app) y lanza la impresión */
function imprimirTicket(html: string | undefined) {
  if (!html) return;
  const w = window.open('', '_blank', 'width=420,height=680');
  if (!w) {
    toast.error('No se pudo abrir la impresión', { description: 'Permite las ventanas emergentes para este sitio.' });
    return;
  }
  const estilos = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(n => n.outerHTML).join('');
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Ticket</title>${estilos}
    <style>html,body{background:#fff!important;margin:0}body{display:flex;justify-content:center;padding:16px}
    @media print{body{padding:0}#ticket-pos{box-shadow:none!important;filter:none!important}}</style></head><body>${html}</body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => { w.print(); w.close(); }, 500);
}

const ticketHTML = () => document.getElementById('ticket-pos')?.outerHTML;

export default function FastSale() {
  const { state, registerSale, fiar } = useStore();
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<typeof state.inventory[0] | null>(null);
  const [addQuantity, setAddQuantity] = useState<string>('1');
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [cobrando, setCobrando] = useState(false);
  const [modoPago, setModoPago] = useState<'efectivo' | 'fiado'>('efectivo');
  const [clienteFiado, setClienteFiado] = useState<string | null>(null);
  const [fiando, setFiando] = useState(false);
  const [amountReceived, setAmountReceived] = useState<string>('');
  const [heldCarts, setHeldCarts] = useState<{id: string, time: string, cart: CartItem[]}[]>([]);

  const filteredInventory = state.inventory.filter(item =>
    item.name.toLowerCase().includes(search.toLowerCase()) ||
    (item.category && item.category.toLowerCase().includes(search.toLowerCase()))
  );

  const handleSelectProduct = (product: typeof state.inventory[0]) => {
    setSelectedProduct(product);
    setAddQuantity('1');
  };

  const handleAddToCart = () => {
    if (!selectedProduct) return;
    const qty = parseInt(addQuantity);
    if (isNaN(qty) || qty <= 0) {
      toast.error("Ingrese una cantidad válida");
      return;
    }

    const inCart = cart.find(c => c.product.id === selectedProduct.id)?.quantity || 0;
    const totalQty = inCart + qty;

    if (totalQty > selectedProduct.quantity) {
      toast.error("Stock insuficiente", { description: `Solo quedan ${selectedProduct.quantity - inCart} para añadir` });
      return;
    }

    setCart(prev => {
      const existing = prev.find(item => item.product.id === selectedProduct.id);
      if (existing) {
        return prev.map(item => item.product.id === selectedProduct.id ? { ...item, quantity: item.quantity + qty } : item);
      }
      return [...prev, { product: selectedProduct, quantity: qty }];
    });

    setSelectedProduct(null);
    setAddQuantity('1');
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const total = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);

  const calculateChange = () => {
    const received = parseFloat(amountReceived);
    if (isNaN(received)) return 0;
    return received - total;
  };

  // Fiar el carrito: queda anotado en el cuaderno del cliente (no entra dinero a la caja)
  const handleFiar = async () => {
    if (cart.length === 0 || !clienteFiado) return;
    setFiando(true);
    try {
      await fiar(clienteFiado, {
        productos: cart.map(c => ({ productId: c.product.id, quantity: c.quantity })),
        otros: [],
      });
      setCart([]);
      setSelectedProduct(null);
      setClienteFiado(null);
      setModoPago('efectivo');
      setIsCheckoutOpen(false);
    } catch {
      // el error ya se mostró; el carrito queda igual
    } finally {
      setFiando(false);
    }
  };

  const handleProcessSale = async () => {
    if (cobrando || fiando) return;
    if (cart.length === 0) {
      toast.error("El carrito está vacío");
      return;
    }
    const received = parseFloat(amountReceived);
    if (isNaN(received) || received < total) {
      toast.error("El monto recibido es inválido o insuficiente");
      return;
    }

    try {
      setCobrando(true);
      const previo = ticketHTML();
      const venta = await registerSale(cart, received, calculateChange());
      // El ticket impreso lleva el número real que asignó el servidor
      const copiaTicket = venta.numeroFactura ? previo?.split(numeroPrevio).join(venta.numeroFactura) : previo;
      toast.success("Venta procesada con éxito", {
        description: `Cambio a entregar: $${(venta.change ?? calculateChange()).toLocaleString('es-CO')}`,
        action: { label: 'Imprimir ticket', onClick: () => imprimirTicket(copiaTicket) },
        duration: 8000,
      });
      setCart([]);
      setSelectedProduct(null);
      setAmountReceived('');
      setIsCheckoutOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al procesar la venta");
    } finally {
      setCobrando(false);
    }
  };

  const handleHoldCart = () => {
    if (cart.length === 0) return;
    setHeldCarts(prev => [...prev, { id: `Turno ${prev.length + 1}`, time: new Date().toLocaleTimeString('es-CO', {timeStyle: 'short'}), cart }]);
    setCart([]);
    toast.success("Venta puesta en espera");
  };

  const handleResumeCart = (heldId: string) => {
    if (cart.length > 0) {
      toast.error("Termina la venta actual primero, o ponla en espera.");
      return;
    }
    const held = heldCarts.find(h => h.id === heldId);
    if(held) {
      setCart(held.cart);
      setHeldCarts(prev => prev.filter(h => h.id !== heldId));
      toast.success("Venta recuperada");
    }
  };

  // Número que tendrá la próxima factura (el definitivo lo asigna el servidor al cobrar)
  const numeroPrevio = formatoFactura(state.config, state.config.siguienteFactura);
  const money = (n: number) => `$${n.toLocaleString('es-CO', {maximumFractionDigits: 2})}`;
  const itemsInCart = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="thin-scrollbar grid h-full grid-cols-1 gap-3 overflow-y-auto text-foreground sm:gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:overflow-hidden">
      {/* IZQUIERDA: Secciones del POS */}
      <div className="flex flex-col gap-3 sm:gap-4 lg:h-full lg:min-h-0 lg:overflow-y-auto hide-scrollbar">
        {/* Encabezado */}
        <div className="flex shrink-0 flex-col items-start justify-between gap-3 rounded-[28px] border border-border bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:p-5">
          <div className="flex items-center gap-3">
            <IconTile icon={<ShoppingCart />} tone="ink" />
            <div>
              <h2 className="font-heading text-xl font-black tracking-tight">Caja de Cobro</h2>
              <p className="text-sm text-muted-foreground">Realice una venta y cobre en tiempo real</p>
            </div>
          </div>
          <Pill tone="success" dot>Listo para Operar</Pill>
        </div>

        {/* FILA SUPERIOR: selección y detalle */}
        <div className="grid shrink-0 grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
          {/* Sección 1: Productos */}
          <div className="flex h-[340px] flex-col overflow-hidden rounded-[28px] border border-border bg-card shadow-soft lg:h-[360px]">
            <div className="px-5 pt-5 pb-3">
              <StepLabel n="1">Seleccione un Producto</StepLabel>
            </div>
            <div className="flex min-h-0 flex-1 flex-col px-3 pb-3">
               <SearchInput
                 wrapperClassName="mx-2 mb-3"
                 placeholder="Buscar producto..."
                 value={search}
                 onChange={e => setSearch(e.target.value)}
               />
               <ScrollArea className="min-h-0 flex-1 px-2">
                 <div className="space-y-1.5 pb-1">
                   {filteredInventory.length === 0 && (
                     <EmptyState icon={<PackageSearch />} className="py-6">No se encontraron productos.</EmptyState>
                   )}
                   {filteredInventory.map(item => (
                     <ProductoVentaFila
                       key={item.id}
                       nombre={item.name}
                       categoria={item.category}
                       precio={item.price}
                       stock={item.quantity}
                       imagen={item.imagen}
                       stockMinimo={state.config.stockMinimo}
                       seleccionado={selectedProduct?.id === item.id}
                       onClick={() => handleSelectProduct(item)}
                     />
                   ))}
                 </div>
               </ScrollArea>
            </div>
          </div>

          {/* Sección 2: Detalle */}
          <div className="flex flex-col rounded-[28px] border border-border bg-card p-5 shadow-soft md:h-[340px] lg:h-[360px]">
            <StepLabel n="2">Detalle de Adición</StepLabel>
            <div className="mt-5 flex flex-1 flex-col gap-4">
              <div>
                <Label className="mb-2 block text-[13px] font-semibold text-foreground/85">Producto Elegido</Label>
                <div className={cn('flex h-11 items-center rounded-[14px] border px-4 text-sm', selectedProduct ? 'border-primary/30 bg-primary/5 font-semibold' : 'border-dashed border-border text-muted-foreground')}>
                  {selectedProduct ? <span className="truncate">{selectedProduct.name}</span> : 'Seleccione un producto...'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="mb-2 block text-[13px] font-semibold text-foreground/85">Precio Unitario</Label>
                  <div className="flex h-11 items-center rounded-[14px] bg-muted/60 px-4 font-heading text-lg font-black text-primary tabular-nums">
                    ${selectedProduct ? selectedProduct.price.toLocaleString('es-CO', {maximumFractionDigits: 2}) : '0'}
                  </div>
                </div>
                <div>
                  <Label className="mb-2 block text-[13px] font-semibold text-foreground/85">Cantidad</Label>
                  <Input
                    type="number"
                    min="1"
                    value={addQuantity}
                    onChange={e => setAddQuantity(e.target.value)}
                    disabled={!selectedProduct}
                    className="font-semibold tabular-nums"
                  />
                </div>
              </div>

              <Button
                size="lg"
                className="mt-auto w-full"
                disabled={!selectedProduct}
                onClick={handleAddToCart}
              >
                <Plus /> Agregar Producto
              </Button>
            </div>
          </div>
        </div>

        {/* Sección 3: Carrito */}
        <div className="flex min-h-[340px] flex-1 shrink-0 flex-col overflow-hidden rounded-[28px] border border-border bg-card shadow-soft">
          <div className="flex items-center justify-between px-5 pt-5 pb-4">
            <StepLabel n="3">Carrito de Ventas</StepLabel>
            <Pill tone="neutral">{itemsInCart} u</Pill>
          </div>
          <div className="flex min-h-0 flex-1 flex-col">
             <div className="h-0 min-h-[140px] flex-1 overflow-y-auto border-t border-border">
               <Table>
                 <TableHeader className="sticky top-0 z-10">
                   <TableRow className="hover:bg-transparent">
                     <TableHead className="w-[40%] pl-5">Producto</TableHead>
                     <TableHead>P. Unitario</TableHead>
                     <TableHead className="text-center">Cant.</TableHead>
                     <TableHead className="w-[20%] text-right">Total</TableHead>
                     <TableHead className="w-16 pr-5 text-center">Acc</TableHead>
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {cart.length === 0 ? (
                     <TableRow className="border-0 hover:bg-transparent">
                       <TableCell colSpan={5} className="h-[120px] text-center text-sm text-muted-foreground">
                         El carrito está vacío. Agregue productos para iniciar la venta.
                       </TableCell>
                     </TableRow>
                   ) : (
                     cart.map(item => (
                       <TableRow key={item.product.id}>
                         <TableCell className="pl-5 text-sm font-semibold">{item.product.name}</TableCell>
                         <TableCell className="text-sm text-muted-foreground tabular-nums">{money(item.product.price)}</TableCell>
                         <TableCell className="text-center text-sm font-semibold tabular-nums">{item.quantity}</TableCell>
                         <TableCell className="text-right text-sm font-bold tabular-nums">{money(item.product.price * item.quantity)}</TableCell>
                         <TableCell className="pr-5 text-center">
                           <Button variant="destructive" size="icon-sm" onClick={() => removeFromCart(item.product.id)}>
                             <Trash2 />
                           </Button>
                         </TableCell>
                       </TableRow>
                     ))
                   )}
                 </TableBody>
               </Table>
             </div>

             {/* Totales */}
             <div className="shrink-0 border-t border-border bg-muted/40 px-5 py-4">
               <div className="ml-auto w-full space-y-3 sm:w-80">
                 <div className="flex items-end justify-between">
                   <Eyebrow>Total</Eyebrow>
                   <span className="font-heading text-3xl leading-none font-black tracking-tight tabular-nums">{money(total)}</span>
                 </div>

                 <div className="grid grid-cols-2 gap-2">
                   <Button
                     variant="outline"
                     className="w-full text-warning hover:text-warning"
                     onClick={handleHoldCart}
                     disabled={cart.length === 0}
                   >
                     <Clock /> En Espera
                   </Button>

                   <Dialog>
                     <DialogTrigger render={
                       <Button
                         variant="outline"
                         className="w-full text-info hover:text-info"
                         disabled={heldCarts.length === 0}
                       >
                         <ArrowLeftRight /> Retomar ({heldCarts.length})
                       </Button>
                     } />
                     <DialogContent>
                       <DialogHeader>
                         <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Clock />} tone="warning" /></div>
                         <DialogTitle>Ventas en Espera</DialogTitle>
                       </DialogHeader>
                       <div className="space-y-2.5">
                         {heldCarts.length === 0 ? (
                           <p className="text-center text-muted-foreground">No hay ventas en espera.</p>
                         ) : (
                           heldCarts.map(h => (
                             <div key={h.id} className="flex items-center justify-between rounded-2xl border border-border bg-muted/40 p-3 pl-4">
                               <div>
                                 <h4 className="font-heading font-bold">{h.id}</h4>
                                 <p className="text-sm text-muted-foreground">Hora: {h.time} · {h.cart.length} items</p>
                               </div>
                               <Button size="sm" variant="ink" onClick={() => handleResumeCart(h.id)}>Retomar</Button>
                             </div>
                           ))
                         )}
                       </div>
                     </DialogContent>
                   </Dialog>
                 </div>

                 <Dialog open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
                   <DialogTrigger render={
                     <Button
                       size="lg"
                       className="w-full"
                       onClick={() => setIsCheckoutOpen(true)}
                       disabled={cart.length === 0}
                     >
                       <Ticket /> Cobrar e Imprimir
                     </Button>
                   } />
                   <DialogContent className="sm:max-w-[440px]">
                     <DialogHeader>
                       <div data-slot="dialog-icon" className="mb-2"><IconTile icon={modoPago === 'fiado' ? <NotebookPen /> : <Ticket />} tone="primary" /></div>
                       <DialogTitle>{modoPago === 'fiado' ? 'Fiar la compra' : 'Procesar Pago'}</DialogTitle>
                       <DialogDescription>
                         {modoPago === 'fiado' ? 'Elige a quién se le anota en el cuaderno.' : 'Ingrese el efectivo recibido para calcular el cambio.'}
                       </DialogDescription>
                     </DialogHeader>
                     <div className="space-y-4">
                       {state.config.moduloFiados && (
                         <Segmented
                           className="w-full"
                           value={modoPago}
                           onChange={setModoPago}
                           options={[
                             { value: 'efectivo', label: <span className="inline-flex items-center gap-1.5"><Banknote className="size-4" /> Efectivo</span> },
                             { value: 'fiado', label: <span className="inline-flex items-center gap-1.5"><NotebookPen className="size-4" /> Fiado</span> },
                           ]}
                         />
                       )}
                       <div className="flex items-center justify-between rounded-[20px] bg-ink p-5 text-ink-foreground">
                          <span className="text-sm font-medium text-ink-foreground/70">{modoPago === 'fiado' ? 'Total a fiar' : 'Total a Pagar'}</span>
                          <span className="font-heading text-3xl font-black text-lime tabular-nums">${total.toLocaleString('es-CO')}</span>
                       </div>

                       {modoPago === 'fiado' ? (
                         <SelectorClienteFiado
                           clienteId={clienteFiado}
                           onChange={setClienteFiado}
                           total={total}
                         />
                       ) : (<>
                       <div className="space-y-2">
                         <Label className="text-[13px] font-semibold text-foreground/85">Efectivo Recibido</Label>
                         <MoneyInput
                           className="h-12 text-lg font-semibold"
                           value={amountReceived}
                           onChange={(e) => setAmountReceived(e.target.value)}
                           placeholder="Ingrese monto..."
                           autoFocus
                         />
                       </div>

                       <div className="flex items-center justify-between rounded-2xl border border-border px-4 py-3">
                          <span className="text-sm font-medium text-muted-foreground">Cambio a Entregar</span>
                          <span className={cn('font-heading text-xl font-black tabular-nums', calculateChange() < 0 ? 'text-destructive' : 'text-success')}>
                            ${calculateChange().toLocaleString('es-CO')}
                          </span>
                       </div>
                       </>)}
                     </div>
                     <DialogFooter>
                       <Button type="button" variant="outline" onClick={() => setIsCheckoutOpen(false)}>Cancelar</Button>
                       {modoPago === 'fiado' ? (
                         <Button type="button" onClick={handleFiar} disabled={!clienteFiado || fiando || cobrando}>
                           <NotebookPen /> {fiando ? 'Anotando…' : 'Anotar en el cuaderno'}
                         </Button>
                       ) : (
                         <Button
                           type="button"
                           onClick={handleProcessSale}
                           disabled={cobrando || fiando || calculateChange() < 0 || !amountReceived}
                         >
                           Confirmar Pago
                         </Button>
                       )}
                     </DialogFooter>
                   </DialogContent>
                 </Dialog>
               </div>
             </div>
          </div>
        </div>
      </div>

      {/* DERECHA: Vista previa del ticket */}
      <div className="flex flex-col overflow-hidden rounded-[28px] border border-border bg-card shadow-soft lg:h-full lg:min-h-0">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <IconTile icon={<ReceiptText />} tone="lime" size="sm" />
          <div>
            <h2 className="font-heading text-base font-bold">Impresión de Ticket</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">Previsualice la factura térmica para el cliente.</p>
          </div>
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col items-center overflow-y-auto bg-muted/50 p-5 thin-scrollbar">
          <div className="bg-dots pointer-events-none absolute inset-0 opacity-70" />
          {/* Cuerpo del ticket (papel) */}
          <TicketVenta
            id="ticket-pos"
            config={state.config}
            numero={numeroPrevio}
            operador={state.currentUser?.name}
            lineas={cart.map(c => ({ name: c.product.name, quantity: c.quantity, price: c.product.price }))}
          />

          <div className="relative z-10 mt-6 w-full max-w-[320px] shrink-0">
            <Button variant="outline" className="w-full" disabled={cart.length === 0} onClick={() => imprimirTicket(ticketHTML())}>
               <Printer /> Imprimir Ticket
            </Button>

            {cart.length === 0 && (
              <div className="mt-6 flex w-full flex-col items-center px-2 text-center text-muted-foreground">
                <Printer className="mb-3 size-9 stroke-[1.5] opacity-40" />
                <p className="text-xs leading-relaxed font-medium">Genere una venta en el simulador para visualizar el ticket de venta térmica.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
