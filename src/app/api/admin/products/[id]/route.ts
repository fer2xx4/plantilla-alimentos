import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { buildUniqueSlug } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { handleApiError, HttpError, jsonOk } from "@/lib/http";
import { productSchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const data = productSchema.partial().parse(body);

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError("Producto no encontrado.", 404);
    }

    if (data.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: data.categoryId },
        select: { id: true },
      });
      if (!category) {
        throw new HttpError("La categoría seleccionada no existe.", 404);
      }
    }

    let nextSlug = existing.slug;
    if (data.name && data.name !== existing.name) {
      nextSlug = await buildUniqueSlug(data.name, async (candidate) => {
        const match = await prisma.product.findUnique({
          where: { slug: candidate },
          select: { id: true },
        });
        return match !== null && match.id !== id;
      });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
        ...(data.name !== undefined ? { name: data.name, slug: nextSlug } : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        ...(data.priceCents !== undefined ? { priceCents: data.priceCents } : {}),
        ...(data.imageUrl !== undefined
          ? { imageUrl: data.imageUrl || null }
          : {}),
        ...(data.isAvailable !== undefined
          ? { isAvailable: data.isAvailable }
          : {}),
        ...(data.isFeatured !== undefined
          ? { isFeatured: data.isFeatured }
          : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
      },
      include: {
        category: {
          select: { id: true, name: true },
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

    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new HttpError("Producto no encontrado.", 404);
    }

    await prisma.product.delete({ where: { id } });
    revalidatePath("/");
    revalidatePath("/admin");
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
