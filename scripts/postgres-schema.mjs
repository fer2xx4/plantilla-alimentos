// Genera prisma/schema.postgres.prisma a partir del esquema local (SQLite),
// para mantener un solo lugar donde editar los modelos.
import { readFileSync, writeFileSync } from "node:fs";

const source = readFileSync("prisma/schema.prisma", "utf8");
if (!source.includes('provider = "sqlite"')) {
  throw new Error('No se encontró provider = "sqlite" en prisma/schema.prisma');
}
writeFileSync(
  "prisma/schema.postgres.prisma",
  source.replace('provider = "sqlite"', 'provider = "postgresql"')
);
console.log("Creado prisma/schema.postgres.prisma");
