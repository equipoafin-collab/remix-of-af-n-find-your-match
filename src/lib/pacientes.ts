// La guía de la psicóloga: sus sesiones con cada persona y todo lo que esa persona ha ido haciendo.
import type { Tables } from "@/integrations/supabase/types";
import type { MatchConPersonas } from "@/hooks/admin/useMatches";
import type { Perfil, Sesion } from "@/types/admin";
import { citasDe, noRepiten } from "./citas";
import { NOMBRE_COLOR, type Color } from "./coloresDisc";
import { sesionesHechas } from "./ficha";

type SesionAgenda = Pick<Sesion, "id" | "perfil_id" | "fecha_hora" | "estado">;

/** Pendientes (la más próxima primero) y hechas (la última primero), con el número de sesión que es para esa persona. */
export function agendaSesiones<S extends SesionAgenda>(sesiones: S[]) {
  const porPersona = new Map<string, S[]>();
  for (const s of sesiones) porPersona.set(s.perfil_id, [...(porPersona.get(s.perfil_id) ?? []), s]);
  const numero = new Map<string, number>();
  for (const suyas of porPersona.values()) {
    const hechas = sesionesHechas(suyas);
    const pendientes = suyas.filter((s) => s.estado === "programada").sort((a, b) => Date.parse(a.fecha_hora) - Date.parse(b.fecha_hora));
    [...hechas, ...pendientes].forEach((s, i) => numero.set(s.id, i + 1));
  }
  const con = (estado: Sesion["estado"], signo: 1 | -1) => sesiones.filter((s) => s.estado === estado)
    .sort((a, b) => signo * (Date.parse(a.fecha_hora) - Date.parse(b.fecha_hora))).map((s) => ({ ...s, numero: numero.get(s.id) as number }));
  return { pendientes: con("programada", 1), hechas: con("realizada", -1) };
}

/** Cómo llevar la sesión según su color. */
export const COMO_HABLARLE: Record<Color, string> = {
  D: "Ve al grano y dale opciones para que decida.",
  I: "Deja que cuente, reconócele lo bueno y cerrad con un paso concreto.",
  S: "Con calma: dale tiempo y pregúntale por lo que no dice.",
  C: "Dale detalles y razones, y cumple lo que acordéis.",
};

export type TipoMovimiento = "alta" | "disc" | "pago" | "sesion" | "match" | "cita" | "repite" | "no_repite" | "opinion" | "propuesta" | "estado" | "correo" | "llamada";
export interface Movimiento { fecha: string; tipo: TipoMovimiento; texto: string; detalle?: string }

export type CorreoEnviado = Pick<Tables<"emails_enviados">, "match_id" | "perfil_id" | "tipo" | "cita" | "fecha_sesion" | "enviado_at">;

export interface DatosMovimientos {
  correos: CorreoEnviado[];
  perfil: Pick<Perfil, "id" | "created_at" | "estado_cliente" | "estado_cambiado_at">;
  tests: Pick<Tables<"disc_results">, "created_at" | "primary_style">[];
  pagos: Pick<Tables<"pagos">, "estado" | "plan" | "pagado_at" | "fecha">[];
  sesiones: SesionAgenda[];
  matches: MatchConPersonas[];
  rondas: Pick<Tables<"propuestas_rondas">, "estado" | "enviada_at" | "respondida_at" | "caduca_at" | "ninguno" | "motivo">[];
}

const otraDe = (m: MatchConPersonas, id: string) => (m.perfil_a === id ? m.b : m.a)?.nombre_completo ?? "otra persona";

