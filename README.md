# Plantilla Alimentos (MVP)

Plantilla web modular y profesional para negocios de alimentos y restaurantes, construida con **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM** y **Vitest**.

## Requisitos previos

* Node.js 20.9+ (probado en Node 24)
* npm 10+

## Instalación rápida en local

1. Copia las variables de entorno de ejemplo:
   ```bash
   cp .env.example .env
   ```
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. Genera el cliente de Prisma, crea la base de datos local SQLite y carga los datos demo:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
4. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```
5. Abre `http://localhost:3000` para ver la tienda y `http://localhost:3000/admin` para el panel administrativo.

### Credenciales demo iniciales (definidas en `.env`)
* **Correo:** `admin@ejemplo.com`
* **Contraseña:** `Admin1234!`

*(Cámbialas en `.env` antes de correr `npm run db:seed` para un cliente real).*

## Comandos principales

* `npm run dev` — Servidor de desarrollo
* `npm run build` — Compilación de producción
* `npm run lint` — Verificación de ESLint
* `npm test` — Ejecuta la suite de pruebas unitarias con Vitest
* `npm run test:e2e` — Pruebas E2E con Playwright (la primera vez: `npx playwright install chromium`). Usa `prisma/e2e.db`, no toca `dev.db`
* `npm run db:studio` — Abre Prisma Studio para explorar la base de datos

## Documentación

Consulta [docs/architecture.md](docs/architecture.md) para revisar la arquitectura, modelo relacional y el flujo para adaptar la plantilla a nuevos clientes.
