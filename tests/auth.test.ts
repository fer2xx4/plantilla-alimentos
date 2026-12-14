import { describe, expect, it } from "vitest";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";

describe("auth helpers", () => {
  it("hashes and verifies passwords securely", async () => {
    const hash = await hashPassword("SuperSegura123!");
    expect(hash).not.toBe("SuperSegura123!");
    expect(await verifyPassword("SuperSegura123!", hash)).toBe(true);
    expect(await verifyPassword("Incorrecta", hash)).toBe(false);
  });

  it("signs and verifies admin session JWT tokens", async () => {
    const token = await signSessionToken({
      userId: "user-1",
      email: "admin@ejemplo.com",
      name: "Administrador",
      role: "ADMIN",
    });

    const payload = await verifySessionToken(token);
    expect(payload).toEqual({
      userId: "user-1",
      email: "admin@ejemplo.com",
      name: "Administrador",
      role: "ADMIN",
    });
  });

  it("returns null for tampered or malformed tokens", async () => {
    expect(await verifySessionToken("not.a.valid.token")).toBeNull();
  });
});
