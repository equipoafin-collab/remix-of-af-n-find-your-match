// PDF del resultado DISC. Vive en supabase/functions/_shared para que la persona (en su navegador) y el servidor
// (que lo guarda en su ficha) generen el mismo documento. Recibe el constructor de jsPDF para no depender de cómo
// lo carga cada entorno. Orden: portada, qué es el DISC y qué significa cada perfil, y después el resultado.
// Diseño: paleta nueva de la marca (azul noche, rojo como único acento, Jost 300 y DM Sans), esquinas mínimas y aire.
import { DISC_TEXTOS, TIPOS_DISC, type DiscType } from "./discTextos.ts";
import { DMSANS_NEGRITA_TTF, DMSANS_TTF, JOST_CURSIVA_TTF, JOST_TTF, LOGO_ALTO, LOGO_ANCHO, LOGO_TRAZO } from "./pdfDiscRecursos.ts";

export { nombreArchivoPdfDisc } from "./discTextos.ts";

export interface DatosPdfDisc {
  nombre: string;
  primary: DiscType;
  secondary: DiscType;
  /** Enteros que suman 100 (porcentajesEnteros). */
  percents: Record<DiscType, number>;
  /** Fecha ya escrita, por ejemplo «22 de diciembre de 2026». */
  fecha: string;
}

// Lo que usamos de jsPDF, para no importar sus tipos desde el servidor.
export interface PdfDoc {
  internal: { pageSize: { getWidth(): number; getHeight(): number } };
  addFileToVFS(nombre: string, datos: string): unknown;
  addFont(archivo: string, familia: string, estilo: string): unknown;
  setFont(familia: string, estilo?: string): unknown;
  setFontSize(t: number): unknown;
  setTextColor(r: number, g: number, b: number): unknown;
  setFillColor(r: number, g: number, b: number): unknown;
  setDrawColor(r: number, g: number, b: number): unknown;
  setLineWidth(a: number): unknown;
  setCharSpace(e: number): unknown;
  text(t: string | string[], x: number, y: number, o?: { align?: "left" | "center" | "right" }): unknown;
  splitTextToSize(t: string, ancho: number): string[];
  getTextWidth(t: string): number;
  rect(x: number, y: number, w: number, h: number, estilo?: string): unknown;
  roundedRect(x: number, y: number, w: number, h: number, rx: number, ry: number, estilo?: string): unknown;
  circle(x: number, y: number, r: number, estilo?: string): unknown;
  line(x1: number, y1: number, x2: number, y2: number): unknown;
  triangle(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, estilo?: string): unknown;
  moveTo(x: number, y: number): unknown;
  lineTo(x: number, y: number): unknown;
  curveTo(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): unknown;
  close(): unknown;
  fill(): unknown;
  addPage(): unknown;
  setPage(n: number): unknown;
  getNumberOfPages(): number;
  GState(o: { opacity: number }): unknown;
  setGState(g: unknown): unknown;
  setProperties(p: Record<string, string>): unknown;
  output(tipo: "arraybuffer"): ArrayBuffer;
  save(nombre: string): unknown;
}
export type ConstructorPdf = new (opciones?: { compress?: boolean }) => PdfDoc;

type RGB = [number, number, number];

const NOCHE: RGB = [14, 20, 36]; // #0E1424, fondo
const ROJO: RGB = [254, 64, 66]; // #FE4042, único acento
const INK: RGB = [241, 244, 248]; // #F1F4F8, texto principal
const MUTED: RGB = [201, 209, 223]; // #C9D1DF, texto secundario
const APOYO: RGB = [248, 250, 252]; // #F8FAFC, solo como apoyo
const BORDE: RGB = [34, 43, 64]; // #222B40
const GOLD: RGB = ROJO; // frase destacada del cierre
const R = 1.4; // esquinas: 4 px como máximo

