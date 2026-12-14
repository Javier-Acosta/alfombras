import Link from "next/link";
import { published, fileUrl, type Content } from "@/lib/content";
import { ProductGallery } from "@/components/product-gallery";
import { PieceInquiry } from "@/components/piece-inquiry";
import { FabricationVideo } from "@/components/fabrication-video";
import { HomeMosaic } from "@/components/home-mosaic";
import styles from "@/components/collection-designs.module.css";
export async function CollectionPage({
  collection: c,
}: {
  collection: Content;
}) {
  const products = await published<Content & { gallery?: string[] }>(
    "designs",
    `collection = "${c.id}"`,
  );
  const showDesignCards = ["alfombras", "tapices"].includes(c.slug || "");
  return (
    <article className={`news-detail ${styles.page}`}>
      <Link className="news-back" href="/colecciones">
        ← Volver a colecciones
      </Link>
      <p className="eyebrow orange">COLECCIONES</p>
      <h1>{c.name}</h1>
      <p className="news-body">{c.description}</p>
      {showDesignCards ? (
        <section aria-labelledby="collection-designs-title" id="disenos">
          <h2 className={styles.sectionTitle} id="collection-designs-title">
            Explorá nuestros diseños
          </h2>
          {products.length ? (
            <div className={styles.designCards}>
              {products.map((p) => (
                <article className={styles.designCard} key={p.id}>
                  <Link className={styles.designLink} href={`/disenos/${p.id}`}>
                    <div className={styles.designVisual}>
                      {p.image && (
                        <img
                          src={fileUrl(p.collectionId, p.id, p.image)}
                          alt=""
                          loading="lazy"
                        />
                      )}
                      <span className={styles.photoCount}>
                        {1 + (p.gallery?.length || 0)}{" "}
                        {p.gallery?.length ? "fotos" : "foto"}
                      </span>
                    </div>
                    <div className={styles.designCopy}>
                      <span className={styles.designCategory}>{c.name}</span>
                      <h3>{p.name}</h3>
                      <p>{p.description}</p>
                      <span className={styles.designAction}>
                        Explorar diseño <span aria-hidden="true">↗</span>
                      </span>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <p>Próximamente publicaremos los diseños de esta colección.</p>
          )}
        </section>
      ) : (
        <div className={styles.grid}>
          {products.map((p) => (
            <article className={styles.card} key={p.id}>
              <ProductGallery
                large
                name={p.name}
                images={[p.image, ...(p.gallery || [])]
                  .filter(Boolean)
                  .map((filename) => fileUrl(p.collectionId, p.id, filename))
                  .filter((url): url is string => Boolean(url))}
              />
              <div className={styles.details}>
                <h2>{p.name}</h2>
                <p>{p.description}</p>
                <FabricationVideo url={p.video_url} name={p.name} />
                <PieceInquiry name={p.name} id={p.id} />
              </div>
            </article>
          ))}
        </div>
      )}
      {!showDesignCards && !products.length && (
        <p>Próximamente publicaremos los diseños de esta colección.</p>
      )}
      {showDesignCards && <HomeMosaic collection={c} />}
    </article>
  );
}
