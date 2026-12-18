import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/http";
import { optionSchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const data = optionSchema.partial().parse(await request.json());

    const updated = await prisma.option.update({ where: { id }, data });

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

    // Los pedidos guardan su propia copia, así que borrar es seguro.
    await prisma.option.delete({ where: { id } });

    revalidatePath("/");
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
