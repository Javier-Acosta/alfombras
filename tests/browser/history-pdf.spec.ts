import { test, expect } from "@playwright/test";
import PocketBase from "pocketbase";
import { PDFDocument } from "pdf-lib";
process.loadEnvFile(".test-runtime/.env.test");
const pb = new PocketBase("http://127.0.0.1:8097");
const headers = { origin: "http://localhost:3217" };

test("historia con lectura justificada y PDF opcional: carga, validación, reemplazo y retiro", async ({
  page,
}) => {
  await pb
    .collection("_superusers")
    .authWithPassword(
      process.env.POCKETBASE_SUPERUSER_EMAIL!,
      process.env.POCKETBASE_SUPERUSER_PASSWORD!,
    );
  const saved = await pb
    .collection("institutional_pages")
    .getFirstListItem('key="factory"');
  const originalPdf = saved.history_pdf
    ? Buffer.from(
        await (
          await fetch(pb.files.getURL(saved, saved.history_pdf))
        ).arrayBuffer(),
      )
    : null;
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("Historia ampliada de prueba local");
  const bytes = Buffer.from(await pdf.save());
  try {
    await pb
      .collection("institutional_pages")
      .update(saved.id, {
        published: true,
        content:
          "<h2>Historia</h2><p>La tradición textil reúne el trabajo artesanal de varias generaciones. Sus tejedoras mantienen vivo este oficio a través de los telares y del aprendizaje compartido.</p><p>Esta segunda parte permite comprobar el espacio entre párrafos y la lectura de una historia más desarrollada.</p>",
        history_pdf: "",
      });
    await page.goto("/la-fabrica");
    const body = page.locator(".news-detail .news-body");
    await expect(body).toHaveCSS("font-size", "18px");
    await expect(body).toHaveCSS("line-height", "31.5px");
    await expect(body).toHaveCSS("text-align", "justify");
    await expect(body.locator("h2")).toHaveCSS("text-align", "start");
    await expect(
      page.getByRole("link", { name: /Leer historia completa/ }),
    ).toHaveCount(0);
    await page.goto("/admin/login");
    await page
      .getByLabel("Correo", { exact: true })
      .fill(process.env.STAFF_EMAIL!);
    await page
      .getByLabel("Contraseña", { exact: true })
      .fill(process.env.STAFF_PASSWORD!);
    await page.getByRole("button", { name: "Entrar al panel" }).click();
    await page.waitForURL("**/admin");
    await page.goto("/admin/institutional_pages");
    const row = page
      .locator(".record-list article")
      .filter({
        has: page.getByRole("heading", { name: saved.title, exact: true }),
      });
    await row.getByRole("button", { name: "Editar", exact: true }).click();
    await page
      .getByLabel(/Historia completa \(PDF/)
      .setInputFiles({
        name: "historia.pdf",
        mimeType: "application/pdf",
        buffer: bytes,
      });
    await page
      .getByRole("button", { name: "Guardar y publicar", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("Contenido guardado");
    const uploaded = await pb
      .collection("institutional_pages")
      .getOne(saved.id);
    expect(uploaded.history_pdf).toBeTruthy();
    await page.goto("/la-fabrica");
    const read = page.getByRole("link", { name: /Leer historia completa/ });
    await expect(read).toHaveAttribute("target", "_blank");
    const response = await page.request.get((await read.getAttribute("href"))!);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
    expect((await PDFDocument.load(await response.body())).getPageCount()).toBe(
      1,
    );
    const download = await page.request.get(
      (await page
        .getByRole("link", { name: /Descargar PDF/ })
        .getAttribute("href"))!,
    );
    expect(download.headers()["content-disposition"]).toContain("attachment");
    for (const buffer of [
      Buffer.from("archivo falso"),
      Buffer.alloc(10485761),
    ]) {
      const bad = await page.request.patch(
        `/api/admin/institutional_pages/${saved.id}`,
        {
          headers,
          multipart: {
            history_pdf: {
              name: "falso.pdf",
              mimeType: "application/pdf",
              buffer,
            },
          },
        },
      );
      expect(bad.status()).toBe(400);
      expect(
        (await pb.collection("institutional_pages").getOne(saved.id))
          .history_pdf,
      ).toBe(uploaded.history_pdf);
    }
    const replacement = await page.request.patch(
      `/api/admin/institutional_pages/${saved.id}`,
      {
        headers,
        multipart: {
          history_pdf: {
            name: "historia-ampliada.pdf",
            mimeType: "application/pdf",
            buffer: bytes,
          },
        },
      },
    );
    expect(replacement.status()).toBe(200);
    const replaced = await pb
      .collection("institutional_pages")
      .getOne(saved.id);
    expect(replaced.history_pdf).not.toBe(uploaded.history_pdf);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await expect(read).toHaveAttribute(
      "href",
      new RegExp(replaced.history_pdf),
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: "test-results/historia-pdf-movil.png",
      fullPage: true,
    });
    await page.goto("/admin/institutional_pages");
    await row.getByRole("button", { name: "Editar", exact: true }).click();
    await page
      .getByRole("button", { name: "Quitar PDF actual", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Guardar y publicar", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("Contenido guardado");
    await page.goto("/la-fabrica");
    await expect(read).toHaveCount(0);
    expect(
      (await pb.collection("institutional_pages").getOne(saved.id)).content,
    ).toContain("tradición textil");
  } finally {
    const restore = new FormData();
    restore.set("content", saved.content);
    restore.set("published", String(saved.published));
    if (originalPdf)
      restore.set(
        "history_pdf",
        new File([originalPdf], saved.history_pdf, { type: "application/pdf" }),
      );
    else restore.set("history_pdf", "");
    await pb.collection("institutional_pages").update(saved.id, restore);
  }
});
