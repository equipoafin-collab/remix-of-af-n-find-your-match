import { describe, expect, it } from "vitest";
import { jsPDF } from "jspdf";
import { aWinAnsi, crearInformePdf } from "@/lib/informePdf";

describe("aWinAnsi", () => {
  it("conserva tildes y signos de WinAnsi y sustituye o quita lo demás", () => {
    expect(aWinAnsi("ñáü ¿¡ · • – “sí” … €")).toBe("ñáü ¿¡ · • – “sí” … €");
    expect(aWinAnsi("✓ a → b ≥ 3 😀")).toBe("+ a -> b >= 3 ");
  });

  it("jsPDF escribe el resultado en 8 bits (sin UTF-16 ilegible)", () => {
    const doc = new jsPDF({ compress: false });
    doc.text(aWinAnsi("✓ Plena coincidencia → valores ≥ 3 😀 “sí”"), 10, 10);
    // UTF-16 de jsPDF: el texto empieza por la marca þÿ y lleva un byte nulo antes de cada letra.
    const pdf = doc.output();
    expect(pdf).not.toContain("(þÿ");
    expect(pdf).not.toContain("\u0000P");
  });
});

describe("crearInformePdf", () => {
  const informe = { score: 82, nivel: "Muy Alto", resumen: "Os une la familia.", fortalezas: ["Queréis hijos"], fricciones: ["Horarios distintos"], preguntas_sugeridas: ["¿Playa o montaña?"], analisis_detallado: "Buena base." };

  it("cabe en una página con un informe normal", () => {
    expect(crearInformePdf(informe, "Laura Ejemplo", "Andrés Invento").getNumberOfPages()).toBe(1);
  });

  it("pasa de página sin perder texto cuando es muy largo", () => {
    const largo = Array.from({ length: 400 }, (_, i) => `frase${i}`).join(" es bastante larga y sigue. ");
    const doc = crearInformePdf({ ...informe, fortalezas: Array(12).fill("Punto. ".repeat(30)), analisis_detallado: largo }, "A", "B");
    expect(doc.getNumberOfPages()).toBeGreaterThan(3);
    const pdf = doc.output();
    expect(pdf).toContain("frase0 ");
    expect(pdf).toContain("frase399");
  });
});
