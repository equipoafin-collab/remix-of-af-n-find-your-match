// Descarga del PDF del resultado DISC en el navegador. El documento lo construye supabase/functions/_shared/pdfDisc,
// el mismo código con el que el servidor guarda la copia de la ficha, para que sean iguales.
import { porcentajesEnteros, type DiscType } from "@/lib/disc";
import type { ConstructorPdf } from "../../supabase/functions/_shared/pdfDisc";

interface PdfParams {
  userName: string;
  primary: DiscType;
  secondary: DiscType;
  percents: Record<DiscType, number>;
  /** Día del test; por defecto, hoy. */
  fecha?: Date;
  // Se aceptan por compatibilidad: los textos salen siempre del estilo principal y secundario.
  pri?: unknown;
  sec?: unknown;
}

export const fechaInformeDisc = (fecha: Date) =>
  fecha.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });

/** Construye el PDF (jsPDF y las tipografías se cargan solo al pedirlo) y lo devuelve con su nombre de archivo. */
export async function crearDiscPdf({ userName, primary, secondary, percents, fecha = new Date() }: PdfParams) {
  const [{ jsPDF }, { construirPdfDisc, nombreArchivoPdfDisc }] = await Promise.all([
    import("jspdf"),
    import("../../supabase/functions/_shared/pdfDisc"),
  ]);
  const doc = construirPdfDisc(jsPDF as unknown as ConstructorPdf, {
    nombre: userName, primary, secondary, percents: porcentajesEnteros(percents), fecha: fechaInformeDisc(fecha),
  });
  return { doc, archivo: nombreArchivoPdfDisc(userName) };
}

export async function generateDiscPdf(params: PdfParams) {
  const { doc, archivo } = await crearDiscPdf(params);
  doc.save(archivo);
}
