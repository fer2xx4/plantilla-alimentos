import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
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
    await requireAdminSession();
    const body = await request.json();
    const data = businessConfigSchema.parse(body);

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
