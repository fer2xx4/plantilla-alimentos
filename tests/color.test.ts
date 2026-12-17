import { describe, expect, it } from "vitest";
import { readableTextOn } from "@/lib/color";

describe("readableTextOn", () => {
  it("usa texto blanco sobre colores oscuros", () => {
    expect(readableTextOn("#7f1d1d")).toBe("#ffffff");
    expect(readableTextOn("#1c1917")).toBe("#ffffff");
  });

  it("usa texto oscuro sobre colores claros", () => {
    expect(readableTextOn("#facc15")).toBe("#161110");
    expect(readableTextOn("#fff")).toBe("#161110");
  });

  it("no falla con un valor inválido", () => {
    expect(readableTextOn("rojo")).toBe("#ffffff");
  });
});
