import { describe, expect, it } from "vitest";
import {
  formatOptionLines,
  OptionSelectionError,
  resolveSelections,
  type ProductOptionLinkSnapshot,
} from "@/lib/options";
import { resolveOrderItems } from "@/lib/orders";

const opt = (id: string, name: string, priceDeltaCents = 0, isAvailable = true) => ({
  id,
  name,
  priceDeltaCents,
  isAvailable,
});

const cerveza = {
  name: "Cerveza",
  options: [
    opt("corona", "Corona"),
    opt("modelo", "Modelo"),
    opt("victoria", "Victoria", 0, false),
    opt("barril", "Barril oscura", 1000),
  ],
};
const polvo = {
  name: "Polvo",
  options: [opt("tajin", "Tajín"), opt("ajonjoli", "Ajonjolí")],
};
const base = {
  name: "Base",
  options: [opt("sal", "Sal limón"), opt("cubana", "Cubana")],
};

// Michelada: una base, una cerveza, un polvo (todo obligatorio).
const michelada: ProductOptionLinkSnapshot[] = [
  { minSelect: 1, maxSelect: 1, allowRepeat: false, group: base },
  { minSelect: 1, maxSelect: 1, allowRepeat: false, group: cerveza },
  { minSelect: 1, maxSelect: 1, allowRepeat: false, group: polvo },
];

// Charola six: exactamente 6 latas, se pueden repetir.
const charola: ProductOptionLinkSnapshot[] = [
  { minSelect: 6, maxSelect: 6, allowRepeat: true, group: cerveza },
];

describe("resolveSelections", () => {
  it("acepta una michelada completa y suma el extra de la cerveza", () => {
    const result = resolveSelections(michelada, [
      { optionId: "cubana", quantity: 1 },
      { optionId: "barril", quantity: 1 },
      { optionId: "tajin", quantity: 1 },
    ]);
    expect(result.extraCents).toBe(1000);
    expect(formatOptionLines(result.options)).toEqual([
      "Base: Cubana",
      "Cerveza: Barril oscura",
      "Polvo: Tajín",
    ]);
  });

  it("pide los pasos obligatorios que faltan", () => {
    expect(() =>
      resolveSelections(michelada, [{ optionId: "cubana", quantity: 1 }])
    ).toThrow("Falta elegir: Cerveza.");
  });

  it("no deja elegir dos cervezas en una michelada", () => {
    expect(() =>
      resolveSelections(michelada, [
        { optionId: "sal", quantity: 1 },
        { optionId: "corona", quantity: 1 },
        { optionId: "modelo", quantity: 1 },
        { optionId: "tajin", quantity: 1 },
      ])
    ).toThrow('En "Cerveza" elige máximo 1.');
  });

  it("permite repetir cervezas en la charola, pero exige las seis", () => {
    const ok = resolveSelections(charola, [
      { optionId: "corona", quantity: 4 },
      { optionId: "modelo", quantity: 2 },
    ]);
    expect(formatOptionLines(ok.options)).toEqual(["Cerveza: Corona x4, Modelo x2"]);

    expect(() =>
      resolveSelections(charola, [{ optionId: "corona", quantity: 5 }])
    ).toThrow('En "Cerveza" elige al menos 6.');
    expect(() =>
      resolveSelections(charola, [{ optionId: "corona", quantity: 7 }])
    ).toThrow('En "Cerveza" elige máximo 6.');
  });

  it("rechaza repetir una opción cuando el paso no lo permite", () => {
    expect(() =>
      resolveSelections(michelada, [{ optionId: "sal", quantity: 2 }])
    ).toThrow(/una vez/);
  });

  it("rechaza opciones agotadas (409) o que no son del producto", () => {
    const agotada = () =>
      resolveSelections(charola, [{ optionId: "victoria", quantity: 6 }]);
    expect(agotada).toThrow(OptionSelectionError);
    expect(agotada).toThrow("ya no está disponible");

    expect(() =>
      resolveSelections(charola, [{ optionId: "tajin", quantity: 6 }])
    ).toThrow(/ya no existe/);
  });

  it("suma cantidades si la misma opción llega dos veces", () => {
    const result = resolveSelections(charola, [
      { optionId: "corona", quantity: 3 },
      { optionId: "corona", quantity: 3 },
    ]);
    expect(result.options).toHaveLength(1);
    expect(result.options[0].quantity).toBe(6);
  });

  it("los pasos opcionales pueden quedar vacíos", () => {
    const extras: ProductOptionLinkSnapshot[] = [
      {
        minSelect: 0,
        maxSelect: 2,
        allowRepeat: false,
        group: { name: "Quitar", options: [opt("c", "Sin cebolla"), opt("p", "Sin picante")] },
      },
    ];
    expect(resolveSelections(extras, [])).toEqual({ options: [], extraCents: 0 });
  });
});

describe("resolveOrderItems con opciones", () => {
  it("incluye el extra en el precio unitario y en el total de la línea", () => {
    const [item] = resolveOrderItems(
      [
        {
          productId: "m1",
          quantity: 2,
          options: [
            { optionId: "sal", quantity: 1 },
            { optionId: "barril", quantity: 1 },
            { optionId: "ajonjoli", quantity: 1 },
          ],
        },
      ],
      [
        {
          id: "m1",
          name: "Michelada sencilla",
          priceCents: 13000,
          isAvailable: true,
          optionGroups: michelada,
        },
      ]
    );
    expect(item.unitPriceCents).toBe(14000);
    expect(item.lineTotalCents).toBe(28000);
    expect(item.options).toHaveLength(3);
  });
});
