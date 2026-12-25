// Los dos correos de un match: «tenemos una persona que encaja contigo» y el informe de afinidad.
// Sin dependencias de Deno: el panel usa los mismos textos para mandarlos a mano, y Vitest los prueba.
import { WEB } from "./correosEncuesta.ts";
import { cuandoEs } from "./correosSesion.ts";
import { nivelInforme } from "./informePdf.ts";

export type TipoCorreoMatch = "aviso" | "informe" | "informe_cita";
export const ASUNTOS: Record<TipoCorreoMatch, string> = { aviso: "Tenemos una persona que encaja contigo", informe: "Vuestro informe de afinidad", informe_cita: "Vuestra cita: así quedamos" };
export const AREA_MATCHES = `${WEB}/mi-area/matches`;

const pila = (nombreCompleto: string) => nombreCompleto.trim().split(/\s+/)[0];

/** Mensaje para que un cliente con área entre a ver su match: sin el nombre del otro, que ya verá en su área. */
export function avisoNuevoMatch(nombreCompleto: string, enlace: string, conCita: boolean) {
  return `Hola, ${pila(nombreCompleto)}:\n\nTenemos una persona que encaja contigo${conCita ? " y ya tenéis una cita" : ""}. Entra en tu área para ver quién es y por qué creemos que encajáis:\n${enlace}\n\nUn saludo,\nAfín`;
}

/** Mensaje para mandar el informe de afinidad: con el enlace si lo ve en su área; sin él, va el PDF adjunto. */
export function avisoInforme(nombreCompleto: string, enlace?: string) {
  return `Hola, ${pila(nombreCompleto)}:\n\nYa tenéis vuestro informe de afinidad: lo que os une, lo que conviene tener en cuenta y preguntas para vuestra cita. ${enlace ? `Lo tienes en tu área:\n${enlace}` : "Te lo adjunto en PDF."}\n\nUn saludo,\nAfín`;
}

export interface CitaInforme {
  cita: number; fecha_cita: string | null; lugar: string | null; valoracion_a: number | null; valoracion_b: number | null;
  quiere_repetir_a: boolean | null; quiere_repetir_b: boolean | null;
}

/** El informe de la cita, tras el feedback: lo suyo y cómo queda. Nunca qué dijo la otra persona ni quién no quiso repetir. */
export function avisoCita(nombreCompleto: string, otra: string, c: CitaInforme, lado: "a" | "b") {
  const nota = c[`valoracion_${lado}`];
  const lineas = [
    `Gracias por contarnos cómo fue tu ${c.cita === 1 ? "" : `${c.cita}.ª `}cita con ${pila(otra)}.`,
    [c.fecha_cita && `Cuándo: ${cuandoEs(c.fecha_cita)}`, c.lugar && `Dónde: ${c.lugar}`, nota && `Tu valoración: ${nota} de 5`].filter(Boolean).join("\n"),
    c.quiere_repetir_a && c.quiere_repetir_b ? "Los dos queréis volver a veros. Te escribiremos para poner el día de vuestra próxima cita."
      : "Esta vez no habrá otra cita. Tendremos en cuenta lo que nos has contado para tu próximo match.",
  ];
  return `Hola, ${pila(nombreCompleto)}:\n\n${lineas.filter(Boolean).join("\n\n")}\n\nUn saludo,\nAfín`;
}

export interface PersonaCorreo { email: string | null; estado_cliente: string; con_area: boolean; plan: string | null }

/** mis_matches() solo enseña el informe en el área a quien tiene plan Premium; a los demás les llega en PDF. */
export const veInformeEnArea = (p: { con_area: boolean | null; plan: string | null }) => !!p.con_area && p.plan === "premium";

/** Por qué no se le puede mandar solo; null si se puede. */
export function impedimento(tipo: TipoCorreoMatch, p: PersonaCorreo): string | null {
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(p.email?.trim() ?? "")) return "no tiene un correo válido en su ficha";
  if (p.estado_cliente !== "activo") return "no está activo (pausa, baja o finalizado)";
  if (tipo === "aviso" && !p.con_area) return "aún no tiene área: no podría ver su match";
  return null;
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LETRA = "font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#0E1424;";

/** El mismo texto con la marca: cada párrafo, y el enlace como botón. */
export function htmlCorreo(asunto: string, texto: string, dibujo = "") {
  const parrafos = texto.split("\n\n").map((p) => {
    const lineas = p.split("\n");
    const enlace = lineas.find((l) => l.startsWith("https://"));
    const resto = lineas.filter((l) => l !== enlace).map(esc).join("<br>");
    return `<p style="margin:0 0 16px;${LETRA}">${resto}</p>` + (enlace
      ? `<p style="margin:0 0 24px;"><a href="${esc(enlace)}" style="display:inline-block;padding:14px 32px;border-radius:999px;background:#FE4042;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;text-decoration:none;">Entrar en mi área</a></p>` : "");
  }).join("\n");
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(asunto)}</title></head>
<body style="margin:0;padding:0;background:#F1F4F8;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden;">
<tr><td style="background:#0E1424;padding:24px 28px;"><img src="${WEB}/afin-logo-correo.png" width="118" height="54" alt="Afín" style="display:block;border:0;"></td></tr>
<tr><td style="padding:28px;"><h1 style="margin:0 0 20px;font-family:Georgia,serif;font-weight:normal;font-size:26px;line-height:1.25;color:#0E1424;">${esc(asunto)}</h1>
${dibujo}${parrafos}</td></tr></table></td></tr></table></body></html>`;
}

/** La afinidad dibujada dentro del correo: los dos nombres, el porcentaje y los corazones. Todo con tablas, sin imágenes que se bloqueen. */
export function dibujoAfinidad(informe: { score: number; nivel: string }, nombreA: string, nombreB: string) {
  const nivel = nivelInforme(informe.nivel);
  const circulo = (nombre: string, fondo: string) => `<td align="center" width="33%" style="padding:0 4px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" width="72" height="72" bgcolor="${fondo}" style="width:72px;height:72px;border-radius:36px;background:${fondo};font-family:Arial,Helvetica,sans-serif;font-size:32px;font-weight:bold;color:#0E1424;">${esc(pila(nombre).charAt(0).toUpperCase())}</td></tr></table><p style="margin:8px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#ffffff;">${esc(pila(nombre))}</p></td>`;
  const corazones = nivel ? [1, 2, 3, 4].map((n) => `<span style="color:${n <= nivel.pasos ? "#FE4042" : "#3E4860"};">&#9829;</span>`).join(" ") : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0E1424" style="background:#0E1424;border-radius:16px;margin:0 0 24px;"><tr><td style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${circulo(nombreA, "#FE4042")}<td align="center" width="34%" style="font-family:Arial,Helvetica,sans-serif;font-size:40px;font-weight:bold;color:#ffffff;">${informe.score}%</td>${circulo(nombreB, "#FFC83D")}</tr></table>
${nivel ? `<p style="margin:16px 0 0;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:18px;font-weight:bold;color:#ffffff;">${nivel.texto}</p><p style="margin:4px 0 0;text-align:center;font-size:28px;line-height:1.2;">${corazones}</p>` : ""}</td></tr></table>\n`;
}

/** Resultado por persona, en el orden de la pareja. */
export interface EnvioMatch { lado: "a" | "b"; ok: boolean; motivo?: string }
