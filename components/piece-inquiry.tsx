import { getSiteSettings } from "@/lib/settings";
import { pieceInquiryUrl } from "@/lib/piece-inquiry";
import styles from "./collection-designs.module.css";

export async function PieceInquiry({ name, id }: { name: string; id: string }) {
  const settings = await getSiteSettings();
  const href = pieceInquiryUrl(settings.whatsapp, name, `/disenos/${id}`);
  if (!href) return null;
  return (
    <a
      className={styles.inquiry}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Consultar por ${name} por WhatsApp (abre otra pestaña)`}
    >
      Consultar por esta pieza ↗
    </a>
  );
}
