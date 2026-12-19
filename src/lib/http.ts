import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";

export class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    { ok: false, error: message, ...(details ? { details } : {}) },
    { status }
  );
}

export class RateLimitError extends Error {
  retryAfterSeconds: number;
  constructor(retryAfterSeconds: number) {
    const minutes = Math.ceil(retryAfterSeconds / 60);
    super(`Demasiados intentos. Espera ${minutes} min e inténtalo de nuevo.`);
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function handleApiError(error: unknown) {
  unstable_rethrow(error);
  if (error instanceof ZodError) {
    return jsonError("Datos inválidos.", 400, error.flatten().fieldErrors);
  }
  if (error instanceof RateLimitError) {
    const response = jsonError(error.message, 429);
    response.headers.set("Retry-After", String(error.retryAfterSeconds));
    return response;
  }
  if (error instanceof HttpError) {
    return jsonError(error.message, error.status);
  }
  if (error instanceof Error && error.message === "FORBIDDEN") {
    return jsonError("No tienes permiso para hacer esto.", 403);
  }
  if (error instanceof Error && error.message === "UNAUTHORIZED") {
    return jsonError("No autorizado. Inicia sesión para continuar.", 401);
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string"
  ) {
    const code = (error as { code: string }).code;
    if (code === "P2025") {
      return jsonError("El registro solicitado no existe.", 404);
    }
    if (code === "P2002") {
      return jsonError("Ya existe un registro con ese identificador.", 409);
    }
    if (code === "P2003") {
      return jsonError(
        "No se puede completar la operación por referencias activas.",
        409
      );
    }
  }
  console.error("[API_ERROR]", error);
  return jsonError("Ocurrió un error interno en el servidor.", 500);
}
