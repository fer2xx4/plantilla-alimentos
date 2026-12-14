import { prisma } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/http";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return jsonOk({ status: "healthy", database: "connected" });
  } catch (error) {
    console.error("[HEALTHCHECK_ERROR]", error);
    return jsonError("Base de datos no disponible.", 503);
  }
}
