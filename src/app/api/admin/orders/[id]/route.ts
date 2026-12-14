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
      include: { items: true },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/pedidos");
    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
