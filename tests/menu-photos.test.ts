import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PHOTOS, photoUrl, slugify } from "../prisma/menu-photos";

const seed = readFileSync("prisma/seed-charochelas.ts", "utf8");

describe("fotos del menú", () => {
  it("cada foto asignada existe en public/menu", () => {
    for (const name of Object.keys(PHOTOS)) {
      const url = photoUrl(name);
      expect(url, name).not.toBeNull();
      expect(existsSync(`public${url}`), `${name} -> ${url}`).toBe(true);
    }
  });

  it("cada nombre corresponde a un producto del menú", () => {
    for (const name of Object.keys(PHOTOS)) {
      expect(seed.includes(`name: "${name}"`), name).toBe(true);
    }
  });

  it("los productos que comparten foto usan la misma", () => {
    expect(photoUrl("Tostada de aguachile verde")).toBe(photoUrl("Tostada de aguachile negro"));
    expect(photoUrl("Producto sin foto")).toBeNull();
    expect(slugify("Gin tónic piña")).toBe("gin-tonic-pina");
  });
});
