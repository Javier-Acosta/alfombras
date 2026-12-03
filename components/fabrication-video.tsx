import { youtubeVideoUrl } from "@/lib/youtube";
import styles from "./collection-designs.module.css";

export function FabricationVideo({
  url,
  name,
}: {
  url?: string;
  name: string;
}) {
  const href = youtubeVideoUrl(url);
  if (!href) return null;
  return (
    <a
      className={styles.video}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Ver cómo se fabrica ${name} en YouTube (abre otra pestaña)`}
    >
      <span aria-hidden="true">▶ </span>Ver cómo se fabrica
    </a>
  );
}