/** Todo lo que ha pasado con una persona, lo último primero. Solo lo ya ocurrido: lo que viene está en sus sesiones. */
export function movimientosDe({ perfil, tests, pagos, sesiones, matches, rondas, correos }: DatosMovimientos, ahora = new Date()): Movimiento[] {
  const lista: (Omit<Movimiento, "fecha"> & { fecha: string | null })[] = [{ fecha: perfil.created_at, tipo: "alta", texto: "Alta de su ficha en Afín" }];
  if (perfil.estado_cliente !== "activo") lista.push({ fecha: perfil.estado_cambiado_at, tipo: "estado", texto: { pausado: "Se puso en pausa", baja: "Se dio de baja", finalizado: "Ha finalizado" }[perfil.estado_cliente] });
  for (const t of tests) lista.push({ fecha: t.created_at, tipo: "disc", texto: `Hizo el test DISC: ${NOMBRE_COLOR[t.primary_style as Color] ?? t.primary_style}` });
  for (const p of pagos) if (p.estado === "pagado") lista.push({ fecha: p.pagado_at ?? p.fecha, tipo: "pago", texto: `Pagó su plan ${p.plan === "premium" ? "Premium" : "Esencial"}` });

  const hechas = sesionesHechas(sesiones);
  for (const s of sesiones) {
    if (s.estado === "realizada") lista.push({ fecha: s.fecha_hora, tipo: "sesion", texto: `Sesión ${hechas.indexOf(s) + 1} con la psicóloga` });
    if (s.estado === "no_asistio") lista.push({ fecha: s.fecha_hora, tipo: "sesion", texto: "No vino a su sesión" });
  }

  for (const c of correos) {
    const m = matches.find((x) => x.id === c.match_id);
    const dia = c.fecha_sesion ? ` del ${new Date(c.fecha_sesion).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}` : "";
    const texto = c.tipo === "informe_cita" ? `Se le envió el informe de la cita con ${m ? otraDe(m, perfil.id) : "otra persona"}`
      : { sesion: `Correo: su sesión${dia}`, sesion_cambio: `Correo: cambio de día, sesión${dia}`, sesion_cancelada: `Correo: sesión${dia} cancelada` }[c.tipo];
    if (texto) lista.push({ fecha: c.enviado_at, tipo: "correo", texto });
  }

  for (const r of rondas) {
    lista.push({ fecha: r.enviada_at, tipo: "propuesta", texto: "Recibió propuestas en su área" });
    if (r.estado === "respondida") lista.push({ fecha: r.respondida_at, tipo: "propuesta", texto: r.ninguno ? "No eligió a nadie de las propuestas" : "Eligió a una persona de las propuestas", detalle: r.motivo ?? undefined });
    if (r.estado === "caducada") lista.push({ fecha: r.caduca_at, tipo: "propuesta", texto: "No respondió a las propuestas a tiempo" });
  }

  for (const m of matches) {
    const otra = otraDe(m, perfil.id), lado = m.perfil_a === perfil.id ? "a" : "b";
    lista.push(
      { fecha: m.created_at, tipo: "match", texto: `Match aprobado con ${otra}` },
      { fecha: m[`avisado_${lado}_at`], tipo: "match", texto: `Se le avisó de su match con ${otra}` },
      { fecha: m.informe_enviado_at, tipo: "match", texto: `Se le envió el informe de afinidad con ${otra}` },
    );
  }
  for (const { match: m, archivada, numero, lado } of citasDe(matches, perfil.id, ahora).hechas) {
    const otra = otraDe(m, perfil.id), suya = lado === "a" ? "b" : "a";
    lista.push({ fecha: m.fecha_cita, tipo: "cita", texto: `Cita ${numero}, con ${otra}` });
    if (!archivada && noRepiten(m)) lista.push({ fecha: m.feedback_at ?? m.fecha_cita, tipo: "no_repite", texto: `Pareja cerrada con ${otra}: no se les vuelve a proponer` });
    lista.push({ fecha: m[`llamado_${lado}_at`], tipo: "llamada", texto: `Se le llamó tras la cita con ${otra}` });
    const [nota, repite, repiteOtra] = [m[`valoracion_${lado}`], m[`quiere_repetir_${lado}`], m[`quiere_repetir_${suya}`]];
    const cuando = m.feedback_at ?? m.fecha_cita;
    const detalle = [
      nota && `Le puso un ${nota} de 5`, m[`feedback_${lado}`]?.trim() && `«${m[`feedback_${lado}`]?.trim()}»`,
      !archivada && (repite !== null || nota) && (m[`feedback_${lado}_cliente`] ? "Lo dijo en su área" : "Lo apuntó el equipo"),
    ].filter(Boolean).join(" · ");
    if (repite !== null) lista.push({ fecha: cuando, tipo: repite ? "repite" : "no_repite", texto: repite ? `Acepta repetir con ${otra}` : `No quiere repetir con ${otra}`, detalle });
    else if (detalle) lista.push({ fecha: cuando, tipo: "opinion", texto: `Valoró su cita con ${otra}`, detalle });
    if (repiteOtra !== null) lista.push({ fecha: cuando, tipo: "opinion", texto: repiteOtra ? `${otra} acepta repetir` : `${otra} no quiere repetir` });
  }
  return lista.filter((x): x is Movimiento => !!x.fecha && Date.parse(x.fecha) <= ahora.getTime()).sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
}

