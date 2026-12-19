/**
 * Asigna las fotos de public/menu/ a los productos que ya existen, sin tocar
 * nada más (precios, opciones y pedidos se conservan).
 *
 * Uso:   npm run db:photos
 */
import { PrismaClient } from "@prisma/client";
import { PHOTOS, photoUrl } from "./menu-photos";

try {
  process.loadEnvFile?.();
} catch {
  // Las variables pueden venir del entorno.
}

const prisma = new PrismaClient();

async function main() {
  let updated = 0;
  const missing: string[] = [];

  for (const name of Object.keys(PHOTOS)) {
    const result = await prisma.product.updateMany({
      where: { name },
      data: { imageUrl: photoUrl(name) },
    });
    if (result.count === 0) missing.push(name);
    updated += result.count;
  }

  console.log(`Fotos asignadas a ${updated} productos.`);
  if (missing.length > 0) {
    console.log(`No encontré estos productos (se omitieron): ${missing.join(", ")}`);
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
