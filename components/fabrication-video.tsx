import { referenceLink } from "@/lib/reference-link";
import styles from "./collection-designs.module.css";

export function FabricationVideo({
  url,
  name,
}: {
  url?: string;
  name: string;
}) {
  const link = referenceLink(url);
  if (!link) return null;
  const label =
    link.kind === "youtube"
      ? "Ver cómo se fabrica"
      : link.kind === "instagram"
        ? "Ver en Instagram"
        : "Ver enlace";
  const accessibleName =
    link.kind === "youtube"
      ? `Ver cómo se fabrica ${name} en YouTube`
      : link.kind === "instagram"
        ? `Ver ${name} en Instagram`
        : `Ver enlace de ${name}`;
  return (
    <a
      className={styles.video}
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${accessibleName} (abre otra pestaña)`}
    >
      {link.kind === "youtube" && <span aria-hidden="true">▶ </span>}
      {label}
      {link.kind !== "youtube" && " ↗"}
    </a>
  );
}
