import type { MatchEstado } from "@/types/admin";

interface MatchConCita {
  perfil_a: string; perfil_b: string; estado: MatchEstado; fecha_cita: string | null;
  valoracion_a: number | null; valoracion_b: number | null;
  citas_anteriores?: unknown;
}

/** Una cita archivada al aceptar que repitan (aceptar_repetir_cita). */
export interface CitaAnterior {
  fecha_cita: string | null; lugar: string | null; feedback_at: string | null;
  feedback_a: string | null; valoracion_a: number | null; quiere_repetir_a: boolean | null;
  feedback_b: string | null; valoracion_b: number | null; quiere_repetir_b: boolean | null;
  llamado_a_at?: string | null; llamado_b_at?: string | null;
}

export const citasAnteriores = (m: { citas_anteriores?: unknown }): CitaAnterior[] =>
  Array.isArray(m.citas_anteriores) ? (m.citas_anteriores as CitaAnterior[]) : [];

/** Qué cita les toca: la 1.ª, la 2.ª… */
export const numeroCita = (m: { citas_anteriores?: unknown }) => citasAnteriores(m).length + 1;

/** Los dos quieren volver a verse y falta que la psicóloga lo acepte: las mismas condiciones que aceptar_repetir_cita. */
export const quierenRepetir = (
  m: { estado: MatchEstado; fecha_cita: string | null; quiere_repetir_a: boolean | null; quiere_repetir_b: boolean | null }, ahora = new Date(),
) =>
  m.quiere_repetir_a === true && m.quiere_repetir_b === true &&
  (m.estado === "cita_realizada" || m.estado === "feedback_registrado" ||
    (m.estado === "cita_agendada" && !!m.fecha_cita && new Date(m.fecha_cita) <= ahora));

/** Los dos han respondido y alguno no quiere volver a verse: la base de datos cierra el match y no se les vuelve a proponer. */
export const noRepiten = (m: { quiere_repetir_a: boolean | null; quiere_repetir_b: boolean | null }) =>
  typeof m.quiere_repetir_a === "boolean" && typeof m.quiere_repetir_b === "boolean" && !(m.quiere_repetir_a && m.quiere_repetir_b);

/** Pendientes de cita: presentados a los dos, o que repiten, y todavía sin fecha. */
export const pendienteDeCita = (m: { estado: MatchEstado; presentado_at: string | null; citas_anteriores?: unknown }) =>
  (m.estado === "propuesto" || m.estado === "informe_enviado") && (!!m.presentado_at || citasAnteriores(m).length > 0);

/** El panel de citas pendientes: lo que hay que aceptar, a quién le falta fecha y las próximas ya puestas. */
export function panelCitas<M extends Parameters<typeof quierenRepetir>[0] & Parameters<typeof pendienteDeCita>[0]>(matches: M[], ahora = new Date()) {
  return {
    porAceptar: matches.filter((m) => quierenRepetir(m, ahora)),
    sinFecha: matches.filter(pendienteDeCita).sort((a, b) => numeroCita(b) - numeroCita(a)),
    conFecha: matches.filter((m) => m.estado === "cita_agendada" && !!m.fecha_cita && new Date(m.fecha_cita) > ahora)
      .sort((a, b) => Date.parse(a.fecha_cita!) - Date.parse(b.fecha_cita!)),
  };
}

const HECHA: MatchEstado[] = ["cita_realizada", "feedback_registrado", "continuan"];

/** ¿La cita ha tenido lugar? Un match cerrado cuenta si su fecha ya pasó; con fecha futura es una cita cancelada. */
const citaHecha = (m: Pick<MatchConCita, "estado" | "fecha_cita" | "citas_anteriores">, ahora: Date) =>
  // Si continúan por su cuenta sin ponerles otra cita, las que cuentan son las anteriores.
  (HECHA.includes(m.estado) && !(m.estado === "continuan" && !m.fecha_cita && citasAnteriores(m).length > 0)) || (m.estado === "cerrado" && !!m.fecha_cita && new Date(m.fecha_cita) <= ahora);

/**
 * Todas las citas que ya han tenido lugar, la última primero. Cada cita archivada de una pareja que repite cuenta
 * como una más; `cita` es su número dentro de la pareja y `archivada` avisa de que su valoración ya no se edita (el match guarda la de la cita actual).
 */
export function citasHechas<M extends MatchConCita>(matches: M[], ahora = new Date()) {
  const fecha = (m: M) => (m.fecha_cita ? Date.parse(m.fecha_cita) : 0);
  return matches
    .flatMap((m) => [...citasAnteriores(m).map((c, i) => ({ match: { ...m, llamado_a_at: null, llamado_b_at: null, ...c, estado: "feedback_registrado" } as M, archivada: true, cita: i + 1 })),
      { match: m, archivada: false, cita: numeroCita(m) }])
    .filter(({ match }) => citaHecha(match, ahora))
    .sort((a, b) => fecha(b.match) - fecha(a.match));
}

