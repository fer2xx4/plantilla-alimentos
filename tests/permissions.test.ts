import { describe, expect, it } from "vitest";
import { canEditBrand, isSuperAdmin, lockBrandFields } from "@/lib/permissions";

describe("permisos", () => {
  it("solo el super administrador edita la marca", () => {
    expect(isSuperAdmin("SUPER_ADMIN")).toBe(true);
    expect(canEditBrand("SUPER_ADMIN")).toBe(true);
    expect(canEditBrand("ADMIN")).toBe(false);
    expect(canEditBrand("")).toBe(false);
  });

  it("conserva la marca guardada y deja pasar los datos de operación", () => {
    const stored = {
      name: "Las Charochelas de Neza II",
      tagline: "Pásele a las Charo",
      description: "Menú",
      primaryColor: "#d90b0b",
      accentColor: "#feda04",
      logoUrl: "/brand/charochelas-logo.webp",
      heroImageUrl: null,
    };
    const incoming = {
      ...stored,
      name: "Otro nombre",
      primaryColor: "#000000",
      logoUrl: null,
      phone: "5512345678",
      isOpen: false,
    };
    const result = lockBrandFields(incoming, stored);
    expect(result).toMatchObject({ ...stored, phone: "5512345678", isOpen: false });
  });
});
