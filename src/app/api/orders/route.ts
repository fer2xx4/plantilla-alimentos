import { revalidatePath } from "next/cache";
import { DEFAULT_BUSINESS_CONFIG } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { handleApiError, HttpError, jsonOk } from "@/lib/http";
import { calculateOrderTotals } from "@/lib/money";
import { OptionSelectionError } from "@/lib/options";
import { generateOrderNumber, resolveOrderItems } from "@/lib/orders";
import { enforceRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { createOrderSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = createOrderSchema.parse(body);

    const config =
      (await prisma.businessConfig.findUnique({ where: { id: "default" } })) ??
      DEFAULT_BUSINESS_CONFIG;

    if (!config.isOpen) {
      throw new HttpError(
        "El negocio está cerrado temporalmente y no recibe pedidos ahora.",
        400
      );
    }

    if (input.deliveryType === "DELIVERY" && !config.deliveryEnabled) {
      throw new HttpError("El envío a domicilio no está disponible.", 400);
    }

    if (input.deliveryType === "PICKUP" && !config.pickupEnabled) {
      throw new HttpError("Recoger en sucursal no está disponible.", 400);
    }

    const productIds = Array.from(new Set(input.items.map((i) => i.productId)));
    const catalogProducts = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        name: true,
        priceCents: true,
        isAvailable: true,
        optionGroups: {
          orderBy: { sortOrder: "asc" },
          select: {
            minSelect: true,
            maxSelect: true,
            allowRepeat: true,
            group: {
              select: {
                name: true,
                options: {
                  orderBy: { sortOrder: "asc" },
                  select: {
                    id: true,
                    name: true,
                    priceDeltaCents: true,
                    isAvailable: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    let resolvedItems;
    try {
      resolvedItems = resolveOrderItems(input.items, catalogProducts);
    } catch (err) {
      if (err instanceof OptionSelectionError) {
        throw new HttpError(err.message, err.status);
      }
      if (err instanceof Error) {
        if (err.message.startsWith("PRODUCT_NOT_FOUND:")) {
          throw new HttpError(
            "Uno de los productos seleccionados ya no existe.",
            404
          );
        }
        if (err.message.startsWith("PRODUCT_UNAVAILABLE:")) {
          const productName = err.message.replace("PRODUCT_UNAVAILABLE:", "");
          throw new HttpError(
            `"${productName}" ya no está disponible por el momento.`,
            409
          );
        }
      }
      throw err;
    }

    const deliveryFeeCents =
      input.deliveryType === "DELIVERY" ? config.deliveryFeeCents : 0;

    const totals = calculateOrderTotals(resolvedItems, deliveryFeeCents);

    // Solo cuentan los pedidos válidos: un error al llenar datos no gasta intentos.
    await enforceRateLimit(request, RATE_LIMITS.order);

    const created = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        deliveryType: input.deliveryType,
        deliveryAddress:
          input.deliveryType === "DELIVERY"
            ? input.deliveryAddress?.trim() || null
            : null,
        paymentMethod: input.paymentMethod,
        notes: input.notes?.trim() || null,
        status: "PENDING",
        subtotalCents: totals.subtotalCents,
        deliveryFeeCents: totals.deliveryFeeCents,
        totalCents: totals.totalCents,
        items: {
          create: resolvedItems.map(({ options, ...item }) => ({
            ...item,
            options: { create: options },
          })),
        },
      },
      include: {
        items: { include: { options: true } },
      },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/pedidos");
    return jsonOk(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
