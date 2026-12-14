import { describe, expect, it } from "vitest";
import { calculateOrderTotals, formatPrice, toCents } from "@/lib/money";

describe("money helpers", () => {
  it("converts decimal currency to integer cents without floating-point drift", () => {
    expect(toCents(125.5)).toBe(12550);
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0)).toBe(0);
  });

  it("rejects negative or non-finite amounts", () => {
    expect(() => toCents(-1)).toThrow();
    expect(() => toCents(Number.NaN)).toThrow();
  });

  it("calculates server-side order totals accurately", () => {
    const totals = calculateOrderTotals(
      [
        { unitPriceCents: 13500, quantity: 2 },
        { unitPriceCents: 4000, quantity: 1 },
      ],
      2500
    );

    expect(totals).toEqual({
      subtotalCents: 31000,
      deliveryFeeCents: 2500,
      totalCents: 33500,
    });
  });

  it("throws when order has no items or invalid quantities", () => {
    expect(() => calculateOrderTotals([], 0)).toThrow();
    expect(() =>
      calculateOrderTotals([{ unitPriceCents: 1000, quantity: 0 }], 0)
    ).toThrow();
    expect(() =>
      calculateOrderTotals([{ unitPriceCents: -100, quantity: 1 }], 0)
    ).toThrow();
  });

  it("formats cents into readable currency text", () => {
    const formatted = formatPrice(13500, "MXN");
    expect(formatted).toContain("135.00");
  });
});
