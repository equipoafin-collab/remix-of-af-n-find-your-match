// Vive en _shared para que el navegador (descargar) y el servidor (adjuntar al correo) hagan el mismo PDF.
// Recibe el constructor de jsPDF para no depender de cómo lo carga cada entorno.
import { aPuntos, iconoDe, ICONOS, type Icono } from "./iconosInforme.ts";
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
  lines(tramos: number[][], x: number, y: number, escala: [number, number], estilo: string, cerrado: boolean): unknown;
  setLineJoin(estilo: string): unknown;
  getTextWidth(t: string): number;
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
const NOCHE: RGB = [14, 20, 36], ROJO: RGB = [254, 64, 66], AMARILLO: RGB = [255, 200, 61], BLANCO: RGB = [255, 255, 255];
const VERDE: RGB = [18, 128, 78], AZUL: RGB = [37, 99, 235], VIOLETA: RGB = [109, 40, 217], APAGADO: RGB = [62, 72, 96];

/** Color y dibujo de cada tema, en su orden. Los mismos en pantalla. */
export const ESTILO_TEMAS: { color: RGB; icono: Icono }[] = [
  { color: ROJO, icono: "brujula" }, { color: VERDE, icono: "corazon" }, { color: AZUL, icono: "cafe" }, { color: VIOLETA, icono: "sonrisa" },
];

/** Los dos círculos que se cruzan: radio y distancia de cada centro al medio. */
export const CIRCULOS = { r: 48, d: 26 };

