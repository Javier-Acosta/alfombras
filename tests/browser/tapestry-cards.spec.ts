import { test, expect } from "@playwright/test";
import PocketBase from "pocketbase";
import { readFileSync } from "node:fs";
process.loadEnvFile(".test-runtime/.env.test");

test("Tapices comparte tarjetas y galería grande de Alfombras", async ({
  page,
}) => {
  const pb = new PocketBase("http://127.0.0.1:8097");
  await pb
    .collection("_superusers")
    .authWithPassword(
      process.env.POCKETBASE_SUPERUSER_EMAIL!,
      process.env.POCKETBASE_SUPERUSER_PASSWORD!,
    );
  const existing = await pb
    .collection("collections")
    .getFirstListItem('slug="tapices"')
    .catch((e) => {
      if (e.status === 404) return null;
      throw e;
    });
  let collectionId = "",
    designId = "";
  const photo = readFileSync(".test-runtime/sample.png");
  try {
    if (existing)
      await pb
        .collection("collections")
        .update(existing.id, { slug: `respaldo-${existing.id}` });
    const data = new FormData();
    for (const [key, value] of Object.entries({
      name: "Tapices",
      slug: "tapices",
      description: "Colección de prueba",
      published: "true",
    }))
      data.set(key, value);
    data.set("image", new File([photo], "tapiz.png", { type: "image/png" }));
    collectionId = (await pb.collection("collections").create(data)).id;
    const design = new FormData();
    for (const [key, value] of Object.entries({
      name: "Tapiz de prueba",
      description: "Diseño artesanal",
      collection: collectionId,
      published: "true",
    }))
      design.set(key, value);
    design.set("image", new File([photo], "tapiz.png", { type: "image/png" }));
    designId = (await pb.collection("designs").create(design)).id;
    await page.goto("/tapices");
    const cards = page.getByRole("region", {
      name: "Explorá nuestros diseños",
    });
    await cards.getByRole("link", { name: /Tapiz de prueba/ }).click();
    await expect(page).toHaveURL(new RegExp(`/disenos/${designId}$`));
    await expect(
      page.getByRole("button", { name: "Ampliar foto de Tapiz de prueba" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "← Volver a Tapices" }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(
      cards.getByRole("heading", { name: "Tapiz de prueba" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  } finally {
    if (designId) await pb.collection("designs").delete(designId);
    if (collectionId) await pb.collection("collections").delete(collectionId);
    if (existing)
      await pb
        .collection("collections")
        .update(existing.id, { slug: existing.slug });
  }
});
