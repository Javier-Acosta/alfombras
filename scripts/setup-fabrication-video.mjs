import PocketBase from "pocketbase";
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
  // Comprobar ambos esquemas antes de aplicar cambios aditivos.
  const schemas = await Promise.all(
    ["designs", "products"].map((name) => pb.collections.getOne(name)),
  );
  for (const schema of schemas) {
    const field = schema.fields.find((f) => f.name === "video_url");
    if (field && field.type !== "text")
      throw new Error("El campo existente tiene otra estructura.");
  }
  for (const schema of schemas) {
    if (!schema.fields.some((f) => f.name === "video_url"))
      await pb.collections.update(schema.id, {
        fields: [
          ...schema.fields,
          { name: "video_url", type: "text", max: 2048 },
        ],
      });
  }
  console.log(
    "Campo opcional de video preparado en Diseños y Tienda. Se conservaron los datos existentes.",
  );
} catch (error) {
  console.error(
    "No se pudo preparar el campo de video:",
    error.status || "",
    error.response?.message || error.message,
  );
  process.exitCode = 1;
} finally {
  pb.authStore.clear();
}