/** Qué significa cada perfil, contado en sencillo y sin que ninguno quede por encima de otro. */
export const EXPLICACION_DISC: Record<DiscType, { frase: string; enPareja: string; necesita: string }> = {
  D: {
    frase: "Va al grano y le gusta llevar la iniciativa.",
    enPareja: "Propone planes, decide con rapidez y afronta los problemas de frente.",
    necesita: "Que le hablen claro, avanzar sin rodeos y espacio para decidir.",
  },
  I: {
    frase: "Contagia alegría y disfruta estando con gente.",
    enPareja: "Dice lo que siente, celebra lo bueno y llena la relación de planes y cariño.",
    necesita: "Que le escuchen, que le digan lo que sienten y compartir momentos.",
  },
  S: {
    frase: "Transmite calma, tiene paciencia y es muy leal.",
    enPareja: "Está ahí cada día: escucha, cuida y da seguridad sin hacer ruido.",
    necesita: "Tranquilidad, tiempo para adaptarse a los cambios y saber que puede contar con su pareja.",
  },
  C: {
    frase: "Se fija en los detalles y cumple lo que dice.",
    enPareja: "Demuestra lo que siente con hechos, planes bien pensados y coherencia.",
    necesita: "Coherencia, tiempo para pensar las cosas y que se cumpla lo acordado.",
  },
};

const M = 22; // margen lateral
const TOP = 30;
const PT = 0.3528; // un punto, en milímetros

