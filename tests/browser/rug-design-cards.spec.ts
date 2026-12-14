import { test, expect } from "@playwright/test";
import PocketBase from "pocketbase";
import { readFileSync } from "node:fs";
process.loadEnvFile(".test-runtime/.env.test");
const pb = new PocketBase("http://127.0.0.1:8097");
pb.autoCancellation(false);

test("Alfombras permite crear tarjetas, abrir galerías y compartir el mosaico con Inicio", async ({
  page,
}) => {
  await pb
    .collection("_superusers")
    .authWithPassword(
      process.env.POCKETBASE_SUPERUSER_EMAIL!,
      process.env.POCKETBASE_SUPERUSER_PASSWORD!,
    );
  const config = await pb.collection("home_mosaic").getOne("mosaicconfig001");
  const previousTiles = await pb.collection("mosaic_tiles").getFullList();
  const previousCollection = await pb
    .collection("collections")
    .getFirstListItem('slug="alfombras"')
    .catch((e) => {
      if (e.status === 404) return null;
      throw e;
    });
  const collectionIds: string[] = [],
    designIds: string[] = [],
    tileIds: string[] = [];
  const photo = readFileSync(".test-runtime/sample.png");
  const file = () => new File([photo], "foto.png", { type: "image/png" });
  try {
    if (previousCollection)
      await pb.collection("collections").update(previousCollection.id, {
        slug: `respaldo-${previousCollection.id}`,
      });
    for (const t of previousTiles)
      await pb.collection("mosaic_tiles").update(t.id, { published: false });
    for (const [name, slug] of [
      ["Alfombras", "alfombras"],
      ["Otra colección", "otra-coleccion-tarjetas"],
    ]) {
      const data = new FormData();
      for (const [key, value] of Object.entries({
        name,
        slug,
        description: "Colección local de prueba",
        published: "true",
      }))
        data.set(key, value);
      data.set("image", file());
      collectionIds.push((await pb.collection("collections").create(data)).id);
    }
    await page.goto("/admin/login");
    await page
      .getByLabel("Correo", { exact: true })
      .fill(process.env.STAFF_EMAIL!);
    await page
      .getByLabel("Contraseña", { exact: true })
      .fill(process.env.STAFF_PASSWORD!);
    await page.getByRole("button", { name: "Entrar al panel" }).click();
    await page.waitForURL("**/admin");
    await page.goto("/admin/designs");
    for (const [name, link] of [
      ["Inglesas", "https://www.instagram.com/reel/ejemplo/"],
      ["Persa", "https://ejemplo.org/diseno-persa"],
    ]) {
      await page.getByRole("button", { name: "+ Nuevo", exact: true }).click();
      await page.getByLabel("Nombre", { exact: true }).fill(name);
      await page
        .getByLabel("Descripción", { exact: true })
        .fill(
          `Descripción del diseño ${name}, con sus colores, textura y características.`,
        );
      await page
        .getByRole("combobox", { name: "Colección", exact: true })
        .selectOption(collectionIds[0]);
      await page
        .getByLabel("Foto principal (hasta 5 MB)", { exact: true })
        .setInputFiles({
          name: "principal.png",
          mimeType: "image/png",
          buffer: photo,
        });
      await page.locator('input[type="file"][multiple]').setInputFiles({
        name: "detalle.png",
        mimeType: "image/png",
        buffer: photo,
      });
      await page
        .getByLabel(
          "Video o enlace (Instagram, YouTube u otro sitio, opcional)",
        )
        .fill(link);
      await page.getByLabel("Publicar en el sitio").check();
      const savedResponse = page.waitForResponse(
        (r) =>
          r.url().endsWith("/api/admin/designs") &&
          r.request().method() === "POST",
      );
      await page
        .getByRole("button", { name: "Guardar y publicar", exact: true })
        .click();
      expect(
        (await savedResponse).status(),
        await (await savedResponse).text(),
      ).toBe(200);
      await expect(page.getByRole("status")).toContainText(
        "Contenido guardado",
      );
      designIds.push(
        (
          await pb.collection("designs").getFirstListItem(
            pb.filter("name={:name}", {
              name,
              collection: collectionIds[0],
            }),
          )
        ).id,
      );
    }
    const draft = new FormData();
    draft.set("name", "Diseño borrador");
    draft.set("description", "No debe verse");
    draft.set("collection", collectionIds[0]);
    draft.set("image", file());
    draft.set("published", "false");
    designIds.push((await pb.collection("designs").create(draft)).id);
    for (const target of [
      "/alfombras",
      `/disenos/${designIds[0]}`,
      "/otra-coleccion-tarjetas",
      `/disenos/${designIds[2]}`,
    ]) {
      const tile = new FormData();
      tile.set("image", file());
      tile.set("target", target);
      tile.set("published", "true");
      tileIds.push((await pb.collection("mosaic_tiles").create(tile)).id);
    }
    await pb
      .collection("home_mosaic")
      .update(config.id, { enabled: true, title: "Texturas de prueba" });
    await page.goto("/alfombras");
    const cards = page.getByRole("region", {
      name: "Explorá nuestros diseños",
    });
    await expect(
      cards.getByRole("heading", { name: "Inglesas", exact: true }),
    ).toBeVisible();
    await expect(
      cards.getByRole("heading", { name: "Persa", exact: true }),
    ).toBeVisible();
    await expect(cards.getByText("Diseño borrador")).toHaveCount(0);
    const mosaic = page.locator("#mosaico-alfombras");
    await expect(mosaic.getByRole("link")).toHaveCount(2);
    await expect(
      mosaic.locator('a[href="/otra-coleccion-tarjetas"]'),
    ).toHaveCount(0);
    await page.screenshot({
      path: "test-results/alfombras-tarjetas-desktop.png",
      fullPage: true,
    });
    await cards.getByRole("link", { name: /Inglesas/ }).click();
    await expect(page).toHaveURL(new RegExp(`/disenos/${designIds[0]}$`));
    await expect(
      page.getByRole("link", {
        name: "Ver Inglesas en Instagram (abre otra pestaña)",
      }),
    ).toHaveAttribute("href", "https://www.instagram.com/reel/ejemplo/");
    expect(
      (await page
        .getByRole("button", { name: "Ampliar foto de Inglesas" })
        .boundingBox())!.width,
    ).toBeGreaterThan(500);
    await page
      .getByRole("button", { name: "Ver imagen 2 de Inglesas", exact: true })
      .click();
    await expect(
      page.getByRole("img", { name: "Inglesas, imagen 2", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "← Volver a Alfombras" }).click();
    await cards.getByRole("link", { name: /Persa/ }).click();
    await expect(
      page.getByRole("link", {
        name: "Ver enlace de Persa (abre otra pestaña)",
      }),
    ).toHaveAttribute("href", "https://ejemplo.org/diseno-persa");
    await page.goto("/");
    await expect(
      page.locator("#piezas-destacadas").getByRole("link"),
    ).toHaveCount(3);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/alfombras");
    expect(
      await cards
        .locator("article")
        .first()
        .evaluate(
          (el) =>
            getComputedStyle(el.parentElement!).gridTemplateColumns.split(" ")
              .length,
        ),
    ).toBe(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: "test-results/alfombras-tarjetas-movil.png",
      fullPage: true,
    });
    await pb.collection("home_mosaic").update(config.id, { enabled: false });
    await page.reload();
    await expect(mosaic).toHaveCount(0);
    await expect(
      cards.getByRole("heading", { name: "Inglesas", exact: true }),
    ).toBeVisible();
  } finally {
    for (const id of tileIds) await pb.collection("mosaic_tiles").delete(id);
    for (const id of designIds) await pb.collection("designs").delete(id);
    for (const id of collectionIds)
      await pb.collection("collections").delete(id);
    for (const tile of previousTiles)
      await pb
        .collection("mosaic_tiles")
        .update(tile.id, { published: tile.published });
    await pb
      .collection("home_mosaic")
      .update(config.id, { enabled: config.enabled, title: config.title });
    if (previousCollection)
      await pb
        .collection("collections")
        .update(previousCollection.id, { slug: previousCollection.slug });
  }
});
