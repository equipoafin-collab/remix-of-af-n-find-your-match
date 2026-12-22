// Encuesta semanal «Ellas contra ellos»: resultado al cierre y los tres correos de la semana (aviso del lunes, pista
// del miércoles y resultado del domingo). Vive aquí para que la web, el panel (vista previa) y el envío usen lo mismo.
// Sin dependencias: lo importan Deno (Edge Functions) y Vite (src/lib/correosEncuesta.ts).

/** La web publicada: los botones de los correos llevan siempre a ella. */
export const WEB = "https://afinafin.lovable.app";

/**
 * El envío real necesita un dominio de correo propio configurado en el proyecto. Mientras no lo haya, nada se envía
 * y el interruptor del panel no se puede encender.
 */
export const ENTREGA_CONFIGURADA = false;

export interface ResultadoGrupo {
  /** El grupo llegó al mínimo de respuestas; si no, todo lo demás es null. */
  suficientes: boolean;
  /** Reparto de sus respuestas por opción, en porcentajes que suman 100. */
  porcentajes: number[] | null;
  /** Opción u opciones (1-3) más votadas por el grupo; varias si empatan. */
  mas_votadas: number[] | null;
  /** Lo que el grupo creyó que diría el otro, en porcentajes. */
  creen_del_otro: number[] | null;
  /** Porcentaje del grupo que acertó; null si falta alguno de los dos grupos. */
  aciertos_pct: number | null;
}

/** Lo que calcula el servidor al cierre (resultado_encuesta): nunca recuentos. */
export interface ResultadoEncuesta {
  minimo: number;
  chicas: ResultadoGrupo;
  chicos: ResultadoGrupo;
  ganador: "chicas" | "chicos" | "empate" | null;
}

export const SIN_RESPUESTAS = "Aún no hay suficientes respuestas";

