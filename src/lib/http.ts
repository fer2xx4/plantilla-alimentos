import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    { ok: false, error: message, ...(details ? { details } : {}) },
    { status }
  );
}

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return jsonError("Datos inválidos.", 400, error.flatten().fieldErrors);
  }
  if (error instanceof Error && error.message === "UNAUTHORIZED") {
    return jsonError("No autorizado. Inicia sesión para continuar.", 401);
  }
  console.error("[API_ERROR]", error);
  return jsonError("Ocurrió un error interno en el servidor.", 500);
}
