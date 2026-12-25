// Los correos de una sesión: programada, cambiada de día o cancelada. Sin dependencias de Deno, para probarlos con Vitest.
// Nunca llevan notas, resúmenes ni de qué se habla: solo el día y la hora.
export type TipoCorreoSesion = "sesion" | "sesion_cambio" | "sesion_cancelada";
export const ASUNTOS_SESION: Record<TipoCorreoSesion, string> = {
  sesion: "Tu sesión con Afín", sesion_cambio: "Tu sesión con Afín cambia de día", sesion_cancelada: "Tu sesión con Afín se ha cancelado",
};

export const cuandoEs = (iso: string) =>
  new Date(iso).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

/** Qué correo toca según cómo está la sesión y lo último que se le dijo; null si ya lo sabe o ya ha pasado. */
export function correoQueToca(
  sesion: { estado: string; fecha_hora: string }, ultimo: { tipo: string; fecha_sesion: string | null } | null, ahora = new Date(),
): TipoCorreoSesion | null {
  if (Date.parse(sesion.fecha_hora) <= ahora.getTime()) return null;
  const cancelada = ultimo?.tipo === "sesion_cancelada";
  if (sesion.estado === "cancelada") return cancelada ? null : "sesion_cancelada";
  if (sesion.estado !== "programada") return null;
  if (!ultimo || cancelada) return "sesion";
  return ultimo.fecha_sesion && Date.parse(ultimo.fecha_sesion) === Date.parse(sesion.fecha_hora) ? null : "sesion_cambio";
}

export function textoSesion(tipo: TipoCorreoSesion, nombreCompleto: string, fecha: string, minutos: number) {
  const cuando = cuandoEs(fecha);
  const cuerpo = {
    sesion: `Tu sesión con Afín es el ${cuando}. Dura unos ${minutos} minutos.\n\nSi no te viene bien, dínoslo y buscamos otro momento.`,
    sesion_cambio: `Tu sesión con Afín cambia de día. Ahora es el ${cuando} y dura unos ${minutos} minutos.\n\nSi no te viene bien, dínoslo y buscamos otro momento.`,
    sesion_cancelada: `Tu sesión con Afín del ${cuando} se ha cancelado. Te escribiremos para buscar otro día.`,
  }[tipo];
  return `Hola, ${nombreCompleto.trim().split(/\s+/)[0]}:\n\n${cuerpo}\n\nUn saludo,\nAfín`;
}

/** Por qué no se le puede escribir; null si se puede. En pausa sí: sigue siendo su sesión. */
export function impedimentoSesion(p: { email: string | null; estado_cliente: string }): string | null {
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(p.email?.trim() ?? "")) return "no tiene un correo válido en su ficha";
  return p.estado_cliente === "baja" ? "está de baja" : null;
}