/** «62 %» o «66,7 %». */
export const pct = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1).replace(".", ",")} %`;

/** Quién gana la semana, en una frase. */
export function titularGanador(r: ResultadoEncuesta | null): string {
  if (!r || r.ganador === null) return SIN_RESPUESTAS;
  if (r.ganador === "empate") return "Empate: se conocen igual de bien";
  return r.ganador === "chicas" ? "Esta semana ganan ellas" : "Esta semana ganan ellos";
}

/** «Uno» o «Uno y Dos (empate)»: lo más votado por un grupo. */
export function masVotadas(grupo: ResultadoGrupo, opciones: string[]): string | null {
  if (!grupo.mas_votadas?.length) return null;
  const nombres = grupo.mas_votadas.map((n) => `«${opciones[n - 1]}»`);
  return nombres.length === 1 ? nombres[0] : `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]} (empate)`;
}

export type TipoCorreo = "lunes" | "pista" | "resultado";

/** Días tras el cierre en que aún se envía el resultado personal de «Lee la mente» (lo mismo que aplica la base de datos). */
export const DIAS_RESULTADO_JUEGO = 7;

const HORA = 3600_000;

/**
 * Qué correos tocan ahora para una encuesta: el aviso mientras está abierta, la pista desde el miércoles a las 10:00
 * (49 horas después de abrir el lunes a las 09:00) si el equipo la ha aprobado, y el resultado durante los dos días
 * siguientes al cierre. Que no se repitan lo garantiza la base de datos.
 */
export function correosQueTocan(ahora: Date, encuesta: { abre_at: string; cierra_at: string }, pistaAprobada: boolean): TipoCorreo[] {
  const t = ahora.getTime();
  const abre = new Date(encuesta.abre_at).getTime();
  const cierra = new Date(encuesta.cierra_at).getTime();
  const tocan: TipoCorreo[] = [];
  if (t >= abre && t < cierra) {
    tocan.push("lunes");
    if (pistaAprobada && t >= abre + 49 * HORA) tocan.push("pista");
  }
  if (t >= cierra && t < cierra + 48 * HORA) tocan.push("resultado");
  return tocan;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const primerNombre = (nombre: string | null) => nombre?.trim().split(/\s+/)[0] ?? "";

export interface DatosCorreo {
  /** Nombre de la persona (se usa solo el primero). */
  nombre: string | null;
  pregunta: string;
  opciones: string[];
  /** Llave de baja de esa persona. */
  bajaToken: string;
  /** De dónde se sirve el logo; por defecto, la web publicada. */
  origen?: string;
}

export interface Correo {
  asunto: string;
  html: string;
  /** Versión sin formato. */
  texto: string;
}

const AZUL = "#1B2540";
const TARJETA = "#232F4D";
const CREMA = "#F6F2E7";
const SUAVE = "#C6CCDC";
const CIELO = "#D4DEED";
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Varela Round', Verdana, Arial, sans-serif";

export const enlaceBaja = (token: string) => `${WEB}/baja?t=${encodeURIComponent(token)}`;
/** Baja solo de los correos de resultado de «Lee la mente». */
export const enlaceBajaResultados = (token: string) => `${enlaceBaja(token)}&de=resultados`;

interface Pie { baja: string; motivo: string; enlace: string }

function plantilla(d: DatosCorreo, p: { avance: string; rotulo: string; titulo: string; cuerpo: string; boton: string; texto: string[]; pie?: Pie }, asunto: string): Correo {
  const nombre = primerNombre(d.nombre);
  const saludo = nombre ? `Hola, ${nombre}:` : "Hola:";
  const pie: Pie = p.pie ?? { baja: enlaceBaja(d.bajaToken), motivo: "Recibes este correo porque aceptaste recibir las encuestas semanales de Afín al hacer el test.", enlace: "Darme de baja" };
  const baja = esc(pie.baja);
  const destino = `${WEB}/encuesta`;
  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><title>${esc(asunto)}</title></head>
<body style="margin:0;padding:0;background:${AZUL};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(p.avance)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${AZUL};"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
<tr><td style="padding:0 8px 24px;"><img src="${esc(d.origen ?? WEB)}/afin-logo-correo.png" width="118" height="54" alt="Afín" style="display:block;border:0;"></td></tr>
<tr><td style="background:${TARJETA};border-radius:20px;padding:32px 28px;">
<p style="margin:0 0 12px;font-family:${SANS};font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${CIELO};">${esc(p.rotulo)}</p>
<h1 style="margin:0 0 20px;font-family:${SERIF};font-weight:normal;font-size:28px;line-height:1.25;color:${CREMA};">${esc(p.titulo)}</h1>
<p style="margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:1.6;color:${SUAVE};">${esc(saludo)}</p>
${p.cuerpo}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 4px;"><tr><td style="background:${CIELO};border-radius:999px;">
<a href="${destino}" style="display:inline-block;padding:15px 36px;font-family:${SANS};font-size:16px;color:${AZUL};text-decoration:none;">${esc(p.boton)}</a>
</td></tr></table>
</td></tr>
<tr><td style="padding:24px 8px 0;font-family:${SANS};font-size:12px;line-height:1.6;color:${SUAVE};">
${esc(pie.motivo)}
<a href="${baja}" style="color:${CIELO};text-decoration:underline;">${esc(pie.enlace)}</a> con un clic.
</td></tr>
</table></td></tr></table></body></html>`;
  const texto = [saludo, "", ...p.texto, "", `${p.boton}: ${destino}`, "", p.pie ? `${pie.motivo} ${pie.enlace}: ${pie.baja}` : `Recibes este correo porque aceptaste recibir las encuestas semanales de Afín. Darme de baja: ${pie.baja}`].join("\n");
  return { asunto, html, texto };
}

