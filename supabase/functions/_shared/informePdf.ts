// Vive en _shared para que el navegador (descargar) y el servidor (adjuntar al correo) hagan el mismo PDF.
// Recibe el constructor de jsPDF para no depender de cómo lo carga cada entorno.
import { NIVELES, type InformeCompatibilidad } from "./informe.ts";

type Punto = [number, number];
interface PdfInforme {
  internal: { pageSize: { getWidth(): number; getHeight(): number } };
  setFont(familia: string, estilo?: string): unknown;
  setFontSize(t: number): unknown;
  setTextColor(r: number, g: number, b: number): unknown;
  setFillColor(r: number, g: number, b: number): unknown;
  setDrawColor(r: number, g: number, b: number): unknown;
  setLineWidth(a: number): unknown;
  setLineCap(estilo: string): unknown;
  splitTextToSize(t: string, ancho: number): string[];
  text(t: string | string[], x: number, y: number, o?: { align?: "left" | "center" | "right"; lineHeightFactor?: number }): unknown;
  addPage(): unknown;
  setPage(n: number): unknown;
  getNumberOfPages(): number;
  rect(x: number, y: number, w: number, h: number, estilo?: string): unknown;
  roundedRect(x: number, y: number, w: number, h: number, rx: number, ry: number, estilo?: string): unknown;
  circle(x: number, y: number, r: number, estilo?: string): unknown;
  triangle(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, estilo?: string): unknown;
  line(x1: number, y1: number, x2: number, y2: number): unknown;
  output(tipo: "arraybuffer"): ArrayBuffer;
}
export type ConstructorInforme = new () => PdfInforme;

// Los niveles del informe van en masculino ("Muy Alto"); aquí acompañan a "afinidad".
const TEXTO: Record<string, string> = { Bajo: "baja", Medio: "media", Alto: "alta", "Muy Alto": "muy alta" };

/** «Afinidad alta» y cuántos corazones de 4 le tocan; null si el nivel no es de los previstos. */
export const nivelInforme = (nivel: string) =>
  TEXTO[nivel] ? { texto: `Afinidad ${TEXTO[nivel]}`, pasos: NIVELES.indexOf(nivel) + 1 } : null;

/** Solo los nombres de pila: el PDF le llega a la otra persona, que no debe ver los apellidos. */
export const nombreInformePdf = (nombreA: string, nombreB: string) =>
  `informe-afinidad-${[nombreA, nombreB].map((n) => n.trim().split(/\s+/)[0]).join("-")}.pdf`.toLowerCase();

// La Helvetica de jsPDF solo admite WinAnsi (Latin-1 + estos de cp1252): un carácter de fuera
// (✓, →, un emoji de la IA) hace que jsPDF escriba la línea entera en UTF-16 y salga ilegible.
const CP1252 = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
const SUSTITUTOS: Record<string, string> = { "✓": "+", "→": "->", "≥": ">=", "≤": "<=" };

export const aWinAnsi = (t: string) =>
  [...t].map((c) => (c.charCodeAt(0) < 256 || CP1252.includes(c) ? c : SUSTITUTOS[c] ?? "")).join("");

type RGB = [number, number, number];
const NOCHE: RGB = [14, 20, 36], ROJO: RGB = [254, 64, 66], BLANCO: RGB = [255, 255, 255], FONDO: RGB = [241, 244, 248], GRIS: RGB = [201, 209, 223];

