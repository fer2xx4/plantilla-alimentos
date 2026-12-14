/**
 * Formats integer cents into a localized currency string (default: MXN).
 */
export function formatPrice(cents: number, currency = "MXN"): string {
  const amount = cents / 100;
  try {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)} ${currency}`;
  }
}

/**
 * Converts a decimal currency amount (e.g. 125.5) into integer cents (12550).
 */
export function toCents(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("El monto debe ser un número válido no negativo.");
  }
  return Math.round(amount * 100);
}

export interface OrderLineInput {
  unitPriceCents: number;
  quantity: number;
}

export interface OrderTotals {
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
}

/**
 * Pure server-side order calculation using integer cents.
 */
export function calculateOrderTotals(
  items: OrderLineInput[],
  deliveryFeeCents: number
): OrderTotals {
  if (items.length === 0) {
    throw new Error("El pedido debe incluir al menos un producto.");
  }

  let subtotalCents = 0;
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("La cantidad de cada producto debe ser un entero positivo.");
    }
    if (!Number.isInteger(item.unitPriceCents) || item.unitPriceCents < 0) {
      throw new Error("El precio unitario en centavos no es válido.");
    }
    subtotalCents += item.unitPriceCents * item.quantity;
  }

  const safeDeliveryFee =
    Number.isInteger(deliveryFeeCents) && deliveryFeeCents >= 0
      ? deliveryFeeCents
      : 0;

  return {
    subtotalCents,
    deliveryFeeCents: safeDeliveryFee,
    totalCents: subtotalCents + safeDeliveryFee,
  };
}
