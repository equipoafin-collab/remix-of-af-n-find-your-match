import { describe, expect, it } from "vitest";
import { jsPDF } from "jspdf";
import { construirPdfDisc, nombreArchivoPdfDisc, type ConstructorPdf } from "../../../supabase/functions/_shared/pdfDisc";
import { TIPOS_DISC, porcentajesEnteros } from "../../../supabase/functions/_shared/discTextos";

describe("PDF del resultado DISC", () => {
  it("se construye para los cuatro perfiles, también con un nombre muy largo, sin dejar la última página casi vacía", () => {
    for (const primary of TIPOS_DISC) {
      const secondary = TIPOS_DISC.find((t) => t !== primary)!;
      const doc = construirPdfDisc(jsPDF as unknown as ConstructorPdf, {
        nombre: "María de los Ángeles Fernández-Villaverde Echevarría",
        primary, secondary, percents: porcentajesEnteros({ D: 1, I: 2, S: 3, C: 3 }), fecha: "22 de diciembre de 2026",
      });
      expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(5);
      expect(doc.output("arraybuffer").byteLength).toBeGreaterThan(50_000);
    }
  });

  it("sin nombre también se construye, con las mismas páginas", () => {
    const datos = { primary: "D" as const, secondary: "S" as const, percents: porcentajesEnteros({ D: 3, I: 0, S: 3, C: 3 }), fecha: "22 de diciembre de 2026" };
    const sin = construirPdfDisc(jsPDF as unknown as ConstructorPdf, { ...datos, nombre: "  " });
    const con = construirPdfDisc(jsPDF as unknown as ConstructorPdf, { ...datos, nombre: "Íñigo Peña" });
    expect(sin.getNumberOfPages()).toBe(con.getNumberOfPages());
  });

  it("el nombre del archivo no lleva tildes, eñes ni espacios", () => {
    expect(nombreArchivoPdfDisc(" Íñigo Peña ")).toBe("informe-disc-inigo-pena.pdf");
    expect(nombreArchivoPdfDisc("   ")).toBe("informe-disc-afin.pdf");
  });
});
