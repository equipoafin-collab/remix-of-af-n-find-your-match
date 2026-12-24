import type { TablesInsert } from "@/integrations/supabase/types";
import type { Cliente, MatchEstado } from "@/types/admin";
import { citasAnteriores } from "./citas";

// En el orden del flujo (sección 3.1). El informe es opcional: con plan Esencial se pasa de propuesto a la cita.
export const ESTADO_MATCH: Record<MatchEstado, { label: string; color: string }> = {
  propuesto: { label: "Propuesto", color: "bg-slate-50 text-slate-700 border-slate-200" },
  informe_enviado: { label: "Informe enviado", color: "bg-blue-50 text-blue-700 border-blue-200" },
  cita_agendada: { label: "Cita agendada", color: "bg-amber-50 text-amber-700 border-amber-200" },
  cita_realizada: { label: "Cita realizada", color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  feedback_registrado: { label: "Feedback registrado", color: "bg-violet-50 text-violet-700 border-violet-200" },
  continuan: { label: "Continúan", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cerrado: { label: "Cerrado", color: "bg-muted text-muted-foreground border-border" },
};

// Estados a los que solo se llega con la cita agendada.
const CON_CITA: MatchEstado[] = ["cita_agendada", "cita_realizada", "feedback_registrado", "continuan"];

/**
 * T9.1 · Embudo de Matches Aprobados: todos empiezan propuestos; "con cita" los que llegaron a agendarla
 * (también los cerrados después, que conservan la fecha); "continúan" los que siguen viéndose.
 */
export function embudoMatches(matches: { estado: MatchEstado; fecha_cita: string | null; citas_anteriores?: unknown }[]) {
  return {
    propuestos: matches.length,
    conCita: matches.filter((m) => m.fecha_cita || CON_CITA.includes(m.estado) || citasAnteriores(m).length).length,
    continuan: matches.filter((m) => m.estado === "continuan").length,
  };
}

/** T18.1 · Motivos que leen los dos clientes al presentarles el match (CHECK en la base de datos). */
export const MAX_MOTIVOS_CLIENTE = 5;
export const MAX_LARGO_MOTIVO = 160;

/** Un motivo por línea: sin vacíos ni repetidos, recortados y como mucho MAX_MOTIVOS_CLIENTE. */
export function limpiarMotivos(texto: string) {
  const motivos = texto.split("\n").map((m) => m.trim().slice(0, MAX_LARGO_MOTIVO)).filter(Boolean);
  return [...new Set(motivos)].slice(0, MAX_MOTIVOS_CLIENTE);
}

/**
 * T6.6 · Match creado a mano por la psicóloga desde la ficha (sin sugerencia): se presenta ya en el área de los dos
 * y, si trae fecha, con la cita agendada. `fechaCita` en ISO.
 */
export function nuevoMatchManual(m: { perfilA: string; perfilB: string; motivos: string[]; fechaCita: string | null; lugar: string }, ahora = new Date()): TablesInsert<"matches"> {
  return {
    perfil_a: m.perfilA,
    perfil_b: m.perfilB,
    motivos_cliente: m.motivos,
    presentado_at: ahora.toISOString(),
    ...(m.fechaCita && { estado: "cita_agendada" as const, fecha_cita: m.fechaCita, lugar: m.lugar.trim() || null }),
  };
}

/** F6.1 · Lo que conviene saber de alguien antes de crearle un match a mano; null si no hay nada que avisar. */
export function avisoPersona(p: Pick<Cliente, "estado_cliente" | "con_area">): string | null {
  switch (p.estado_cliente) {
    case "baja": return "está de baja. No le presentes a nadie mientras no vuelva.";
    case "finalizado": return "ha finalizado (terminó su plan o encontró pareja). Confirma antes que quiere conocer a alguien.";
    case "pausado": return "está en pausa. Confirma antes que quiere conocer a alguien.";
    default: return p.con_area ? null : "aún no tiene área (le falta el plan pagado): lo verá cuando lo tenga.";
  }
}

/** ISO → valor de <input type="datetime-local"> en hora local. */
export const aLocal = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

/** T6.6 · Aviso al cliente de su match nuevo. Sin el nombre del otro ni nada sensible: un correo lo puede leer cualquiera. */
export function avisoNuevoMatch(nombreCompleto: string, enlace: string, conCita: boolean) {
  const nombre = nombreCompleto.trim().split(/\s+/)[0];
  return `Hola, ${nombre}:\n\nTenemos una persona que encaja contigo${conCita ? " y ya tenéis una cita" : ""}. Entra en tu área para ver quién es y por qué creemos que encajáis:\n${enlace}\n\nUn saludo,\nAfín`;
}

/**
 * Sugerencias por aprobar, una por pareja (la de más puntuación si se sugieren el uno al otro) y sin las parejas ya
 * decididas: las que tienen match o las rechazadas desde el otro lado. Vienen ordenadas de mejor a peor.
 */
export function parejasPorAprobar<S extends { perfil_id: string; candidato_id: string }>(sugerencias: S[], decididas: (readonly [string, string])[]) {
  const clave = (a: string, b: string) => [a, b].sort().join(":");
  const vistas = new Set(decididas.map(([a, b]) => clave(a, b)));
  return sugerencias.filter((s) => {
    const k = clave(s.perfil_id, s.candidato_id);
    return !vistas.has(k) && !!vistas.add(k);
  });
}

/** Mensaje para mandar el informe de afinidad: con el enlace si lo ve en su área; sin él, va el PDF adjunto. */
export function avisoInforme(nombreCompleto: string, enlace?: string) {
  const nombre = nombreCompleto.trim().split(/\s+/)[0];
  return `Hola, ${nombre}:\n\nYa tenéis vuestro informe de afinidad: lo que os une, lo que conviene tener en cuenta y preguntas para vuestra cita. ${enlace ? `Lo tienes en tu área:\n${enlace}` : "Te lo adjunto en PDF."}\n\nUn saludo,\nAfín`;
}

/** Qué se ha hecho ya con un match aprobado. Con cita puesta, o si repiten, los dos ya saben el uno del otro. */
export function pasosMatch(m: { avisado_a_at: string | null; avisado_b_at: string | null; informe_enviado_at: string | null; fecha_cita: string | null; citas_anteriores?: unknown }) {
  const seConocen = !!m.fecha_cita || citasAnteriores(m).length > 0;
  return { avisados: seConocen ? 2 : [m.avisado_a_at, m.avisado_b_at].filter(Boolean).length, informe: !!m.informe_enviado_at };
}
