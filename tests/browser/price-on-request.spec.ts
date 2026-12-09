import { test, expect } from "@playwright/test";
import PocketBase from "pocketbase";
import { readFileSync } from "node:fs";
process.loadEnvFile(".test-runtime/.env.test");
const pb = new PocketBase("http://127.0.0.1:8097");
const headers = { origin: "http://localhost:3217" };

test("precio a consultar: panel, consulta sin carrito y rechazo de pedidos con precio anterior", async ({
  page,
}) => {
  await pb
    .collection("_superusers")
    .authWithPassword(
      process.env.POCKETBASE_SUPERUSER_EMAIL!,
      process.env.POCKETBASE_SUPERUSER_PASSWORD!,
    );
  const data = new FormData();
  data.set("name", "Pieza prueba consulta");
  data.set("description", "Pieza para verificar precio opcional");
  data.set("priceMinor", "500000");
  data.set("currency", "ARS");
  data.set("published", "true");
  data.set(
    "image",
    new File([readFileSync(".test-runtime/sample.png")], "foto.png", {
      type: "image/png",
    }),
  );
  const product = await pb.collection("products").create(data);
  const ids = [product.id];
  try {
    await page.goto("/tienda");
    const card = page
      .locator("article")
      .filter({
        has: page.getByRole("button", { name: product.name, exact: true }),
      });
    await card.getByRole("button", { name: "Agregar", exact: true }).click();
    await page.goto("/admin/login");
    await page
      .getByLabel("Correo", { exact: true })
      .fill(process.env.STAFF_EMAIL!);
    await page
      .getByLabel("Contraseña", { exact: true })
      .fill(process.env.STAFF_PASSWORD!);
    await page.getByRole("button", { name: "Entrar al panel" }).click();
    await page.waitForURL("**/admin");
    await page.goto("/admin/products");
    const row = page
      .locator(".record-list article")
      .filter({ hasText: product.name });
    await row.getByRole("button", { name: "Editar", exact: true }).click();
    const price = page.getByLabel(/Precio en centavos/);
    await price.fill("");
    await page.getByLabel("Precio a consultar", { exact: true }).check();
    await expect(price).toBeDisabled();
    await page
      .getByRole("button", { name: "Guardar y publicar", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("Contenido guardado");
    const saved = await pb.collection("products").getOne(product.id);
    expect(saved.price_on_request).toBe(true);
    expect(saved.priceMinor).toBe(0);
    await page.goto("/tienda");
    await expect(
      card.getByText("Precio a consultar", { exact: true }),
    ).toBeVisible();
    await expect(
      card.getByRole("button", { name: "Agregar", exact: true }),
    ).toHaveCount(0);
    const link = card.getByRole("link", { name: /Consultar precio/ });
    const url = new URL((await link.getAttribute("href"))!);
    expect(url.origin).toBe("https://wa.me");
    expect(url.searchParams.get("text")).toContain(product.name);
    expect(url.searchParams.get("text")).toContain(
      `tienda?alfombra=${product.id}`,
    );
    await expect(
      page.getByRole("button", { name: "Enviar pedido por WhatsApp" }),
    ).toBeDisabled();
    await card.getByRole("button", { name: product.name, exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByText("Precio a consultar", { exact: true }),
    ).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Agregar al carrito" }),
    ).toHaveCount(0);
    await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
    const rejected = await page.request.post("/api/pedidos", {
      headers,
      data: {
        email: "test@example.test",
        items: [{ id: product.id, quantity: 1 }],
        seenPrices: { [product.id]: 500000 },
        confirmationToken: "a".repeat(64),
      },
    });
    expect(rejected.status()).toBe(400);
    expect((await rejected.json()).message).toContain("precio a consultar");
    const invalid = await page.request.patch(
      `/api/admin/products/${product.id}`,
      { headers, multipart: { price_on_request: "false" } },
    );
    expect(invalid.status()).toBe(400);
    const priced = await page.request.patch(
      `/api/admin/products/${product.id}`,
      {
        headers,
        multipart: { price_on_request: "false", priceMinor: "730000" },
      },
    );
    expect(priced.status()).toBe(200);
    await page.reload();
    await expect(
      card.getByRole("button", { name: "Agregar", exact: true }),
    ).toBeEnabled();
    await expect(
      card.getByText("Precio a consultar", { exact: true }),
    ).toHaveCount(0);
    const sold = await page.request.patch(`/api/admin/products/${product.id}`, {
      headers,
      multipart: { price_on_request: "true", sold: "true" },
    });
    expect(sold.status()).toBe(200);
    await page.reload();
    await expect(
      card.getByRole("button", { name: "Vendido", exact: true }),
    ).toBeDisabled();
    await expect(
      card.getByRole("link", { name: /Consultar precio/ }),
    ).toHaveCount(0);
    const created = await page.request.post("/api/admin/products", {
      headers,
      multipart: {
        name: "Pieza nueva sin importe",
        description: "Prueba",
        price_on_request: "true",
        published: "true",
        image: {
          name: "foto.png",
          mimeType: "image/png",
          buffer: readFileSync(".test-runtime/sample.png"),
        },
      },
    });
    expect(created.status()).toBe(200);
    ids.push((await created.json()).id);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: "test-results/precio-consultar-movil.png",
      fullPage: true,
    });
  } finally {
    for (const id of ids) await pb.collection("products").delete(id);
  }
});
