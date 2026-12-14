# Arquitectura — Plantilla Alimentos

## 1. Visión General

Esta aplicación está diseñada como una **plantilla reutilizable (white-label)** para negocios de alimentos (restaurantes, taquerías, cafeterías, dark kitchens). Todo el branding, catálogo, precios, fotos y pedidos residen en base de datos para que un administrador configure el sitio sin modificar código fuente.

```
src/
├── app/
│   ├── page.tsx                  # Tienda pública (catálogo y pedidos)
│   ├── admin/
│   │   ├── login/page.tsx        # Inicio de sesión administrativo
│   │   └── page.tsx              # Panel de administración protegido
│   └── api/
│       ├── health/route.ts       # Health check de aplicación y base de datos
│       └── auth/                 # Login, logout y sesión actual
├── components/
│   └── admin/                    # Componentes de interfaz del panel admin
└── lib/
    ├── auth.ts                   # Hashing bcrypt + JWT (jose) en cookie HTTP-only
    ├── db.ts                     # Cliente singleton de Prisma
    ├── env.ts                    # Lectura validada de variables de entorno
    ├── http.ts                   # Respuestas JSON y manejo centralizado de errores
    ├── money.ts                  # Operaciones financieras en centavos enteros
    ├── slug.ts                   # Generación de slugs URL-safe
    ├── storage.ts                # Adaptador de subida de imágenes (local / futuro cloud)
    └── validations.ts            # Esquemas Zod compartidos entre cliente y servidor
```

## 2. Modelo de Datos (Relacional con Prisma)

* **`BusinessConfig`**: Identidad del negocio (nombre, eslogan, colores HEX, logo, horarios, teléfono/WhatsApp, envío/recoger).
* **`User`**: Administradores con contraseña cifrada (`bcryptjs`).
* **`Category`**: Categorías del menú ordenables (`sortOrder`).
* **`Product`**: Platillos/productos con `priceCents` entero (evita errores de punto flotante).
* **`Order` y `OrderItem`**: Pedidos con folio único, estado (`PENDING`, `PREPARING`, `READY`, `DELIVERED`, `CANCELLED`) y **snapshot** de nombre y precio unitario en `OrderItem` para preservar el historial financiero aunque el menú cambie después.

## 3. Principios de Seguridad e Integridad

1. **Cálculo de totales en servidor**: Nunca se confía en precios enviados por el navegador; el servidor lee los precios reales de BD y calcula subtotales y totales en centavos.
2. **Sesiones seguras**: Tokens JWT firmados (`HS256` con `jose`) guardados en cookies `httpOnly`, `sameSite: "lax"`.
3. **Subida de imágenes desacoplada**: `StorageProvider` valida tipo MIME (`jpg/png/webp`) y tamaño máximo (5 MB) antes de escribir en `public/uploads`, lista para conectarse a Cloudinary o Supabase Storage en producción.

## 4. Flujo para Clonar la Plantilla a un Cliente Nuevo

1. En GitHub, usar el repositorio privado `plantilla-alimentos` como **Template Repository** (*Use this template*) para crear un repositorio independiente del cliente.
2. Configurar `.env` del cliente (`DATABASE_URL` apuntando a su PostgreSQL en producción, `AUTH_SECRET` único y credenciales iniciales).
3. Ejecutar `npx prisma db push` y `npm run db:seed`.
4. Entrar a `/admin` para personalizar marca, colores, categorías y subir fotos reales del menú.
