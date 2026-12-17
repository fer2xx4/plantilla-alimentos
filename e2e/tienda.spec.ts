import { expect, test } from "@playwright/test";

test("la tienda no muestra acceso al panel de administración", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Tema claro" })).toBeVisible();
  await expect(page.locator('a[href^="/admin"]')).toHaveCount(0);
});

test("el tema elegido se aplica y se recuerda", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");

  await page.getByRole("button", { name: "Tema oscuro" }).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Tema oscuro" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );

  await page.getByRole("button", { name: "Tema claro" }).click();
  await expect(html).toHaveAttribute("data-theme", "light");

  await page.getByRole("button", { name: "Tema del sistema" }).click();
  await expect(html).not.toHaveAttribute("data-theme", /.+/);
});
