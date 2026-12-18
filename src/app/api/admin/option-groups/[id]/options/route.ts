import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { handleApiError, HttpError, jsonOk } from "@/lib/http";
import { optionSchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const data = optionSchema.parse(await request.json());

    const group = await prisma.optionGroup.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!group) {
      throw new HttpError("Lista no encontrada.", 404);
    }

    const last = await prisma.option.findFirst({
      where: { groupId: id },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });
    const created = await prisma.option.create({
      data: { ...data, groupId: id, sortOrder: (last?.sortOrder ?? 0) + 1 },
    });

    revalidatePath("/");
    return jsonOk(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
