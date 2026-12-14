import { test, expect } from "@playwright/test";
import PocketBase from "pocketbase";
import { readFileSync } from "node:fs";
process.loadEnvFile(".test-runtime/.env.test");

test("Historia avanza de izquierda a derecha y permite pausar y recorrer fotos", async ({
  page,
}) => {
  const pb = new PocketBase("http://127.0.0.1:8097");
  await pb
    .collection("_superusers")
    .authWithPassword(
      process.env.POCKETBASE_SUPERUSER_EMAIL!,
      process.env.POCKETBASE_SUPERUSER_PASSWORD!,
    );
  const item = await pb
    .collection("institutional_pages")
    .getFirstListItem('key="factory"');
  const data = new FormData();
  const photo = readFileSync(".test-runtime/sample.png");
  data.append(
    "gallery+",
    new File([photo], "historia-ejemplo.png", { type: "image/png" }),
  );
  data.append(
    "gallery+",
    new File([photo], "historia-segunda.png", { type: "image/png" }),
  );
  const updated = await pb
    .collection("institutional_pages")
    .update(item.id, data);
  const added = updated.gallery.filter(
    (name: string) => !(item.gallery || []).includes(name),
  );
  try {
    await page.goto("/la-fabrica");
    const carousel = page.getByRole("region", {
      name: "Fotos de nuestra historia",
    });
    const count = updated.gallery.length + (item.image ? 1 : 0);
    await expect(
      carousel.getByText(`1 / ${count}`, { exact: true }),
    ).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(
      carousel.getByText(`2 / ${count}`, { exact: true }),
    ).toBeVisible({ timeout: 8000 });
    await carousel.getByRole("button", { name: "Pausar carrusel" }).click();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(5500);
    await expect(
      carousel.getByText(`2 / ${count}`, { exact: true }),
    ).toBeVisible();
    await carousel.getByRole("button", { name: "Foto anterior" }).click();
    await expect(
      carousel.getByText(`1 / ${count}`, { exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: "test-results/historia-carrusel-desktop.png",
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: "test-results/historia-carrusel-movil.png",
      fullPage: true,
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(5500);
    await expect(
      carousel.getByText(`1 / ${count}`, { exact: true }),
    ).toBeVisible();
  } finally {
    const cleanup = new FormData();
    added.forEach((name: string) => cleanup.append("gallery-", name));
    await pb.collection("institutional_pages").update(item.id, cleanup);
  }
});