function maquetar(JsPDF: ConstructorPdf, { nombre: userName, primary, secondary, percents, fecha }: DatosPdfDisc, escala: number) {
  const doc = new JsPDF({ compress: true });
  for (const [archivo, datos, familia, estilo] of [
    ["Jost.ttf", JOST_TTF, "Jost", "normal"], ["JostCursiva.ttf", JOST_CURSIVA_TTF, "Jost", "italic"],
    ["DMSans.ttf", DMSANS_TTF, "DMSans", "normal"], ["DMSansNegrita.ttf", DMSANS_NEGRITA_TTF, "DMSans", "bold"],
  ]) {
    doc.addFileToVFS(archivo, datos);
    doc.addFont(archivo, familia, estilo);
  }
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const BOTTOM = H - 28;
  const textW = W - M * 2;
  const pri = DISC_TEXTOS[primary];
  const sec = DISC_TEXTOS[secondary];
  // El nombre se muestra siempre con la inicial en mayúscula.
  const limpio = userName.trim().replace(/\s+/g, " ") || "Tu resultado";
  const nombre = limpio.charAt(0).toUpperCase() + limpio.slice(1);
  let y = 0;
  let seccion = 0;

  const titular = (size: number, color: RGB = INK) => { doc.setFont("Jost", "normal"); doc.setFontSize(size); doc.setTextColor(...color); };
  const cursiva = (size: number, color: RGB = ROJO) => { doc.setFont("Jost", "italic"); doc.setFontSize(size); doc.setTextColor(...color); };
  const cuerpo = (size: number, color: RGB = INK) => { doc.setFont("DMSans", "normal"); doc.setFontSize(size); doc.setTextColor(...color); };
  const negrita = (size: number, color: RGB = INK) => { doc.setFont("DMSans", "bold"); doc.setFontSize(size); doc.setTextColor(...color); };

  const logo = (x: number, yy: number, ancho: number, color: RGB) => {
    const k = ancho / LOGO_ANCHO;
    doc.setFillColor(...color);
    for (const p of LOGO_TRAZO) {
      if (p.length === 2) doc.moveTo(x + p[0] * k, yy + p[1] * k);
      else if (p.length === 6) doc.curveTo(x + p[0] * k, yy + p[1] * k, x + p[2] * k, yy + p[3] * k, x + p[4] * k, yy + p[5] * k);
      else if (p.length === 3) doc.lineTo(x + p[0] * k, yy + p[1] * k);
      else doc.close();
    }
    doc.fill();
    return ancho * (LOGO_ALTO / LOGO_ANCHO);
  };

  const etiqueta = (texto: string, x: number, yy: number, color: RGB = MUTED, centrada = false) => {
    negrita(7, color);
    const T = texto.toUpperCase();
    const esp = 0.5;
    const ancho = doc.getTextWidth(T) + esp * (T.length - 1);
    doc.setCharSpace(esp);
    doc.text(T, centrada ? x - ancho / 2 : x, yy);
    doc.setCharSpace(0);
  };

  /** Titular en Jost 300 con una palabra destacada al final, en cursiva roja. Devuelve la línea base siguiente. */
  const titularCon = (texto: string, destacada: string, size: number, x: number, yy: number, ancho: number, centrado = false, color: RGB = INK) => {
    const lh = size * PT * 1.2;
    titular(size, color);
    const lineas = doc.splitTextToSize(texto, ancho);
    const ultima = lineas[lineas.length - 1];
    const wUltima = doc.getTextWidth(`${ultima} `);
    cursiva(size);
    const wDest = doc.getTextWidth(destacada);
    const cabe = wUltima + wDest <= ancho;
    lineas.forEach((l, i) => {
      titular(size, color);
      const esUltima = i === lineas.length - 1;
      const total = esUltima && cabe ? wUltima + wDest : doc.getTextWidth(l);
      const x0 = centrado ? x - total / 2 : x;
      doc.text(l, x0, yy);
      if (esUltima && cabe) { cursiva(size); doc.text(destacada, x0 + wUltima, yy); }
      yy += lh;
    });
    if (!cabe) { cursiva(size); doc.text(destacada, centrado ? x - wDest / 2 : x, yy); yy += lh; }
    return yy;
  };

  const marco = (x: number, yy: number, w: number, h: number) => {
    doc.setDrawColor(...BORDE);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, yy, w, h, R, R, "S");
  };
  const fondo = () => { doc.setFillColor(...NOCHE); doc.rect(0, 0, W, H, "F"); };
  const nuevaPagina = () => { doc.addPage(); fondo(); y = TOP; };
  const espacio = (n: number) => { if (y + n > BOTTOM) nuevaPagina(); };

  const titulo = (texto: string) => {
    titular(17);
    const lineas = doc.splitTextToSize(texto, textW - 14);
    espacio(10 + lineas.length * 7.4 + 18);
    seccion++;
    y += 8 * escala;
    cursiva(11);
    doc.text(String(seccion).padStart(2, "0"), M, y);
    titular(17);
    lineas.forEach((l, i) => doc.text(l, M + 13, y + i * 7.4));
    y += (lineas.length - 1) * 7.4 + 10;
  };

  const parrafo = (texto: string, size = 10.5, color: RGB = INK, estilo: "normal" | "italic" = "normal") => {
    const fuente = () => (estilo === "italic" ? cursiva(size, color) : cuerpo(size, color));
    fuente();
    const lh = size * PT * (1.5 + (escala - 1) * 0.5);
    if (size > 14) y += 2;
    doc.splitTextToSize(texto, textW).forEach((l) => {
      espacio(lh);
      fuente();
      doc.text(l, M, y);
      y += lh;
    });
    y += 3.6 * escala;
  };

  // ── PORTADA ──────────────────────────────
  fondo();
  logo(W / 2 - 46, 44, 92, APOYO);
  etiqueta("Tu resultado DISC", W / 2, 122, MUTED, true);
  let tam = 40;
  titular(tam);
  let lineasNombre = doc.splitTextToSize(nombre, textW - 6);
  while (lineasNombre.length > 2 && tam > 20) {
    tam -= 2;
    titular(tam);
    lineasNombre = doc.splitTextToSize(nombre, textW - 6);
  }
  let yp = 132 + tam * PT;
  lineasNombre.forEach((l) => { doc.text(l, W / 2, yp, { align: "center" }); yp += tam * PT * 1.2; });
  yp += 3;
  doc.setDrawColor(...ROJO);
  doc.setLineWidth(0.5);
  doc.line(W / 2 - 10, yp, W / 2 + 10, yp);
  titularCon("Cómo eres y cómo quieres en", "pareja", 15, W / 2, yp + 13, textW, true, MUTED);
  // Las cuatro letras, como adelanto de lo que viene dentro.
  const yLetras = Math.max(yp + 44, 222);
  const paso = textW / 4;
  TIPOS_DISC.forEach((t, i) => {
    const x = M + paso * i;
    if (i) { doc.setDrawColor(...BORDE); doc.setLineWidth(0.35); doc.line(x, yLetras - 14, x, yLetras + 12); }
    titular(34);
    doc.text(t, x + paso / 2, yLetras, { align: "center" });
    cuerpo(8.5, MUTED);
    doc.text(DISC_TEXTOS[t].title, x + paso / 2, yLetras + 9, { align: "center" });
  });
  cuerpo(8.5, MUTED);
  doc.text(fecha, M, H - 18);
  doc.text("Tu guía para querer mejor", W - M, H - 18, { align: "right" });

  // ── QUÉ ES EL DISC ───────────────────────
  nuevaPagina();
  etiqueta("Antes de ver tu resultado", M, y, ROJO);
  y = titularCon("Qué es el", "DISC", 28, M, y + 14, textW);
  parrafo("El DISC es una forma sencilla de poner nombre a cómo solemos actuar y relacionarnos. Habla de cuatro estilos. Todos tenemos algo de los cuatro y ninguno es mejor que otro: son maneras distintas de querer y de estar en pareja. Lo habitual es que un estilo destaque y otro lo acompañe: en las páginas siguientes verás cuáles son los tuyos.", 10.5, MUTED);
  y += 1;
  const hueco = 6;
  const cw = (textW - hueco) / 2;
  const interior = cw - 16;
  const altoTarjeta = (t: DiscType) => {
    const e = EXPLICACION_DISC[t];
    cuerpo(10.5);
    let h = 33 + doc.splitTextToSize(e.frase, interior).length * 5.4 + 4;
    cuerpo(9.5);
    for (const x of [e.enPareja, e.necesita]) h += 5.5 + doc.splitTextToSize(x, interior).length * 4.8 + 3.5;
    return h + 2;
  };
  for (let fila = 0; fila < 2; fila++) {
    const tipos = [TIPOS_DISC[fila * 2], TIPOS_DISC[fila * 2 + 1]];
    const alto = Math.max(...tipos.map(altoTarjeta));
    tipos.forEach((t, col) => {
      const x = M + col * (cw + hueco);
      const e = EXPLICACION_DISC[t];
      marco(x, y, cw, alto);
      titular(44);
      doc.text(t, x + 8, y + 20);
      const wLetra = doc.getTextWidth(t);
      doc.setDrawColor(...ROJO);
      doc.setLineWidth(0.5);
      doc.line(x + 8, y + 25, x + 18, y + 25);
      etiqueta(`Estilo ${t}`, x + 13 + wLetra, y + 11.5, MUTED);
      titular(17);
      doc.text(DISC_TEXTOS[t].title, x + 13 + wLetra, y + 19.5);
      let yy = y + 35;
      cuerpo(10.5, INK);
      doc.splitTextToSize(e.frase, interior).forEach((l) => { doc.text(l, x + 8, yy); yy += 5.4; });
      yy += 4;
      for (const [rotulo, texto] of [["En pareja", e.enPareja], ["Qué necesita", e.necesita]]) {
        etiqueta(rotulo, x + 8, yy, ROJO);
        yy += 5.5;
        cuerpo(9.5, MUTED);
        doc.splitTextToSize(texto, interior).forEach((l) => { doc.text(l, x + 8, yy); yy += 4.8; });
        yy += 3.5;
      }
    });
    y += alto + hueco;
  }

  // ── RESULTADO ────────────────────────────
  nuevaPagina();
  etiqueta("Tu resultado", M, y, ROJO);
  y = titularCon(`${nombre}, este es tu`, "perfil", 26, M, y + 14, textW) + 2;
  // Recuadro destacado con el perfil resultante: lo primero que debe verse. Es el único bloque claro del documento.
  doc.setFillColor(...APOYO);
  doc.roundedRect(M, y, textW, 50, R, R, "F");
  titular(78, NOCHE);
  doc.text(primary, M + 10, y + 36);
  const wPri = doc.getTextWidth(primary);
  doc.setFillColor(...ROJO);
  doc.rect(M + 10, y + 41, 12, 0.8, "F");
  etiqueta("Tu perfil", M + 18 + wPri, y + 17, NOCHE);
  titular(28, NOCHE);
  doc.text(pri.title, M + 18 + wPri, y + 29);
  cuerpo(10.5, NOCHE);
  doc.text(`con un toque ${sec.title} (${percents[secondary]}%)`, M + 18 + wPri, y + 37.5);
  titular(44, ROJO);
  doc.text(`${percents[primary]}%`, W - M - 10, y + 32, { align: "right" });
  y += 56;


  titulo("Distribución DISC");
  {
    const alto = 84;
    espacio(alto + 4);
    marco(M, y, textW, alto);
    const base = y + alto - 28;
    const maxAlto = 34;
    const tope = Math.max(50, ...TIPOS_DISC.map((t) => percents[t]));
    const col = textW / 4;
    doc.setDrawColor(...BORDE);
    doc.setLineWidth(0.35);
    doc.line(M + 8, base, W - M - 8, base);
    TIPOS_DISC.forEach((t, i) => {
      const cx = M + col * i + col / 2;
      const h = Math.max(0.8, (percents[t] / tope) * maxAlto);
      doc.setFillColor(...(t === primary ? ROJO : BORDE));
      doc.rect(cx - 9, base - h, 18, h, "F");
      titular(t === primary ? 22 : 16, t === primary ? ROJO : INK);
      doc.text(`${percents[t]}%`, cx, base - h - 3.5, { align: "center" });
      if (t === primary) etiqueta("Tu perfil", cx, base - h - 14, INK, true);
      titular(22, t === primary || t === secondary ? INK : MUTED);
      doc.text(t, cx, base + 12, { align: "center" });
      cuerpo(9, t === primary || t === secondary ? INK : MUTED);
      doc.text(DISC_TEXTOS[t].title, cx, base + 19.5, { align: "center" });
    });
    y += alto + 10;
  }

  titulo("Tu estilo principal");
  parrafo(pri.description, 11);
  parrafo(`${nombre}, este resultado recoge cómo has respondido hoy. No cuenta todo lo que eres ni determina con quién vas a encajar. Puede ayudarte a poner palabras a esas cosas que a veces notas cuando conoces a alguien: qué te da confianza, qué te cuesta decir y qué necesitas para estar a gusto.`, 10.5, MUTED);
  parrafo("El porcentaje más alto señala el estilo que más aparece en tus respuestas, no cuánto vales como pareja. Todos tenemos algo de los cuatro estilos, y podemos actuar de forma distinta según la persona, el momento y la confianza que tengamos.", 10, MUTED);

  // Secundario
  {
    cuerpo(10);
    const lineas = doc.splitTextToSize(sec.description, textW - 40);
    const alto = 27 + lineas.length * 5.2;
    espacio(alto + 24);
    marco(M, y, textW, alto);
    titular(40);
    doc.text(secondary, M + 9, y + 20);
    const wSec = doc.getTextWidth(secondary);
    etiqueta(`Estilo secundario · ${percents[secondary]}%`, M + 16 + wSec, y + 10, ROJO);
    titular(17);
    doc.text(sec.title, M + 16 + wSec, y + 18.5);
    cuerpo(10, MUTED);
    lineas.forEach((l, i) => doc.text(l, M + 16 + wSec, y + 25.5 + i * 5.2));
    y += alto + 10;
  }
  parrafo(`Además de tu estilo ${pri.title.toLowerCase()}, aparece un lado ${sec.title.toLowerCase()} en tus respuestas. ${sec.enPareja} Quizá lo reconozcas más cuando ya tienes confianza con alguien. No necesitas encajar en una sola descripción: quédate con lo que te resulte familiar y comenta lo que no te representa.`, 10, MUTED);

  // ── ANÁLISIS ─────────────────────────────
  titulo("Tus fortalezas");
  const fortalezas: Record<DiscType, string> = {
    D: "Cuando algo te importa, te implicas y buscas cómo hacerlo posible. Si hay que organizar una cita o resolver un problema, no sueles quedarte esperando. En una relación, esa iniciativa puede dar mucha seguridad: la otra persona nota que puede contar contigo. Y cuando haces sitio a su opinión, tus ganas de avanzar se convierten en un proyecto de los dos.",
    I: "Te suele salir acercarte, sacar conversación y compartir lo que te ilusiona. Puedes hacer que una primera cita se sienta menos tensa y que la otra persona se anime a hablar. En pareja, aportas ganas de hacer cosas juntos y de expresar el cariño. También sabes notar cuándo alguien necesita un gesto cercano, una llamada o que le preguntes cómo está de verdad.",
    S: "Tu manera de cuidar se nota en el día a día: escuchar, acordarte de lo que le preocupa a la otra persona y estar cuando hace falta. No necesitas montar un gran plan para demostrar interés. En una relación, esa constancia ayuda a que haya confianza. Cuando tú también cuentas lo que necesitas, el cuidado deja de ir en una sola dirección y podéis apoyaros mutuamente.",
    C: "Te fijas en los detalles y te importa que lo que alguien dice tenga sentido con lo que hace. Cuando te comprometes, procuras cumplir. Eso puede dar tranquilidad a tu pareja: sabe que te tomas la relación en serio. Un plan pensado con cuidado o recordar algo importante para la otra persona son formas muy tuyas de mostrar que te interesa.",
  };
  parrafo(fortalezas[primary]);
  titulo("Áreas de crecimiento");
  const mejoras: Record<DiscType, string> = {
    D: "Cuando quieres resolver algo rápido, puedes ir por delante de la otra persona sin darte cuenta. Antes de decidir un plan por los dos, prueba a preguntarle qué le apetece. Y si te cuenta algo que le preocupa, escucha un poco antes de ofrecer una solución. A veces no necesita que lo arregles: necesita que entiendas cómo se siente.",
    I: "Cuando hay buena conexión, es fácil dejarse llevar por las ganas. Date tiempo para comprobar cómo os tratáis también en los días normales, no solo cuando todo es nuevo. Si algo te molesta, intenta contarlo aunque te dé miedo estropear el buen ambiente. Hablarlo con calma suele acercaros más que hacer como si no pasara nada.",
    S: "A veces puedes ceder para que todo esté tranquilo, aunque el plan no te apetezca o algo te haya dolido. Intenta decirlo cuando todavía es una molestia pequeña. Puedes empezar con algo sencillo: explicar qué pasó, cómo te sentiste y qué te gustaría hacer distinto. Tus preferencias también cuentan; no tienes que esperar a estar muy cansado de una situación para hablar.",
    C: "Puedes darle muchas vueltas a un mensaje o esperar a tener todo claro antes de dar un paso. Si tienes una duda, preguntar suele ayudarte más que intentar adivinar. También puedes proponer una cita sencilla sin tener cada detalle cerrado. Conocer a alguien lleva tiempo, y no hace falta acertar en todo desde el primer día.",
  };
  parrafo(mejoras[primary]);
  parrafo("No se trata de cambiar tu personalidad para gustar. Se trata de reconocer qué haces cuando estás nervioso, ilusionado o preocupado, y tener alguna alternativa que te ayude a relacionarte mejor.", 10, MUTED);

  titulo(`${nombre}, así eres en pareja`);
  parrafo(pri.enPareja);
  parrafo(
    `Así quieres tú: ${primary === "D" ? "con intensidad, protegiendo y decidiendo rápido" : primary === "I" ? "con calidez, sorpresas y muchas ganas" : primary === "S" ? "con constancia, paciencia y una lealtad que no falla" : "a fondo, pensando cada detalle"}. Te va bien alguien que lo valore y, a la vez, te ayude a compensar tu perfil secundario ${sec.title} (${percents[secondary]}%), que te da ${secondary === "D" ? "un punto más de decisión" : secondary === "I" ? "chispa y ganas de estar con gente" : secondary === "S" ? "calma emocional" : "orden y cabeza"}.`,
    10.5, MUTED,
  );

  titulo("Tu forma de querer");
  parrafo(pri.querer);
  parrafo("Piensa en cómo sueles demostrar interés cuando alguien te gusta. Puede que para ti esté clarísimo y que la otra persona no lo interprete igual. Contarle cómo expresas el cariño y preguntarle qué le hace sentirse tenida en cuenta evita muchos malentendidos. No tenéis que hacerlo todo igual para entenderos.", 10.5, MUTED);

  titulo("Lo que necesitas");
  parrafo(`En tus respuestas aparecen necesidades relacionadas con ${pri.necesidades.map((n) => n.charAt(0).toLowerCase() + n.slice(1)).join(", ")}. Fíjate en cuáles tienen más peso para ti: quizá disfrutes de muchos planes juntos, pero también necesites tiempo a solas; o quizá te importe más la constancia que hablar durante horas.`);
  parrafo("Cuando algo te falta, puede que te frustres o te alejes sin explicarlo. Intenta poner un ejemplo concreto de lo que necesitas: tener tiempo para pensar después de una discusión, acordar cuándo os vais a ver o recibir una llamada en un día complicado. Así la otra persona puede entenderte sin tener que adivinar.", 10.5, MUTED);

  titulo("Gestión de conflictos");
  parrafo(pri.conflicto);
  espacio(14);
  etiqueta("Influencia del estilo secundario", M, y);
  y += 6;
  parrafo(sec.conflicto, 10, MUTED);
  parrafo("Una discusión no tiene que resolverse en el momento. Si os estáis haciendo daño al hablar, podéis parar y acordar cuándo retomarlo. Al volver, céntrate en lo que pasó y en cómo te afectó, en lugar de repasar todos los errores anteriores. Escuchar no significa darle la razón en todo: significa intentar entender qué le preocupa.", 10.5, MUTED);

  titulo("Compatibilidad ideal");
  parrafo(pri.compatibility);
  parrafo("Estos estilos son una orientación, no una lista de personas que debas buscar o descartar. La compatibilidad también depende de vuestros valores, de cómo queréis vivir y de si buscáis el mismo tipo de relación. Observa si puedes hablar con naturalidad, si se respetan tus límites y si lo que te cuenta esa persona se corresponde con lo que hace.", 10.5, MUTED);
  titulo("Comunicación en pareja");
  parrafo(pri.comunicacion);
  titulo("Planes que os acercan");
  parrafo(pri.actividades);

  titulo("Consejos prácticos");
  parrafo("Si estás conociendo a alguien, no tienes que decidir enseguida si será tu pareja. Después de cada cita, pregúntate cómo te has sentido: si has podido ser tú, si te han escuchado y si te apetece volver a verle. La ilusión importa, pero también importa estar a gusto sin tener que esforzarte todo el rato por impresionar.");
  parrafo("Si ya tienes pareja, buscad un rato sin móviles para contaros cómo estáis. Podéis empezar por algo que os haya gustado de esa semana y algo que necesitéis mejorar. Los acuerdos pequeños y concretos, como avisar si vais a llegar tarde o reservar tiempo juntos, son más fáciles de cumplir que prometer que todo va a cambiar.");

  // Cierre
  {
    cuerpo(9.5);
    const nota = doc.splitTextToSize("Este informe es el punto de partida. En tu sesión con nuestra especialista profundizaremos en cada aspecto y diseñaremos un camino personalizado para ti.", textW - 30);
    titular(16);
    const nLineas = doc.splitTextToSize(`${nombre}, quédate con lo que te ayude a conocerte`, textW - 30).length + 1;
    espacio(17 + nLineas * 16 * PT * 1.2 + 4 + nota.length * 5.2 + 16);
    y += 5 * escala;
    const arriba = y;
    let yy = titularCon(`${nombre}, quédate con lo que te ayude a conocerte`, "mejor.", 16, W / 2, y + 17, textW - 30, true);
    yy += 3;
    cuerpo(9.5, MUTED);
    nota.forEach((l) => { doc.text(l, W / 2, yy, { align: "center" }); yy += 5.2; });
    marco(M, arriba, textW, yy + 5 - arriba);
    y = yy + 5 + 6 * escala;
  }

  // ── ACOMPAÑAMIENTO ───────────────────────
  titulo("Tu siguiente paso con Afín");
  parrafo("¿Y si por el precio de una sesión de psicología pudieras dar un paso mucho más grande en tu vida sentimental?", 17, INK, "italic");
  parrafo("En Afín no somos una aplicación de citas. Somos psicólogos especializados en relaciones de pareja que te acompañamos en un proceso de autoconocimiento y búsqueda de pareja.", 11);
  parrafo("Analizamos tu personalidad, tus valores, tus prioridades y lo que realmente necesitas para encontrar a alguien compatible contigo.", 11);
  parrafo("Porque encontrar pareja no debería ser cuestión de suerte, sino de conocerte y saber elegir.", 11);
  parrafo("En una sesión podemos comentar qué partes de este informe te representan y cuáles no, hablar de tus experiencias y aclarar qué buscas ahora. No tienes que traer todas las respuestas: podemos empezar por lo que te preocupa o por lo que te gustaría que fuera diferente en tu próxima relación.", 10.5, MUTED);
  parrafo("Tu próxima relación puede empezar aquí.", 17, GOLD, "italic");

  const relleno = (y - TOP) / (BOTTOM - TOP);

  // ── PIE (todas menos la portada) ─────────
  const total = doc.getNumberOfPages();
  for (let i = 2; i <= total; i++) {
    doc.setPage(i);
    doc.setDrawColor(...BORDE);
    doc.setLineWidth(0.35);
    doc.line(M, H - 18, W - M, H - 18);
    logo(M, H - 15, 13, APOYO);
    cuerpo(7, MUTED);
    doc.text("Confidencial · personal e intransferible", W / 2, H - 10.5, { align: "center" });
    doc.text(`${i - 1} / ${total - 1}`, W - M, H - 10.5, { align: "right" });
  }
  doc.setProperties({ title: `Resultado DISC de ${nombre}`, author: "Afín", subject: "Informe DISC" });
  return { doc, relleno };
}

/**
 * Construye el PDF. Prueba varias separaciones entre párrafos y se queda con la primera que no deja la última página
 * casi vacía, para que el documento termine siempre en una página bien ocupada.
 */
export function construirPdfDisc(JsPDF: ConstructorPdf, datos: DatosPdfDisc): PdfDoc {
  let mejor: ReturnType<typeof maquetar> | null = null;
  for (const escala of [1, 1.08, 0.93, 1.16, 0.86, 1.24, 1.32]) {
    const intento = maquetar(JsPDF, datos, escala);
    if (!mejor || intento.relleno > mejor.relleno) mejor = intento;
    if (intento.relleno >= 0.45) break;
  }
  return mejor!.doc;
}
