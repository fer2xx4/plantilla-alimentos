import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { handleApiError, HttpError, jsonOk } from "@/lib/http";
import { updateOrderStatusSchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const { status } = updateOrderStatusSchema.parse(body);

    const existing = await prisma.order.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new HttpError("Pedido no encontrado.", 404);
    }

    const updated = await prisma.order.update({
      where: { id },
      data: { status },
      include: { items: { include: { options: true } } },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/pedidos");
    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;

    const existing = await prisma.order.findUnique({
      where: { id },
      select: { status: true },
    });
    if (!existing) {
      throw new HttpError("Pedido no encontrado.", 404);
    }
    if (existing.status !== "CANCELLED") {
      throw new HttpError("Solo se pueden eliminar pedidos cancelados.", 409);
    }

    // Los OrderItem se borran en cascada (ver schema.prisma).
    await prisma.order.delete({ where: { id } });

    revalidatePath("/admin");
    revalidatePath("/admin/pedidos");
    return jsonOk({ id });
  } catch (error) {
    return handleApiError(error);
  }
}
