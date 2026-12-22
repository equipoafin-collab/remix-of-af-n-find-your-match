// PDF del resultado DISC. Vive en supabase/functions/_shared para que la persona (en su navegador) y el servidor
// (que lo guarda en su ficha) generen el mismo documento. Recibe el constructor de jsPDF para no depender de cómo
// lo carga cada entorno. Orden: portada, qué es el DISC y qué significa cada perfil, y después el resultado.
// Diseño: fondo azul noche, los cuatro colores clásicos del DISC (los mismos que la pantalla de resultado de la web),
// Fraunces en titulares, Varela Round en texto y la letra de pincel para el nombre y las frases cortas grandes.
// Cada página es una composición cerrada de piezas visuales (frases grandes, tarjetas, listas cortas, bloques de
// color): ninguna pieza se parte entre páginas y el tamaño se ajusta para que cada página quede bien ocupada.
import { DISC_TEXTOS, TIPOS_DISC, type DiscType } from "./discTextos.ts";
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
const ROJO: RGB = [254, 64, 66]; // #FE4042
const INK: RGB = [241, 244, 248]; // #F1F4F8, texto principal
const MUTED: RGB = [201, 209, 223]; // #C9D1DF, texto secundario
const BLANCO: RGB = [255, 255, 255];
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

/** Una pieza visual: sabe cuánto mide a una escala dada y se pinta entera, nunca partida entre páginas. */
interface Pieza { alto(e: number): number; pinta(y: number, e: number): void; pegada?: boolean }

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

  /** Ilustración sencilla de cada estilo, hecha con formas: flecha (D), sol (I), dos círculos unidos (S) y cuadrícula (C). */
  const ilustracion = (t: DiscType, cx: number, cy: number, r: number, color: RGB, fondoColor: RGB) => {
    doc.setFillColor(...color);
    doc.setDrawColor(...color);
    if (t === "D") {
      const g = r * 0.26;
      poligono(color, [[cx - r, cy + r - g], [cx - r + g, cy + r], [cx + r * 0.45, cy - r * 0.45 + g], [cx + r * 0.45 - g, cy - r * 0.45]]);
      poligono(color, [[cx + r, cy - r], [cx + r, cy + r * 0.1], [cx - r * 0.1, cy - r]]);
    } else if (t === "I") {
      doc.circle(cx, cy, r * 0.42, "F");
      doc.setLineWidth(r * 0.13);
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i;
        doc.line(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
    } else if (t === "S") {
      doc.circle(cx - r * 0.38, cy, r * 0.62, "F");
      doc.circle(cx + r * 0.38, cy, r * 0.62, "F");
      doc.setFillColor(...fondoColor);
      doc.circle(cx + r * 0.38, cy, r * 0.44, "F");
    } else {
      const lado = (r * 2) / 3;
      const hueco = lado * 0.16;
      for (let f = 0; f < 3; f++) for (let c = 0; c < 3; c++) {
        const x = cx - r + c * lado + hueco / 2;
        const yy = cy - r + f * lado + hueco / 2;
        if ((f + c) % 2 === 0) doc.rect(x, yy, lado - hueco, lado - hueco, "F");
        else { doc.setLineWidth(r * 0.06); doc.rect(x + r * 0.03, yy + r * 0.03, lado - hueco - r * 0.06, lado - hueco - r * 0.06, "S"); }
      }
    }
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

  // ── PIEZAS ───────────────────────────────
  const LH = 1.42;
  const cabecera = (rotulo: string, texto: string, color: RGB = CP): Pieza => {
    const size = (e: number) => 25 * Math.min(e, 1.25);
    const ls = (e: number) => { titular(size(e)); return lineas(texto, textW); };
    return {
      alto: (e) => 7 + ls(e).length * size(e) * PT * 1.15,
      pinta: (y, e) => {
        relleno(color, M, y, 9, 1.1, false);
        etiqueta(rotulo, M + 12, y + 1.6, MUTED);
        const l = ls(e);
        titular(size(e));
        l.forEach((t, i) => doc.text(t, M, y + 7 + size(e) * PT * (0.85 + i * 1.15)));
      },
    };
  };
  const subtitulo = (texto: string, color: RGB = CP): Pieza => ({
    alto: (e) => 5 + lineas(texto, textW).length * 18 * e * PT * 1.15,
    pinta: (y, e) => {
      relleno(color, M, y, 9, 1.1, false);
      titular(18 * e);
      lineas(texto, textW).forEach((t, i) => doc.text(t, M, y + 5 + 18 * e * PT * (0.85 + i * 1.15)));
    },
  });
  /** Frase destacada grande, con una barra del color del estilo. */
  const frase = (texto: string, color: RGB = CP, size = 17): Pieza => {
    const ls = (e: number) => { titular(size * e); return lineas(texto, textW - 8); };
    return {
      alto: (e) => ls(e).length * size * e * PT * 1.22 + 2,
      pinta: (y, e) => {
        const l = ls(e);
        relleno(color, M, y, 1.6, l.length * size * e * PT * 1.22 + 2, false);
        titular(size * e);
        l.forEach((t, i) => doc.text(t, M + 8, y + size * e * PT * (0.95 + i * 1.22)));
      },
      pegada: true,
    };
  };
  /** Lista corta: una frase por punto. */
  const lista = (items: string[], color: RGB = CP, ancho = textW, x = M): Pieza => {
    const size = 10.6;
    const medida = (e: number) => { cuerpo(size * e); return items.map((t) => lineas(t, ancho - 7)); };
    const lh = (e: number) => size * e * PT * LH;
    return {
      alto: (e) => medida(e).reduce((s, l) => s + l.length * lh(e) + 2.4 * e, 0) - 2.4 * e,
      pinta: (y, e) => {
        const todas = medida(e);
        todas.forEach((l) => {
          relleno(color, x, y + lh(e) * 0.28, 2.2, 2.2, false);
          cuerpo(size * e, MUTED);
          l.forEach((t, i) => doc.text(t, x + 7, y + lh(e) * (0.74 + i)));
          y += l.length * lh(e) + 2.4 * e;
        });
      },
      pegada: true,
    };
  };
  /** Tarjetas iguales en fila: a todo color (texto oscuro) o con borde del color. */
  const tarjetas = (items: string[], color: RGB = CP, llenas = true, columnas = items.length, numeradas = false): Pieza => {
    const hueco = 4;
    const cw = (textW - hueco * (columnas - 1)) / columnas;
    const size = columnas >= 4 ? 10.5 : 11.5;
    const medida = (e: number) => { titular(size * e); return items.map((t) => lineas(t, cw - 10)); };
    const lh = (e: number) => size * e * PT * 1.25;
    const filas = Math.ceil(items.length / columnas);
    const altoTarjeta = (e: number) => Math.max(...medida(e).map((l) => l.length)) * lh(e) + (numeradas ? 17 : 11) * Math.min(e, 1);
    return {
      alto: (e) => filas * altoTarjeta(e) + (filas - 1) * hueco,
      pinta: (y, e) => {
        const todas = medida(e);
        const h = altoTarjeta(e);
        todas.forEach((l, i) => {
          const x = M + (i % columnas) * (cw + hueco);
          const yy = y + Math.floor(i / columnas) * (h + hueco);
          if (llenas) relleno(color, x, yy, cw, h); else marco(color, x, yy, cw, h, 0.5);
          let base = yy + 5.5 * Math.min(e, 1);
          if (numeradas) { titular(13 * e, llenas ? NOCHE : color); doc.text(String(i + 1).padStart(2, "0"), x + 5, base + 3.4); base += 6 * Math.min(e, 1); }
          titular(size * e, llenas ? NOCHE : INK);
          l.forEach((t, j) => doc.text(t, x + 5, base + lh(e) * (0.78 + j)));
        });
      },
    };
  };
  /** Bloque a todo color con texto oscuro; puede llevar la letra del estilo a la izquierda. */
  const bloque = (color: RGB, rotulo: string, cabeza: string | null, texto: string, letra?: DiscType, dato?: string): Pieza => {
    const sangria = letra ? 30 : 7;
    const ancho = textW - sangria - 7 - (dato ? 34 : 0);
    const sizeT = 10.8;
    const ls = (e: number) => { cuerpo(sizeT * e); return lineas(texto, ancho); };
    const altoCabeza = (e: number) => 9 + (cabeza ? 19 * e * PT * 1.1 + 1 : 0);
    return {
      alto: (e) => Math.max(altoCabeza(e) + ls(e).length * sizeT * e * PT * LH + 6, letra ? 30 : 0),
      pinta: (y, e) => {
        const l = ls(e);
        const h = Math.max(altoCabeza(e) + l.length * sizeT * e * PT * LH + 6, letra ? 30 : 0);
        relleno(color, M, y, textW, h);
        if (letra) { titular(54, NOCHE); doc.text(letra, M + 15, y + h / 2 + 6.5, { align: "center" }); }
        if (dato) { titular(30, NOCHE); doc.text(dato, W - M - 7, y + h / 2 + 3.6, { align: "right" }); }
        etiqueta(rotulo, M + sangria, y + 7.2, NOCHE);
        let yy = y + 9;
        if (cabeza) { titular(19 * e, NOCHE); doc.text(cabeza, M + sangria, yy + 19 * e * PT * 0.9); yy += 19 * e * PT * 1.1 + 1; }
        cuerpo(sizeT * e, NOCHE);
        l.forEach((t, i) => doc.text(t, M + sangria, yy + sizeT * e * PT * LH * (0.82 + i)));
      },
    };
  };
  /** Dos columnas de lista, cada una con su rótulo, dentro de un marco. */
  const columnas = (grupos: { rotulo: string; items: string[] }[], color: RGB = CP): Pieza => {
    const hueco = 5;
    const cw = (textW - hueco) / 2;
    const partes = grupos.map((g, i) => lista(g.items, color, cw - 12, M + i * (cw + hueco) + 6));
    return {
      alto: (e) => Math.max(...partes.map((p) => p.alto(e))) + 19,
      pinta: (y, e) => {
        const h = Math.max(...partes.map((p) => p.alto(e))) + 19;
        grupos.forEach((g, i) => {
          const x = M + i * (cw + hueco);
          marco(BORDE, x, y, cw, h, 0.5);
          etiqueta(g.rotulo, x + 6, y + 8, color);
          partes[i].pinta(y + 13, e);
        });
      },
    };
  };
  /** Frase corta en letra de pincel. */
  const brochazo = (texto: string, color: RGB, maxSize: number, centrado = false): Pieza => {
    const m = () => encajar("Pincel", texto, textW, maxSize, 16, 3);
    return {
      alto: () => { const { size, ls } = m(); return ls.length * size * PT * 1.12 + 2; },
      pinta: (y) => {
        const { size, ls } = m();
        pincel(size, color);
        ls.forEach((t, i) => doc.text(t, centrado ? W / 2 : M, y + size * PT * (0.9 + i * 1.12), { align: centrado ? "center" : "left" }));
      },
    };
  };

  /**
   * Página cerrada: elige la escala más grande con la que caben todas las piezas y reparte el aire sobrante entre
   * ellas, para que no queden páginas medio vacías ni piezas partidas.
   */
  const pagina = (piezas: Pieza[]) => {
    doc.addPage();
    fondo();
    const util = ABAJO - ARRIBA;
    const minimo = (p: Pieza, e: number) => (p.pegada ? 4.5 : 9) * e;
    let e = 1.8;
    const total = (esc: number) => piezas.reduce((s, p, i) => s + p.alto(esc) + (i ? minimo(p, esc) : 0), 0);
    while (e > 0.62 && total(e) > util) e -= 0.02;
    const sobra = Math.max(0, util - total(e));
    const sueltas = piezas.filter((p, i) => i && !p.pegada).length;
    const extra = sueltas ? Math.min(sobra / sueltas, 14) : 0;
    let y = ARRIBA + (sobra - extra * sueltas) / 2;
    piezas.forEach((p, i) => {
      if (i) y += minimo(p, e) + (p.pegada ? 0 : extra);
      p.pinta(y, e);
      y += p.alto(e);
    });
  };

  // ── 1 · PORTADA ──────────────────────────
  fondo();
  logo(M, 20, 46, BLANCO);
  etiqueta("Tu resultado DISC", W - M, 31, MUTED, 8, "right");
  {
    const texto = nombre || "Tu estilo de querer";
    const { size, ls } = encajar("Pincel", texto, textW, 84, 30, 3);
    const alto = ls.length * size * PT * 1.08;
    let y = 60 + (118 - alto) / 2 + size * PT * 0.85;
    pincel(size, BLANCO);
    ls.forEach((l) => { doc.text(l, M, y); y += size * PT * 1.08; });
    relleno(CP, M, 186, 22, 1.6, false);
    titular(21, INK);
    doc.text("Cómo eres y cómo quieres", M, 200);
    doc.text("en pareja", M, 209.5);
    cuerpo(9, MUTED);
    doc.text(fecha, W - M, 209.5, { align: "right" });
    // Los cuatro estilos, cada uno con su color de siempre.
    const ancho = W / 4;
    TIPOS_DISC.forEach((t, i) => {
      relleno(COLOR_DISC[t], ancho * i, 226, ancho + 0.2, H - 226, false);
      titular(74, NOCHE);
      doc.text(t, ancho * i + ancho / 2, 264, { align: "center" });
      cuerpo(9.5, NOCHE);
      doc.text(DISC_TEXTOS[t].title, ancho * i + ancho / 2, 280, { align: "center" });
    });
  }

  // ── 2 · LOS CUATRO ESTILOS ───────────────
  doc.addPage();
  fondo();
  {
    relleno(ROJO, M, ARRIBA, 9, 1.1, false);
    etiqueta("Antes de ver tu resultado", M + 12, ARRIBA + 1.6);
    titular(26);
    doc.text("Qué es el DISC", M, ARRIBA + 16);
    cuerpo(10.6, MUTED);
    lineas("Una forma sencilla de poner nombre a cómo solemos actuar y relacionarnos. Todos tenemos algo de los cuatro estilos y ninguno es mejor que otro.", textW)
      .forEach((l, i) => doc.text(l, M, ARRIBA + 24 + i * 5.2));
    const y0 = ARRIBA + 38;
    const hueco = 4;
    const cw = (textW - hueco) / 2;
    const ch = (ABAJO - y0 - hueco) / 2;
    TIPOS_DISC.forEach((t, i) => {
      const x = M + (i % 2) * (cw + hueco);
      const y = y0 + Math.floor(i / 2) * (ch + hueco);
      const e = EXPLICACION_DISC[t];
      const c = COLOR_DISC[t];
      relleno(c, x, y, cw, ch);
      titular(84, NOCHE);
      doc.text(t, x + 7, y + 28);
      ilustracion(t, x + cw - 20, y + 18, 11, NOCHE, c);
      titular(19, NOCHE);
      doc.text(DISC_TEXTOS[t].title, x + 7, y + 39.5);
      let yy = y + 47;
      cuerpo(10.8, NOCHE);
      lineas(e.frase, cw - 14).forEach((l) => { doc.text(l, x + 7, yy); yy += 5.2; });
      for (const [rotulo, texto] of [["En pareja", e.enPareja], ["Qué necesita", e.necesita]]) {
        yy += 3.4;
        relleno(NOCHE, x + 7, yy - 2.4, cw - 14, 0.25, false);
        yy += 3.2;
        etiqueta(rotulo, x + 7, yy, NOCHE, 7);
        yy += 4.8;
        cuerpo(9.8, NOCHE);
        lineas(texto, cw - 14).forEach((l) => { doc.text(l, x + 7, yy); yy += 4.7; });
      }
    });
  }

  // ── 3 · TU PERFIL, A TODA PÁGINA EN SU COLOR ──
  doc.addPage();
  fondo(CP);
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
    doc.text(`${percents[primary]}%`, W - M, 150, { align: "right" });
    etiqueta("de tus respuestas", W - M, 160, NOCHE, 8, "right");
    ilustracion(primary, W - M - 16, 186, 15, NOCHE, CP);
    titular(46, NOCHE);
    doc.text(pri.title, M, 206);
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
    doc.text(`${sec.title} · ${percents[secondary]}%`, M + 20, 262.5);
  }

  // ── 4 · RUEDA DISC ───────────────────────
  {
    const rueda: Pieza = {
      alto: () => 118,
      pinta: (y) => {
        const cx = M + 52;
        const cy = y + 58;
        const total = TIPOS_DISC.reduce((s, t) => s + percents[t], 0);
        if (total <= 0) sector(BORDE, cx, cy, 52, 30, 0, 360);
        let desde = 0;
        TIPOS_DISC.forEach((t) => {
          if (total <= 0 || percents[t] <= 0) return;
          const hasta = desde + (percents[t] / total) * 360;
          sector(COLOR_DISC[t], cx, cy, t === primary ? 54 : 50, 30, desde, hasta);
          desde = hasta;
        });
        // Separadores finos entre sectores.
        titular(40, INK);
        doc.text(primary, cx, cy + 2, { align: "center" });
        cuerpo(11, MUTED);
        doc.text(`${percents[primary]}%`, cx, cy + 10.5, { align: "center" });
        // Leyenda con termómetros: los mismos cuatro números.
        const x = M + 116;
        const ancho = W - M - x;
        TIPOS_DISC.forEach((t, i) => {
          const yy = y + 10 + i * 27;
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
      },
    };
    pagina([
      cabecera("Tu resultado en números", "Tu rueda DISC"),
      rueda,
      bloque(CS, `Tu estilo secundario · ${percents[secondary]}%`, sec.title, sec.description, secondary),
      lista(frases(`Además de tu estilo ${pri.title.toLowerCase()}, aparece un lado ${sec.title.toLowerCase()} en tus respuestas. ${sec.enPareja} Quizá lo reconozcas más cuando ya tienes confianza con alguien. No necesitas encajar en una sola descripción: quédate con lo que te resulte familiar y comenta lo que no te representa.`), CS),
    ]);
  }

  // ── 5 · CÓMO LEERLO ──────────────────────
  pagina([
    cabecera("Tu estilo principal", pri.title),
    frase(pri.description),
    subtitulo("Cómo leer este resultado"),
    tarjetas(frases(`${conNombre("este resultado recoge cómo has respondido hoy.")} No cuenta todo lo que eres ni determina con quién vas a encajar. Puede ayudarte a poner palabras a esas cosas que a veces notas cuando conoces a alguien: qué te da confianza, qué te cuesta decir y qué necesitas para estar a gusto.`), CP, false, 3, true),
    lista(frases("El porcentaje más alto señala el estilo que más aparece en tus respuestas, no cuánto vales como pareja. Todos tenemos algo de los cuatro estilos, y podemos actuar de forma distinta según la persona, el momento y la confianza que tengamos.")),
  ]);

  // ── 6 · FORTALEZAS Y CRECIMIENTO ─────────
  const fortalezas: Record<DiscType, string> = FORTALEZAS;
  const mejoras: Record<DiscType, string> = MEJORAS;
  {
    const [f1, ...fResto] = frases(fortalezas[primary]);
    pagina([cabecera("Lo que ya haces bien", "Tus fortalezas"), tarjetas(pri.fortalezas, CP, true), frase(f1), lista(fResto)]);
    const [m1, ...mResto] = frases(mejoras[primary]);
    pagina([
      cabecera("Para seguir creciendo", "Áreas de crecimiento"),
      tarjetas(pri.mejoras, CP, false),
      frase(m1),
      lista(mResto),
      bloque(CP, "Recuerda", null, "No se trata de cambiar tu personalidad para gustar. Se trata de reconocer qué haces cuando estás nervioso, ilusionado o preocupado, y tener alguna alternativa que te ayude a relacionarte mejor."),
    ]);
  }

  // ── 7 · EN PAREJA Y TU FORMA DE QUERER ───
  {
    const [p1, ...pResto] = frases(pri.enPareja);
    const asi = `Así quieres tú: ${primary === "D" ? "con intensidad, protegiendo y decidiendo rápido" : primary === "I" ? "con calidez, sorpresas y muchas ganas" : primary === "S" ? "con constancia, paciencia y una lealtad que no falla" : "a fondo, pensando cada detalle"}.`;
    const compensa = `Te va bien alguien que lo valore y, a la vez, te ayude a compensar tu perfil secundario ${sec.title} (${percents[secondary]}%), que te da ${secondary === "D" ? "un punto más de decisión" : secondary === "I" ? "chispa y ganas de estar con gente" : secondary === "S" ? "calma emocional" : "orden y cabeza"}.`;
    pagina([
      cabecera("En pareja", conNombre("así eres en pareja")),
      frase(p1),
      lista(pResto),
      bloque(CP, "Así quieres tú", null, `${asi.replace("Así quieres tú: ", "").replace(/^./, (c) => c.toUpperCase())} ${compensa}`),
      subtitulo("Tu forma de querer"),
      frase(pri.querer),
      lista(frases("Piensa en cómo sueles demostrar interés cuando alguien te gusta. Puede que para ti esté clarísimo y que la otra persona no lo interprete igual. Contarle cómo expresas el cariño y preguntarle qué le hace sentirse tenida en cuenta evita muchos malentendidos. No tenéis que hacerlo todo igual para entenderos.")),
    ]);
  }

  // ── 8 · LO QUE NECESITAS Y LOS CONFLICTOS ─
  {
    const [c1, ...cResto] = frases(pri.conflicto);
    pagina([
      cabecera("Para estar a gusto", "Lo que necesitas"),
      tarjetas(pri.necesidades, CP, true, 2),
      lista(frases("Fíjate en cuáles tienen más peso para ti: quizá disfrutes de muchos planes juntos, pero también necesites tiempo a solas; o quizá te importe más la constancia que hablar durante horas. Cuando algo te falta, puede que te frustres o te alejes sin explicarlo. Intenta poner un ejemplo concreto de lo que necesitas: tener tiempo para pensar después de una discusión, acordar cuándo os vais a ver o recibir una llamada en un día complicado. Así la otra persona puede entenderte sin tener que adivinar.")),
    ]);
    pagina([
      cabecera("Cuando no estáis de acuerdo", "Gestión de conflictos"),
      frase(c1),
      ...(cResto.length ? [lista(cResto)] : []),
      bloque(CS, "Influencia del estilo secundario", sec.title, sec.conflicto, secondary),
      tarjetas(frases("Una discusión no tiene que resolverse en el momento. Si os estáis haciendo daño al hablar, podéis parar y acordar cuándo retomarlo. Al volver, céntrate en lo que pasó y en cómo te afectó, en lugar de repasar todos los errores anteriores. Escuchar no significa darle la razón en todo: significa intentar entender qué le preocupa."), CP, false, 2, true),
    ]);
  }

  // ── 9 · COMPATIBILIDAD, COMUNICACIÓN Y PLANES ─
  pagina([
    cabecera("Con quién encajas", "Compatibilidad ideal"),
    frase(pri.compatibility),
    lista(frases("Estos estilos son una orientación, no una lista de personas que debas buscar o descartar. La compatibilidad también depende de vuestros valores, de cómo queréis vivir y de si buscáis el mismo tipo de relación. Observa si puedes hablar con naturalidad, si se respetan tus límites y si lo que te cuenta esa persona se corresponde con lo que hace.")),
    bloque(CP, "Comunicación en pareja", null, pri.comunicacion),
    subtitulo("Planes que os acercan"),
    tarjetas(pri.actividades.replace(/\.$/, "").split(/,\s*/).map(mayuscula), CP, false),
  ]);

  // ── 10 · CONSEJOS ────────────────────────
  pagina([
    cabecera("Para el día a día", "Consejos prácticos"),
    columnas([
      { rotulo: "Si estás conociendo a alguien", items: frases("No tienes que decidir enseguida si será tu pareja. Después de cada cita, pregúntate cómo te has sentido: si has podido ser tú, si te han escuchado y si te apetece volver a verle. La ilusión importa, pero también importa estar a gusto sin tener que esforzarte todo el rato por impresionar.") },
      { rotulo: "Si ya tienes pareja", items: frases("Buscad un rato sin móviles para contaros cómo estáis. Podéis empezar por algo que os haya gustado de esa semana y algo que necesitéis mejorar. Los acuerdos pequeños y concretos, como avisar si vais a llegar tarde o reservar tiempo juntos, son más fáciles de cumplir que prometer que todo va a cambiar.") },
    ]),
    ...(nombre ? [brochazo(`${nombre},`, CP, 40)] : []),
    { ...frase(nombre ? "quédate con lo que te ayude a conocerte mejor." : "Quédate con lo que te ayude a conocerte mejor.", CP, 21), pegada: !!nombre },
    lista(frases("Este informe es el punto de partida. En tu sesión con nuestra especialista profundizaremos en cada aspecto y diseñaremos un camino personalizado para ti.")),
  ]);

  // ── 11 · TU SIGUIENTE PASO ───────────────
  pagina([
    cabecera("Y ahora", "Tu siguiente paso con Afín", ROJO),
    frase("¿Y si por el precio de una sesión de psicología pudieras dar un paso mucho más grande en tu vida sentimental?", ROJO, 19),
    tarjetas([
      "En Afín no somos una aplicación de citas.",
      "Somos psicólogos especializados en relaciones de pareja que te acompañamos en un proceso de autoconocimiento y búsqueda de pareja.",
      "Analizamos tu personalidad, tus valores, tus prioridades y lo que realmente necesitas para encontrar a alguien compatible contigo.",
    ], ROJO, false, 3, true),
    frase("Porque encontrar pareja no debería ser cuestión de suerte, sino de conocerte y saber elegir.", ROJO, 15),
    lista(frases("En una sesión podemos comentar qué partes de este informe te representan y cuáles no, hablar de tus experiencias y aclarar qué buscas ahora. No tienes que traer todas las respuestas: podemos empezar por lo que te preocupa o por lo que te gustaría que fuera diferente en tu próxima relación."), ROJO),
    brochazo("Tu próxima relación puede empezar aquí.", ROJO, 40),
  ]);

  // ── PIE (todas menos la portada) ─────────
  const total = doc.getNumberOfPages();
  for (let i = 2; i <= total; i++) {
    doc.setPage(i);
    const tinta: RGB = i === 3 ? NOCHE : MUTED;
    logo(M, H - 15.5, 13, i === 3 ? NOCHE : BLANCO);
    cuerpo(7, tinta);
    doc.text("Confidencial · personal e intransferible", W / 2, H - 10.5, { align: "center" });
    doc.text(`${i - 1} / ${total - 1}`, W - M, H - 10.5, { align: "right" });
  }
  doc.setProperties({ title: nombre ? `Resultado DISC de ${nombre}` : "Resultado DISC", author: "Afín", subject: "Informe DISC" });
  return doc;
}
