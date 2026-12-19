import { hashPassword, requireSuperAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { handleApiError, HttpError, jsonOk } from "@/lib/http";
import { MANAGER_ROLE } from "@/lib/permissions";
import { passwordResetSchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

/** Solo se administran cuentas de gerente, nunca la del super administrador. */
async function findManager(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  });
  if (!user || user.role !== MANAGER_ROLE) {
    throw new HttpError("Cuenta de gerente no encontrada.", 404);
  }
  return user;
}

/** Cambia la contraseña de un gerente. */
export async function PATCH(request: Request, context: RouteContext) {
  try {
    await requireSuperAdmin();
    const { id } = await context.params;
    const { password } = passwordResetSchema.parse(await request.json());
    await findManager(id);

    await prisma.user.update({
      where: { id },
      data: { passwordHash: await hashPassword(password) },
    });
    return jsonOk({ updated: true });
  } catch (error) {
    return handleApiError(error);
  }
}

/** Elimina la cuenta: su sesión deja de funcionar de inmediato. */
export async function DELETE(_request: Request, context: RouteContext) {
  try {
    await requireSuperAdmin();
    const { id } = await context.params;
    await findManager(id);

    await prisma.user.delete({ where: { id } });
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
