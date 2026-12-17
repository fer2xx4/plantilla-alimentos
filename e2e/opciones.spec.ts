import { expect, test } from "@playwright/test";
import { E2E_ENV } from "./env";

test("un pedido con opciones suma el extra y se ve en el tablero", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Correo electrónico").fill(E2E_ENV.ADMIN_SEED_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_SEED_PASSWORD);
  await page.getByRole("button", { name: "Entrar al panel" }).click();
  await page.waitForURL(/\/admin$/);

  const products = (await (await page.request.get("/api/admin/products")).json()).data;
  const tacos = products.find((p: { name: string }) => p.name.startsWith("Orden de Tacos"));
  const options = tacos.optionGroups[0].group.options as Array<{ id: string; name: string }>;
  const guacamole = options.find((o) => o.name === "Guacamole extra")!;

  const order = (data: object) =>
    page.request.post("/api/orders", {
      headers: { "x-forwarded-for": "203.0.113.30" },
      data: {
        customerName: "Cliente Extras",
        customerPhone: "5511223344",
        deliveryType: "PICKUP",
        paymentMethod: "CASH",
        items: [{ productId: tacos.id, quantity: 2, ...data }],
      },
    });

  // Opción que no existe, o repetida donde no se permite: se rechaza.
  expect((await order({ options: [{ optionId: "no-existe", quantity: 1 }] })).status()).toBe(400);
  expect((await order({ options: [{ optionId: guacamole.id, quantity: 2 }] })).status()).toBe(400);

  const response = await order({ options: [{ optionId: guacamole.id, quantity: 1 }] });
  expect(response.status()).toBe(201);
  const created = (await response.json()).data;
  expect(created.totalCents).toBe((13500 + 2500) * 2);

  await page.goto("/admin/pedidos");
  const card = page.getByRole("article").filter({ hasText: created.orderNumber });
  await expect(card).toContainText("Extras de tacos: Guacamole extra");
});
