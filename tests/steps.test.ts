import { describe, expect, it } from "vitest";
import { describeRule, validateSteps } from "@/lib/options";
import { optionSchema, productStepsSchema } from "@/lib/validations";

describe("validateSteps", () => {
  it("acepta pasos correctos", () => {
    expect(
      validateSteps([
        { groupId: "base", minSelect: 1, maxSelect: 1 },
        { groupId: "cerveza", minSelect: 6, maxSelect: 6 },
      ])
    ).toBeNull();
  });

  it("rechaza una lista repetida y un mínimo mayor al máximo", () => {
    expect(
      validateSteps([
        { groupId: "a", minSelect: 1, maxSelect: 1 },
        { groupId: "a", minSelect: 1, maxSelect: 1 },
      ])
    ).toMatch(/paso 2 repite/);
    expect(validateSteps([{ groupId: "a", minSelect: 3, maxSelect: 2 }])).toMatch(
      /mínimo no puede ser mayor/
    );
  });
});

describe("describeRule", () => {
  it("explica la regla en palabras", () => {
    expect(describeRule(1, 1, false)).toBe("El cliente debe elegir 1.");
    expect(describeRule(6, 6, true)).toBe(
      "El cliente debe elegir exactamente 6 (puede repetir)."
    );
    expect(describeRule(0, 1, false)).toBe("Opcional: puede elegir 1 o ninguna.");
    expect(describeRule(0, 3, false)).toBe("Opcional: puede elegir hasta 3.");
    expect(describeRule(1, 3, false)).toBe("El cliente debe elegir de 1 a 3.");
  });
});

describe("esquemas de opciones", () => {
  it("el precio extra no puede ser negativo", () => {
    expect(optionSchema.safeParse({ name: "Corona", priceDeltaCents: -5 }).success).toBe(false);
    expect(optionSchema.parse({ name: " Corona " })).toEqual({
      name: "Corona",
      priceDeltaCents: 0,
      isAvailable: true,
    });
  });

  it("limita los pasos de un producto", () => {
    const step = { groupId: "g", minSelect: 0, maxSelect: 1, allowRepeat: false };
    expect(productStepsSchema.safeParse({ steps: Array(13).fill(step) }).success).toBe(false);
    expect(productStepsSchema.safeParse({ steps: [step] }).success).toBe(true);
  });
});
