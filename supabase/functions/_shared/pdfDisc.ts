// PDF del resultado DISC. Vive en supabase/functions/_shared para que la persona (en su navegador) y el servidor
// (que lo guarda en su ficha) generen el mismo documento. Recibe el constructor de jsPDF para no depender de cómo
// lo carga cada entorno. Orden: portada, qué es el DISC y qué significa cada perfil, y después el resultado.
// Diseño: fondo azul noche, los cuatro colores clásicos del DISC (los mismos que la pantalla de resultado de la web),
// Fraunces en titulares, Varela Round en texto y la letra de pincel para el nombre y las frases cortas grandes.
// Cada página es una lámina cerrada con poco texto: una frase grande, dos o tres ideas cortas en post-its de colores,
// líneas finas de puntos y un dibujo pequeño de trazo fino que acompaña, sobre fondos a todo color que alternan con el azul noche. Nada se parte entre páginas.
import { DIBUJOS, type NombreDibujo } from "./dibujos.ts";
import { DISC_TEXTOS, EXPLICACION_COLORES, NOMBRE_COLOR, PREGUNTA_COLOR, TIPOS_DISC, type DiscType } from "./discTextos.ts";
import { manchas } from "./pincel.ts";
import { TITULAR_TTF, LOGO_ALTO, LOGO_ANCHO, LOGO_TRAZO, PINCEL_TTF, VARELA_TTF } from "./pdfDiscRecursos.ts";

export { nombreArchivoPdfDisc } from "./discTextos.ts";

export interface DatosPdfDisc {
  /** El nombre que la persona escribió al registrarse; puede venir vacío. */
  nombre: string;
  primary: DiscType;
  secondary: DiscType;
  /** Enteros que suman 100 (porcentajesEnteros). El gráfico usa solo estos cuatro números. */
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
  text(t: string | string[], x: number, y: number, o?: { align?: "left" | "center" | "right"; angle?: number }): unknown;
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
const ROJO: RGB = [254, 64, 66]; // #FE4042
const INK: RGB = [241, 244, 248]; // #F1F4F8, texto principal
const MUTED: RGB = [201, 209, 223]; // #C9D1DF, texto secundario
const BLANCO: RGB = [255, 255, 255];
const PAPEL: RGB = [248, 250, 252]; // #F8FAFC, post-it blanco
const BORDE: RGB = [34, 43, 64]; // #222B40

/** Colores clásicos del DISC, siempre los mismos en el PDF y en la web. Sobre ellos el texto va en azul noche. */
export const COLOR_DISC: Record<DiscType, RGB> = {
  D: [254, 64, 66], // #FE4042
  I: [255, 200, 61], // #FFC83D
  S: [47, 181, 116], // #2FB574
  C: [59, 130, 246], // #3B82F6
};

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

const FORTALEZAS: Record<DiscType, string> = {
  D: "Cuando algo te importa, te implicas y buscas cómo hacerlo posible. Si hay que organizar una cita o resolver un problema, no sueles quedarte esperando. En una relación, esa iniciativa puede dar mucha seguridad: la otra persona nota que puede contar contigo. Y cuando haces sitio a su opinión, tus ganas de avanzar se convierten en un proyecto de los dos.",
  I: "Te suele salir acercarte, sacar conversación y compartir lo que te ilusiona. Puedes hacer que una primera cita se sienta menos tensa y que la otra persona se anime a hablar. En pareja, aportas ganas de hacer cosas juntos y de expresar el cariño. También sabes notar cuándo alguien necesita un gesto cercano, una llamada o que le preguntes cómo está de verdad.",
  S: "Tu manera de cuidar se nota en el día a día: escuchar, acordarte de lo que le preocupa a la otra persona y estar cuando hace falta. No necesitas montar un gran plan para demostrar interés. En una relación, esa constancia ayuda a que haya confianza. Cuando tú también cuentas lo que necesitas, el cuidado deja de ir en una sola dirección y podéis apoyaros mutuamente.",
  C: "Te fijas en los detalles y te importa que lo que alguien dice tenga sentido con lo que hace. Cuando te comprometes, procuras cumplir. Eso puede dar tranquilidad a tu pareja: sabe que te tomas la relación en serio. Un plan pensado con cuidado o recordar algo importante para la otra persona son formas muy tuyas de mostrar que te interesa.",
};
const MEJORAS: Record<DiscType, string> = {
  D: "Cuando quieres resolver algo rápido, puedes ir por delante de la otra persona sin darte cuenta. Antes de decidir un plan por los dos, prueba a preguntarle qué le apetece. Y si te cuenta algo que le preocupa, escucha un poco antes de ofrecer una solución. A veces no necesita que lo arregles: necesita que entiendas cómo se siente.",
  I: "Cuando hay buena conexión, es fácil dejarse llevar por las ganas. Date tiempo para comprobar cómo os tratáis también en los días normales, no solo cuando todo es nuevo. Si algo te molesta, intenta contarlo aunque te dé miedo estropear el buen ambiente. Hablarlo con calma suele acercaros más que hacer como si no pasara nada.",
  S: "A veces puedes ceder para que todo esté tranquilo, aunque el plan no te apetezca o algo te haya dolido. Intenta decirlo cuando todavía es una molestia pequeña. Puedes empezar con algo sencillo: explicar qué pasó, cómo te sentiste y qué te gustaría hacer distinto. Tus preferencias también cuentan; no tienes que esperar a estar muy cansado de una situación para hablar.",
  C: "Puedes darle muchas vueltas a un mensaje o esperar a tener todo claro antes de dar un paso. Si tienes una duda, preguntar suele ayudarte más que intentar adivinar. También puedes proponer una cita sencilla sin tener cada detalle cerrado. Conocer a alguien lleva tiempo, y no hace falta acertar en todo desde el primer día.",
};

const M = 18; // margen lateral
const ARRIBA = 22;
const PT = 0.3528; // un punto, en milímetros
const R = 1.4; // esquinas: 4 px como máximo

/** Parte un texto en frases, para enseñarlo como lista corta en vez de como párrafo. */
const frases = (texto: string) => texto.split(/(?<=[.?!])\s+/).map((f) => f.trim()).filter(Boolean);
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);


