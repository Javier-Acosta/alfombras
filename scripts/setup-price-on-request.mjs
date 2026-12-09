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
  const schema = await pb.collections.getOne("products");
  const flag = schema.fields.find((f) => f.name === "price_on_request");
  const price = schema.fields.find((f) => f.name === "priceMinor");
  if (!price || price.type !== "number" || (flag && flag.type !== "bool"))
    throw new Error("El esquema existente no es compatible.");
  await mkdir(".local", { recursive: true });
  await writeFile(
    `.local/price-on-request-schema-${Date.now()}.json`,
    JSON.stringify(schema, null, 2),
    { flag: "wx" },
  );
  await pb.collections.update(schema.id, {
    fields: [
      ...schema.fields.map((f) =>
        f.name === "priceMinor" ? { ...f, required: false, min: 0 } : f,
      ),
      ...(!flag ? [{ name: "price_on_request", type: "bool" }] : []),
    ],
  });
  console.log(
    "Precio a consultar preparado. Los productos y sus precios actuales se conservaron.",
  );
} catch (error) {
  console.error(
    "No se pudo preparar Precio a consultar:",
    error.status || "",
    error.response?.message || error.message,
  );
  process.exitCode = 1;
} finally {
  pb.authStore.clear();
}
