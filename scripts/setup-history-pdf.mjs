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
  const existing = schema.fields.find((f) => f.name === "history_pdf");
  if (
    existing &&
    (existing.type !== "file" ||
      existing.maxSelect !== 1 ||
      existing.maxSize !== 10485760 ||
      existing.protected ||
      JSON.stringify(existing.mimeTypes) !==
        JSON.stringify(["application/pdf"]))
  )
    throw new Error(
      "El campo existente tiene otra estructura; revisar antes de modificar.",
    );
  if (!existing) {
    await mkdir(".local", { recursive: true });
    await writeFile(
      `.local/history-pdf-schema-${Date.now()}.json`,
      JSON.stringify(schema, null, 2),
      { flag: "wx" },
    );
    await pb.collections.update(schema.id, {
      fields: [
        ...schema.fields,
        {
          name: "history_pdf",
          type: "file",
          maxSelect: 1,
          maxSize: 10485760,
          mimeTypes: ["application/pdf"],
          protected: false,
        },
      ],
    });
  }
  console.log(
    "Carga opcional de PDF preparada. Se conservaron textos e imágenes existentes.",
  );
} catch (error) {
  console.error(
    "No se pudo preparar el PDF de historia:",
    error.status || "",
    error.response?.message || error.message,
  );
  process.exitCode = 1;
} finally {
  pb.authStore.clear();
}