/** Lo que está en el aire ahora mismo con esta persona. */
export function enElAire({ perfil, matches, rondas }: Pick<DatosMovimientos, "perfil" | "matches" | "rondas">, ahora = new Date()): string[] {
  const avisos = rondas.some((r) => r.estado === "abierta" && Date.parse(r.caduca_at) > ahora.getTime()) ? ["Tiene propuestas sin responder en su área"] : [];
  for (const m of matches) {
    const otra = otraDe(m, perfil.id), lado = m.perfil_a === perfil.id ? "a" : "b", suya = lado === "a" ? "b" : "a";
    if (m.estado === "cerrado" || m.estado === "continuan") continue;
    const pasada = !!m.fecha_cita && Date.parse(m.fecha_cita) <= ahora.getTime();
    if (m.fecha_cita && !pasada) avisos.push(`Tiene cita con ${otra} el ${new Date(m.fecha_cita).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}`);
    else if (!m.fecha_cita && m.propuesta_por) avisos.push(m.propuesta_por === perfil.id ? `Ha propuesto días a ${otra} y espera respuesta` : `${otra} le ha propuesto días y falta que elija`);
    else if (pasada && m[`quiere_repetir_${lado}`] === null) avisos.push(`Falta que diga si repite con ${otra}`);
    else if (pasada && m[`quiere_repetir_${lado}`] && m[`quiere_repetir_${suya}`]) avisos.push(`Los dos quieren repetir: falta aceptar otra cita con ${otra}`);
    else if (pasada && m[`quiere_repetir_${lado}`] && m[`quiere_repetir_${suya}`] === null) avisos.push(`Acepta repetir con ${otra}; falta la respuesta de la otra persona`);
  }
  return avisos;
}

/** El camino de una persona con un match, paso a paso; `fecha` null si aún no se ha hecho. Cada cita que repiten suma los suyos. */
export function recorridoMatch(m: MatchConPersonas, perfilId: string, correos: CorreoEnviado[], ahora = new Date()): { texto: string; fecha: string | null }[] {
  const lado = m.perfil_a === perfilId ? "a" : "b";
  const pasos = [
    { texto: "Match aprobado", fecha: m.created_at },
    { texto: "Avisado", fecha: m[`avisado_${lado}_at`] },
    { texto: "Informe de afinidad", fecha: m.informe_enviado_at },
  ];
  const hechas = citasDe([m], perfilId, ahora).hechas.reverse();
  for (const { match, cita } of hechas) {
    const n = cita > 1 ? ` ${cita}` : "";
    pasos.push(
      { texto: `Cita${n}`, fecha: match.fecha_cita },
      // Si contó cómo fue en su área, no hizo falta llamarle.
      { texto: `Feedback${n}`, fecha: match[`quiere_repetir_${lado}`] === null ? null : match[`llamado_${lado}_at`] ?? match.feedback_at ?? match.fecha_cita },
      { texto: `Informe de la cita${n}`, fecha: correos.find((c) => c.tipo === "informe_cita" && c.match_id === m.id && c.cita === cita)?.enviado_at ?? null },
    );
  }
  if (!hechas.some((h) => !h.archivada) && m.estado !== "cerrado") pasos.push({ texto: hechas.length ? `Cita ${hechas.length + 1}` : "Cita", fecha: null });
  return pasos;
}
