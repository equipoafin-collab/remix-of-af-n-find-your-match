import { describe, expect, it } from "vitest";
import { jsPDF } from "jspdf";
import { aWinAnsi, crearInformePdf } from "@/lib/informePdf";
import { aPuntos, ICONOS } from "../../../supabase/functions/_shared/iconosInforme";
import { temasDe, validarInforme } from "../../../supabase/functions/_shared/informe";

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

  it("portada y dos páginas como mucho con un informe corto, sin apellidos", () => {
    const doc = crearInformePdf({ ...informe, temas: [{ nombre: "Valores", valor: 80 }] }, "Laura Ejemplo", "Andrés Invento");
    expect(doc.getNumberOfPages()).toBeLessThanOrEqual(3);
    expect(doc.output()).not.toMatch(/Ejemplo|Invento/);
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

it("todos los dibujos se convierten en líneas dentro de su cuadro", () => {
  for (const d of Object.values(ICONOS)) {
    const puntos = aPuntos(d).flat();
    expect(puntos.length).toBeGreaterThan(5);
    for (const n of puntos.flat()) { expect(n).toBeGreaterThan(-0.5); expect(n).toBeLessThan(24.5); }
  }
});

it("los temas solo salen con cifras de verdad", () => {
  const b = { filtros: true, objetivos: 90, valores: 80, estiloVida: 70, personalidad: 60 };
  expect(temasDe(b)[0]).toEqual({ nombre: "Proyecto de vida", valor: 90 });
  expect(temasDe({ ...b, filtros: false })).toEqual([]);
  const base = { score: 1, resumen: "r", fortalezas: [], fricciones: [], preguntas_sugeridas: [] };
  expect(validarInforme(base)).not.toHaveProperty("temas");
  expect(validarInforme({ ...base, temas: [{ nombre: "Valores", valor: "120" }, { nombre: "X", valor: "no" }, null] })?.temas).toEqual([{ nombre: "Valores", valor: 100 }]);
});
