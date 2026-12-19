import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { canEditBrand, lockBrandFields } from "@/lib/permissions";
import { DEFAULT_BUSINESS_CONFIG } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/http";
import { businessConfigSchema } from "@/lib/validations";

export async function GET() {
  try {
    await requireAdminSession();
    const config = await prisma.businessConfig.findUnique({
      where: { id: "default" },
    });
    return jsonOk(config ?? DEFAULT_BUSINESS_CONFIG);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const session = await requireAdminSession();
    const body = await request.json();
    let data = businessConfigSchema.parse(body);

    // El gerente cambia contacto y operación; la marca queda como estaba.
    if (!canEditBrand(session.role)) {
      const stored =
        (await prisma.businessConfig.findUnique({ where: { id: "default" } })) ??
        DEFAULT_BUSINESS_CONFIG;
      data = lockBrandFields(data, stored);
    }

    const updated = await prisma.businessConfig.upsert({
      where: { id: "default" },
      update: {
        ...data,
        logoUrl: data.logoUrl || null,
        heroImageUrl: data.heroImageUrl || null,
      },
      create: {
        id: "default",
        ...data,
        logoUrl: data.logoUrl || null,
        heroImageUrl: data.heroImageUrl || null,
      },
    });

    revalidatePath("/");
    revalidatePath("/admin");
    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
