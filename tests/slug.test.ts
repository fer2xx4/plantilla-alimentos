import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it("normalizes Spanish accents and punctuation into clean URL slugs", () => {
    expect(slugify("Orden de Tacos Especiales (4 pzas)")).toBe(
      "orden-de-tacos-especiales-4-pzas"
    );
    expect(slugify("  Café con Leche & Pan Dulce! ")).toBe(
      "cafe-con-leche-pan-dulce"
    );
  });
});
