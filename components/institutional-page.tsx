import { published, fileUrl } from "@/lib/content";
import { sanitizeRichText } from "@/lib/rich-text";
import { HistoryCarousel } from "./history-carousel";
export async function InstitutionalPage({
  pageKey,
  title,
}: {
  pageKey: "factory" | "process";
  title: string;
}) {
  let item;
  let failed = false;
  try {
    item = (await published("institutional_pages", `key = '${pageKey}'`))[0];
  } catch {
    failed = true;
  }
  return (
    <article className="news-detail">
      <p className="eyebrow orange">FÁBRICA DE ALFOMBRAS CATAMARCA</p>
      <h1>{item?.title || title}</h1>
      {item ? (
        <>
          {pageKey === "factory" && (item.image || item.gallery?.length) ? (
            <HistoryCarousel
              title={item.title}
              photos={[item.image, ...(item.gallery || [])]
                .filter(Boolean)
                .map((name) => fileUrl(item.collectionId, item.id, name)!)}
            />
          ) : (
            item.image && (
              <img
                className="news-detail-image"
                src={fileUrl(item.collectionId, item.id, item.image)}
                alt={item.title}
              />
            )
          )}
          <div
            className="news-body"
            dangerouslySetInnerHTML={{ __html: sanitizeRichText(item.content) }}
          />
          {pageKey === "factory" && item.history_pdf && (
            <section
              className="history-document"
              aria-labelledby="history-document-title"
            >
              <h2 id="history-document-title">Nuestra historia completa</h2>
              <p>
                Conocé más sobre los orígenes, las tejedoras y la trayectoria de
                nuestra fábrica.
              </p>
              <div className="history-document-actions">
                <a
                  href={fileUrl(item.collectionId, item.id, item.history_pdf)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Leer historia completa (PDF) ↗
                </a>
                <a
                  href={`${fileUrl(item.collectionId, item.id, item.history_pdf)}?download=1`}
                  download
                >
                  Descargar PDF ↓
                </a>
              </div>
            </section>
          )}
        </>
      ) : (
        <p className="empty">
          {failed
            ? "No pudimos cargar esta sección. Volvé a intentar en unos minutos."
            : "Muy pronto compartiremos más información en esta sección."}
        </p>
      )}
    </article>
  );
}