export function construirPdfDisc(JsPDF: ConstructorPdf, { nombre: userName, primary, secondary, percents, fecha }: DatosPdfDisc): PdfDoc {
  const doc = new JsPDF({ compress: true });
  for (const [archivo, datos, familia] of [["Titular.ttf", TITULAR_TTF, "Titular"], ["Varela.ttf", VARELA_TTF, "Varela"], ["Pincel.ttf", PINCEL_TTF, "Pincel"]]) {
    doc.addFileToVFS(archivo, datos);
    doc.addFont(archivo, familia, "normal");
  }
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const ABAJO = H - 24;
  const textW = W - M * 2;
  const pri = DISC_TEXTOS[primary];
  const sec = DISC_TEXTOS[secondary];
  const CP = COLOR_DISC[primary];
  const CS = COLOR_DISC[secondary];
  // El nombre, tal como lo escribió la persona, con la inicial en mayúscula. Sin nombre, los textos se escriben sin hueco.
  const nombre = mayuscula(userName.trim().replace(/\s+/g, " "));
  const conNombre = (texto: string) => (nombre ? `${nombre}, ${texto}` : mayuscula(texto));

  const fuente = (familia: string, size: number, color: RGB) => { doc.setFont(familia, "normal"); doc.setFontSize(size); doc.setTextColor(...color); };
  const titular = (size: number, color: RGB = INK) => fuente("Titular", size, color);
  const cuerpo = (size: number, color: RGB = INK) => fuente("Varela", size, color);
  const pincel = (size: number, color: RGB = ROJO) => fuente("Pincel", size, color);
  const lineas = (texto: string, ancho: number) => doc.splitTextToSize(texto, ancho);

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

  const etiqueta = (texto: string, x: number, yy: number, color: RGB = MUTED, size = 7.5, alinear: "left" | "center" | "right" = "left") => {
    cuerpo(size, color);
    const T = texto.toUpperCase();
    const esp = 0.45;
    const ancho = doc.getTextWidth(T) + esp * (T.length - 1);
    doc.setCharSpace(esp);
    doc.text(T, alinear === "center" ? x - ancho / 2 : alinear === "right" ? x - ancho : x, yy);
    doc.setCharSpace(0);
  };

  const relleno = (color: RGB, x: number, yy: number, w: number, h: number, redondo = true) => {
    doc.setFillColor(...color);
    if (redondo) doc.roundedRect(x, yy, w, h, R, R, "F"); else doc.rect(x, yy, w, h, "F");
  };
  const marco = (color: RGB, x: number, yy: number, w: number, h: number, grosor = 0.4) => {
    doc.setDrawColor(...color);
    doc.setLineWidth(grosor);
    doc.roundedRect(x, yy, w, h, R, R, "S");
  };
  const poligono = (color: RGB, puntos: [number, number][]) => {
    doc.setFillColor(...color);
    puntos.forEach(([px, py], i) => (i ? doc.lineTo(px, py) : doc.moveTo(px, py)));
    doc.close();
    doc.fill();
  };
  const fondo = (color: RGB = NOCHE) => { doc.setFillColor(...color); doc.rect(0, 0, W, H, "F"); };

  /** Texto en la letra más grande que quepa en el ancho y en el número de líneas dado. Devuelve tamaño y líneas. */
  const encajar = (familia: string, texto: string, ancho: number, maxSize: number, minSize: number, maxLineas: number) => {
    let size = maxSize;
    let ls: string[] = [];
    for (; size >= minSize; size -= 1) {
      doc.setFont(familia, "normal");
      doc.setFontSize(size);
      ls = lineas(texto, ancho);
      const cabe = ls.every((l) => doc.getTextWidth(l) <= ancho + 0.1);
      if (ls.length <= maxLineas && cabe) break;
    }
    return { size: Math.max(size, minSize), ls };
  };

  /** Dibujo de pincel, de trazo fino: acompaña, no manda. `ancho` en milímetros; devuelve el alto que ocupa. */
  const dibujo = (cual: NombreDibujo, x: number, yy: number, ancho: number, tinta: RGB, detalle: RGB) => {
    const d = DIBUJOS[cual];
    const k = ancho / d.w;
    for (const m of manchas(d)) poligono(m.detalle ? detalle : tinta, m.puntos.map(([px, py]): [number, number] => [x + px * k, yy + py * k]));
    return d.h * k;
  };
  /** Línea fina de puntos: el único adorno, nada grueso. */
  const puntos = (color: RGB, x: number, yy: number, ancho: number) => {
    doc.setFillColor(...color);
    for (let px = x + 0.4; px <= x + ancho; px += 2.4) doc.circle(px, yy, 0.42, "F");
  };
  const sombra = (c: RGB): RGB => [Math.round(c[0] * 0.72), Math.round(c[1] * 0.72), Math.round(c[2] * 0.72)];
  const mezcla = (c: RGB, con: RGB, k: number): RGB => [0, 1, 2].map((i) => Math.round(c[i] * (1 - k) + con[i] * k)) as RGB;
  /**
   * Post-it como los de verdad: papel de color algo girado, con la franja de arriba un poco más oscura (donde pega) y
   * la esquina de abajo levantada, con su sombra. `pinta` recibe cómo colocar algo dentro (coordenadas desde el
   * centro) y el ángulo con el que escribir el texto.
   */
  const postit = (color: RGB, sobre: RGB, cx: number, cy: number, w: number, h: number, grados: number, pinta?: (en: (lx: number, ly: number) => [number, number], angulo: number) => void) => {
    const a = (grados * Math.PI) / 180;
    const en = (lx: number, ly: number): [number, number] => [cx + lx * Math.cos(a) - ly * Math.sin(a), cy + lx * Math.sin(a) + ly * Math.cos(a)];
    const d = Math.min(6, w * 0.16);
    const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
    const tira = Math.min(7, h * 0.15);
    const negro: RGB = [0, 0, 0];
    // La sombra: suave bajo todo el papel y más larga bajo la esquina levantada.
    poligono(mezcla(sobre, negro, 0.22), [en(x0 + 1.5, y0 + 3), en(x1 + 0.8, y0 + 3), en(x1 + 2.6, y1 + 3.2), en(x0 + 2, y1 + 1.6)]);
    poligono(mezcla(sobre, negro, 0.38), [en(x0 + 1.5, y0 + 3), en(x1 + 0.3, y0 + 3), en(x1 + 1.5, y1 + 2), en(x0 + 1.5, y1 + 1)]);
    // El papel, sin la esquina, y la franja donde pega.
    poligono(color, [en(x0, y0), en(x1, y0), en(x1, y1 - d), en(x1 - d, y1), en(x0, y1)]);
    poligono(mezcla(color, negro, 0.09), [en(x0, y0), en(x1, y0), en(x1, y0 + tira), en(x0, y0 + tira)]);
    // La esquina levantada: se ve el dorso del papel, con su filo en sombra.
    poligono(mezcla(color, negro, 0.3), [en(x1, y1 - d), en(x1 - d, y1), en(x1 - d - 0.5, y1 - d - 0.5)]);
    poligono(mezcla(color, [255, 255, 255], 0.3), [en(x1 - 0.2, y1 - d - 0.2), en(x1 - d - 0.2, y1 - 0.2), en(x1 - d + 0.5, y1 - d + 0.5)]);
    pinta?.(en, -grados);
  };

  /** Sector de la rueda entre dos ángulos (en grados, 0 arriba, sentido horario). */
  const sector = (color: RGB, cx: number, cy: number, rExt: number, rInt: number, desde: number, hasta: number) => {
    const pasos = Math.max(2, Math.ceil((hasta - desde) / 3));
    const punto = (r: number, g: number): [number, number] => [cx + r * Math.sin((g * Math.PI) / 180), cy - r * Math.cos((g * Math.PI) / 180)];
    const puntos: [number, number][] = [];
    for (let i = 0; i <= pasos; i++) puntos.push(punto(rExt, desde + ((hasta - desde) * i) / pasos));
    for (let i = pasos; i >= 0; i--) puntos.push(punto(rInt, desde + ((hasta - desde) * i) / pasos));
    poligono(color, puntos);
  };

  // Sobre un fondo de color, el texto va en azul noche; el dibujo, en blanco (en azul noche sobre el amarillo, donde el blanco no se vería).
  const oscuro = (f: RGB) => f === NOCHE;
  const tintaDibujo = (f: RGB): RGB => (oscuro(f) || f !== COLOR_DISC.I ? BLANCO : NOCHE);
  const detalleDibujo = (f: RGB): RGB => (oscuro(f) ? ROJO : f === COLOR_DISC.I ? BLANCO : NOCHE);
  const fondos: RGB[] = [NOCHE];
  const nueva = (f: RGB) => { doc.addPage(); fondo(f); fondos.push(f); };
  const ESCENA: Record<DiscType, NombreDibujo> = { D: "escenaD", I: "escenaI", S: "escenaS", C: "escenaC" };

  /**
   * Lámina: una página cerrada con poco texto. Rótulo y titular arriba, un dibujo pequeño que acompaña, una frase
   * grande y dos o tres ideas cortas. Fondo a todo color o azul noche; nada se parte entre páginas.
   */
  const lamina = (o: { fondo: RGB; acento: RGB; rotulo: string; titulo: string; dibujo: NombreDibujo; frase: string; ideas: string[]; cierre?: string }) => {
    nueva(o.fondo);
    const os = oscuro(o.fondo);
    const tinta: RGB = os ? INK : NOCHE;
    const suave: RGB = os ? MUTED : NOCHE;
    const acento: RGB = os ? o.acento : NOCHE;
    // Arriba: rótulo, titular y, a la derecha, el dibujo (menos de un cuarto de página).
    const anchoDibujo = 46;
    const altoDibujo = dibujo(o.dibujo, W - M - anchoDibujo, ARRIBA - 4, anchoDibujo, tintaDibujo(o.fondo), detalleDibujo(o.fondo));
    puntos(acento, M, ARRIBA - 0.4, 11);
    etiqueta(o.rotulo, M + 15, ARRIBA + 0.8, suave, 8);
    const t = encajar("Titular", o.titulo, textW - anchoDibujo - 8, 34, 20, 3);
    titular(t.size, tinta);
    t.ls.forEach((l, i) => doc.text(l, M, ARRIBA + 10 + t.size * PT * (0.85 + i * 1.08)));
    const finCabecera = Math.max(ARRIBA + 10 + t.ls.length * t.size * PT * 1.08, ARRIBA - 4 + altoDibujo) + 8;

    // Abajo: las ideas cortas, cada una en su post-it de color.
    const n = o.ideas.length;
    const hueco = 6;
    const pw = (textW - hueco * (n - 1)) / n;
    const sizeIdea = n >= 4 ? 9.8 : 13;
    const margenIdea = n >= 4 ? 4 : 5.5;
    cuerpo(sizeIdea);
    const ideas = o.ideas.map((x) => lineas(x, pw - margenIdea * 2));
    const lhIdea = sizeIdea * PT * 1.36;
    const ph = Math.max(Math.max(...ideas.map((l) => l.length)) * lhIdea + 19, pw * (n >= 4 ? 1 : n === 3 ? 0.9 : 0.6));
    const altoCierre = o.cierre ? 28 : 0;
    const yIdeas = ABAJO - 5 - altoCierre - ph;
    const papeles = [COLOR_DISC.I, PAPEL, COLOR_DISC.S, COLOR_DISC.C, COLOR_DISC.D].filter((c) => c !== o.fondo && !(o.fondo === ROJO && c === COLOR_DISC.D));
    const giros = [-2.6, 1.8, -1.2, 3];

    // En medio: la frase grande, todo lo grande que quepa.
    const zona = yIdeas - 16 - finCabecera;
    let f = encajar("Titular", o.frase, textW, 58, 17, 9);
    while (f.size > 17 && f.ls.length * f.size * PT * 1.16 > zona) f = encajar("Titular", o.frase, textW, f.size - 1, 17, 9);
    const altoFrase = f.ls.length * f.size * PT * 1.16;
    let y = finCabecera + Math.max(0, (zona - altoFrase) / 2);
    titular(f.size, tinta);
    f.ls.forEach((l) => { doc.text(l, M, y + f.size * PT * 0.9); y += f.size * PT * 1.16; });

    puntos(os ? MUTED : NOCHE, M, yIdeas - 8, textW);
    ideas.forEach((l, i) => {
      postit(papeles[i % papeles.length], o.fondo, M + pw / 2 + i * (pw + hueco), yIdeas + ph / 2, pw, ph, giros[i % giros.length], (en, angulo) => {
        cuerpo(sizeIdea, NOCHE);
        const y0 = -(l.length * lhIdea) / 2 + lhIdea * 0.74 + 2;
        l.forEach((x, j) => doc.text(x, ...en(-pw / 2 + margenIdea, y0 + j * lhIdea), { angle: angulo }));
      });
    });
    if (o.cierre) {
      const c = encajar("Pincel", o.cierre, textW, 27, 16, 2);
      pincel(c.size, os ? o.acento : o.fondo === COLOR_DISC.I ? NOCHE : BLANCO);
      c.ls.forEach((l, i) => doc.text(l, M, ABAJO - 4 - altoCierre + 12 + i * c.size * PT * 1.1 + (c.ls.length === 1 ? 4 : 0)));
    }
  };

  // ── 1 · PORTADA ──────────────────────────
  fondo();
  logo(M, 20, 46, BLANCO);
  etiqueta("Tu resultado DISC", W - M, 31, MUTED, 8, "right");
  {
    const texto = nombre || "Tu estilo de querer";
    const { size, ls } = encajar("Pincel", texto, textW, 84, 30, 3);
    const alto = ls.length * size * PT * 1.08;
    let y = 60 + (112 - alto) / 2 + size * PT * 0.85;
    pincel(size, BLANCO);
    ls.forEach((l) => { doc.text(l, M, y); y += size * PT * 1.08; });
    dibujo("corazon", W - M - 24, 176, 24, BLANCO, ROJO);
    puntos(MUTED, M, 186, 30);
    titular(21, INK);
    doc.text("Cómo eres y cómo quieres", M, 200);
    doc.text("en pareja", M, 209.5);
    cuerpo(9, MUTED);
    doc.text(fecha, W - M, 209.5, { align: "right" });
    // Los cuatro colores de siempre.
    const ancho = W / 4;
    TIPOS_DISC.forEach((t, i) => {
      relleno(COLOR_DISC[t], ancho * i, 226, ancho + 0.2, H - 226, false);
      titular(74, NOCHE);
      doc.text(t, ancho * i + ancho / 2, 264, { align: "center" });
      cuerpo(9.5, NOCHE);
      doc.text(DISC_TEXTOS[t].title, ancho * i + ancho / 2, 280, { align: "center" });
    });
  }

  // ── 2 · ¿DE QUÉ COLOR ERES? ──────────────
  nueva(NOCHE);
  {
    etiqueta("Antes de ver tu resultado", M, ARRIBA + 0.8, MUTED, 8);
    titular(34);
    doc.text(PREGUNTA_COLOR, M, ARRIBA + 17);
    TIPOS_DISC.forEach((t, i) => postit(COLOR_DISC[t], NOCHE, W - M - 49 + i * 14.5, ARRIBA + 10, 10, 10, [-3, 2, -2, 3][i]));
    cuerpo(10.4, MUTED);
    const intro = lineas(EXPLICACION_COLORES, textW);
    intro.forEach((l, i) => doc.text(l, M, ARRIBA + 27 + i * 5.1));
    const y0 = ARRIBA + 27 + intro.length * 5.1 + 3;
    const hueco = 4;
    const cw = (textW - hueco) / 2;
    const ch = (ABAJO - y0 - hueco) / 2;
    TIPOS_DISC.forEach((t, i) => {
      const x = M + (i % 2) * (cw + hueco);
      const y = y0 + Math.floor(i / 2) * (ch + hueco);
      const e = EXPLICACION_DISC[t];
      const c = COLOR_DISC[t];
      relleno(c, x, y, cw, ch);
      titular(70, NOCHE);
      doc.text(t, x + 7, y + 25);
      dibujo(ESCENA[t], x + cw - 33, y + 3, 27, tintaDibujo(c), detalleDibujo(c));
      titular(18, NOCHE);
      doc.text(`${DISC_TEXTOS[t].title} · ${NOMBRE_COLOR[t]}`, x + 7, y + 37);
      let yy = y + 45;
      cuerpo(10.6, NOCHE);
      lineas(e.frase, cw - 14).forEach((l) => { doc.text(l, x + 7, yy); yy += 5.1; });
      for (const [rotulo, texto] of [["En pareja", e.enPareja], ["Qué necesita", e.necesita]]) {
        yy += 4.4;
        etiqueta(rotulo, x + 7, yy, NOCHE, 6.8);
        yy += 4.6;
        cuerpo(9.4, NOCHE);
        lineas(texto, cw - 14).forEach((l) => { doc.text(l, x + 7, yy); yy += 4.5; });
      }
    });
  }

  // ── 3 · TU PERFIL, A TODA PÁGINA EN SU COLOR ──
  nueva(CP);
  {
    logo(M, 20, 30, NOCHE);
    etiqueta("Tu perfil", W - M, 27, NOCHE, 8, "right");
    const saludo = encajar("Pincel", nombre ? `${nombre},` : "Este es", textW, 46, 20, 2);
    let y = 54;
    pincel(saludo.size, NOCHE);
    saludo.ls.forEach((l) => { doc.text(l, M, y); y += saludo.size * PT * 1.08; });
    titular(20, NOCHE);
    doc.text(nombre ? "este es tu perfil" : "tu perfil", M, y + 2);
    // Letra enorme y porcentaje gigante.
    titular(250, NOCHE);
    doc.text(primary, M - 3, 172);
    titular(96, NOCHE);
    doc.text(`${percents[primary]}%`, W - M, 136, { align: "right" });
    etiqueta("de tus respuestas", W - M, 145, NOCHE, 8, "right");
    dibujo(ESCENA[primary], W - M - 46, 150, 44, tintaDibujo(CP), detalleDibujo(CP));
    titular(46, NOCHE);
    doc.text(pri.title, M, 206);
    pincel(17, primary === "I" ? NOCHE : BLANCO);
    doc.text(`Tu color es el ${NOMBRE_COLOR[primary]}`, W - M, 205, { align: "right" });
    relleno(NOCHE, M, 213, textW, 0.5, false);
    titular(17, NOCHE);
    lineas(pri.description, textW).forEach((l, i) => doc.text(l, M, 225 + i * 7.6));
    // El toque secundario, en su color, sobre una pastilla oscura.
    relleno(NOCHE, M, 247, textW, 20);
    relleno(CS, M + 5, 252, 10, 10);
    titular(15, NOCHE);
    doc.text(secondary, M + 10, 259.3, { align: "center" });
    etiqueta("Con un toque", M + 20, 255.5, MUTED);
    titular(14, INK);
    doc.text(`${sec.title} (${NOMBRE_COLOR[secondary]}) · ${percents[secondary]}%`, M + 20, 262.5);
  }

  // ── 4 · RUEDA DISC ───────────────────────
  nueva(NOCHE);
  {
    puntos(CP, M, ARRIBA - 0.4, 11);
    etiqueta("Tu resultado en números", M + 15, ARRIBA + 0.8, MUTED, 8);
    titular(34);
    doc.text("Tu rueda DISC", M, ARRIBA + 20);
    dibujo("flecha", W - M - 34, ARRIBA + 6, 30, BLANCO, ROJO);
    const cx = M + 52;
    const cy = 124;
    const total = TIPOS_DISC.reduce((n, t) => n + percents[t], 0);
    if (total <= 0) sector(BORDE, cx, cy, 52, 30, 0, 360);
    let desde = 0;
    TIPOS_DISC.forEach((t) => {
      if (total <= 0 || percents[t] <= 0) return;
      const hasta = desde + (percents[t] / total) * 360;
      sector(COLOR_DISC[t], cx, cy, t === primary ? 54 : 50, 30, desde, hasta);
      desde = hasta;
    });
    titular(40, INK);
    doc.text(primary, cx, cy + 2, { align: "center" });
    cuerpo(11, MUTED);
    doc.text(`${percents[primary]}%`, cx, cy + 10.5, { align: "center" });
    // Leyenda con termómetros: los mismos cuatro números.
    const x = M + 116;
    const ancho = W - M - x;
    TIPOS_DISC.forEach((t, i) => {
      const yy = cy - 50 + i * 27;
      relleno(COLOR_DISC[t], x, yy, 9, 9);
      titular(13, NOCHE);
      doc.text(t, x + 4.5, yy + 6.6, { align: "center" });
      cuerpo(10.5, t === primary || t === secondary ? INK : MUTED);
      doc.text(DISC_TEXTOS[t].title, x + 13, yy + 6.2);
      titular(20, COLOR_DISC[t]);
      doc.text(`${percents[t]}%`, x + ancho, yy + 7, { align: "right" });
      relleno(BORDE, x, yy + 13, ancho, 3.2, false);
      if (percents[t] > 0) relleno(COLOR_DISC[t], x, yy + 13, (ancho * percents[t]) / 100, 3.2, false);
    });
    // Tu segundo color, en un bloque a todo color.
    const y0 = 196;
    relleno(CS, 0, y0, W, H - y0, false);
    fondos[fondos.length - 1] = NOCHE;
    titular(96, NOCHE);
    doc.text(secondary, M - 1, y0 + 36);
    etiqueta(`Tu segundo color · ${percents[secondary]}%`, M + 34, y0 + 14, NOCHE, 8);
    titular(26, NOCHE);
    doc.text(`${sec.title}, el ${NOMBRE_COLOR[secondary]}`, M + 34, y0 + 26);
    cuerpo(12.5, NOCHE);
    let yy = y0 + 37;
    lineas(sec.description, textW - 34).forEach((l) => { doc.text(l, M + 34, yy); yy += 6.2; });
    cuerpo(10.6, NOCHE);
    yy += 3;
    lineas("Quizá lo notes más cuando ya tienes confianza con alguien. No necesitas encajar en una sola descripción: quédate con lo que te resulte familiar.", textW - 34)
      .forEach((l) => { doc.text(l, M + 34, yy); yy += 5.2; });
  }
  const pieClaroEn4 = doc.getNumberOfPages();

  // ── 5 · CÓMO LEERLO ──────────────────────
  lamina({
    fondo: CS, acento: CS, rotulo: "Antes de seguir", titulo: "Cómo leer este resultado", dibujo: "lupa",
    frase: conNombre("este resultado recoge cómo has respondido hoy."),
    ideas: [
      "No cuenta todo lo que eres ni decide con quién vas a encajar.",
      "El porcentaje más alto es el color que más aparece en tus respuestas, no cuánto vales como pareja.",
      "Todos tenemos algo de los cuatro, y cambiamos según la persona, el momento y la confianza.",
    ],
  });

  // ── 6 · FORTALEZAS ───────────────────────
  lamina({
    fondo: NOCHE, acento: CP, rotulo: "Lo que ya haces bien", titulo: "Tus fortalezas", dibujo: "estrella",
    frase: frases(FORTALEZAS[primary])[0], ideas: pri.fortalezas,
  });

  // ── 7 · ÁREAS DE CRECIMIENTO ─────────────
  lamina({
    fondo: CP, acento: CP, rotulo: "Para seguir creciendo", titulo: "Áreas de crecimiento", dibujo: "planta",
    frase: frases(MEJORAS[primary])[0], ideas: pri.mejoras,
    cierre: "No se trata de cambiar para gustar.",
  });

  // ── 8 · EN PAREJA ────────────────────────
  {
    const [p1, ...pResto] = frases(pri.enPareja);
    const asi = primary === "D" ? "con intensidad, protegiendo y decidiendo rápido" : primary === "I" ? "con calidez, sorpresas y muchas ganas" : primary === "S" ? "con constancia, paciencia y una lealtad que no falla" : "a fondo, pensando cada detalle";
    const toque = secondary === "D" ? "un punto más de decisión" : secondary === "I" ? "chispa y ganas de estar con gente" : secondary === "S" ? "calma emocional" : "orden y cabeza";
    lamina({
      fondo: NOCHE, acento: CP, rotulo: "En pareja", titulo: conNombre("así eres en pareja"), dibujo: "hablando",
      frase: p1,
      ideas: [...pResto, `Así quieres tú: ${asi}.`, `Tu toque ${sec.title.toLowerCase()} (${percents[secondary]}%) te da ${toque}.`].slice(0, 3),
    });
  }

  // ── 9 · TU FORMA DE QUERER ───────────────
  lamina({
    fondo: CS, acento: CS, rotulo: "Cómo demuestras interés", titulo: "Tu forma de querer", dibujo: "tazas",
    frase: pri.querer,
    ideas: [
      "Para ti puede estar clarísimo y la otra persona no leerlo igual.",
      "Cuéntale cómo expresas el cariño y pregúntale qué le hace sentirse tenida en cuenta.",
      "No tenéis que hacerlo todo igual para entenderos.",
    ],
  });

  // ── 10 · LO QUE NECESITAS ────────────────
  lamina({
    fondo: NOCHE, acento: CP, rotulo: "Para estar a gusto", titulo: "Lo que necesitas", dibujo: "casa",
    frase: "Cuando algo te falte, dilo con un ejemplo concreto: así no tendrá que adivinarlo.",
    ideas: pri.necesidades,
  });

  // ── 11 · GESTIÓN DE CONFLICTOS ───────────
  {
    const [c1, ...cResto] = frases(pri.conflicto);
    lamina({
      fondo: CP, acento: CP, rotulo: "Cuando no estáis de acuerdo", titulo: "Gestión de conflictos", dibujo: "bocadillos",
      frase: c1,
      ideas: [
        ...cResto,
        `Tu lado ${sec.title.toLowerCase()}: ${sec.conflicto.charAt(0).toLowerCase()}${sec.conflicto.slice(1)}`,
        "Si os hacéis daño al hablar, parad y acordad cuándo retomarlo.",
        "Escuchar no es dar la razón en todo: es entender qué le preocupa.",
      ].slice(0, 3),
    });
  }

  // ── 12 · COMPATIBILIDAD, COMUNICACIÓN Y PLANES ─
  lamina({
    fondo: NOCHE, acento: CP, rotulo: "Con quién encajas", titulo: "Compatibilidad ideal", dibujo: "cabezas",
    frase: pri.compatibility,
    ideas: [
      `Comunicación en pareja: ${pri.comunicacion.charAt(0).toLowerCase()}${pri.comunicacion.slice(1)}`,
      `Planes que os acercan: ${pri.actividades.charAt(0).toLowerCase()}${pri.actividades.slice(1)}`,
      "Es una orientación, no una lista de personas que buscar o descartar.",
    ],
  });

  // ── 13 · CONSEJOS ────────────────────────
  lamina({
    fondo: CS, acento: CS, rotulo: "Para el día a día", titulo: "Consejos prácticos", dibujo: "bombilla",
    frase: conNombre("quédate con lo que te ayude a conocerte mejor."),
    ideas: [
      "Si estás conociendo a alguien: después de cada cita, pregúntate si has podido ser tú y si te han escuchado.",
      "Si ya tienes pareja: buscad un rato sin móviles para contaros cómo estáis.",
      "Los acuerdos pequeños y concretos se cumplen mejor que prometer que todo va a cambiar.",
    ],
  });

  // ── 14 · TU SIGUIENTE PASO ───────────────
  lamina({
    fondo: ROJO, acento: ROJO, rotulo: "Y ahora", titulo: "Tu siguiente paso con Afín", dibujo: "escalera",
    frase: "¿Y si por el precio de una sesión de psicología pudieras dar un paso mucho más grande en tu vida sentimental?",
    ideas: [
      "No somos una aplicación de citas: somos psicólogos especializados en relaciones de pareja.",
      "Te acompañamos en un proceso de autoconocimiento y búsqueda de pareja: tu personalidad, tus valores y lo que de verdad necesitas.",
      "Encontrar pareja no debería ser cuestión de suerte, sino de conocerte y saber elegir.",
    ],
    cierre: "Tu próxima relación puede empezar aquí.",
  });

  // ── PIE (todas menos la portada) ─────────
  const total = doc.getNumberOfPages();
  for (let i = 2; i <= total; i++) {
    doc.setPage(i);
    const sobreColor = !oscuro(fondos[i - 1]) || i === pieClaroEn4;
    const tinta: RGB = sobreColor ? NOCHE : MUTED;
    logo(M, H - 15.5, 13, sobreColor ? NOCHE : BLANCO);
    cuerpo(7, tinta);
    doc.text("Confidencial · personal e intransferible", W / 2, H - 10.5, { align: "center" });
    doc.text(`${i - 1} / ${total - 1}`, W - M, H - 10.5, { align: "right" });
  }
  doc.setProperties({ title: nombre ? `Resultado DISC de ${nombre}` : "Resultado DISC", author: "Afín", subject: "Informe DISC" });
  return doc;
}
