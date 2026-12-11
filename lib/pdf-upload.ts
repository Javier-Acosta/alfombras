import { PDFDocument } from "pdf-lib";

export async function validateHistoryPdf(file: File) {
  if (file.size > 10485760)
    throw new Error("El PDF supera el límite de 10 MB.");
  if (file.type !== "application/pdf" || !/\.pdf$/i.test(file.name))
    throw new Error("Seleccioná un archivo PDF válido.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-")
    throw new Error("Seleccioná un archivo PDF válido.");
  try {
    const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
    if (!pdf.getPageCount()) throw new Error();
  } catch {
    throw new Error(
      "El PDF está dañado o protegido con contraseña. Subí una versión que se pueda abrir.",
    );
  }
}
