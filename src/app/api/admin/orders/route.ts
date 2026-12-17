import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/http";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/validations";

export async function GET(request: Request) {
  try {
    await requireAdminSession();

    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");
    const query = searchParams.get("q")?.trim();

    const validStatus = ORDER_STATUSES.includes(statusParam as OrderStatus)
      ? (statusParam as OrderStatus)
      : undefined;

    const orders = await prisma.order.findMany({
      where: {
        ...(validStatus ? { status: validStatus } : {}),
        ...(query
          ? {
              OR: [
                { orderNumber: { contains: query } },
                { customerName: { contains: query } },
                { customerPhone: { contains: query } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        items: { include: { options: true } },
      },
    });

    return jsonOk(orders);
  } catch (error) {
    return handleApiError(error);
  }
}
