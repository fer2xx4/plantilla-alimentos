# Arquitectura — Plantilla Alimentos

## 1. Visión General

Esta aplicación está diseñada como una **plantilla reutilizable (white-label)** para negocios de alimentos (restaurantes, taquerías, cafeterías, dark kitchens). Todo el branding, catálogo, precios, fotos y pedidos residen en base de datos para que un administrador configure el sitio sin modificar código fuente.

```
src/
├── app/
│   ├── page.tsx                  # Tienda pública interactiva (menú, carrito y checkout)
│   ├── admin/
│   │   ├── login/page.tsx        # Inicio de sesión administrativo
│   │   ├── page.tsx              # Resumen administrativo con métricas
│   │   ├── pedidos/page.tsx      # Tablero de pedidos y cambio de estados
│   │   ├── catalogo/page.tsx     # CRUD de categorías, platillos, fotos y precios
│   │   └── negocio/page.tsx      # Identidad, logo, colores HEX, horarios y entregas
│   └── api/
│       ├── health/route.ts       # Health check de aplicación y base de datos
│       ├── orders/route.ts       # Registro público de pedidos (cálculo en servidor)
│       ├── auth/                 # Login, logout y sesión actual
│       └── admin/                # Endpoints protegidos (business, categories, products, orders, upload)
├── components/
│   ├── admin/                    # Shell, formularios de negocio, catálogo y tablero de pedidos
│   └── storefront/               # Menú filtrable, carrito y confirmación de pedido
└── lib/
    ├── auth.ts                   # Hashing bcrypt + JWT (jose) en cookie HTTP-only
    ├── catalog.ts                # Generación de slugs únicos y defaults del negocio
    ├── db.ts                     # Cliente singleton de Prisma
    ├── env.ts                    # Lectura validada de variables de entorno
    ├── http.ts                   # Respuestas JSON y manejo centralizado de errores
    ├── money.ts                  # Operaciones financieras en centavos enteros
    ├── orders.ts                 # Folios, resolución de precios en servidor y resumen WhatsApp
    ├── slug.ts                   # Generación de slugs URL-safe
    ├── storage.ts                # Adaptador de subida de imágenes (local / futuro cloud)
    └── validations.ts            # Esquemas Zod compartidos entre cliente y servidor
```

## 2. Modelo de Datos (Relacional con Prisma)

* **`BusinessConfig`**: Identidad del negocio (nombre, eslogan, colores HEX, logo, portada, horarios, teléfono/WhatsApp, envío/recoger, costo de envío).
* **`User`**: Administradores con contraseña cifrada (`bcryptjs`).
* **`Category`**: Categorías del menú ordenables (`sortOrder`).
* **`Product`**: Platillos/productos con `priceCents` entero (evita errores de punto flotante) y bandera `isAvailable`.
* **`Order` y `OrderItem`**: Pedidos con folio único (`PED-YYMMDD-XXXX`), estado (`PENDING`, `PREPARING`, `READY`, `DELIVERED`, `CANCELLED`) y **snapshot** de nombre y precio unitario en `OrderItem` para preservar el historial financiero aunque el menú cambie después.

## 3. Principios de Seguridad e Integridad

1. **Cálculo de totales en servidor**: Nunca se confía en precios enviados por el navegador; `POST /api/orders` lee precios reales de BD, valida disponibilidad y calcula subtotales y totales en centavos.
2. **Sesiones seguras**: Tokens JWT firmados (`HS256` con `jose`) guardados en cookies `httpOnly`, `sameSite: "lax"`.
3. **Subida de imágenes desacoplada**: `StorageProvider` valida tipo MIME (`jpg/png/webp`) y tamaño antes de guardar, en disco local (`public/uploads`) o en Supabase Storage (`STORAGE_PROVIDER="cloud"`); máximo 4 MB.
4. **Límite de intentos**: por IP, guardado en BD (`RateLimit`): 10 logins cada 15 min y 10 pedidos cada 10 min. Se ajusta en `src/lib/rate-limit.ts`.

