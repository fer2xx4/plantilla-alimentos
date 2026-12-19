import { expect, test } from "@playwright/test";
import { E2E_ENV } from "./env";

test("el cliente arma un producto por pasos y el pedido conserva sus opciones", async ({ page }) => {
  // Preparación: el gerente deja un producto con un paso obligatorio y uno opcional.
  await page.goto("/admin/login");
  await page.getByLabel("Correo electrónico").fill(E2E_ENV.ADMIN_SEED_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_SEED_PASSWORD);
  await page.getByRole("button", { name: "Entrar al panel" }).click();
  await page.waitForURL(/\/admin$/);

  const api = page.request;
  const products = (await (await api.get("/api/admin/products")).json()).data;
  const tacos = products.find((p: { name: string }) => p.name.startsWith("Orden de Tacos"));
  const original = tacos.optionGroups.map(
    (l: { groupId: string; title: string | null; minSelect: number; maxSelect: number; allowRepeat: boolean }) => ({
      groupId: l.groupId,
      title: l.title ?? "",
      minSelect: l.minSelect,
      maxSelect: l.maxSelect,
      allowRepeat: l.allowRepeat,
    })
  );
  const list = (await (await api.post("/api/admin/option-groups", { data: { name: "Salsa E2E" } })).json()).data;
  for (const [name, priceDeltaCents] of [["Verde", 0], ["Habanero", 1000]] as const) {
    await api.post(`/api/admin/option-groups/${list.id}/options`, { data: { name, priceDeltaCents } });
  }
  const salsa = { groupId: list.id, title: "Escoge tu salsa", minSelect: 1, maxSelect: 1, allowRepeat: false };
  await api.put(`/api/admin/products/${tacos.id}/option-groups`, { data: { steps: [salsa, ...original] } });

  try {
    await page.goto("/");
    const card = page.getByRole("article").filter({ hasText: "Orden de Tacos Especiales" });
    await card.getByRole("button", { name: /^Armar/ }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Paso 1 de 2")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Siguiente" })).toBeDisabled();
    await dialog.getByRole("radio", { name: /Habanero/ }).click();
    await dialog.getByRole("button", { name: "Siguiente" }).click();

    await dialog.getByRole("checkbox", { name: /Guacamole extra/ }).click();
    await dialog.getByRole("button", { name: "Revisar pedido" }).click();
    await dialog.getByLabel("Observaciones (opcional)").fill("sin cebolla");
    await dialog.getByRole("button", { name: "Agregar uno más" }).click();
    await dialog.getByRole("button", { name: /Agregar al pedido/ }).click();
    await expect(dialog).toHaveCount(0);

    await page.getByRole("button", { name: "Pedido 2" }).click();
    await expect(page.getByText("Salsa E2E: Habanero")).toBeVisible();
    await expect(page.getByText("Extras de tacos: Guacamole extra")).toBeVisible();

    await page.getByPlaceholder("Ej. Ana López").fill("Cliente Armado");
    await page.getByPlaceholder("55 1234 5678").fill("5511223344");
    await page.getByRole("button", { name: "Confirmar pedido" }).click();

    await expect(page.getByText(/^PED-\d{6}-[0-9A-F]{4}$/)).toBeVisible();
    await expect(page.getByText("Salsa E2E: Habanero")).toBeVisible();
    // (135.00 + 10.00 + 25.00) x 2
    await expect(page.getByText("$340.00").first()).toBeVisible();
  } finally {
    await api.put(`/api/admin/products/${tacos.id}/option-groups`, { data: { steps: original } });
    await api.delete(`/api/admin/option-groups/${list.id}`);
  }
});
