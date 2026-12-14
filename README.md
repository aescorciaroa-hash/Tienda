# Tienda+ — Sistema POS y Administración de Tiendas

Punto de venta, inventario, clientes fiados, proveedores, finanzas y usuarios.

- **backend/**: API con Express + MongoDB Atlas (Mongoose)
- **frontend/**: React + Vite + Tailwind

## Estructura

```
backend/
  server.js        Arranque de Express y conexión a MongoDB Atlas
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

Requisitos: Node.js y una base de datos en **MongoDB Atlas** (la IP del equipo debe estar
autorizada en Atlas → Security → Network Access).

```bash
# 1) Backend (puerto 5000)
cd backend
npm install
copy .env.example .env      # pon tu cadena de Atlas en MONGODB_URI y ajusta JWT_SECRET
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
