import { test, expect } from "@playwright/test";
import PocketBase from "pocketbase";
import { readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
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
  if (!item.history_pdf) {
    const pdf = await PDFDocument.create();
    pdf.addPage();
    data.set(
      "history_pdf",
      new File([Buffer.from(await pdf.save())], "historia.pdf", {
        type: "application/pdf",
      }),
    );
  }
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
      page.getByRole("button", { name: /Pausar carrusel/ }),
    ).toHaveCount(0);
    expect(
      await carousel.evaluate((el) =>
        Boolean(
          document
            .querySelector(".history-document")!
            .compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      ),
    ).toBe(true);
    await carousel.scrollIntoViewIfNeeded();
    await expect(
      carousel.getByText(`1 / ${count}`, { exact: true }),
    ).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(
      carousel.getByText(`2 / ${count}`, { exact: true }),
    ).toBeVisible({ timeout: 8000 });
    await carousel.hover();
    await page.waitForTimeout(5500);
    await expect(
      carousel.getByText(`2 / ${count}`, { exact: true }),
    ).toBeVisible();
    await carousel.getByRole("button", { name: "Foto anterior" }).click();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(5500);
    await expect(
      carousel.getByText(`1 / ${count}`, { exact: true }),
    ).toBeVisible();
    await carousel
      .getByRole("button", { name: "Ir a foto 2", exact: true })
      .click();
    await expect(
      carousel.getByRole("button", { name: "Ir a foto 2", exact: true }),
    ).toHaveAttribute("aria-current", "true");
    await page.waitForTimeout(800);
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
    if (!item.history_pdf) cleanup.set("history_pdf", "");
    await pb.collection("institutional_pages").update(item.id, cleanup);
  }
});