/** PDF del informe de compatibilidad para los candidatos (T6.3): lo mismo que ven en su área, en tarjetas de colores. */
export function construirInformePdf(JsPDF: ConstructorInforme, informe: InformeCompatibilidad, nombreA: string, nombreB: string) {
  const doc = new JsPDF();
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const M = 16, ancho = W - M * 2, FIN = H - 16;
  let y = 0;

  const fuente = (tam: number, negrita: boolean, color: RGB) => { doc.setFont("helvetica", negrita ? "bold" : "normal"); doc.setFontSize(tam); doc.setTextColor(...color); };
  const partir = (t: string, w: number) => doc.splitTextToSize(aWinAnsi(t), w) as string[];
  const pagina = (nueva = true) => { if (nueva) doc.addPage(); doc.setFillColor(...FONDO); doc.rect(0, 0, W, H, "F"); y = 20; };
  const corazon = (cx: number, cy: number, r: number, color: RGB) => {
    doc.setFillColor(...color);
    doc.circle(cx - r * 0.48, cy - r * 0.25, r * 0.55, "F");
    doc.circle(cx + r * 0.48, cy - r * 0.25, r * 0.55, "F");
    doc.triangle(cx - r * 0.96, cy + r * 0.02, cx + r * 0.96, cy + r * 0.02, cx, cy + r, "F");
  };
  const titulo = (t: string) => { fuente(15, true, NOCHE); doc.text(t, M, y + 5); y += 11; };

  pagina(false);
  // Portada: los dos nombres, el porcentaje en un anillo y el nivel en corazones.
  const [a, b] = [nombreA, nombreB].map((n) => n.trim().split(/\s+/)[0]);
  fuente(24, true, BLANCO);
  const nombres = partir(`${a} y ${b}`, 112);
  fuente(11, false, BLANCO);
  const resumen = partir(informe.resumen, ancho - 4);
  const pieNombres = 34 + nombres.length * 10;
  const altoCabecera = Math.max(pieNombres + 21, 67) + resumen.length * 5.2 + 4;
  doc.setFillColor(...NOCHE); doc.rect(0, 0, W, altoCabecera, "F");
  fuente(11, true, ROJO); doc.text("AFÍN · INFORME DE AFINIDAD", M, 20);
  fuente(24, true, BLANCO); doc.text(nombres, M, 34);
  const nivel = nivelInforme(informe.nivel);
  if (nivel) {
    fuente(13, false, BLANCO); doc.text(nivel.texto, M, pieNombres + 1);
    for (let i = 0; i < 4; i++) corazon(M + 5 + i * 13, pieNombres + 11, 5, i < nivel.pasos ? ROJO : [62, 72, 96]);
  }
  const cx = W - M - 22, cy = 40, R = 20;
  doc.setLineWidth(5); doc.setLineCap("round");
  const arco = (hasta: number, color: RGB) => {
    doc.setDrawColor(...color);
    const punto = (g: number): Punto => [cx + R * Math.sin(g), cy - R * Math.cos(g)];
    const pasos = Math.round(hasta);
    for (let i = 0; i < pasos; i++) doc.line(...punto((i / 100) * 2 * Math.PI), ...punto(((i + 1) / 100) * 2 * Math.PI));
  };
  arco(100, [62, 72, 96]); arco(informe.score, ROJO);
  fuente(20, true, BLANCO); doc.text(`${informe.score}%`, cx, cy + 3, { align: "center" });
  fuente(11, false, BLANCO); doc.text(resumen, M, altoCabecera - resumen.length * 5.2 - 1);
  y = altoCabecera + 7;

  const lista = (t: string, puntos: string[], fondo: RGB, color: RGB, marca: (x: number, y: number, i: number) => void) => {
    puntos.forEach((p, i) => {
      fuente(11, false, NOCHE);
      const lineas = partir(p, ancho - 26);
      const alto = Math.max(12, lineas.length * 5.2 + 5.5);
      if (y + alto + (i ? 0 : 11) > FIN) pagina();
      if (!i) titulo(t);
      doc.setFillColor(...fondo); doc.roundedRect(M, y, ancho, alto, 4, 4, "F");
      doc.setFillColor(...color); doc.circle(M + 9, y + alto / 2, 4.6, "F");
      marca(M + 9, y + alto / 2, i);
      fuente(11, false, NOCHE); doc.text(lineas, M + 19, y + alto / 2 - (lineas.length - 1) * 2.6 + 1.4, { lineHeightFactor: 1.34 });
      y += alto + 2.5;
    });
    if (puntos.length) y += 3.5;
  };
  const letra = (color: RGB, texto: (i: number) => string) => (x: number, cyy: number, i: number) => { fuente(12, true, color); doc.text(texto(i), x, cyy + 1.6, { align: "center" }); };
  lista("Lo que os une", informe.fortalezas, [217, 243, 229], [18, 128, 78], (x, cyy) => corazon(x, cyy, 2.4, BLANCO));
  lista("A tener en cuenta", informe.fricciones, [255, 241, 204], [255, 200, 61], letra(NOCHE, () => "!"));
  lista("Preguntas para vuestra primera cita", informe.preguntas_sugeridas, [219, 232, 254], [37, 99, 235], letra(BLANCO, (i) => String(i + 1)));

  if (informe.analisis_detallado) {
    fuente(11, false, BLANCO);
    // Por trozos, para que un análisis muy largo no se salga de la página.
    let resto = partir(informe.analisis_detallado, ancho - 16), primero = true;
    while (resto.length) {
      if (y + 32 > FIN || (primero && resto.length * 5.2 + 20 > FIN - y && resto.length * 5.2 + 20 <= FIN - 20)) pagina();
      const cabe = Math.floor((FIN - y - (primero ? 20 : 12)) / 5.2);
      const trozo = resto.slice(0, cabe), alto = trozo.length * 5.2 + (primero ? 20 : 12);
      doc.setFillColor(...NOCHE); doc.roundedRect(M, y, ancho, alto, 4, 4, "F");
      if (primero) { fuente(14, true, BLANCO); doc.text("Cómo podéis ser juntos", M + 8, y + 10); }
      fuente(11, false, BLANCO); doc.text(trozo, M + 8, y + (primero ? 18 : 10), { lineHeightFactor: 1.34 });
      y += alto + 5; resto = resto.slice(cabe); primero = false;
    }
  }
  for (let i = 1; i <= doc.getNumberOfPages(); i++) {
    doc.setPage(i); doc.setDrawColor(...GRIS); doc.setLineWidth(0.3); doc.line(M, H - 12, W - M, H - 12);
    fuente(9, false, [84, 96, 120]); doc.text("Afín", M, H - 7); doc.text(`${i} / ${doc.getNumberOfPages()}`, W - M, H - 7, { align: "right" });
  }
  return doc;
}
