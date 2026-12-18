import { expect, test } from "@playwright/test";
import { E2E_ENV } from "./env";

test("el gerente crea una lista, la conecta a un producto y las reglas se aplican", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Correo electrónico").fill(E2E_ENV.ADMIN_SEED_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_SEED_PASSWORD);
  await page.getByRole("button", { name: "Entrar al panel" }).click();
  await page.waitForURL(/\/admin$/);
  await page.goto("/admin/opciones");

  // 1. Crear la lista y sus opciones.
  await page.getByLabel("Nombre de la nueva lista").fill("Cerveza E2E");
  await page.getByRole("button", { name: "Crear lista" }).click();
  const list = page.getByRole("region", { name: "Lista Cerveza E2E" });
  await expect(list).toBeVisible();

  const addOption = async (name: string, price: string) => {
    await list.getByPlaceholder("Nueva opción (ej. Corona)").fill(name);
    await list.getByPlaceholder("Extra $").fill(price);
    await list.getByRole("button", { name: "Agregar opción" }).click();
    await expect(list.getByRole("listitem").filter({ hasText: name })).toBeVisible();
  };
  await addOption("Corona", "5");
  await addOption("Modelo", "");

  // 2. Marcar Modelo como agotada.
  const modelo = list.getByRole("listitem").filter({ hasText: "Modelo" });
  await modelo.getByRole("button", { name: "Disponible" }).click();
  await expect(modelo.getByRole("button", { name: "Agotada" })).toBeVisible();

  // 3. Conectarla a un producto como paso obligatorio.
  await page.getByRole("button", { name: "Pasos por producto" }).click();
  await page.getByLabel("Producto").selectOption({ label: "Papas Sazonadas de la Casa" });
  await page.getByRole("button", { name: "Agregar paso" }).click();
  await page.getByLabel("Lista del paso 1").selectOption({ label: "Cerveza E2E" });
  await page.getByLabel("Texto del paso 1").fill("Escoge tu cerveza");
  await expect(page.getByText("El cliente debe elegir 1.")).toBeVisible();
  await page.getByRole("button", { name: "Guardar pasos" }).click();
  await expect(page.getByText("Pasos guardados.")).toBeVisible();

  // 4. El servidor aplica las reglas al pedir.
  const products = (await (await page.request.get("/api/admin/products")).json()).data;
  const papas = products.find((p: { name: string }) => p.name.startsWith("Papas Sazonadas"));
  const options = papas.optionGroups[0].group.options as Array<{ id: string; name: string }>;
  const corona = options.find((o) => o.name === "Corona")!;
  const modeloOpt = options.find((o) => o.name === "Modelo")!;

  const order = (opts?: Array<{ optionId: string; quantity: number }>) =>
    page.request.post("/api/orders", {
      headers: { "x-forwarded-for": "203.0.113.40" },
      data: {
        customerName: "Cliente Reglas",
        customerPhone: "5511223344",
        deliveryType: "PICKUP",
        paymentMethod: "CASH",
        items: [{ productId: papas.id, quantity: 1, options: opts }],
      },
    });

  const missing = await order();
  expect(missing.status()).toBe(400);
  expect((await missing.json()).error).toBe("Falta elegir: Cerveza E2E.");
  expect((await order([{ optionId: modeloOpt.id, quantity: 1 }])).status()).toBe(409);
  const ok = await order([{ optionId: corona.id, quantity: 1 }]);
  expect(ok.status()).toBe(201);
  expect((await ok.json()).data.totalCents).toBe(7500 + 500);

  // 5. Una lista en uso no se puede eliminar.
  await page.getByRole("button", { name: "Listas de opciones" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await list.getByRole("button", { name: "Eliminar lista" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Esta lista se usa en 1 producto" })
  ).toBeVisible();

  // 6. Al quitar el paso, ya se puede eliminar.
  await page.getByRole("button", { name: "Pasos por producto" }).click();
  await page.getByLabel("Producto").selectOption({ label: "Papas Sazonadas de la Casa (1 paso)" });
  await page.getByRole("button", { name: "Quitar paso" }).click();
  await page.getByRole("button", { name: "Guardar pasos" }).click();
  await expect(page.getByText("Pasos guardados.")).toBeVisible();

  await page.getByRole("button", { name: "Listas de opciones" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await list.getByRole("button", { name: "Eliminar lista" }).click();
  await expect(list).toHaveCount(0);
});
