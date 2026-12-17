import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { buildUniqueSlug } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { handleApiError, HttpError, jsonOk } from "@/lib/http";
import { productSchema } from "@/lib/validations";

export async function GET() {
  try {
    await requireAdminSession();
    const products = await prisma.product.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      include: {
        category: {
          select: { id: true, name: true },
        },
        optionGroups: {
          orderBy: { sortOrder: "asc" },
          include: {
            group: {
              include: { options: { orderBy: { sortOrder: "asc" } } },
            },
          },
        },
      },
    });
    return jsonOk(products);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const data = productSchema.parse(body);

    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new HttpError("La categoría seleccionada no existe.", 404);
    }

    const slug = await buildUniqueSlug(data.name, async (candidate) => {
      const existing = await prisma.product.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      return existing !== null;
    });

    const created = await prisma.product.create({
      data: {
        categoryId: data.categoryId,
        name: data.name,
        slug,
        description: data.description,
        priceCents: data.priceCents,
        imageUrl: data.imageUrl || null,
        isAvailable: data.isAvailable,
        isFeatured: data.isFeatured,
        sortOrder: data.sortOrder,
      },
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
    });

    revalidatePath("/");
    revalidatePath("/admin");
    return jsonOk(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
