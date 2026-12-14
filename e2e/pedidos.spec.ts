import { expect, test, type Page } from "@playwright/test";
import { E2E_ENV } from "./env";

const PRODUCT = "Bowl de Pollo al Grill";

async function placeOrder(page: Page, customerName: string) {
  await page.goto("/");
  await page
    .getByRole("article")
    .filter({ hasText: PRODUCT })
    .getByRole("button", { name: "Agregar", exact: true })
    .click();
  await page.getByRole("button", { name: /Pedido\s*1/ }).click();
  await page.getByPlaceholder("Ej. Ana López").fill(customerName);
  await page.getByPlaceholder("55 1234 5678").fill("5511223344");
  await page.getByRole("button", { name: "Confirmar pedido" }).click();

  const folio = page.getByText(/^PED-\d{6}-[0-9A-F]{4}$/);
  await expect(folio).toBeVisible();
  return folio.innerText();
}

async function openOrders(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Correo electrónico").fill(E2E_ENV.ADMIN_SEED_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_SEED_PASSWORD);
  await page.getByRole("button", { name: "Entrar al panel" }).click();
  await page.waitForURL(/\/admin$/);
  await page.goto("/admin/pedidos");
}

function orderCard(page: Page, folio: string) {
  return page.getByRole("article").filter({ hasText: folio });
}

test("el pedido del cliente llega al admin y avanza de estado", async ({ page }) => {
  const folio = await placeOrder(page, "Cliente E2E");
  await expect(
    page.getByRole("link", { name: "Enviar resumen por WhatsApp" })
  ).toHaveAttribute("href", new RegExp(`^https://wa\\.me/.*${folio}`));

  await openOrders(page);
  const card = orderCard(page, folio);
  await expect(card).toContainText("Cliente E2E");
  await expect(card).toContainText(PRODUCT);
  await expect(card.getByText("Pendiente", { exact: true })).toBeVisible();

  await card.getByRole("button", { name: "Preparar" }).click();
  await expect(card.getByText("En preparación", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Marcar listo" }).click();
  await expect(card.getByText("Listo", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Entregado" }).click();
  await expect(card.getByRole("button")).toHaveCount(0);

  await page.reload();
  await expect(card.getByText("Entregado", { exact: true })).toBeVisible();
});

test("solo un pedido cancelado se puede eliminar", async ({ page }) => {
  const folio = await placeOrder(page, "Pedido de Prueba");
  await openOrders(page);
  const card = orderCard(page, folio);
  await expect(card.getByRole("button", { name: "Eliminar" })).toHaveCount(0);

  // La API también lo impide, no solo la interfaz.
  const list = await (await page.request.get("/api/admin/orders")).json();
  const { id } = list.data.find(
    (o: { orderNumber: string }) => o.orderNumber === folio
  );
  expect((await page.request.delete(`/api/admin/orders/${id}`)).status()).toBe(409);

  await card.getByRole("button", { name: "Cancelar" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await card.getByRole("button", { name: "Eliminar" }).click();
  await expect(card).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Tablero de Pedidos" })).toBeVisible();
  await expect(card).toHaveCount(0);
});

test("sin sesión no se puede eliminar", async ({ request }) => {
  const response = await request.delete("/api/admin/orders/cualquiera");
  expect(response.status()).toBe(401);
});
