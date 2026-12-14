import { published, fileUrl, type Content } from "@/lib/content";
import { createPocketBase } from "@/lib/pocketbase";
import { collectionPath } from "@/lib/collection-path";
import {
  MOSAIC_ID,
  MOSAIC_LIMIT,
  type MosaicConfig,
  type MosaicItem,
} from "@/lib/mosaic-values";
import { MosaicGrid } from "./mosaic-grid";
import styles from "./mosaic.module.css";
export async function HomeMosaic({
  collection,
}: { collection?: Content } = {}) {
  let config: MosaicConfig;
  let items: MosaicItem[];
  try {
    config = await createPocketBase()
      .collection("home_mosaic")
      .getOne<MosaicConfig>(MOSAIC_ID);
    if (!config.enabled) return null;
    const [tiles, collections, designs] = await Promise.all([
      published<Content & { target: string }>("mosaic_tiles"),
      published("collections"),
      published("designs"),
    ]);
    const destinations = new Map([
      ...collections.map((c) => [collectionPath(c), c.name] as const),
      ...designs.map((d) => [`/disenos/${d.id}`, d.name] as const),
    ]);
    const collectionTarget = collection
      ? collectionPath(collection)
      : undefined;
    const collectionDesigns = new Set(
      designs
        .filter((d) => d.collection === collection?.id)
        .map((d) => `/disenos/${d.id}`),
    );
    items = tiles
      .filter(
        (t) =>
          t.image &&
          destinations.has(t.target) &&
          (!collection ||
            t.target === collectionTarget ||
            collectionDesigns.has(t.target)),
      )
      .slice(0, MOSAIC_LIMIT)
      .map((t) => ({
        id: t.id,
        target:
          collection && t.target === collectionTarget ? "#disenos" : t.target,
        label:
          collection && t.target === collectionTarget
            ? `diseños de ${collection.name}`
            : destinations.get(t.target)!,
        imageUrl: fileUrl(t.collectionId, t.id, t.image)!,
      }));
  } catch {
    return null;
  }
  if (!items.length) return null;
  return (
    <section
      className={`${styles.section} ${collection ? styles.embedded : ""}`}
      aria-labelledby={
        collection ? "collection-mosaic-title" : "home-mosaic-title"
      }
      id={
        collection
          ? `mosaico-${collection.slug || collection.id}`
          : "piezas-destacadas"
      }
    >
      <div className={styles.heading}>
        <h2 id={collection ? "collection-mosaic-title" : "home-mosaic-title"}>
          {config.title}
        </h2>
      </div>
      <MosaicGrid items={items} />
    </section>
  );
}
