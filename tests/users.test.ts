import { describe, expect, it } from "vitest";
import { generatePassword } from "@/lib/password";
import { managerCreateSchema, passwordResetSchema } from "@/lib/validations";

describe("cuentas de gerente", () => {
  it("normaliza el correo y exige una contraseña de 10 o más caracteres", () => {
    const ok = managerCreateSchema.parse({
      name: " Ana ",
      email: " ANA@Correo.com ",
      password: "ClaveSegura1",
    });
    expect(ok).toEqual({ name: "Ana", email: "ana@correo.com", password: "ClaveSegura1" });

    expect(managerCreateSchema.safeParse({ name: "Ana", email: "ana@correo.com", password: "corta" }).success).toBe(false);
    expect(managerCreateSchema.safeParse({ name: "Ana", email: "no-es-correo", password: "ClaveSegura1" }).success).toBe(false);
    expect(passwordResetSchema.safeParse({ password: "x".repeat(73) }).success).toBe(false);
  });

  it("genera contraseñas legibles y distintas", () => {
    const a = generatePassword();
    const b = generatePassword();
    expect(a).toHaveLength(12);
    expect(a).toMatch(/^[A-HJ-NP-Za-km-z2-9]+$/);
    expect(a).not.toBe(b);
    expect(passwordResetSchema.safeParse({ password: a }).success).toBe(true);
  });
});
