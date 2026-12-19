import { expect, test } from "@playwright/test";
import { E2E_ENV, E2E_PORT } from "./env";

test("el super administrador crea un gerente, lo limita y lo elimina", async ({ page, browser }) => {
  // 1. El super administrador crea la cuenta.
  await page.goto("/admin/login");
  await page.getByLabel("Correo electrónico").fill(E2E_ENV.ADMIN_SEED_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_SEED_PASSWORD);
  await page.getByRole("button", { name: "Entrar al panel" }).click();
  await page.waitForURL(/\/admin$/);

  await page.getByRole("link", { name: "Usuarios" }).click();
  await page.getByLabel("Nombre del gerente").fill("Gerente E2E");
  await page.getByLabel("Correo del gerente").fill("gerente@e2e.test");
  await page.getByLabel("Contraseña del gerente").fill("GerentePass123");
  await page.getByRole("button", { name: "Crear gerente" }).click();
  const row = page.getByRole("listitem").filter({ hasText: "gerente@e2e.test" });
  await expect(row).toBeVisible();

  // Un correo repetido se rechaza.
  await page.getByLabel("Nombre del gerente").fill("Otro");
  await page.getByLabel("Correo del gerente").fill("gerente@e2e.test");
  await page.getByLabel("Contraseña del gerente").fill("GerentePass123");
  await page.getByRole("button", { name: "Crear gerente" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Ya existe una cuenta con ese correo." })
  ).toBeVisible();

  // 2. El gerente entra y solo ve lo suyo.
  const context = await browser.newContext({ baseURL: `http://localhost:${E2E_PORT}` });
  const gerente = await context.newPage();
  await gerente.goto("/admin/login");
  await gerente.getByLabel("Correo electrónico").fill("gerente@e2e.test");
  await gerente.getByLabel("Contraseña").fill("GerentePass123");
  await gerente.getByRole("button", { name: "Entrar al panel" }).click();
  await gerente.waitForURL(/\/admin$/);
  await expect(gerente.getByRole("link", { name: "Usuarios" })).toHaveCount(0);

  await gerente.goto("/admin/usuarios");
  await gerente.waitForURL(/\/admin$/);
  expect((await gerente.request.get("/api/admin/users")).status()).toBe(403);

  // Cambia el contacto, pero la marca queda igual aunque la mande modificada.
  const before = (await (await gerente.request.get("/api/admin/business")).json()).data;
  const attempt = await gerente.request.put("/api/admin/business", {
    data: { ...before, name: "Nombre Hackeado", primaryColor: "#000000", phone: "5599887766" },
  });
  expect(attempt.status()).toBe(200);
  const after = (await (await gerente.request.get("/api/admin/business")).json()).data;
  expect(after.name).toBe(before.name);
  expect(after.primaryColor).toBe(before.primaryColor);
  expect(after.phone).toBe("5599887766");

  await gerente.goto("/admin/negocio");
  await expect(gerente.getByText("solo los puede cambiar el super")).toBeVisible();
  await expect(gerente.locator("fieldset input").first()).toBeDisabled();

  // 3. Al eliminar la cuenta, su sesión deja de servir de inmediato.
  page.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Eliminar" }).click();
  await expect(row).toHaveCount(0);
  expect((await gerente.request.get("/api/admin/orders")).status()).toBe(401);

  await context.close();
});
