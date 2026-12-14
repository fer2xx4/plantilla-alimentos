import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { RateLimitError } from "@/lib/http";

export interface RateLimitRule {
  scope: string;
  limit: number;
  windowMs: number;
}

export const RATE_LIMITS = {
  login: { scope: "login", limit: 10, windowMs: 15 * 60 * 1000 },
  order: { scope: "order", limit: 10, windowMs: 10 * 60 * 1000 },
} satisfies Record<string, RateLimitRule>;

/**
 * Vercel sobrescribe `x-forwarded-for` con la IP real del visitante.
 * En otro hosting, confirma que el proxy haga lo mismo.
 */
export function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
  );
}

/** Se guarda un hash para no almacenar la IP en texto plano. */
export function rateLimitKey(request: Request, rule: RateLimitRule): string {
  const hash = createHash("sha256").update(getClientIp(request)).digest("hex");
  return `${rule.scope}:${hash}`;
}

async function increment(key: string, windowMs: number) {
  const args = {
    where: { key },
    create: { key, count: 1, resetAt: new Date(Date.now() + windowMs) },
    update: { count: { increment: 1 } },
  };
  try {
    return await prisma.rateLimit.upsert(args);
  } catch (error) {
    // Dos primeras peticiones simultáneas pueden chocar al crear la fila.
    if ((error as { code?: string }).code !== "P2002") throw error;
    return prisma.rateLimit.upsert(args);
  }
}

export async function enforceRateLimit(
  request: Request,
  rule: RateLimitRule
): Promise<void> {
  // Borra las ventanas vencidas: reinicia contadores y evita acumular filas.
  await prisma.rateLimit.deleteMany({
    where: { resetAt: { lte: new Date() } },
  });

  const entry = await increment(rateLimitKey(request, rule), rule.windowMs);
  if (entry.count > rule.limit) {
    const seconds = Math.ceil((entry.resetAt.getTime() - Date.now()) / 1000);
    throw new RateLimitError(Math.max(1, seconds));
  }
}

export async function clearRateLimit(
  request: Request,
  rule: RateLimitRule
): Promise<void> {
  await prisma.rateLimit.deleteMany({
    where: { key: rateLimitKey(request, rule) },
  });
}
