import logoSvg from "@/assets/afin-logo-manuscrito.svg?raw";
import { pct, SIN_RESPUESTAS, titularGanador, WEB, type ResultadoEncuesta, type ResultadoGrupo } from "./correosEncuesta";

// Imagen vertical (1080 × 1920) con el logo y el resultado general de una encuesta cerrada, para compartir desde el
// móvil. Solo lleva lo que calcula el servidor para todos: ningún dato de quien la crea.

const ANCHO = 1080;
const ALTO = 1920;
const AZUL = "#1B2540";
const TARJETA = "#232F4D";
const CREMA = "#F6F2E7";
const SUAVE = "#C6CCDC";
const CIELO = "#D4DEED";
const PISTA = "#3A466B";
const SERIF = "Fraunces, Georgia, serif";
const SANS = "'Varela Round', Verdana, sans-serif";
const MARGEN = 80;

async function cargarLogo(): Promise<HTMLImageElement> {
  const svg = logoSvg.replace(/currentColor/g, CREMA).replace("<svg ", '<svg width="2038" height="933" ');
  const imagen = new Image();
  imagen.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await imagen.decode();
  return imagen;
}

/** Parte un texto en líneas que caben en `ancho` con la fuente ya puesta en el contexto. */
function partir(ctx: CanvasRenderingContext2D, texto: string, ancho: number): string[] {
  const lineas: string[] = [];
  let actual = "";
  for (const palabra of texto.split(/\s+/)) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (actual && ctx.measureText(prueba).width > ancho) {
      lineas.push(actual);
      actual = palabra;
    } else {
      actual = prueba;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}

function rectangulo(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radio: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, radio);
  else ctx.rect(x, y, w, h);
  ctx.fill();
}

function bloque(ctx: CanvasRenderingContext2D, y: number, titulo: string, grupo: ResultadoGrupo, opciones: string[]): number {
  const alto = grupo.porcentajes ? 110 + opciones.length * 92 : 220;
  rectangulo(ctx, MARGEN, y, ANCHO - MARGEN * 2, alto, 36, TARJETA);
  ctx.textAlign = "left";
  ctx.fillStyle = CIELO;
  ctx.font = `30px ${SANS}`;
  ctx.fillText(titulo.toUpperCase(), MARGEN + 44, y + 68);
  if (!grupo.porcentajes) {
    ctx.fillStyle = SUAVE;
    ctx.font = `38px ${SANS}`;
    ctx.fillText(SIN_RESPUESTAS, MARGEN + 44, y + 150);
    return y + alto;
  }
  const anchoBarra = ANCHO - MARGEN * 2 - 88;
  opciones.forEach((opcion, i) => {
    const fila = y + 110 + i * 92;
    const ganadora = grupo.mas_votadas?.includes(i + 1);
    ctx.textAlign = "left";
    ctx.fillStyle = ganadora ? CREMA : SUAVE;
    ctx.font = `36px ${SANS}`;
    ctx.fillText(partir(ctx, opcion, anchoBarra - 170)[0], MARGEN + 44, fila + 34);
    ctx.textAlign = "right";
    ctx.fillText(pct(grupo.porcentajes![i]), ANCHO - MARGEN - 44, fila + 34);
    rectangulo(ctx, MARGEN + 44, fila + 50, anchoBarra, 16, 8, PISTA);
    if (grupo.porcentajes![i] > 0) rectangulo(ctx, MARGEN + 44, fila + 50, Math.max(16, (anchoBarra * grupo.porcentajes![i]) / 100), 16, 8, ganadora ? CIELO : SUAVE);
  });
  return y + alto;
}