const parrafo = (t: string) => `<p style="margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:1.6;color:${SUAVE};">${t}</p>`;
const destacado = (t: string) => `<p style="margin:0 0 16px;font-family:${SERIF};font-size:20px;line-height:1.4;color:${CREMA};">${t}</p>`;
const lista = (opciones: string[]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;">${opciones.map((o) =>
    `<tr><td style="padding:10px 14px;border:1px solid #3A466B;border-radius:12px;font-family:${SANS};font-size:15px;color:${CREMA};">${esc(o)}</td></tr><tr><td style="height:8px;line-height:8px;font-size:0;">&nbsp;</td></tr>`).join("")}</table>`;

/** Lunes: ya está abierta la pregunta de la semana. */
export function correoLunes(d: DatosCorreo): Correo {
  return plantilla(d, {
    avance: "Responde tú y adivina qué dirá el otro grupo. Cierra el domingo a las 20:00.",
    rotulo: "Ellas contra ellos · Pregunta de la semana",
    titulo: d.pregunta,
    cuerpo: parrafo("Ya tienes aquí la pregunta de esta semana. Responde tú y adivina qué dirá el otro grupo: el domingo descubrimos quién conoce mejor a quién.") +
      lista(d.opciones) + parrafo("Tienes hasta el domingo a las 20:00 (hora de Madrid), y puedes cambiar tu voto cuando quieras hasta entonces."),
    boton: "Votar",
    texto: [`Pregunta de la semana: ${d.pregunta}`, ...d.opciones.map((o) => `· ${o}`), "", "Responde tú y adivina qué dirá el otro grupo. Tienes hasta el domingo a las 20:00 (hora de Madrid)."],
  }, `Ellas contra ellos: ${d.pregunta}`);
}

/** Miércoles: la pista que ha escrito y aprobado el equipo. */
export function correoPista(d: DatosCorreo & { pista: string }): Correo {
  return plantilla(d, {
    avance: d.pista,
    rotulo: "Ellas contra ellos · Pista del miércoles",
    titulo: "Una pista para afinar tu predicción",
    cuerpo: parrafo(`La pregunta de esta semana: <span style="color:${CREMA};">${esc(d.pregunta)}</span>`) + destacado(esc(d.pista)) +
      parrafo("Si aún no has votado, estás a tiempo. Y si ya lo hiciste, puedes cambiar tu voto hasta el domingo a las 20:00 (hora de Madrid)."),
    boton: "Votar",
    texto: [`La pregunta de esta semana: ${d.pregunta}`, "", `Pista: ${d.pista}`, "", "Puedes votar o cambiar tu voto hasta el domingo a las 20:00 (hora de Madrid)."],
  }, "Ellas contra ellos: la pista del miércoles");
}

/** Domingo: el resultado general, sin datos de nadie. */
export function correoResultado(d: DatosCorreo & { resultado: ResultadoEncuesta | null }): Correo {
  const r = d.resultado;
  const titular = titularGanador(r);
  const lineas: string[] = [];
  if (r) {
    const ellas = masVotadas(r.chicas, d.opciones);
    const ellos = masVotadas(r.chicos, d.opciones);
    lineas.push(ellas ? `Lo más votado por ellas: ${ellas}.` : `De ellas: ${SIN_RESPUESTAS.toLowerCase()}.`);
    lineas.push(ellos ? `Lo más votado por ellos: ${ellos}.` : `De ellos: ${SIN_RESPUESTAS.toLowerCase()}.`);
    if (r.chicas.aciertos_pct !== null && r.chicos.aciertos_pct !== null) {
      lineas.push(`Acertaron el ${pct(r.chicas.aciertos_pct)} de ellas y el ${pct(r.chicos.aciertos_pct)} de ellos.`);
    }
  }
  return plantilla(d, {
    avance: titular,
    rotulo: "Ellas contra ellos · Resultado de la semana",
    titulo: titular,
    cuerpo: parrafo(`La pregunta era: <span style="color:${CREMA};">${esc(d.pregunta)}</span>`) + lineas.map((l) => parrafo(esc(l))).join("") +
      parrafo("Entra para ver todos los porcentajes, qué creyó cada grupo del otro y, si votaste, si acertaste tú."),
    boton: "Ver resultado",
    texto: [`La pregunta era: ${d.pregunta}`, "", titular, ...lineas],
  }, `Ellas contra ellos: ${titular.charAt(0).toLowerCase()}${titular.slice(1)}`);
}

/** Lo que respondió una persona y si acertó (encuesta_mi_voto más su sexo). Solo viaja en su propio correo. */
export interface VotoCorreo {
  genero: string;
  respuesta: number;
  prediccion_chicos: number | null;
  prediccion_chicas: number | null;
  /** null: el otro grupo no llegó al mínimo de respuestas. */
  acierto_chicos?: boolean | null;
  acierto_chicas?: boolean | null;
}

const filaPorcentajes = (titulo: string, grupo: ResultadoGrupo | undefined, opciones: string[]) => {
  const celda = `padding:10px 14px;border:1px solid #3A466B;border-radius:12px;font-family:${SANS};font-size:15px;line-height:1.6;color:${CREMA};`;
  const dentro = grupo?.porcentajes
    ? opciones.map((o, i) => `${esc(o)}: <strong>${pct(grupo.porcentajes![i])}</strong>`).join("<br>")
    : `<span style="color:${SUAVE};">${SIN_RESPUESTAS}</span>`;
  return `<tr><td style="${celda}"><span style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${CIELO};">${titulo}</span><br>${dentro}</td></tr><tr><td style="height:8px;line-height:8px;font-size:0;">&nbsp;</td></tr>`;
};
const textoPorcentajes = (titulo: string, grupo: ResultadoGrupo | undefined, opciones: string[]) =>
  `${titulo}: ${grupo?.porcentajes ? opciones.map((o, i) => `${o} ${pct(grupo.porcentajes![i])}`).join(" · ") : SIN_RESPUESTAS}`;

