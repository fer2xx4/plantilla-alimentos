import { describe, expect, it } from "vitest";
import {
  buildWhatsappOrderUrl,
  generateOrderNumber,
  resolveOrderItems,
} from "@/lib/orders";

describe("order helpers", () => {
  it("generates formatted order numbers", () => {
    const folio = generateOrderNumber(new Date("2026-12-14T12:00:00Z"));
    expect(folio).toMatch(/^PED-261214-[A-F0-9]{4}$/);
  });

  it("resolves authoritative prices and rejects unavailable or missing products", () => {
    const resolved = resolveOrderItems(
      [{ productId: "p1", quantity: 2, notes: "  sin cebolla " }],
      [{ id: "p1", name: "Tacos", priceCents: 13500, isAvailable: true }]
    );

    expect(resolved).toEqual([
      {
        productId: "p1",
        productName: "Tacos",
        unitPriceCents: 13500,
        quantity: 2,
        notes: "sin cebolla",
        lineTotalCents: 27000,
        options: [],
      },
    ]);

    expect(() =>
      resolveOrderItems([{ productId: "missing", quantity: 1 }], [])
    ).toThrow(/PRODUCT_NOT_FOUND/);

    expect(() =>
      resolveOrderItems(
        [{ productId: "p2", quantity: 1 }],
        [{ id: "p2", name: "Agua", priceCents: 3500, isAvailable: false }]
      )
    ).toThrow(/PRODUCT_UNAVAILABLE:Agua/);
  });

  it("builds a clean WhatsApp summary link", () => {
    const url = buildWhatsappOrderUrl("+52 1 55 1234 5678", {
      orderNumber: "PED-261214-ABCD",
      businessName: "Sabores de la Casa",
      customerName: "Ana López",
      customerPhone: "5599887766",
      deliveryType: "DELIVERY",
      deliveryAddress: "Av. Reforma 100",
      paymentMethod: "CASH",
      notes: "Sin cubiertos",
      totalCents: 29500,
      currency: "MXN",
      items: [
        {
          productName: "Tacos",
          quantity: 2,
          lineTotalCents: 27000,
          notes: "sin cebolla",
          options: [
            { groupName: "Extras", optionName: "Guacamole", quantity: 1 },
            { groupName: "Extras", optionName: "Queso", quantity: 2 },
          ],
        },
      ],
    });

    expect(url.startsWith("https://wa.me/5215512345678?text=")).toBe(true);
    const decoded = decodeURIComponent(url.split("text=")[1]);
    expect(decoded).toContain("PED-261214-ABCD");
    expect(decoded).toContain("Av. Reforma 100");
    expect(decoded).toContain("295.00");
    expect(decoded).toContain("   - Extras: Guacamole, Queso x2");
  });
});
