import { describe, expect, it } from "vitest";
import {
  businessConfigSchema,
  createOrderSchema,
  loginSchema,
  productSchema,
} from "@/lib/validations";

describe("validations", () => {
  it("accepts valid admin login credentials", () => {
    const parsed = loginSchema.parse({
      email: "admin@ejemplo.com",
      password: "Password123",
    });
    expect(parsed.email).toBe("admin@ejemplo.com");
  });

  it("requires deliveryAddress when deliveryType is DELIVERY", () => {
    const result = createOrderSchema.safeParse({
      customerName: "Carlos Ruiz",
      customerPhone: "5512345678",
      deliveryType: "DELIVERY",
      deliveryAddress: "",
      paymentMethod: "CASH",
      items: [{ productId: "prod-1", quantity: 1 }],
    });

    expect(result.success).toBe(false);
  });

  it("allows PICKUP orders without deliveryAddress", () => {
    const result = createOrderSchema.safeParse({
      customerName: "Carlos Ruiz",
      customerPhone: "5512345678",
      deliveryType: "PICKUP",
      paymentMethod: "TRANSFER",
      items: [{ productId: "prod-1", quantity: 2 }],
    });

    expect(result.success).toBe(true);
  });

  it("rejects invalid hex colors in business config", () => {
    const result = businessConfigSchema.safeParse({
      name: "Mi Cocina",
      tagline: "Rico",
      description: "Comida casera",
      primaryColor: "orange",
      accentColor: "#1c1917",
      phone: "5512345678",
      whatsappNumber: "5215512345678",
      address: "Calle 1",
      openingHours: "9-6",
      currency: "MXN",
      isOpen: true,
      deliveryEnabled: true,
      pickupEnabled: true,
      deliveryFeeCents: 0,
    });

    expect(result.success).toBe(false);
  });

  it("validates product priceCents minimum", () => {
    const tooCheap = productSchema.safeParse({
      categoryId: "cat-1",
      name: "Salsa extra",
      description: "Porción pequeña",
      priceCents: 50,
    });
    expect(tooCheap.success).toBe(false);
  });
});
