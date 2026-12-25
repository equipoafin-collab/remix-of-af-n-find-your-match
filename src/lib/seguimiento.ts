// Seguimiento: en qué paso está cada pareja, desde que se propone el match hasta saber si continúan.
import type { MatchConPersonas } from "@/hooks/admin/useMatches";
import { citasAnteriores, citasPorInformar, noRepiten, numeroCita } from "./citas";
import { pasosMatch } from "./matches";

export const PASOS_SEGUIMIENTO = [
  { id: "propuesto", titulo: "Match propuesto" },
  { id: "informe", titulo: "Informe de afinidad" },
  { id: "agendada", titulo: "Cita agendada" },
  { id: "realizada", titulo: "Cita realizada" },
  { id: "llamada", titulo: "Llamada tras la cita" },
  { id: "postcita", titulo: "Informe postcita" },
  { id: "final", titulo: "¿Continúan?" },
] as const;
export type PasoSeguimiento = (typeof PASOS_SEGUIMIENTO)[number]["id"];

type Enviado = { match_id: string | null; perfil_id: string; cita: number };
export type InformePendiente = ReturnType<typeof citasPorInformar<MatchConPersonas>>[number];

export interface FilaSeguimiento {
  clave: string;
  match: MatchConPersonas;
  cita: number;
  pasos: { id: PasoSeguimiento; titulo: string; hecho: boolean; ahora: boolean; detalle: string | null }[];
  /** El paso pendiente; null si ya han terminado. */
  ahora: PasoSeguimiento | null;
  siguiente: string;
  /** No hay nada que hacer hasta que llegue el día de la cita. */
  espera: boolean;
  informe: InformePendiente | null;
}

const dia = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
const nombre = (p: MatchConPersonas["a"]) => p?.nombre_completo.trim().split(/\s+/)[0] ?? "la otra persona";

function filaDe(m: MatchConPersonas, cita: number, archivada: boolean, informe: InformePendiente | null, enviados: Enviado[], t: number): FilaSeguimiento {
  const [a, b] = [nombre(m.a), nombre(m.b)];
  const pasada = !!m.fecha_cita && Date.parse(m.fecha_cita) <= t;
  const cerrado = !archivada && m.estado === "cerrado", continuan = !archivada && m.estado === "continuan";
  const respuestas = [m.quiere_repetir_a, m.quiere_repetir_b].filter((x) => typeof x === "boolean").length;
  const { avisados } = pasosMatch(m);
  const realizada = archivada || m.estado === "cita_realizada" || m.estado === "feedback_registrado" || (continuan && !!m.fecha_cita) || (pasada && (cerrado || respuestas > 0));
  const informados = [m.perfil_a, m.perfil_b].filter((id) => enviados.some((e) => e.match_id === m.id && e.cita === cita && e.perfil_id === id)).length;

  const hechos: Record<PasoSeguimiento, string | null> = {
    propuesto: avisados === 2 ? dia(m.created_at) : null,
    informe: m.informe_enviado_at ? dia(m.informe_enviado_at) : null,
    agendada: m.fecha_cita ? dia(m.fecha_cita) : realizada ? "Sin fecha" : null,
    realizada: realizada ? "Quedaron" : null,
    llamada: respuestas === 2 ? "Los dos" : null,
    postcita: informados === 2 ? "Enviado" : null,
    final: continuan ? "Sí, continúan" : cerrado || noRepiten(m) ? "No continúan" : archivada ? `Sí: ${cita + 1}.ª cita` : null,
  };

  const toca = (): [PasoSeguimiento | null, string] => {
    if (!archivada && !cerrado && !continuan) {
      if (avisados < 2) return ["propuesto", avisados ? "Falta avisar a una de las dos personas" : "Avisar a los dos de que tienen un match"];
      if (!realizada && !pasada) {
        if (!m.informe_enviado_at && numeroCita(m) === 1) return ["informe", "Enviar el informe de afinidad a los dos"];
        if (!m.fecha_cita) {
          if (!m.propuesta_por) return ["agendada", cita > 1 ? `Repiten: poner día a su ${cita}.ª cita` : "Poner día a la cita"];
          const [propone, elige] = m.propuesta_por === m.perfil_a ? [a, b] : [b, a];
          return ["agendada", `${propone} ha propuesto días: falta que ${elige} elija`];
        }
        return ["realizada", `Quedan el ${new Date(m.fecha_cita).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}`];
      }
      if (!realizada) return ["realizada", "La fecha ya ha pasado: confirma si quedaron"];
      if (respuestas < 2) return ["llamada", respuestas ? `Llamar a ${m.quiere_repetir_a === null ? a : b}` : "Llamar a los dos para saber cómo fue"];
    }
    if (informe) return ["postcita", informe.faltan.length === 1 ? "Falta enviar el informe de la cita a uno" : "Enviar a los dos el informe de la cita"];
    if (hechos.final) return [null, hechos.final];
    return ["final", "Los dos repiten: decide si les das otra cita o continúan por su cuenta"];
  };
  const [ahora, siguiente] = toca();
  // Lo que se quedó sin hacer y ya no toca: no es algo pendiente.
  const saltado = (id: PasoSeguimiento) => id !== ahora && (id === "informe" ? realizada || pasada : cerrado || continuan);
  return {
    clave: `${m.id}:${cita}`, match: m, cita, ahora, siguiente, informe, espera: ahora === "realizada" && !pasada,
    pasos: PASOS_SEGUIMIENTO.map(({ id, titulo }) => ({ id, titulo, hecho: hechos[id] !== null, ahora: id === ahora, detalle: hechos[id] ?? (saltado(id) ? "No se hizo" : null) })),
  };
}

/**
 * Una fila por pareja con su cita actual, y otra por cada cita anterior a la que aún le falte el informe.
 * Lo pendiente, junto por paso y lo más antiguo antes; al final, quienes solo esperan al día de su cita.
 */
export function seguimiento(matches: MatchConPersonas[], enviados: Enviado[], ahora = new Date()) {
  const porInformar = citasPorInformar(matches, enviados, ahora);
  const filas = matches.flatMap((m) => {
    const suyos = porInformar.filter((p) => p.match.id === m.id), actual = numeroCita(m);
    return [
      ...suyos.filter((p) => p.cita <= citasAnteriores(m).length).map((p) => filaDe(p.match, p.cita, true, p, enviados, ahora.getTime())),
      filaDe(m, actual, false, suyos.find((p) => p.cita === actual) ?? null, enviados, ahora.getTime()),
    ];
  });
  const orden = (f: FilaSeguimiento) => (f.espera ? PASOS_SEGUIMIENTO.length : PASOS_SEGUIMIENTO.findIndex((p) => p.id === f.ahora));
  const cuando = (f: FilaSeguimiento) => Date.parse(f.match.fecha_cita ?? f.match.created_at);
  return {
    pendientes: filas.filter((f) => f.ahora).sort((x, y) => orden(x) - orden(y) || cuando(x) - cuando(y)),
    terminadas: filas.filter((f) => !f.ahora).sort((x, y) => cuando(y) - cuando(x)),
  };
}

export type ColumnaTablero = PasoSeguimiento;
/** En qué columna va: con el día puesto sigue en «Cita agendada» hasta que llega; las terminadas, en la última. */
export const columnaDe = (f: FilaSeguimiento): ColumnaTablero => (f.espera ? "agendada" : f.ahora ?? "final");