## 4. Flujo para Clonar la Plantilla a un Cliente Nuevo

Consulta la guía paso a paso en [docs/client-checklist.md](client-checklist.md).

## Tema visual (claro / oscuro / sistema)

Los colores de la tienda salen de variables CSS en `src/app/globals.css` (`--page`, `--surface`, `--ink`, `--brand`...). El visitante elige Claro, Oscuro o Sistema con `ThemeToggle`; la elección se guarda en su navegador. `--brand` y `--accent` vienen de la configuración del negocio, y el color del texto sobre ellos se calcula solo (`src/lib/color.ts`). La tienda no muestra ningún enlace al panel: se entra escribiendo `/admin`.

## Opciones de producto (pedido por pasos)

Un producto puede tener **pasos** (por ejemplo: base, cerveza, polvo, "quitar ingredientes"). Se modela con tres piezas:

- `OptionGroup` + `Option`: una lista reutilizable ("Cerveza": Corona, Modelo...). Se escribe una sola vez y se conecta a muchos productos; cada opción puede sumar precio y marcarse como agotada.
- `ProductOptionGroup`: conecta una lista a un producto y define las reglas **de ese producto** (mínimo, máximo y si se puede repetir). Así una michelada pide 1 cerveza y una charola six pide 6.
- `OrderItemOption`: copia de lo que el cliente eligió, para que el historial no cambie si luego se edita el menú.

El servidor valida todo en `src/lib/options.ts` (`resolveSelections`) y calcula el precio; el navegador nunca decide cuánto cuesta.

El gerente administra todo esto en **Opciones y Pasos** (`/admin/opciones`): primero crea las listas con sus opciones (y marca como "Agotada" la que se acabe), y luego, en "Pasos por producto", conecta las listas a cada producto con sus reglas. También puede copiar los pasos de un producto a otro.

## Pedido por pasos en la tienda

Los productos con pasos muestran **Armar** en lugar de **Agregar**. Se abre un asistente (`ProductWizard`) con una barra de progreso, un paso por pantalla, el precio actualizado y un resumen final con observaciones y cantidad. La lógica vive en `src/lib/wizard.ts` (con pruebas) y el servidor vuelve a validar todo al confirmar el pedido. El mismo producto con otras opciones es otra línea del carrito.

## Cargar el menú de un cliente

`npm run db:seed:charochelas -- --replace-demo` carga el menú real de "Las Charochelas de Neza II" (categorías, productos, listas y pasos) y su marca. Se corre después de `npm run db:seed` y **borra** el menú de ejemplo y sus pedidos. Los datos de contacto quedan vacíos y se llenan en `/admin/negocio`. Para otro cliente se copia `prisma/seed-charochelas.ts` y se cambian los datos.

## Roles y cuentas

- **Super administrador** (`SUPER_ADMIN`): quien configura la plantilla. Cambia nombre, logo y colores, y crea o elimina cuentas de gerente en `/admin/usuarios`.
- **Gerente** (`ADMIN`): productos, opciones, pedidos, contacto, horario y abrir o cerrar la tienda. No puede cambiar la marca; el servidor lo hace cumplir aunque se manipule la petición.
- La sesión se valida contra la base de datos en cada petición: al eliminar una cuenta o cambiar su rol, el efecto es inmediato.

## Fotos del menú

Las fotos de "Las Charochelas" están en `public/menu/` (una por producto, con el nombre del producto en minúsculas y con guiones) y su asignación en `prisma/menu-photos.ts`. `npm run db:photos` las asigna a los productos que ya existen **sin tocar precios, opciones ni pedidos**; `db:seed:charochelas` las incluye al cargar el menú. Para cambiar una foto desde el panel, el gerente sube otra en **Categorías y Menú**.

