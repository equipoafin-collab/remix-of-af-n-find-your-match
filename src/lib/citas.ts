import type { MatchEstado } from "@/types/admin";

interface MatchConCita {
  perfil_a: string; perfil_b: string; estado: MatchEstado; fecha_cita: string | null;
  valoracion_a: number | null; valoracion_b: number | null;
}

const HECHA: MatchEstado[] = ["cita_realizada", "feedback_registrado", "continuan"];

/** ¿La cita ha tenido lugar? Un match cerrado cuenta si su fecha ya pasó; con fecha futura es una cita cancelada. */
const citaHecha = (m: Pick<MatchConCita, "estado" | "fecha_cita">, ahora: Date) =>
  HECHA.includes(m.estado) || (m.estado === "cerrado" && !!m.fecha_cita && new Date(m.fecha_cita) <= ahora);

/**
 * Las citas de una persona con sus matches: las que ha tenido (la más reciente primero, numeradas por orden),
 * las que siguen como agendadas y la media de lo que ella ha valorado (null si aún no ha valorado ninguna).
 */
export function citasDe<M extends MatchConCita>(matches: M[], perfilId: string, ahora = new Date()) {
  const fecha = (m: M) => (m.fecha_cita ? Date.parse(m.fecha_cita) : 0);
  const hechas = matches.filter((m) => citaHecha(m, ahora)).sort((a, b) => fecha(a) - fecha(b))
    .map((match, i) => ({ match, numero: i + 1, lado: match.perfil_a === perfilId ? ("a" as const) : ("b" as const) })).reverse();
  const notas = hechas.map(({ match, lado }) => match[`valoracion_${lado}`]).filter((n): n is number => n !== null && n !== undefined);
  return {
    hechas,
    agendadas: matches.filter((m) => m.estado === "cita_agendada" && m.fecha_cita).sort((a, b) => fecha(a) - fecha(b)),
    media: notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null,
    valoradas: notas.length,
  };
}
