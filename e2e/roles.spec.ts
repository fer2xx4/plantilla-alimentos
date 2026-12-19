import { expect, test } from "@playwright/test";
import { E2E_ENV } from "./env";

test("el super administrador puede editar la marca", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Correo electrónico").fill(E2E_ENV.ADMIN_SEED_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_SEED_PASSWORD);
  await page.getByRole("button", { name: "Entrar al panel" }).click();
  await page.waitForURL(/\/admin$/);

  await page.goto("/admin/negocio");
  await expect(page.getByText("solo los puede cambiar el super")).toHaveCount(0);
  await expect(page.locator("fieldset input").first()).toBeEnabled();
});
