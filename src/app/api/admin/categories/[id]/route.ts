import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { buildUniqueSlug } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { handleApiError, HttpError, jsonOk } from "@/lib/http";
import { categorySchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const data = categorySchema.partial().parse(body);

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError("Categoría no encontrada.", 404);
    }

    let nextSlug = existing.slug;
    if (data.name && data.name !== existing.name) {
      nextSlug = await buildUniqueSlug(data.name, async (candidate) => {
        const match = await prisma.category.findUnique({
          where: { slug: candidate },
          select: { id: true },
        });
        return match !== null && match.id !== id;
      });
    }

    const updated = await prisma.category.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name, slug: nextSlug } : {}),
        ...(data.description !== undefined
          ? { description: data.description || null }
          : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    revalidatePath("/");
    revalidatePath("/admin");
    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;

    const category = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });

    if (!category) {
      throw new HttpError("Categoría no encontrada.", 404);
    }

    if (category._count.products > 0) {
      throw new HttpError(
        "No puedes eliminar una categoría que aún tiene productos asignados.",
        409
      );
    }

    await prisma.category.delete({ where: { id } });
    revalidatePath("/");
    revalidatePath("/admin");
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
