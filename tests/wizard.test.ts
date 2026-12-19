import { describe, expect, it } from "vitest";
import {
  bump,
  canCompleteSteps,
  chooseOne,
  customerRule,
  extraCentsOf,
  isStepValid,
  labelsOf,
  stepKind,
  toggleMulti,
  toRequested,
  type WizardStep,
} from "@/lib/wizard";

const opt = (id: string, name: string, priceDeltaCents = 0, isAvailable = true) => ({
  id,
  name,
  priceDeltaCents,
  isAvailable,
});

const cerveza = (min: number, max: number, allowRepeat: boolean): WizardStep => ({
  title: null,
  groupName: "Cerveza",
  minSelect: min,
  maxSelect: max,
  allowRepeat,
  options: [opt("corona", "Corona"), opt("modelo", "Modelo"), opt("barril", "Barril", 1000)],
});

describe("pasos de una sola opción", () => {
  const step = cerveza(1, 1, false);

  it("elegir reemplaza la opción anterior", () => {
    let sel = chooseOne(step, {}, "corona");
    sel = chooseOne(step, sel, "modelo");
    expect(sel).toEqual({ modelo: 1 });
    expect(stepKind(step)).toBe("single");
  });

  it("si es obligatorio no se puede quitar, si es opcional sí", () => {
    expect(chooseOne(step, { corona: 1 }, "corona")).toEqual({ corona: 1 });
    expect(chooseOne(cerveza(0, 1, false), { corona: 1 }, "corona")).toEqual({});
  });
});

describe("pasos con casillas y con cantidades", () => {
  it("respeta el máximo en casillas", () => {
    const step = cerveza(0, 2, false);
    let sel = toggleMulti(step, {}, "corona");
    sel = toggleMulti(step, sel, "modelo");
    sel = toggleMulti(step, sel, "barril");
    expect(sel).toEqual({ corona: 1, modelo: 1 });
    expect(toggleMulti(step, sel, "corona")).toEqual({ modelo: 1 });
    expect(stepKind(step)).toBe("multi");
  });

  it("las seis cervezas se pueden repetir hasta completar", () => {
    const step = cerveza(6, 6, true);
    expect(stepKind(step)).toBe("repeat");
    let sel = {};
    for (let i = 0; i < 9; i++) sel = bump(step, sel, "corona", 1);
    expect(sel).toEqual({ corona: 6 });
    expect(isStepValid(step, sel)).toBe(true);

    sel = bump(step, sel, "corona", -2);
    expect(isStepValid(step, sel)).toBe(false);
    expect(bump(step, {}, "corona", -1)).toEqual({});
  });
});

describe("resumen del pedido", () => {
  const steps = [cerveza(1, 1, false)];

  it("suma extras y arma las etiquetas y el envío al servidor", () => {
    const sel = chooseOne(steps[0], {}, "barril");
    expect(extraCentsOf(steps, sel)).toBe(1000);
    expect(labelsOf(steps, sel)).toEqual([
      { groupName: "Cerveza", optionName: "Barril", quantity: 1 },
    ]);
    expect(toRequested(sel)).toEqual([{ optionId: "barril", quantity: 1 }]);
  });

  it("detecta productos que no se pueden pedir por falta de opciones", () => {
    const agotado: WizardStep = {
      ...cerveza(1, 1, false),
      options: [opt("a", "A", 0, false)],
    };
    expect(canCompleteSteps([agotado])).toBe(false);
    expect(canCompleteSteps([cerveza(1, 1, false)])).toBe(true);
    expect(canCompleteSteps([{ ...agotado, minSelect: 0 }])).toBe(true);
  });

  it("explica la regla al cliente", () => {
    expect(customerRule(cerveza(1, 1, false))).toBe("Elige 1");
    expect(customerRule(cerveza(6, 6, true))).toBe("Elige 6 (puedes repetir)");
    expect(customerRule(cerveza(0, 1, false))).toBe("Opcional · elige 1");
    expect(customerRule(cerveza(0, 3, false))).toBe("Opcional · hasta 3");
  });
});
