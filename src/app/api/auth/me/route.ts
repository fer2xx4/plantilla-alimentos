import { getAdminSession } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return jsonError("Sesión no iniciada.", 401);
  }
  return jsonOk({ user: session });
}
