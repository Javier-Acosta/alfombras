import { test, expect } from "@playwright/test";
import PocketBase from "pocketbase";
process.loadEnvFile(".test-runtime/.env.test");
const pb = new PocketBase("http://127.0.0.1:8097");

test("noticias ordenadas por fecha publicada, aunque la más antigua tenga prioridad mayor", async ({
  page,
}) => {
  await pb
    .collection("_superusers")
    .authWithPassword(
      process.env.POCKETBASE_SUPERUSER_EMAIL!,
      process.env.POCKETBASE_SUPERUSER_PASSWORD!,
    );
  const ids: string[] = [];
  try {
    for (const [title, published_on, priority] of [
      ["Prueba fecha antigua", "2023-01-01 00:00:00.000Z", 9999],
      ["Prueba fecha reciente", "2026-12-01 00:00:00.000Z", 0],
      ["Prueba fecha intermedia", "2025-05-01 00:00:00.000Z", 500],
    ] as const) {
      ids.push(
        (
          await pb
            .collection("news")
            .create({
              title,
              published_on,
              priority,
              summary: "Resumen de prueba",
              content: "Contenido de prueba",
              published: true,
            })
        ).id,
      );
    }
    await page.goto("/noticias");
    const titles = await page.locator(".news-card h3").allTextContents();
    expect(titles.indexOf("Prueba fecha reciente")).toBeLessThan(
      titles.indexOf("Prueba fecha intermedia"),
    );
    expect(titles.indexOf("Prueba fecha intermedia")).toBeLessThan(
      titles.indexOf("Prueba fecha antigua"),
    );
    await page.goto("/tienda");
    await page
      .getByRole("button", { name: /más grande/ })
      .first()
      .click();
    const inquiry = page.getByRole("link", {
      name: /Consultar por .* por WhatsApp/,
    });
    const url = new URL((await inquiry.getAttribute("href"))!);
    expect(url.origin).toBe("https://wa.me");
    expect(url.searchParams.get("text")).toContain(
      "http://localhost:3217/tienda?alfombra=",
    );
  } finally {
    for (const id of ids) await pb.collection("news").delete(id);
  }
});
