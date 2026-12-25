import { jsPDF } from "jspdf";
import type { InformeCompatibilidad } from "../../supabase/functions/_shared/informe";
import { construirInformePdf, nombreInformePdf, type ConstructorInforme } from "../../supabase/functions/_shared/informePdf";

export { aWinAnsi } from "../../supabase/functions/_shared/informePdf";

/** PDF del informe de afinidad (T6.3); el dibujo está en _shared/informePdf, el mismo que se adjunta al correo. */
export const crearInformePdf = (informe: InformeCompatibilidad, nombreA: string, nombreB: string) =>
  construirInformePdf(jsPDF as unknown as ConstructorInforme, informe, nombreA, nombreB) as unknown as jsPDF;

export function exportarInformePdf(informe: InformeCompatibilidad, nombreA: string, nombreB: string) {
  crearInformePdf(informe, nombreA, nombreB).save(nombreInformePdf(nombreA, nombreB));
}
