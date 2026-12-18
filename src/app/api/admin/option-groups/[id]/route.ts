import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { handleApiError, HttpError, jsonOk } from "@/lib/http";
import { optionGroupSchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const data = optionGroupSchema.parse(await request.json());

    const updated = await prisma.optionGroup.update({
      where: { id },
      data: { name: data.name },
      include: { options: { orderBy: { sortOrder: "asc" } } },
    });

    revalidatePath("/");
    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;

    const group = await prisma.optionGroup.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!group) {
      throw new HttpError("Lista no encontrada.", 404);
    }

    const usage = await prisma.productOptionGroup.count({
      where: { groupId: id },
    });
    if (usage > 0) {
      throw new HttpError(
        `Esta lista se usa en ${usage} ${
          usage === 1 ? "producto" : "productos"
        }. Quítala de sus pasos antes de eliminarla.`,
        409
      );
    }

    await prisma.optionGroup.delete({ where: { id } });
    revalidatePath("/");
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