/** PDF del informe para los candidatos (T6.3): portada con los dos círculos, afinidad por temas, tarjetas con dibujos y conversación. */
export function construirInformePdf(JsPDF: ConstructorInforme, informe: InformeCompatibilidad, nombreA: string, nombreB: string) {
  const doc = new JsPDF();
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const M = 16, ancho = W - M * 2, FIN = H - 18, medio = W / 2;
  let y = 0;
  doc.setLineCap("round"); doc.setLineJoin("round");

  const fuente = (tam: number, negrita: boolean, color: RGB) => { doc.setFont("helvetica", negrita ? "bold" : "normal"); doc.setFontSize(tam); doc.setTextColor(...color); };
  const partir = (t: string, w: number) => doc.splitTextToSize(aWinAnsi(t), w) as string[];
  const relleno = (c: RGB) => doc.setFillColor(...c);
  const pagina = () => { doc.addPage(); y = 20; };
  const corazon = (cx: number, cy: number, r: number, color: RGB) => {
    // El trazo del icono, relleno: va de 2 a 22 de ancho y de 3 a 21 de alto.
    const [p] = aPuntos(ICONOS.corazon), e = r / 10;
    relleno(color);
    doc.lines(p.slice(1).map(([x, yy], i) => [x - p[i][0], yy - p[i][1]]), cx + (p[0][0] - 12) * e, cy + (p[0][1] - 12) * e, [e, e], "F", true);
  };
  /** Un icono centrado en (cx, cy), de `lado` mm. */
  const icono = (cual: Icono, cx: number, cy: number, lado: number, color: RGB) => {
    const e = lado / 24;
    doc.setDrawColor(...color); doc.setLineWidth(lado / 11);
    for (const p of aPuntos(ICONOS[cual])) {
      doc.lines(p.slice(1).map(([x, yy], i) => [x - p[i][0], yy - p[i][1]]), cx - lado / 2 + p[0][0] * e, cy - lado / 2 + p[0][1] * e, [e, e], "S", false);
    }
  };
  const anillo = (cx: number, cy: number, r: number, grosor: number, valor: number, color: RGB, fondo: RGB) => {
    doc.setLineWidth(grosor);
    for (const [hasta, c] of [[100, fondo], [Math.round(valor), color]] as const) {
      const punto = (g: number): Punto => [cx + r * Math.sin((g / 50) * Math.PI), cy - r * Math.cos((g / 50) * Math.PI)];
      doc.setDrawColor(...c);
      for (let i = 0; i < hasta; i++) doc.line(...punto(i), ...punto(i + 1));
    }
  };
  const titulo = (t: string) => { fuente(20, true, NOCHE); doc.text(t, M, y + 6); y += 14; };

  // ── Portada ──
  fuente(16, false, BLANCO);
  const resumen = partir(informe.resumen, 150), resumenCabe = resumen.length <= 9;
  const baja = resumen.length <= 5 ? 14 : 0; // con un resumen corto, todo algo más centrado en la página
  const [a, b] = [nombreA, nombreB].map((n) => aWinAnsi(n.trim().split(/\s+/)[0]));
  relleno(NOCHE); doc.rect(0, 0, W, H, "F");
  corazon(medio, 21 + baja, 5.5, ROJO);
  fuente(27, true, BLANCO); doc.text("Vuestra afinidad", medio, 42 + baja, { align: "center" });
  const { r: R, d: D } = CIRCULOS, cy = 106 + baja;
  relleno(ROJO); doc.circle(medio - D, cy, R, "F");
  relleno(AMARILLO); doc.circle(medio + D, cy, R, "F");
  // Lo que comparten: la lente donde se cruzan los dos círculos.
  const angulo = Math.acos(D / R), lente: Punto[] = [];
  for (let i = 0; i <= 40; i++) { const g = -angulo + (2 * angulo * i) / 40; lente.push([medio - D + R * Math.cos(g), cy + R * Math.sin(g)]); }
  for (let i = 1; i < 40; i++) { const g = Math.PI - angulo + (2 * angulo * i) / 40; lente.push([medio + D + R * Math.cos(g), cy + R * Math.sin(g)]); }
  relleno(BLANCO); doc.lines(lente.slice(1).map(([x, yy], i) => [x - lente[i][0], yy - lente[i][1]]), ...lente[0], [1, 1], "F", true);
  corazon(medio, cy - 14, 7, ROJO);
  fuente(34, true, NOCHE); doc.text(`${informe.score}%`, medio, cy + 10, { align: "center" });
  for (const [nombre, x] of [[a, medio - D - 23], [b, medio + D + 23]] as const) {
    let tam = 22;
    for (fuente(tam, true, NOCHE); doc.getTextWidth(nombre) > 44 && tam > 7; fuente(--tam, true, NOCHE));
    doc.text(nombre, x, cy + 3, { align: "center" });
  }
  const nivel = nivelInforme(informe.nivel);
  if (nivel) {
    fuente(26, true, BLANCO); doc.text(nivel.texto, medio, 178 + baja, { align: "center" });
    for (let i = 0; i < 4; i++) corazon(medio + (i - 1.5) * 19, 192 + baja, 7.5, i < nivel.pasos ? ROJO : APAGADO);
  }
  fuente(16, false, BLANCO);
  if (resumenCabe) doc.text(resumen, medio, 218 + baja, { align: "center", lineHeightFactor: 1.35 });

  // ── Dentro ──
  pagina();
  const temas = informe.temas ?? [];
  if (temas.length) {
    titulo("Vuestra afinidad por temas");
    const col = ancho / temas.length;
    temas.forEach((t, i) => {
      const { color, icono: cual } = ESTILO_TEMAS[i % ESTILO_TEMAS.length], cx = M + col * (i + 0.5);
      anillo(cx, y + 18, 15, 5, t.valor, color, [226, 231, 240]);
      icono(cual, cx, y + 18, 13, color);
      fuente(19, true, NOCHE); doc.text(`${t.valor}%`, cx, y + 45, { align: "center" });
      fuente(11, false, NOCHE); doc.text(partir(t.nombre, col - 3), cx, y + 51.5, { align: "center" });
    });
    y += 64;
  }

  /** Tarjetas de dos en dos, cada una con su dibujo grande; la que queda suelta ocupa todo el ancho. */
  const tarjetas = (t: string, puntos: string[], fondo: RGB, color: RGB, tinta: RGB, resto: Icono) => {
    for (let i = 0; i < puntos.length; i += 2) {
      const fila = puntos.slice(i, i + 2), w = fila.length === 1 ? ancho : (ancho - 5) / 2;
      fuente(12.5, false, NOCHE);
      const textos = fila.map((p) => partir(p, w - 34)), alto = Math.max(27, ...textos.map((l) => l.length * 5.9 + 11));
      if (y + alto + (i ? 0 : 14) > FIN) pagina();
      if (!i) titulo(t);
      fila.forEach((p, j) => {
        const x = M + j * (w + 5);
        relleno(fondo); doc.roundedRect(x, y, w, alto, 6, 6, "F");
        relleno(color); doc.circle(x + 15, y + alto / 2, 9.5, "F");
        icono(iconoDe(p, resto), x + 15, y + alto / 2, 11, tinta);
        fuente(12.5, false, NOCHE); doc.text(textos[j], x + 29, y + alto / 2 - (textos[j].length - 1) * 2.95 + 1.5, { lineHeightFactor: 1.34 });
      });
      y += alto + 5;
    }
    if (puntos.length) y += 5;
  };
  tarjetas("Lo que os une", informe.fortalezas, [217, 243, 229], VERDE, BLANCO, "corazon");
  tarjetas("A tener en cuenta", informe.fricciones, [255, 241, 204], AMARILLO, NOCHE, "idea");

  // Las preguntas, como una conversación; mejor enteras en la página siguiente que partidas.
  fuente(14, true, NOCHE);
  const altoPreguntas = informe.preguntas_sugeridas.reduce((n, p) => n + partir(p, 118).length * 6.6 + 18, 14);
  if (y + altoPreguntas > FIN && altoPreguntas <= FIN - 20) pagina();
  informe.preguntas_sugeridas.forEach((p, i) => {
    fuente(14, true, NOCHE);
    const lineas = partir(p, 118), w = Math.max(40, ...lineas.map((l) => doc.getTextWidth(l))) + 18, alto = lineas.length * 6.6 + 10;
    if (y + alto + 4 + (i ? 0 : 14) > FIN) pagina();
    if (!i) titulo("Para romper el hielo");
    const derecha = i % 2 === 1, x = derecha ? W - M - w : M, fondo: RGB = derecha ? AZUL : [219, 232, 254];
    relleno(fondo); doc.roundedRect(x, y, w, alto, 7, 7, "F");
    if (derecha) doc.triangle(x + w - 16, y + alto - 1, x + w - 6, y + alto - 1, x + w - 5, y + alto + 5, "F");
    else doc.triangle(x + 6, y + alto - 1, x + 16, y + alto - 1, x + 5, y + alto + 5, "F");
    fuente(14, true, derecha ? BLANCO : NOCHE); doc.text(lineas, x + 9, y + 10, { lineHeightFactor: 1.34 });
    y += alto + 8;
  });
  if (informe.preguntas_sugeridas.length) y += 4;

  /** Un texto en un recuadro oscuro, por trozos para que uno muy largo no se salga de la página. */
  const recuadro = (t: string, texto: string) => {
    fuente(13, false, BLANCO);
    let resto = partir(texto, ancho - 20), primero = true;
    while (resto.length) {
      const cabeza = primero ? 30 : 14;
      if (y + cabeza + 14 > FIN || (primero && resto.length * 6.2 + cabeza > FIN - y && resto.length * 6.2 + cabeza <= FIN - 20)) pagina();
      const trozo = resto.slice(0, Math.floor((FIN - y - cabeza) / 6.2)), alto = trozo.length * 6.2 + cabeza;
      relleno(NOCHE); doc.roundedRect(M, y, ancho, alto, 6, 6, "F");
      if (primero) {
        relleno(ROJO); doc.circle(M + 15, y + 14, 5.5, "F"); relleno(AMARILLO); doc.circle(M + 21, y + 14, 5.5, "F");
        fuente(17, true, BLANCO); doc.text(t, M + 31, y + 16);
      }
      fuente(13, false, BLANCO); doc.text(trozo, M + 10, y + (primero ? 28 : 11), { lineHeightFactor: 1.34 });
      y += alto + 6; resto = resto.slice(trozo.length); primero = false;
    }
  };
  if (!resumenCabe) recuadro("En pocas palabras", informe.resumen);
  if (informe.analisis_detallado) recuadro("Cómo podéis ser juntos", informe.analisis_detallado);

  for (let i = 2; i <= doc.getNumberOfPages(); i++) {
    doc.setPage(i); corazon(M + 2, H - 10, 1.8, ROJO);
    fuente(10, false, [84, 96, 120]); doc.text("Afín", M + 6, H - 8.8); doc.text(`${i} / ${doc.getNumberOfPages()}`, W - M, H - 8.8, { align: "right" });
  }
  return doc;
}
