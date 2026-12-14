// Base de datos desechable: se recrea en cada corrida.
import { execSync } from "node:child_process";
import { rmSync } from "node:fs";

if (process.env.DATABASE_URL !== "file:./e2e.db") {
  throw new Error("Las pruebas E2E solo pueden borrar prisma/e2e.db");
}
rmSync("prisma/e2e.db", { force: true });
execSync("npx prisma db push --skip-generate", { stdio: "inherit" });
execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
