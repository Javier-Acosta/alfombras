import { validWhatsapp } from "./settings-values";

export function pieceInquiryUrl(number: string, name: string, path: string) {
  if (!validWhatsapp(number)) return undefined;
  const url = new URL(
    path,
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  );
  const text = `Hola, me gustaría consultar por esta pieza: ${name}.\n${url.href}\n¿Podrían informarme disponibilidad y precio? Gracias.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
