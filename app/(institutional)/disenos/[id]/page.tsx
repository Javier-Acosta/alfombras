import Link from "next/link";
import { notFound } from "next/navigation";
import { publicOne, fileUrl } from "@/lib/content";
import { collectionPath } from "@/lib/collection-path";
import { ProductGallery } from "@/components/product-gallery";
import { PieceInquiry } from "@/components/piece-inquiry";
import { FabricationVideo } from "@/components/fabrication-video";
import styles from "@/components/collection-designs.module.css";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const design = await publicOne("designs", (await params).id);
  if (!design) notFound();
  const collection = await publicOne("collections", design.collection);
  if (!collection) notFound();
  const files: string[] = [
    design.image,
    ...(Array.isArray(design.gallery) ? design.gallery : []),
  ];
  return (
    <article className={`news-detail ${styles.page}`}>
      <Link className="news-back" href={collectionPath(collection)}>
        ← Volver a {collection.name}
      </Link>
      <h1>{design.name}</h1>
      <div className={styles.card}>
        <ProductGallery
          large
          name={design.name}
          images={files
            .map((f) => fileUrl(design.collectionId, design.id, f))
            .filter((url): url is string => Boolean(url))}
        />
        <div className={styles.details}>
          <p className="news-body">{design.description}</p>
          <FabricationVideo url={design.video_url} name={design.name} />
          <PieceInquiry name={design.name} id={design.id} />
        </div>
      </div>
    </article>
  );
}
