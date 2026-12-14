// Define los tipos de datos
export type Product = {
  id: string;
  name: string;
  quantity: number;
  price: number;
  cost: number;
  expiryDate?: string;
  category?: string;
  imagen?: string;
};

export type Role = 'superadmin' | 'admin' | 'employee' | 'customer';

export type User = {
  id: string;
  username: string;
  password?: string;
  name: string;
  role: Role;
  suscripcionVencida?: boolean; // admin de una tienda vencida: solo puede renovar
};

export type TransactionCategory = 'venta' | 'compra_proveedor' | 'gasto_operativo' | 'otro_ingreso' | 'compra_inventario' | 'pago_proveedor' | 'servicio_publico' | 'nomina' | 'otro_gasto' | 'abono_fiado';

export type Transaction = {
  id: string;
  type: 'income' | 'expense';
  category: TransactionCategory;
  amount: number;
  description: string;
  date: string;
  amountReceived?: number;
  change?: number;
  items?: { productId: string; name: string; quantity: number; price?: number }[];
  numeroFactura?: string;
};

export type Config = {
  nombreTienda: string;
  logo: string;
  nit: string;
  direccion: string;
  telefono: string;
  email: string;
  prefijoFactura: string;
  siguienteFactura: number;
  mostrarIva: boolean;
  porcentajeIva: number;
  mensajePie: string;
  mostrarOperador: boolean;
  mostrarCodigoBarras: boolean;
  stockMinimo: number;
  diasAlertaVencimiento: number;
  limiteFiado: number;
  moduloFiados: boolean;
  // Datos de la tienda en la plataforma
  ciudad?: string;
  publica?: boolean;
  ubicacion?: { lat: number; lng: number } | null;
  plan?: { id: string; nombre: string; fiados: boolean; buscador: boolean; limiteProductos: number | null; limiteUsuarios: number | null } | null;
  suscripcion?: { estado: EstadoSuscripcion; pagadoHasta: string | null; valorMensual: number; enPrueba?: boolean };
};

/** Plan de suscripción de la plataforma */
export type Plan = {
  id: string;
  nombre: string;
  descripcion: string;
  precioMensual: number;
  limiteProductos: number | null;
  limiteUsuarios: number | null;
  fiados: boolean;
  buscador: boolean;
  caracteristicas: string[];
  destacado: boolean;
  activo: boolean;
  orden: number;
};

export type PagoTienda = { id: string; monto: number; meses: number; nota: string; metodo?: string; referencia?: string; desde: string; hasta: string; fecha: string };

/** Suscripción de la tienda vista por su administrador */
export type ResumenSuscripcion = {
  estado: EstadoSuscripcion;
  enPrueba: boolean;
  pagadoHasta: string | null;
  diasGracia: number;
  plan: Plan | null;
  planes: Plan[];
  pagos: PagoTienda[];
  pasarela: 'wompi' | 'demo';
};

/** Precio de N meses: pagar 12 cuesta 10 (2 meses gratis) */
export const precioPlan = (plan: Pick<Plan, 'precioMensual'>, meses: number) => plan.precioMensual * (meses === 12 ? 10 : meses);

export type EstadoSuscripcion = 'al_dia' | 'por_vencer' | 'en_gracia' | 'vencida' | 'suspendida';

/** Tienda vista por el dueño de la plataforma */
export type TiendaPlataforma = {
  id: string;
  nombre: string;
  ciudad: string;
  direccion: string;
  telefono: string;
  ubicacion: { lat: number; lng: number } | null;
  activa: boolean;
  publica: boolean;
  valorMensual: number;
  plan: { id: string; nombre: string; precioMensual: number } | null;
  enPrueba?: boolean;
  pagadoHasta?: string | null;
  pagos: PagoTienda[];
  notas: string;
  creadaEl: string;
  estado: EstadoSuscripcion;
  administrador: { username: string; name: string } | null;
  productos: number;
  clientes: number;
  ventasMes: number;
};

export const CONFIG_INICIAL: Config = {
  nombreTienda: 'Mi Tienda',
  logo: '',
  nit: '',
  direccion: '',
  telefono: '',
  email: '',
  prefijoFactura: 'FAC',
  siguienteFactura: 1,
  mostrarIva: false,
  porcentajeIva: 19,
  mensajePie: '¡Gracias por su compra!',
  mostrarOperador: true,
  mostrarCodigoBarras: true,
  stockMinimo: 5,
  diasAlertaVencimiento: 15,
  limiteFiado: 50000,
  moduloFiados: false,
};

/** Número de factura con el formato configurado, ej. FAC-000012 */
export const formatoFactura = (c: Pick<Config, 'prefijoFactura'>, n: number) =>
  (c.prefijoFactura ? `${c.prefijoFactura}-` : '') + String(n).padStart(6, '0');

/** Lo que se llevó fiado: producto, cantidad y precio unitario de ese día */
export type FiadoItem = {
  productId?: string;
  name: string;
  quantity: number;
  price: number;
};

export type CustomerHistoryEntry = {
  id: string;
  type: 'abono' | 'fiado';
  amount: number;
  items?: FiadoItem[];
  nota?: string;
  usuario?: string;
  date: string;
};

export type CustomerDebt = {
  id: string;
  name: string;
  telefono?: string;
  amount: number;
  lastUpdated: string;
  history?: CustomerHistoryEntry[];
  acceso?: string | null; // usuario con el que entra a la app (si tiene)
};

export type CustomerInput = { name: string; telefono?: string; saldoAnterior?: number };

/** Lo que se envía al anotar un fiado */
export type FiadoInput = {
  productos: { productId: string; quantity: number }[];
  otros: { name: string; quantity: number; price: number }[];
  nota?: string;
};

export type SupplierHistoryEntry = {
  id: string;
  type: 'compra' | 'abono' | 'deuda';
  amount: number;
  descripcion?: string;
  date: string;
};

/** Proveedor: contacto + historial de compras pagadas de contado */
export type SupplierDebt = {
  id: string;
  name: string;
  telefono?: string;
  notas?: string;
  amount: number; // saldo pendiente de registros antiguos a crédito (normalmente 0)
  dueDate?: string; // fecha de la última compra
  history?: SupplierHistoryEntry[];
};

export type SupplierInput = { name: string; telefono?: string; notas?: string };

export type CashClose = {
  id: string;
  date: string;
  usuario?: string;
  ingresos: number;
  gastos: number;
  efectivoEsperado: number;
  efectivoContado: number;
  diferencia: number;
  retirado: number;
  nuevaBase: number;
};

export type StoreState = {
  baseEfectivo: number;
  inventory: Product[];
  categories: string[];
  transactions: Transaction[];
  customerDebts: CustomerDebt[];
  supplierDebts: SupplierDebt[];
  users: User[];
  cierres: CashClose[];
  config: Config;
  currentUser: User | null;
};
