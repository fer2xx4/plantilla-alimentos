import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { buildUniqueSlug } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/http";
import { categorySchema } from "@/lib/validations";

export async function GET() {
  try {
    await requireAdminSession();
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
    return jsonOk(categories);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const data = categorySchema.parse(body);

    const slug = await buildUniqueSlug(data.name, async (candidate) => {
      const existing = await prisma.category.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      return existing !== null;
    });

    const created = await prisma.category.create({
      data: {
        name: data.name,
        slug,
        description: data.description || null,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      },
      include: {
        _count: {
          select: { products: true },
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
