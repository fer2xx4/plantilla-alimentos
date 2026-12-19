# Checklist para Entregar a un Cliente Nuevo

Una copia por cliente: repositorio, base de datos, imágenes y hosting propios.

## 1. Repositorio
- [ ] GitHub → `plantilla-alimentos` → **Use this template** → `cliente-<negocio>` (privado). Si no aparece el botón, activa *Settings → Template repository*.
- [ ] Clonarlo y correr `npm install`.

## 2. Supabase (base de datos e imágenes)
- [ ] Crear un proyecto para el cliente. El plan gratuito se pausa por inactividad; para un negocio real revisa el plan de pago.
- [ ] *Storage* → crear bucket **público** llamado `uploads`.
- [ ] Copiar la cadena de conexión **Session pooler** (puerto 5432) para `DATABASE_URL`.
- [ ] Copiar la URL del proyecto y una clave secreta (`sb_secret_...`).

## 3. Variables de entorno
| Variable | Valor |
|---|---|
| `DATABASE_URL` | PostgreSQL de Supabase |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` | Acceso del dueño (clave de 10+ caracteres, no la demo) |
| `STORAGE_PROVIDER` | `cloud` |
| `SUPABASE_URL` / `SUPABASE_SECRET_KEY` / `SUPABASE_STORAGE_BUCKET` | Del paso 2 |
| `NEXT_PUBLIC_SITE_URL` | Dominio final |

## 4. Crear tablas y administrador (desde tu equipo, una vez)
Pon las variables de producción en `.env` y ejecuta:
```bash
npm run db:push:pg
npx prisma generate --schema prisma/schema.postgres.prisma
npm run db:seed
```
Al terminar, regresa `.env` a local y ejecuta `npm run db:generate`.

## 5. Publicar (Vercel)
- [ ] Usar plan **Pro**: el plan Hobby no permite uso comercial.
- [ ] *Build Command*: `npm run build:prod`.
- [ ] Cargar las variables del paso 3, desplegar y conectar el dominio.

## 6. Personalizar en `/admin`
- [ ] Nombre, logo, portada, colores, teléfono, WhatsApp, dirección, horarios y envío.
- [ ] Sustituir el menú demo y cancelar + eliminar el pedido demo.

## 7. Validar antes de cobrar
- [ ] `npm test`, `npm run lint`, `npm run test:e2e` en verde.
- [ ] `https://dominio/api/health` responde `healthy`.
- [ ] Subir una foto y confirmar que sigue visible tras redesplegar.
- [ ] Pedido real desde un celular: llega al tablero y abre WhatsApp al número correcto.
- [ ] Cancelar y eliminar ese pedido de prueba.
- [ ] Entregar acceso al dueño y dejar acordado por escrito: quién paga hosting/dominio, soporte, respaldos y aviso de privacidad (se guardan nombre, teléfono y dirección).

## Pendientes antes de mostrar o proponer al cliente

- [ ] **Charolas six con polvo distinto por lata.** Hoy el escarchado es un solo polvo para las 6 latas. Analizar cómo manejar pedidos como 4 Coronas y 2 Victorias con polvos distintos en cada grupo (lata por lata, combinaciones cerveza + polvo u observaciones).
- [ ] **Inventario y agotados.** La app no ve las ventas del local, así que no descuenta existencias sola; alguien marca "Agotada" a mano. Ofrecer: (1) que el negocio designe a una persona administradora que lo actualice y (2) en horas de mucha clientela, soporte: el negocio avisa por mensaje y el super administrador lo marca desde su computadora.

