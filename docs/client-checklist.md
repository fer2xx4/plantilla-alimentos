# Checklist para Entregar a un Cliente Nuevo

Usa esta guía cada vez que vendas una copia de **Plantilla Alimentos** a un restaurante nuevo sin tocar la plantilla base.

## 1. Crear repositorio independiente del cliente
1. En GitHub, abre tu repositorio privado `plantilla-alimentos`.
2. Haz clic en **Use this template → Create a new repository** (nombre sugerido: `cliente-<nombre-negocio>`).
3. Clona el repositorio nuevo del cliente en tu equipo.

## 2. Configurar entorno y base de datos de producción (PostgreSQL)
1. Crea un proyecto de PostgreSQL gratuito/gestionado (por ejemplo en **Supabase** o **Neon**).
2. En `prisma/schema.prisma`, cambia `provider = "sqlite"` a `provider = "postgresql"` si despliegas en la nube.
3. Configura las variables de entorno en tu proveedor de hosting (por ejemplo **Vercel**):
   * `DATABASE_URL`: cadena de conexión PostgreSQL.
   * `AUTH_SECRET`: secreto aleatorio de al menos 32 caracteres (`openssl rand -base64 32`).
   * `ADMIN_SEED_EMAIL` y `ADMIN_SEED_PASSWORD`: acceso inicial del dueño del restaurante.
   * `NEXT_PUBLIC_SITE_URL`: dominio final del cliente.

## 3. Inicializar datos y validar
```bash
npx prisma db push
npm run db:seed
```

## 4. Personalizar sin tocar código
1. Entra a `https://dominio-del-cliente.com/admin`.
2. En **Negocio y Marca**, captura nombre, logo, portada, colores HEX, teléfono, WhatsApp, dirección, horarios y costo de envío.
3. En **Categorías y Menú**, borra los productos demo, crea las categorías reales y sube las fotos y precios del restaurante.
4. Haz un pedido de prueba desde la tienda pública, confirma que llegue a `/admin/pedidos` y verifica el botón de WhatsApp.
