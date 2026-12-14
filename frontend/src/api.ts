// Envía y recibe datos del servidor
// Cliente para la API del backend (Express + MongoDB Atlas).
// En desarrollo, Vite redirige /api a http://localhost:5000 (ver vite.config.ts).
const BASE = import.meta.env.VITE_API_URL || '/api';
const CLAVE_TOKEN = 'tienda_token';

export class ApiError extends Error {
  constructor(message: string, public status: number, public codigo?: string) {
    super(message);
  }
}

/** La sesión ya no sirve: venció, o la tienda fue suspendida / se venció su suscripción */
export const sesionInvalida = (e: unknown) =>
  e instanceof ApiError && (e.status === 401 || e.codigo === 'TIENDA_NO_DISPONIBLE' || e.codigo === 'SUSCRIPCION_VENCIDA');

// "Recordar sesión" marcado: localStorage (sobrevive al cerrar el navegador).
// Sin marcar: sessionStorage (se borra al cerrar el navegador).
export const token = {
  obtener: () => localStorage.getItem(CLAVE_TOKEN) ?? sessionStorage.getItem(CLAVE_TOKEN),
  guardar: (t: string, recordar = true) => {
    localStorage.removeItem(CLAVE_TOKEN);
    sessionStorage.removeItem(CLAVE_TOKEN);
    (recordar ? localStorage : sessionStorage).setItem(CLAVE_TOKEN, t);
  },
  borrar: () => {
    localStorage.removeItem(CLAVE_TOKEN);
    sessionStorage.removeItem(CLAVE_TOKEN);
  },
};

async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  const t = token.obtener();
  if (t) headers.Authorization = `Bearer ${t}`;
  if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(BASE + ruta, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor', 0);
  }

  const datos = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(datos?.error || `Error ${res.status}`, res.status, datos?.codigo);
  return datos as T;
}

export const api = {
  get: <T>(ruta: string) => pedir<T>('GET', ruta),
  post: <T>(ruta: string, cuerpo?: unknown) => pedir<T>('POST', ruta, cuerpo ?? {}),
  put: <T>(ruta: string, cuerpo: unknown) => pedir<T>('PUT', ruta, cuerpo),
  patch: <T>(ruta: string, cuerpo: unknown) => pedir<T>('PATCH', ruta, cuerpo),
  delete: <T>(ruta: string) => pedir<T>('DELETE', ruta),
};