export async function crearImagenResultado(datos: { pregunta: string; opciones: string[]; resultado: ResultadoEncuesta }): Promise<Blob> {
  const { pregunta, opciones, resultado } = datos;
  await Promise.all([document.fonts.load(`400 64px Fraunces`), document.fonts.load(`400 36px "Varela Round"`)]).catch(() => undefined);
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("Este navegador no puede crear la imagen.");

  ctx.fillStyle = AZUL;
  ctx.fillRect(0, 0, ANCHO, ALTO);
  ctx.textBaseline = "alphabetic";

  const logo = await cargarLogo();
  const anchoLogo = 330;
  ctx.drawImage(logo, (ANCHO - anchoLogo) / 2, 96, anchoLogo, (anchoLogo * 933) / 2038);

  ctx.textAlign = "center";
  ctx.fillStyle = CIELO;
  ctx.font = `32px ${SANS}`;
  ctx.fillText("E L L A S   C O N T R A   E L L O S", ANCHO / 2, 330);

  ctx.fillStyle = CREMA;
  ctx.font = `62px ${SERIF}`;
  const lineas = partir(ctx, pregunta, ANCHO - MARGEN * 2).slice(0, 4);
  let y = 430;
  for (const linea of lineas) {
    ctx.fillText(linea, ANCHO / 2, y);
    y += 76;
  }

  y = bloque(ctx, y + 10, "Lo que dijeron ellas", resultado.chicas, opciones);
  y = bloque(ctx, y + 32, "Lo que dijeron ellos", resultado.chicos, opciones);

  ctx.textAlign = "center";
  if (resultado.chicas.aciertos_pct !== null && resultado.chicos.aciertos_pct !== null) {
    ctx.fillStyle = SUAVE;
    ctx.font = `36px ${SANS}`;
    ctx.fillText(`Acertó el ${pct(resultado.chicas.aciertos_pct)} de ellas y el ${pct(resultado.chicos.aciertos_pct)} de ellos`, ANCHO / 2, y + 92);
  }
  ctx.fillStyle = CIELO;
  ctx.font = `64px ${SERIF}`;
  const titular = partir(ctx, titularGanador(resultado), ANCHO - MARGEN * 2);
  titular.forEach((linea, i) => ctx.fillText(linea, ANCHO / 2, y + 190 + i * 76));

  ctx.fillStyle = SUAVE;
  ctx.font = `32px ${SANS}`;
  ctx.fillText(`${WEB.replace("https://", "")}/encuesta`, ANCHO / 2, ALTO - 84);

  return new Promise((resolver, rechazar) =>
    lienzo.toBlob((blob) => (blob ? resolver(blob) : rechazar(new Error("No se pudo crear la imagen."))), "image/png"));
}

/** Imagen vertical del final de una partida del quiz en directo: quién gana, el marcador y la puntuación de quien la crea. */
export async function crearImagenQuiz(datos: { titular: string; marcador: { chicas: string; chicos: string }; puntuacion: string | null; demo?: boolean }): Promise<Blob> {
  await Promise.all([document.fonts.load(`400 64px Fraunces`), document.fonts.load(`400 36px "Varela Round"`)]).catch(() => undefined);
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("Este navegador no puede crear la imagen.");

  ctx.fillStyle = AZUL;
  ctx.fillRect(0, 0, ANCHO, ALTO);
  ctx.textBaseline = "alphabetic";
  const logo = await cargarLogo();
  const anchoLogo = 380;
  ctx.drawImage(logo, (ANCHO - anchoLogo) / 2, 150, anchoLogo, (anchoLogo * 933) / 2038);

  ctx.textAlign = "center";
  ctx.fillStyle = CIELO;
  ctx.font = `32px ${SANS}`;
  ctx.fillText("E L L A S   C O N T R A   E L L O S", ANCHO / 2, 420);
  ctx.fillStyle = SUAVE;
  ctx.fillText(datos.demo ? "Quiz en directo · Demo" : "Quiz en directo", ANCHO / 2, 480);

  ctx.fillStyle = CREMA;
  ctx.font = `120px ${SERIF}`;
  partir(ctx, datos.titular, ANCHO - MARGEN * 2).forEach((linea, i) => ctx.fillText(linea, ANCHO / 2, 720 + i * 136));

  const anchoCaja = (ANCHO - MARGEN * 2 - 40) / 2;
  ([["Ellas", datos.marcador.chicas], ["Ellos", datos.marcador.chicos]] as const).forEach(([nombre, valor], i) => {
    const x = MARGEN + i * (anchoCaja + 40);
    rectangulo(ctx, x, 960, anchoCaja, 320, 36, TARJETA);
    ctx.fillStyle = CIELO;
    ctx.font = `34px ${SANS}`;
    ctx.fillText(nombre.toUpperCase(), x + anchoCaja / 2, 1040);
    ctx.fillStyle = CREMA;
    ctx.font = `96px ${SERIF}`;
    ctx.fillText(valor, x + anchoCaja / 2, 1170);
    ctx.fillStyle = SUAVE;
    ctx.font = `30px ${SANS}`;
    ctx.fillText("de aciertos", x + anchoCaja / 2, 1230);
  });

  if (datos.puntuacion) {
    ctx.fillStyle = CIELO;
    ctx.font = `60px ${SERIF}`;
    partir(ctx, datos.puntuacion, ANCHO - MARGEN * 2).forEach((linea, i) => ctx.fillText(linea, ANCHO / 2, 1440 + i * 76));
  }
  ctx.fillStyle = SUAVE;
  ctx.font = `32px ${SANS}`;
  ctx.fillText(WEB.replace("https://", ""), ANCHO / 2, ALTO - 84);

  return new Promise((resolver, rechazar) =>
    lienzo.toBlob((blob) => (blob ? resolver(blob) : rechazar(new Error("No se pudo crear la imagen."))), "image/png"));
}
