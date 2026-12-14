# Tienda+ en palabras sencillas

## ¿Cómo funciona una venta?

```text
Pantalla (FastSale.tsx)
El cajero pulsa «Cobrar».
        ↓
Ruta (rutas/venta.js)
Dirige la solicitud.
        ↓
Controlador (controladores/venta.js)
Recibe los productos y el pago.
        ↓
Servicio (servicios/venta.js)
Calcula el total y el cambio.
        ↓
Modelos (modelos/)
Definen qué datos guardar.
        ↓
MongoDB Atlas
Guarda la venta y los cambios en caja e inventario.
```

## ¿Para qué sirve cada archivo?

```text
Tienda+
├── .git/                           → Historial de cambios
├── .gitignore                      → Archivos que Git ignora
├── README.md                       → Cómo iniciar el proyecto
├── ARBOL-PROYECTO.md               → Este mapa
├── Guia-Sustentacion-Tienda+.pdf   → Guía para la exposición
├── Lista de Chequeo Proyecto Software final.docx → Lista de requisitos
├── output/                         → Archivos terminados
│   └── pdf/                        → Guías en PDF
│       ├── Guia-Sustentacion-Tienda+.pdf → Guía actual
│       └── Guia-Sustentacion-Tienda+-anterior.pdf → Guía anterior
├── tmp/                            → Archivos temporales
│   └── pdfs/                       → Vistas previas del PDF
├── backend/                        → Servidor de la tienda
│   ├── server.js                   → Inicia el servidor y conecta la base de datos
│   ├── tenant.js                   → Separa los datos de cada tienda
│   ├── .env                        → Guarda claves privadas
│   ├── .env.example                → Ejemplo de configuración
│   ├── .gitignore                  → Indica qué archivos ignorar
│   ├── package.json                → Lista programas y comandos
│   ├── package-lock.json           → Fija las versiones instaladas
│   ├── node_modules/               → Paquetes instalados
│   ├── middleware/                 → Revisa quién puede entrar
│   │   ├── auth.js                 → Comprueba la sesión y los permisos
│   │   └── limite.js               → Limita los intentos
│   ├── rutas/                      → Dirigen cada solicitud
│   │   ├── auth.js                 → Inicio de sesión
│   │   ├── caja.js                 → Caja y cierres
│   │   ├── categoria.js            → Categorías
│   │   ├── cliente.js              → Clientes y abonos
│   │   ├── configuracion.js        → Ajustes de la tienda
│   │   ├── fiado.js                → Ventas fiadas
│   │   ├── plataforma.js           → Administración de tiendas
│   │   ├── portal.js               → Cuenta del cliente
│   │   ├── producto.js             → Inventario
│   │   ├── proveedor.js            → Proveedores y compras
│   │   ├── publico.js              → Página pública y avisos de pago
│   │   ├── suscripcion.js          → Pagos del plan
│   │   ├── transaccion.js          → Ingresos y gastos
│   │   ├── usuario.js              → Personal de la tienda
│   │   ├── venta.js                → Cobro de ventas
│   │   └── asistente.js            → Chat con Claude e informes
│   ├── controladores/              → Reciben datos y responden
│   │   ├── auth.js                 → Comprueba usuario y contraseña
│   │   ├── caja.js                 → Revisa el cierre de caja
│   │   ├── categoria.js            → Recibe nombres de categorías
│   │   ├── cliente.js              → Recibe fiados y abonos
│   │   ├── configuracion.js        → Revisa cambios de la tienda
│   │   ├── plataforma.js           → Recibe cambios de tiendas y planes
│   │   ├── portal.js               → Entrega el saldo y el catálogo
│   │   ├── producto.js             → Revisa datos del producto
│   │   ├── proveedor.js            → Recibe compras y datos del proveedor
│   │   ├── publico.js              → Atiende búsquedas y registros
│   │   ├── suscripcion.js          → Responde sobre pagos del plan
│   │   ├── transaccion.js          → Recibe ingresos y gastos
│   │   ├── usuario.js              → Revisa datos del personal
│   │   └── venta.js                → Recibe el carrito y el pago
│   ├── servicios/                  → Aplican las reglas del negocio
│   │   ├── acceso.js               → Da o quita acceso a clientes
│   │   ├── atomico.js              → Guarda todo junto o deshace los cambios
│   │   ├── caja.js                 → Actualiza el efectivo
│   │   ├── categoria.js            → Organiza las categorías
│   │   ├── cliente.js              → Calcula deudas y abonos
│   │   ├── configuracion.js        → Guarda ajustes y numera facturas
│   │   ├── contextoChat.js         → Elige los datos para el chat
│   │   ├── imagen.js               → Revisa las imágenes
│   │   ├── informeChat.js          → Prepara informes sin usar IA
│   │   ├── planes.js               → Define qué incluye cada plan
│   │   ├── plataforma.js           → Crea y administra tiendas
│   │   ├── producto.js             → Guarda y actualiza productos
│   │   ├── proveedor.js            → Registra compras a proveedores
│   │   ├── suscripcion.js          → Renueva planes y procesa pagos
│   │   ├── transaccion.js          → Registra ingresos y gastos
│   │   ├── usuario.js              → Administra cuentas del personal
│   │   ├── venta.js                → Calcula el cobro y descuenta productos
│   │   └── verificacion.js         → Comprueba que el registro sea humano
│   ├── modelos/                    → Definen qué datos se guardan
│   │   ├── Caja.js                 → Efectivo disponible
│   │   ├── Categoria.js            → Nombre de la categoría
│   │   ├── Cierre.js               → Resumen del cierre de caja
│   │   ├── Cliente.js              → Deuda e historial del cliente
│   │   ├── comoJSON.js             → Quita la contraseña de la respuesta
│   │   ├── Configuracion.js        → Ajustes de la tienda
│   │   ├── PagoSuscripcion.js      → Estado del pago en línea
│   │   ├── Plan.js                 → Precio y límites del plan
│   │   ├── Producto.js             → Precio, costo y cantidad
│   │   ├── Proveedor.js            → Contacto y compras
│   │   ├── Tienda.js               → Datos y estado de la tienda
│   │   ├── Transaccion.js          → Detalles de cada movimiento
│   │   └── Usuario.js              → Cuenta y permisos
│   └── tests/                      → Pruebas del servidor
│       ├── asistente.test.js       → Prueba el chat y los informes
│       └── persistencia.test.js    → Comprueba que los datos se conserven
└── frontend/                       → Lo que ve el usuario
    ├── index.html                  → Página que abre la aplicación
    ├── vite.config.ts              → Conecta la interfaz con el servidor en desarrollo
    ├── tsconfig.json               → Configura TypeScript
    ├── components.json             → Configura los componentes visuales
    ├── package.json                → Lista herramientas y comandos
    ├── package-lock.json           → Fija las versiones instaladas
    ├── .gitignore                  → Indica qué archivos ignorar
    ├── node_modules/               → Paquetes instalados
    ├── tests/                      → Pruebas de la interfaz
    ├── public/                     → Archivos públicos
    │   └── assets/                 → Recursos visuales
    │       └── aistudio/           → Imágenes públicas
    │           ├── image_c35bdbbb.png → Primera imagen
    │           └── image_f3ef0594.png → Segunda imagen
    ├── dist/                       → Versión lista para publicar
    │   ├── index.html              → Abre la versión publicada
    │   └── assets/                 → Recursos para publicar
    │       ├── index-C-iFUhGU.js   → Código de la aplicación
    │       ├── index-DkDcnxtP.css  → Estilos de la aplicación
    │       └── aistudio/           → Copias de imágenes
    │           ├── image_c35bdbbb.png → Copia de la primera imagen
    │           └── image_f3ef0594.png → Copia de la segunda imagen
    └── src/                        → Código de las pantallas
        ├── main.tsx                → Inicia React
        ├── App.tsx                 → Elige qué pantalla mostrar
        ├── api.ts                  → Envía y recibe datos del servidor
        ├── store.tsx               → Comparte datos entre pantallas
        ├── types.ts                → Define los tipos de datos
        ├── index.css               → Colores y estilos generales
        ├── vite-env.d.ts           → Ayuda a TypeScript a reconocer Vite
        ├── lib/                    → Funciones de apoyo
        │   ├── imagen.ts           → Ajusta el tamaño de las fotos
        │   └── utils.ts            → Combina estilos
        └── components/             → Pantallas y partes de la página
            ├── Landing.tsx         → Página de inicio
            ├── Buscador.tsx        → Busca productos cercanos
            ├── DemoSistema.tsx     → Demostración sin guardar cambios
            ├── Registro.tsx        → Registro de tiendas
            ├── Login.tsx           → Inicio de sesión
            ├── DashboardTabs.tsx   → Panel principal de la tienda
            ├── FastSale.tsx        → Carrito y cobro
            ├── ProductoVenta.tsx   → Muestra productos en caja
            ├── SelectorClienteFiado.tsx → Elige a quién fiar
            ├── Ticket.tsx          → Prepara el recibo
            ├── InventoryList.tsx   → Lista productos y cantidades
            ├── CustomersTab.tsx    → Muestra fiados y abonos
            ├── SuppliersTab.tsx    → Muestra proveedores y compras
            ├── FinancesTab.tsx     → Muestra ingresos, gastos y caja
            ├── ReportsTab.tsx      → Muestra informes y gráficos
            ├── UsersTab.tsx        → Administra al personal
            ├── SettingsTab.tsx     → Ajustes de la tienda
            ├── Suscripcion.tsx     → Planes y pagos
            ├── PantallaRenovar.tsx → Pantalla para renovar el plan
            ├── PortalCliente.tsx   → Catálogo y saldo del cliente
            ├── PanelPlataforma.tsx → Panel del superadministrador
            ├── Asistente.tsx       → Chat e informes descargables
            ├── theme-provider.tsx  → Aplica el tema elegido
            ├── ThemeToggle.tsx     → Cambia entre claro y oscuro
            └── ui/                 → Elementos que se reutilizan
                ├── badge.tsx       → Etiqueta de estado
                ├── button.tsx      → Botón
                ├── card.tsx        → Tarjeta de información
                ├── checkbox.tsx    → Casilla para marcar
                ├── date-picker.tsx → Selector de fecha
                ├── dialog.tsx      → Ventana emergente
                ├── image-upload.tsx → Subida de imágenes
                ├── input.tsx       → Campo para escribir
                ├── kit.tsx         → Controles comunes de la tienda
                ├── label.tsx       → Nombre de un campo
                ├── scroll-area.tsx → Área con desplazamiento
                ├── select.tsx      → Lista de opciones
                ├── separator.tsx   → Línea divisoria
                ├── sonner.tsx      → Avisos en pantalla
                ├── switch.tsx      → Interruptor
                ├── table.tsx       → Tabla de datos
                ├── tabs.tsx        → Pestañas
                ├── turnstile.tsx   → Verificación contra robots
                └── ubicacion-picker.tsx → Selector de ubicación
```

## ¿Cómo funciona el chat?

```text
Asistente.tsx    → Recibe la pregunta.
        ↓
asistente.js     → Revisa los permisos.
        ↓
contextoChat.js  → Busca los datos permitidos.
        ↓
Claude           → Redacta la respuesta.
```

## ¿Cómo se crea un informe?

```text
Asistente.tsx    → El usuario pide el informe.
        ↓
contextoChat.js  → Reúne las cifras.
        ↓
informeChat.js   → Prepara el texto.
        ↓
Asistente.tsx    → Permite descargarlo.
```

El informe directo funciona sin gastar tokens de Claude.
