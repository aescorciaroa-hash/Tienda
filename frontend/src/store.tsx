// Comparte datos entre pantallas
import { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { StoreState, Product, Transaction, CustomerDebt, CustomerInput, FiadoInput, SupplierDebt, SupplierInput, User, CashClose, Config, CONFIG_INICIAL } from './types';
import { api, ApiError, token, sesionInvalida } from './api';

// Los datos viven en MongoDB Atlas (a través del backend/). Este store los carga desde la API
// y expone las mismas funciones que antes, así los componentes no cambian.

const initialState: StoreState = {
  baseEfectivo: 0,
  inventory: [],
  categories: [],
  transactions: [],
  customerDebts: [],
  supplierDebts: [],
  users: [],
  cierres: [],
  config: CONFIG_INICIAL,
  currentUser: null
};

export type CartItem = {
  product: Product;
  quantity: number;
};

type StoreContextType = {
  state: StoreState;
  addTransaction: (transaction: Omit<Transaction, 'id'>) => Promise<boolean>;
  addProduct: (product: Omit<Product, 'id'>) => Promise<boolean>;
  updateProductCategory: (productIds: string[], category: string) => Promise<boolean>;
  updateProduct: (product: Product, exito?: string) => Promise<boolean>;
  removeProduct: (productId: string) => Promise<boolean>;
  removeTransaction: (transactionId: string) => Promise<boolean>;
  registerSale: (cart: CartItem[], amountReceived: number, change: number) => Promise<Transaction>;
  addCustomer: (datos: CustomerInput) => Promise<CustomerDebt>;
  fiar: (customerId: string, fiado: FiadoInput) => Promise<CustomerDebt>;
  abonar: (customerId: string, amount: number) => Promise<void>;
  addSupplier: (datos: SupplierInput) => Promise<boolean>;
  addSupplierPurchase: (supplierId: string, amount: number, descripcion?: string) => Promise<boolean>;
  updateCustomer: (customerId: string, datos: { name: string; telefono?: string }) => Promise<boolean>;
  removeCustomer: (customerId: string) => Promise<boolean>;
  updateSupplier: (supplierId: string, datos: SupplierInput) => Promise<boolean>;
  removeSupplier: (supplierId: string) => Promise<boolean>;
  closeRegister: (efectivoContado: number, nuevaBase: number) => Promise<CashClose>;
  addCategory: (category: string) => Promise<boolean>;
  removeCategory: (category: string) => Promise<boolean>;
  login: (username: string, password: string, recordar?: boolean) => Promise<void>;
  iniciarSesion: (token: string, usuario: User, recordar?: boolean) => Promise<void>;
  refrescarSesion: () => Promise<void>;
  logout: () => void;
  addUser: (user: User) => Promise<boolean>;
  removeUser: (userId: string) => Promise<boolean>;
  updateUser: (user: User) => Promise<boolean>;
  updateConfig: (cambios: Partial<Config>) => Promise<void>;
  guardarAcceso: (customerId: string, datos: { username: string; password?: string }) => Promise<void>;
  quitarAcceso: (customerId: string) => Promise<boolean>;
};

const StoreContext = createContext<StoreContextType | undefined>(undefined);

// Trae de la API todo lo que el usuario puede ver según su rol
// Datos vacíos SIN "currentUser": si se incluyera, al cargar borraría la sesión recién iniciada
const { currentUser: _sinUsuario, ...datosVacios } = initialState;

async function cargarDatos(usuario: User): Promise<Omit<StoreState, 'currentUser'>> {
  // El cliente y el dueño de la plataforma usan sus propias pantallas (cargan sus datos aparte)
  if (usuario.role === 'customer' || usuario.role === 'superadmin') return { ...datosVacios };
  // Suscripción vencida: el administrador solo ve la pantalla para renovar
  if (usuario.suscripcionVencida) return { ...datosVacios };
  const [inventory, categories, config] = await Promise.all([
    api.get<Product[]>('/productos'),
    api.get<string[]>('/categorias'),
    // Si el servidor aún no tiene la ruta, se usan los valores por defecto
    api.get<Config>('/configuracion').catch(() => CONFIG_INICIAL),
  ]);
  if (usuario.role !== 'admin') {
    // El empleado necesita la lista de clientes para fiar desde la Caja
    const customerDebts = config.moduloFiados
      ? await api.get<CustomerDebt[]>('/fiados/clientes').catch(() => [] as CustomerDebt[])
      : [];
    return { ...datosVacios, inventory, categories, config, customerDebts };
  }
  const [transactions, customerDebts, supplierDebts, users, caja, cierres] = await Promise.all([
    api.get<Transaction[]>('/transacciones'),
    api.get<CustomerDebt[]>('/clientes'),
    api.get<SupplierDebt[]>('/proveedores'),
    api.get<User[]>('/usuarios'),
    api.get<{ baseEfectivo: number }>('/caja'),
    // Si el servidor aún no tiene la ruta de cierres, el resto del panel carga igual
    api.get<CashClose[]>('/caja/cierres').catch(() => [] as CashClose[]),
  ]);
  return { inventory, categories, config, transactions, customerDebts, supplierDebts, users, cierres, baseEfectivo: caja.baseEfectivo };
}

export const StoreProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<StoreState>(initialState);
  const [sesionRevisada, setSesionRevisada] = useState(false);

  const logout = useCallback(() => {
    token.borrar();
    setState(initialState);
  }, []);

  const recargar = useCallback(async (usuario: User | null) => {
    if (!usuario) return;
    const datos = await cargarDatos(usuario);
    setState(prev => prev.currentUser?.id === usuario.id ? { ...prev, ...datos } : prev);
  }, []);

  const actualizarTrasGuardar = async () => {
    try { await recargar(state.currentUser); }
    catch (e) {
      if (sesionInvalida(e)) logout();
      toast.warning('Se guardó el cambio, pero no se pudo actualizar la vista. Recarga la página antes de repetirlo.');
    }
  };

  // Ejecuta una acción contra la API y vuelve a cargar los datos.
  // Si falla, muestra el error; si la sesión venció, cierra sesión.
  const ejecutar = async (accion: () => Promise<unknown>, exito?: string) => {
    try {
      await accion();
      await actualizarTrasGuardar();
      if (exito) toast.success(exito);
      return true;
    } catch (e) {
      if (sesionInvalida(e)) {
        logout();
        toast.error(e instanceof ApiError && e.status !== 401 ? e.message : 'Tu sesión venció, vuelve a iniciar sesión');
        return false;
      }
      toast.error(e instanceof Error ? e.message : 'Error inesperado');
      return false;
    }
  };

  // Al abrir la app, recuperar la sesión guardada (si hay)
  useEffect(() => {
    if (!token.obtener()) {
      setSesionRevisada(true);
      return;
    }
    api.get<User>('/auth/yo')
      .then(async (usuario) => {
        setState(prev => ({ ...prev, currentUser: usuario }));
        await recargar(usuario);
      })
      .catch(() => logout())
      .finally(() => setSesionRevisada(true));
  }, [recargar, logout]);

  const login = async (username: string, password: string, recordar = true) => {
    const r = await api.post<{ token: string; usuario: User; suscripcionVencida?: boolean }>('/auth/login', { username, password });
    await iniciarSesion(r.token, { ...r.usuario, suscripcionVencida: r.suscripcionVencida }, recordar);
  };

  /** Entra con un token ya emitido (login o registro de una tienda nueva) */
  const iniciarSesion = async (nuevoToken: string, usuario: User, recordar = true) => {
    token.guardar(nuevoToken, recordar);
    setState(prev => ({ ...prev, currentUser: usuario }));
    try {
      await recargar(usuario);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudieron cargar los datos');
    }
  };

  const addTransaction = (t: Omit<Transaction, 'id'>) =>
    ejecutar(() => api.post('/transacciones', t), 'Transacción registrada');

  const addProduct = (p: Omit<Product, 'id'>) =>
    ejecutar(() => api.post('/productos', p), 'Producto agregado al inventario');

  const updateProduct = ({ id, ...datos }: Product, exito = 'Producto actualizado') =>
    ejecutar(() => api.put(`/productos/${id}`, datos), exito);

  const updateProductCategory = (productIds: string[], category: string) =>
    ejecutar(() => api.patch('/productos/categoria', { ids: productIds, category }), 'Categoría de los productos actualizada');

  const removeProduct = (productId: string) =>
    ejecutar(() => api.delete(`/productos/${productId}`), 'Producto eliminado');

  const removeTransaction = (transactionId: string) =>
    ejecutar(() => api.delete(`/transacciones/${transactionId}`), 'Transacción eliminada');

  // A diferencia de las demás, esta lanza el error para que la pantalla de venta lo muestre
  const registerSale = async (cart: CartItem[], amountReceived: number, _change: number): Promise<Transaction> => {
    const transaccion = await api.post<Transaction>('/ventas', {
      amountReceived,
      items: cart.map(c => ({ productId: c.product.id, quantity: c.quantity }))
    });
    await actualizarTrasGuardar();
    return transaccion;
  };

  // Estas dos lanzan el error para que el modal no se cierre y no se pierda lo anotado
  const conError = async <T,>(accion: () => Promise<T>, exito: string): Promise<T> => {
    try {
      const r = await accion();
      await actualizarTrasGuardar();
      toast.success(exito);
      return r;
    } catch (e) {
      if (sesionInvalida(e)) {
        logout();
        toast.error(e instanceof ApiError && e.status !== 401 ? e.message : 'Tu sesión venció, vuelve a iniciar sesión');
      } else {
        toast.error(e instanceof Error ? e.message : 'Error inesperado');
      }
      throw e;
    }
  };

  const addCustomer = (datos: CustomerInput) =>
    conError(() => api.post<CustomerDebt>('/fiados/clientes', datos), 'Cliente registrado en el cuaderno');

  const fiar = (customerId: string, fiado: FiadoInput) =>
    conError(() => api.post<CustomerDebt>(`/fiados/clientes/${customerId}`, fiado), 'Fiado anotado en el cuaderno');

  const abonar = (customerId: string, amount: number) =>
    conError(() => api.post(`/clientes/${customerId}/abonos`, { amount }), 'Abono registrado, el dinero entró a la caja').then(() => {});

  const addSupplier = (datos: SupplierInput) =>
    ejecutar(() => api.post('/proveedores', datos), 'Proveedor registrado');

  // Compra pagada de contado: sale de la caja y queda como gasto en Finanzas
  const addSupplierPurchase = (supplierId: string, amount: number, descripcion = '') =>
    ejecutar(() => api.post(`/proveedores/${supplierId}/compras`, { amount, descripcion }), 'Compra registrada y descontada de la caja');

  const updateCustomer = (customerId: string, datos: { name: string; telefono?: string }) =>
    ejecutar(() => api.put(`/clientes/${customerId}`, datos), 'Cliente actualizado');

  const removeCustomer = (customerId: string) =>
    ejecutar(() => api.delete(`/clientes/${customerId}`), 'Cliente eliminado');

  const updateSupplier = (supplierId: string, datos: SupplierInput) =>
    ejecutar(() => api.put(`/proveedores/${supplierId}`, datos), 'Proveedor actualizado');

  const removeSupplier = (supplierId: string) =>
    ejecutar(() => api.delete(`/proveedores/${supplierId}`), 'Proveedor eliminado');

  // Lanza el error para que la ventana de cierre lo muestre y no se cierre
  const closeRegister = async (efectivoContado: number, nuevaBase: number): Promise<CashClose> => {
    const cierre = await api.post<CashClose>('/caja/cierre', { efectivoContado, nuevaBase });
    await actualizarTrasGuardar();
    return cierre;
  };

  const addCategory = (category: string) =>
    ejecutar(() => api.post('/categorias', { nombre: category }), 'Categoría creada');

  const removeCategory = (category: string) =>
    ejecutar(() => api.delete(`/categorias/${encodeURIComponent(category)}`), 'Categoría eliminada');

  const addUser = ({ name, username, password, role }: User) =>
    ejecutar(() => api.post('/usuarios', { name, username, password, role }), 'Usuario creado');

  const updateUser = ({ id, ...datos }: User) =>
    ejecutar(() => api.put(`/usuarios/${id}`, datos), 'Usuario actualizado');

  const removeUser = (userId: string) =>
    ejecutar(() => api.delete(`/usuarios/${userId}`), 'Usuario eliminado');

  // Lanza el error para que el modal no se cierre y el usuario no pierda lo que escribió
  const updateConfig = async (cambios: Partial<Config>) => {
    try {
      await api.put('/configuracion', cambios);
    } catch (e) {
      if (sesionInvalida(e)) {
        logout();
        toast.error(e instanceof ApiError && e.status !== 401 ? e.message : 'Tu sesión venció, vuelve a iniciar sesión');
      } else {
        toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
      }
      throw e;
    }
    await actualizarTrasGuardar();
    toast.success('Configuración guardada');
  };

  const guardarAcceso = (customerId: string, datos: { username: string; password?: string }) =>
    conError(() => api.put(`/clientes/${customerId}/acceso`, datos), 'Acceso a la app guardado').then(() => {});

  const quitarAcceso = (customerId: string) =>
    ejecutar(() => api.delete(`/clientes/${customerId}/acceso`), 'Acceso eliminado');

  // Vuelve a leer la cuenta (ej. después de pagar una suscripción vencida)
  const refrescarSesion = async () => {
    const usuario = await api.get<User>('/auth/yo');
    setState(prev => ({ ...prev, currentUser: usuario }));
    await recargar(usuario).catch(() => {});
  };

  if (!sesionRevisada) return null;

  return (
    <StoreContext.Provider value={{ state, addTransaction, addProduct, addCustomer, fiar, abonar, addSupplier, addSupplierPurchase, updateProductCategory, updateProduct, removeProduct, removeTransaction, registerSale, addCategory, removeCategory, login, iniciarSesion, refrescarSesion, logout, addUser, removeUser, updateUser, updateCustomer, removeCustomer, updateSupplier, removeSupplier, closeRegister, updateConfig, guardarAcceso, quitarAcceso }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within StoreProvider');
  return context;
};
