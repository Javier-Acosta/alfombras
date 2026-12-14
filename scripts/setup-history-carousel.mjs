import PocketBase from "pocketbase";
import { mkdir, writeFile } from "node:fs/promises";

const target = process.argv[2];
if (
  !target ||
  new URL(target).origin !== new URL(process.env.POCKETBASE_URL).origin
)
  throw new Error(
    "Indicá explícitamente la instancia configurada de PocketBase.",
  );
const pb = new PocketBase(target);
try {
  await pb
    .collection("_superusers")
    .authWithPassword(
      process.env.POCKETBASE_SUPERUSER_EMAIL,
      process.env.POCKETBASE_SUPERUSER_PASSWORD,
    );
  const schema = await pb.collections.getOne("institutional_pages");
  const existing = schema.fields.find((f) => f.name === "gallery");
  if (
    existing &&
    (existing.type !== "file" ||
      existing.maxSelect !== 10 ||
      existing.maxSize !== 5242880 ||
      existing.protected)
  )
    throw new Error("La galería existente tiene otra estructura.");
  if (!existing) {
    await mkdir(".local", { recursive: true });
    await writeFile(
      `.local/history-carousel-schema-${Date.now()}.json`,
      JSON.stringify(schema, null, 2),
      { flag: "wx" },
    );
    await pb.collections.update(schema.id, {
      fields: [
        ...schema.fields,
        {
          name: "gallery",
          type: "file",
          maxSelect: 10,
          maxSize: 5242880,
          mimeTypes: ["image/png", "image/jpeg", "image/webp"],
          protected: false,
        },
      ],
    });
  }
  console.log(
    "Galería de Historia preparada, conservando el contenido existente.",
  );
} catch (error) {
  console.error(
    "No se pudo preparar el carrusel:",
    error.status || "",
    error.response?.message || error.message,
  );
  process.exitCode = 1;
} finally {
  pb.authStore.clear();
}
