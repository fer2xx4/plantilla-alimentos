import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { handleApiError, HttpError, jsonOk } from "@/lib/http";
import { validateSteps } from "@/lib/options";
import { productStepsSchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

/** Reemplaza todos los pasos del producto (el orden es el del arreglo). */
export async function PUT(request: Request, context: RouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const { steps } = productStepsSchema.parse(await request.json());

    const problem = validateSteps(steps);
    if (problem) {
      throw new HttpError(problem, 400);
    }

    const product = await prisma.product.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!product) {
      throw new HttpError("Producto no encontrado.", 404);
    }

    const groupIds = steps.map((step) => step.groupId);
    const existing = await prisma.optionGroup.count({
      where: { id: { in: groupIds } },
    });
    if (existing !== groupIds.length) {
      throw new HttpError("Una de las listas elegidas ya no existe.", 404);
    }

    await prisma.$transaction([
      prisma.productOptionGroup.deleteMany({ where: { productId: id } }),
      prisma.productOptionGroup.createMany({
        data: steps.map((step, index) => ({
          productId: id,
          groupId: step.groupId,
          title: step.title?.trim() || null,
          minSelect: step.minSelect,
          maxSelect: step.maxSelect,
          allowRepeat: step.allowRepeat,
          sortOrder: index + 1,
        })),
      }),
    ]);

    const saved = await prisma.productOptionGroup.findMany({
      where: { productId: id },
      orderBy: { sortOrder: "asc" },
    });

    revalidatePath("/");
    return jsonOk(saved);
  } catch (error) {
    return handleApiError(error);
  }
}
