import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/http";
import { optionGroupSchema } from "@/lib/validations";

export async function GET() {
  try {
    await requireAdminSession();
    const groups = await prisma.optionGroup.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { options: { orderBy: { sortOrder: "asc" } } },
    });
    return jsonOk(groups);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const data = optionGroupSchema.parse(await request.json());

    const last = await prisma.optionGroup.findFirst({
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });
    const created = await prisma.optionGroup.create({
      data: { name: data.name, sortOrder: (last?.sortOrder ?? 0) + 1 },
      include: { options: true },
    });

    revalidatePath("/");
    return jsonOk(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