type Prediccion = { quien: string; grupo: ResultadoGrupo | undefined; prediccion: number; acierto: boolean | null | undefined };
const prediccionesDe = (r: ResultadoEncuesta | null, v: VotoCorreo): Prediccion[] => [
  { quien: "ellos", grupo: r?.chicos, prediccion: v.prediccion_chicos, acierto: v.acierto_chicos },
  { quien: "ellas", grupo: r?.chicas, prediccion: v.prediccion_chicas, acierto: v.acierto_chicas },
].filter((p): p is Prediccion => p.prediccion !== null);
/** Lo que respondió, lo que creyó del otro grupo y si acertó, en frases. */
const lineasVoto = (r: ResultadoEncuesta | null, v: VotoCorreo, opciones: string[]) => {
  const op = (n: number) => `«${opciones[n - 1]}»`;
  return [`Tú respondiste ${op(v.respuesta)}.`, ...prediccionesDe(r, v).map((p) => {
    const creiste = `Creíste que ${p.quien} dirían ${op(p.prediccion)}.`;
    const real = p.grupo ? masVotadas(p.grupo, opciones) : null;
    if (typeof p.acierto !== "boolean" || !real) return `${creiste} Aún no hay suficientes respuestas de ${p.quien} para saber si has acertado.`;
    return `${creiste} Lo más votado por ${p.quien} fue ${real}: ${p.acierto ? "¡has acertado!" : "esta vez no has acertado."}`;
  })];
};
const tablaPorcentajes = (r: ResultadoEncuesta | null, opciones: string[]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 0;">${filaPorcentajes("Ellas", r?.chicas, opciones)}${filaPorcentajes("Ellos", r?.chicos, opciones)}</table>`;
const PIE_RESULTADO = (token: string) => ({
  baja: enlaceBajaResultados(token),
  motivo: "Recibes este correo porque jugaste a «Lee la mente»: es el resultado de tus respuestas.",
  enlace: "No quiero recibir más resultados por correo",
});

/**
 * Al cierre de una pregunta de «Lee la mente»: el resultado de quien jugó. Su respuesta, su predicción, si acertó y
 * los porcentajes de ellas y de ellos. Sin publicidad; un grupo sin el mínimo de respuestas no enseña cifras.
 */
export function correoMiResultado(d: DatosCorreo & { resultado: ResultadoEncuesta | null; voto: VotoCorreo }): Correo {
  const { resultado: r, voto: v, opciones } = d;
  const sabidos = prediccionesDe(r, v).filter((p) => typeof p.acierto === "boolean");
  const titulo = !sabidos.length ? "Ya está el resultado de tu pregunta"
    : sabidos.every((p) => p.acierto) ? "¡Has acertado!"
    : sabidos.some((p) => p.acierto) ? "Has acertado una de dos" : "Esta vez no has acertado";
  const lineas = lineasVoto(r, v, opciones);
  return plantilla(d, {
    avance: `${titulo} Mira qué respondieron ellas y ellos.`,
    rotulo: "Lee la mente · Tu resultado",
    titulo,
    cuerpo: parrafo(`La pregunta era: <span style="color:${CREMA};">${esc(d.pregunta)}</span>`) + lineas.map((l) => parrafo(esc(l))).join("") + tablaPorcentajes(r, opciones),
    boton: "Jugar la siguiente pregunta",
    texto: [`La pregunta era: ${d.pregunta}`, "", ...lineas, "", textoPorcentajes("Ellas", r?.chicas, opciones), textoPorcentajes("Ellos", r?.chicos, opciones)],
    pie: PIE_RESULTADO(d.bajaToken),
  }, `Lee la mente: ${titulo.replace(/^¡?./, (m) => m.toLowerCase())}`);
}

/** Una pregunta del reto con su resultado y lo que respondió esa persona (null si esa no la contestó). */
export interface PreguntaCorreo { pregunta: string; opciones: string[]; resultado: ResultadoEncuesta | null; voto: VotoCorreo | null }

/** Cuántas preguntas del reto ha acertado: cuenta la que tiene todas sus predicciones acertadas. `sabidas`: las que ya se pueden valorar. */
export function aciertosDelReto(preguntas: { resultado: ResultadoEncuesta | null; voto: VotoCorreo | null }[]) {
  const valoradas = preguntas.map((q) => (q.voto ? prediccionesDe(q.resultado, q.voto) : [])).filter((ps) => ps.length > 0 && ps.every((p) => typeof p.acierto === "boolean"));
  return { aciertos: valoradas.filter((ps) => ps.every((p) => p.acierto)).length, sabidas: valoradas.length, total: preguntas.length };
}

/**
 * Al cierre del reto semanal de «Lee la mente»: un solo correo con las tres preguntas, lo que respondió esa persona,
 * lo que creyó del otro grupo, cuántas ha acertado de tres y los porcentajes de ellas y de ellos. Sin publicidad.
 */
export function correoMiReto(d: Omit<DatosCorreo, "pregunta" | "opciones"> & { preguntas: PreguntaCorreo[] }): Correo {
  const { aciertos, sabidas, total } = aciertosDelReto(d.preguntas);
  const titulo = sabidas ? `Has acertado ${aciertos} de ${total}` : "Ya está el resultado de tu reto";
  const bloques = d.preguntas.map((q, i) => ({
    cabeza: `Pregunta ${i + 1} de ${d.preguntas.length}: ${q.pregunta}`,
    lineas: q.voto ? lineasVoto(q.resultado, q.voto, q.opciones) : ["Esta pregunta no la respondiste."],
    q,
  }));
  return plantilla({ ...d, pregunta: d.preguntas[0]?.pregunta ?? "", opciones: d.preguntas[0]?.opciones ?? [] }, {
    avance: `${titulo}. Mira qué respondieron ellas y ellos en las tres preguntas.`,
    rotulo: "Lee la mente · Tu reto de la semana",
    titulo,
    cuerpo: bloques.map((b) =>
      parrafo(`<span style="color:${CREMA};">${esc(b.cabeza)}</span>`) + b.lineas.map((l) => parrafo(esc(l))).join("") + tablaPorcentajes(b.q.resultado, b.q.opciones)).join(""),
    boton: "Jugar el siguiente reto",
    texto: bloques.flatMap((b) => [b.cabeza, ...b.lineas, textoPorcentajes("Ellas", b.q.resultado?.chicas, b.q.opciones), textoPorcentajes("Ellos", b.q.resultado?.chicos, b.q.opciones), ""]),
    pie: PIE_RESULTADO(d.bajaToken),
  }, `Lee la mente: ${titulo.replace(/^./, (m) => m.toLowerCase())}`);
}
