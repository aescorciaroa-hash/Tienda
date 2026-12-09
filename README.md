# Tienda+ — Sistema POS y Administración de Tiendas

Punto de venta, inventario, clientes fiados, proveedores, finanzas y usuarios.

- **backend/**: API con Express + MongoDB (Mongoose)
- **frontend/**: React + Vite + Tailwind

## Estructura

```
backend/
  server.js        Arranque de Express y conexión a MongoDB
  middleware/      auth.js (token JWT y permisos por rol)
  modelos/         Producto, Categoria, Transaccion, Cliente, Proveedor, Usuario, Caja
  rutas/           Endpoints de cada recurso (/api/...)
  controladores/   Reciben la petición y responden
  servicios/       Lógica de negocio y acceso a la base de datos
frontend/
  src/api.ts       Cliente HTTP hacia el backend
  src/store.tsx    Estado global: carga y guarda los datos usando la API
  src/components/  Pantallas (y components/ui con los componentes base)
```

## Cómo ejecutar

Requisitos: Node.js y MongoDB corriendo en `localhost:27017`.

```bash
# 1) Backend (puerto 5000)
cd backend
npm install
copy .env.example .env      # y ajusta JWT_SECRET
npm start

# 2) Frontend (puerto 3000), en otra terminal
cd frontend
npm install
npm run dev
```

Abre http://localhost:3000. La primera vez que arranca el backend se crean:

- el usuario **admin** / contraseña **123**
- las categorías iniciales (Lácteos, Aseo, Gaseosas, ...)

## Roles

| Rol | Puede |
|---|---|
| `admin` | Todo |
| `employee` | Ver inventario y categorías, registrar ventas |

## API

| Método | Ruta | Rol |
|---|---|---|
| POST | /api/auth/login | público |
| GET | /api/auth/yo | sesión |
| GET | /api/productos, /api/categorias | admin, employee |
| POST / PUT / DELETE | /api/productos, PATCH /api/productos/categoria | admin |
| POST / DELETE | /api/categorias | admin |
| POST | /api/ventas | admin, employee |
| GET / POST / DELETE | /api/transacciones | admin |
| GET / POST | /api/clientes, POST /api/clientes/:id/movimientos | admin |
| GET / POST | /api/proveedores, POST /api/proveedores/:id/movimientos | admin |
| GET / POST / PUT / DELETE | /api/usuarios | admin |
| GET | /api/caja | admin |

## Publicar en Hostinger (se actualiza solo con cada push a GitHub)

El backend sirve también la web compilada, así que es **una sola app Node.js**.

1. **Base de datos**: crea un clúster gratis en MongoDB Atlas, copia la cadena `mongodb+srv://...`
   y en Atlas → Network Access permite `0.0.0.0/0` (Hostinger no tiene IP fija para Node).
2. hPanel → **Sitios web → Web Apps → Crear / Importar desde GitHub**, autoriza GitHub y elige
   el repositorio `Tienda` y la rama que publicas (ej. `main`).
3. Configuración de compilación:
   - Framework: **Express** (u "Otro")
   - Versión de Node: **22**
   - Directorio raíz: `/` (la raíz del repo)
   - Comando de build: `npm run build`
   - Archivo de entrada / comando de inicio: `backend/server.js` / `npm start`
4. Variables de entorno (las mismas de `backend/.env.example`, sin `PORT`):
   `MONGODB_URI`, `JWT_SECRET`, `SUPERADMIN_USUARIO`, `SUPERADMIN_CLAVE`, `TRUST_PROXY=1`
   y, si las usas, las de Wompi y Turnstile.
5. Despliega y conecta el dominio. Desde ahí, cada `git push` a esa rama vuelve a desplegar solo.
