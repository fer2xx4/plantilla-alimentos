import { expect, test } from "@playwright/test";
import { E2E_ENV } from "./env";

// Cada prueba usa una IP ficticia para no bloquear a las demás.
const from = (ip: string) => ({ "x-forwarded-for": ip });

test("el login se bloquea tras 10 intentos fallidos", async ({ request }) => {
  const attempt = (password: string) =>
    request.post("/api/auth/login", {
      headers: from("203.0.113.10"),
      data: { email: E2E_ENV.ADMIN_SEED_EMAIL, password },
    });

  for (let i = 0; i < 10; i++) {
    expect((await attempt("incorrecta")).status()).toBe(401);
  }
  // Ni la contraseña correcta pasa mientras dura el bloqueo.
  const blocked = await attempt(E2E_ENV.ADMIN_SEED_PASSWORD);
  expect(blocked.status()).toBe(429);
  expect(Number(blocked.headers()["retry-after"])).toBeGreaterThan(0);
});

test("los pedidos se limitan a 10 por ventana", async ({ page, request }) => {
  // Toma un producto real desde la tienda creando un pedido y leyendo su id.
  await page.goto("/");
  const response = page.waitForResponse("**/api/orders");
  await page
    .getByRole("article")
    .filter({ hasText: "Bowl de Pollo al Grill" })
    .getByRole("button", { name: "Agregar", exact: true })
    .click();
  await page.getByRole("button", { name: /Pedido\s*1/ }).click();
  await page.getByPlaceholder("Ej. Ana López").fill("Cliente Límite");
  await page.getByPlaceholder("55 1234 5678").fill("5511223344");
  await page.getByRole("button", { name: "Confirmar pedido" }).click();
  const payload = (await response).request().postDataJSON();

  const send = () =>
    request.post("/api/orders", {
      headers: from("203.0.113.20"),
      data: payload,
    });
  for (let i = 0; i < 10; i++) {
    expect((await send()).status()).toBe(201);
  }
  expect((await send()).status()).toBe(429);
});