/** Los matches aprobados por el punto en que están. Los cerrados sin haber quedado no salen en ninguno. */
export function gruposMatches<M extends MatchConCita>(matches: M[], ahora = new Date()) {
  const pasada = (m: M) => m.estado === "cita_agendada" && !!m.fecha_cita && new Date(m.fecha_cita) <= ahora;
  return {
    porQuedar: matches.filter((m) => m.estado === "propuesto" || m.estado === "informe_enviado" || (m.estado === "cita_agendada" && !pasada(m))),
    /** La fecha ya pasó y falta decir si se hizo. */
    sinConfirmar: matches.filter(pasada),
    hechas: citasHechas(matches, ahora),
  };
}

/** Ya han tenido la cita (o su fecha ha pasado) y falta saber si alguno de los dos repetiría: hay que llamarles. */
export const porLlamar = <M extends MatchConCita & { quiere_repetir_a: boolean | null; quiere_repetir_b: boolean | null }>(matches: M[], ahora = new Date()) =>
  matches.filter((m) =>
    (m.estado === "cita_realizada" || m.estado === "feedback_registrado" || (m.estado === "cita_agendada" && !!m.fecha_cita && new Date(m.fecha_cita) <= ahora)) &&
    (m.quiere_repetir_a === null || m.quiere_repetir_b === null));

/**
 * Las citas de una persona con sus matches: las que ha tenido (la más reciente primero, numeradas por orden),
 * las que siguen como agendadas y la media de lo que ella ha valorado (null si aún no ha valorado ninguna).
 */
export function citasDe<M extends MatchConCita>(matches: M[], perfilId: string, ahora = new Date()) {
  const fecha = (m: M) => (m.fecha_cita ? Date.parse(m.fecha_cita) : 0);
  const hechas = citasHechas(matches, ahora).reverse()
    .map(({ match, archivada, cita }, i) => ({ match, archivada, cita, numero: i + 1, lado: match.perfil_a === perfilId ? ("a" as const) : ("b" as const) })).reverse();
  const notas = hechas.map(({ match, lado }) => match[`valoracion_${lado}`]).filter((n): n is number => n !== null && n !== undefined);
  return {
    hechas,
    agendadas: matches.filter((m) => m.estado === "cita_agendada" && m.fecha_cita).sort((a, b) => fecha(a) - fecha(b)),
    media: notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null,
    valoradas: notas.length,
  };
}

interface ConOpiniones {
  valoracion_a: number | null; valoracion_b: number | null; feedback_a: string | null; feedback_b: string | null;
  quiere_repetir_a: boolean | null; quiere_repetir_b: boolean | null;
}

/** Lo que las otras personas han dicho de ella (el lado contrario de cada cita) y la nota media que le ponen. */
export function opinionesRecibidas<M extends ConOpiniones>(hechas: { match: M; numero: number; lado: "a" | "b" }[]) {
  const opiniones = hechas.map((c) => {
    const suya = c.lado === "a" ? "b" : "a";
    return { ...c, nota: c.match[`valoracion_${suya}`] ?? null, comentario: c.match[`feedback_${suya}`]?.trim() || null, repetiria: c.match[`quiere_repetir_${suya}`] ?? null };
  }).filter((o) => o.nota !== null || o.comentario || o.repetiria !== null);
  const notas = opiniones.map((o) => o.nota).filter((n): n is number => n !== null);
  return { opiniones, media: notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null };
}

const DIAS_INFORME_CITA = 30;

/**
 * Citas en las que los dos ya han dicho si repiten y a alguno le falta su informe de la cita. También las archivadas
 * (ya aceptada la siguiente) y las cerradas; pasados 30 días del feedback dejan de reclamarse.
 */
export function citasPorInformar<M extends MatchConCita & { id: string; feedback_at: string | null; quiere_repetir_a: boolean | null; quiere_repetir_b: boolean | null }>(
  matches: M[], enviados: { match_id: string | null; perfil_id: string; cita: number }[], ahora = new Date(),
) {
  const hecho = new Set(enviados.map((e) => `${e.match_id}:${e.cita}:${e.perfil_id}`));
  return citasHechas(matches, ahora)
    .filter(({ match: m }) => typeof m.quiere_repetir_a === "boolean" && typeof m.quiere_repetir_b === "boolean"
      && ahora.getTime() - Date.parse(m.feedback_at ?? m.fecha_cita ?? "") < DIAS_INFORME_CITA * 86_400_000)
    .map(({ match, cita }) => ({ match, cita, faltan: (["a", "b"] as const).filter((l) => !hecho.has(`${match.id}:${cita}:${match[`perfil_${l}`]}`)) }))
    .filter((x) => x.faltan.length > 0);
}
