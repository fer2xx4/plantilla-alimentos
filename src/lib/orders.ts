import { randomBytes } from "node:crypto";
import { formatPrice } from "@/lib/money";
import {
  formatOptionLines,
  resolveSelections,
  type ProductOptionLinkSnapshot,
  type RequestedOption,
  type ResolvedOption,
} from "@/lib/options";
import type { DeliveryType, OrderStatus, PaymentMethod } from "@/lib/validations";

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  PENDING: {
    label: "Pendiente",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
  },
  PREPARING: {
    label: "En preparación",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
  },
  READY: {
    label: "Listo",
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
  },
  DELIVERED: {
    label: "Entregado",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  CANCELLED: {
    label: "Cancelado",
    badgeClass: "bg-stone-200 text-stone-700 border-stone-300",
  },
};

export const DELIVERY_TYPE_LABELS: Record<DeliveryType, string> = {
  PICKUP: "Recoger en local",
  DELIVERY: "Envío a domicilio",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Efectivo",
  TRANSFER: "Transferencia",
};

export function generateOrderNumber(date = new Date()): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `PED-${yy}${mm}${dd}-${suffix}`;
}

export interface RequestedOrderItem {
  productId: string;
  quantity: number;
  notes?: string | null;
  options?: RequestedOption[];
}

export interface CatalogProductSnapshot {
  id: string;
  name: string;
  priceCents: number;
  isAvailable: boolean;
  optionGroups?: ProductOptionLinkSnapshot[];
}

export interface ResolvedOrderItem {
  productId: string;
  productName: string;
  unitPriceCents: number;
  quantity: number;
  notes: string | null;
  lineTotalCents: number;
  options: ResolvedOption[];
}

/**
 * Resolves client-requested product IDs against authoritative DB products,
 * verifying availability and snapshotting current prices.
 */
export function resolveOrderItems(
  requestedItems: RequestedOrderItem[],
  catalogProducts: CatalogProductSnapshot[]
): ResolvedOrderItem[] {
  const productMap = new Map(catalogProducts.map((p) => [p.id, p]));

  return requestedItems.map((req) => {
    const product = productMap.get(req.productId);
    if (!product) {
      throw new Error(`PRODUCT_NOT_FOUND:${req.productId}`);
    }
    if (!product.isAvailable) {
      throw new Error(`PRODUCT_UNAVAILABLE:${product.name}`);
    }
    const { options, extraCents } = resolveSelections(
      product.optionGroups ?? [],
      req.options
    );
    const unitPriceCents = product.priceCents + extraCents;
    return {
      productId: product.id,
      productName: product.name,
      unitPriceCents,
      quantity: req.quantity,
      notes: req.notes?.trim() || null,
      lineTotalCents: unitPriceCents * req.quantity,
      options,
    };
  });
}

export interface WhatsappOrderSummaryInput {
  orderNumber: string;
  businessName: string;
  customerName: string;
  customerPhone: string;
  deliveryType: DeliveryType;
  deliveryAddress?: string | null;
  paymentMethod: PaymentMethod;
  notes?: string | null;
  totalCents: number;
  currency: string;
  items: Array<{
    productName: string;
    quantity: number;
    lineTotalCents: number;
    notes?: string | null;
    options?: Array<{ groupName: string; optionName: string; quantity: number }>;
  }>;
}

export function buildWhatsappOrderUrl(
  whatsappNumber: string,
  order: WhatsappOrderSummaryInput
): string {
  const digits = whatsappNumber.replace(/\D/g, "");
  const lines = [
    `Hola *${order.businessName}*, acabo de hacer un pedido:`,
    `Folio: *${order.orderNumber}*`,
    `Cliente: ${order.customerName} (${order.customerPhone})`,
    `Entrega: ${DELIVERY_TYPE_LABELS[order.deliveryType]}`,
  ];

  if (order.deliveryType === "DELIVERY" && order.deliveryAddress) {
    lines.push(`Dirección: ${order.deliveryAddress}`);
  }

  lines.push(`Pago: ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`);
  lines.push("", "*Detalle:*");

  for (const item of order.items) {
    const noteSuffix = item.notes ? ` (${item.notes})` : "";
    lines.push(
      `• ${item.quantity}x ${item.productName}${noteSuffix} — ${formatPrice(
        item.lineTotalCents,
        order.currency
      )}`
    );
    for (const line of formatOptionLines(item.options ?? [])) {
      lines.push(`   - ${line}`);
    }
  }

  if (order.notes) {
    lines.push("", `Notas: ${order.notes}`);
  }

  lines.push("", `*Total: ${formatPrice(order.totalCents, order.currency)}*`);

  const text = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${digits}?text=${text}`;
}
