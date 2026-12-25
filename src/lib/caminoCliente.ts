// El camino de cada cliente en Afín, paso a paso: qué ha hecho ya y qué le toca ahora.
import type { MatchConPersonas } from "@/hooks/admin/useMatches";
import type { Cliente, Sesion } from "@/types/admin";
import { citasDe, noRepiten, numeroCita, opinionesRecibidas, quierenRepetir } from "./citas";
import { NOMBRE_COLOR, type Color } from "./coloresDisc";
import { sesionesHechas } from "./ficha";

export const PASOS_CAMINO = [
  { id: "disc", titulo: "Test DISC" },
  { id: "pago", titulo: "Pago" },
  { id: "sesiones", titulo: "Sesiones" },
  { id: "match", titulo: "Match" },
  { id: "aviso", titulo: "Avisado" },
  { id: "informe", titulo: "Informe" },
  { id: "cita", titulo: "Cita" },
  { id: "repetir", titulo: "¿Repite?" },
] as const;
export type PasoId = (typeof PASOS_CAMINO)[number]["id"];

export type ClienteCamino = Pick<Cliente, "id" | "nombre_completo" | "foto_url" | "disc_perfil" | "estado_cliente" | "plan" | "sesiones_contratadas" | "created_at"> & {
  pagos: { estado: string; pagado_at: string | null; fecha: string }[];
};
type SesionCamino = Pick<Sesion, "perfil_id" | "fecha_hora" | "estado">;

export interface Camino {
  pasos: { id: PasoId; titulo: string; hecho: boolean; ahora: boolean; detalle: string | null }[];
  /** Lo que toca hacer con esta persona, en una frase. */
  siguiente: string;
  ahora: PasoId | null;
}

const dia = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
const cuantos = (n: number, uno: string, varios: string) => (n ? `${n} ${n === 1 ? uno : varios}` : null);

/** `matches`: los de esta persona, el último creado primero. Un paso hecho una vez sigue hecho aunque ahora toque repetirlo con otra persona. */
export function caminoDe(p: ClienteCamino, sesiones: SesionCamino[], matches: MatchConPersonas[], fecha = new Date()): Camino {
  const t = fecha.getTime();
  const lado = (m: MatchConPersonas) => (m.perfil_a === p.id ? "a" as const : "b" as const);
  const otra = (m: MatchConPersonas) => (lado(m) === "a" ? m.b : m.a)?.nombre_completo.split(" ")[0] ?? "su match";
  const pago = p.pagos.find((x) => x.estado === "pagado");
  const hechas = sesionesHechas(sesiones);
  const proxima = sesiones.filter((s) => s.estado === "programada" && Date.parse(s.fecha_hora) > t).map((s) => s.fecha_hora).sort()[0];
  const avisado = matches.map((m) => m[`avisado_${lado(m)}_at`] ?? m.presentado_at).find(Boolean);
  const informe = matches.map((m) => m.informe_enviado_at).find(Boolean);
  const citas = citasDe(matches, p.id, fecha).hechas;
  const respuesta = citas.find((c) => c.match[`quiere_repetir_${c.lado}`] !== null);

  const detalle: Record<PasoId, string | null> = {
    disc: p.disc_perfil ? NOMBRE_COLOR[p.disc_perfil as Color] ?? p.disc_perfil : null,
    pago: pago ? `${p.plan === "premium" ? "Premium" : p.plan ? "Esencial" : "Pagado"} · ${dia(pago.pagado_at ?? pago.fecha)}` : null,
    sesiones: hechas.length ? (p.sesiones_contratadas ? `${hechas.length} de ${p.sesiones_contratadas}` : cuantos(hechas.length, "hecha", "hechas")) : null,
    match: cuantos(matches.length, "aprobado", "aprobados"),
    aviso: avisado ? dia(avisado) : null,
    informe: informe ? dia(informe) : null,
    cita: cuantos(citas.length, "cita", "citas"),
    repetir: respuesta ? `${respuesta.match[`quiere_repetir_${respuesta.lado}`] ? "Sí" : "No"}, con ${otra(respuesta.match as MatchConPersonas)}` : null,
  };

  const toca = (): [PasoId | null, string] => {
    if (p.estado_cliente !== "activo") return [null, { baja: "De baja: no se le propone a nadie", pausado: "En pausa", finalizado: "Ha finalizado" }[p.estado_cliente]];
    if (!p.disc_perfil) return ["disc", "Falta su test DISC"];
    if (!pago) return ["pago", "Falta que contrate y pague su plan"];
    if (!hechas.length) return ["sesiones", proxima ? `Primera sesión el ${dia(proxima)}` : "Programar su primera sesión"];
    const juntos = matches.find((m) => m.estado === "continuan");
    if (juntos) return [null, `Continúa con ${otra(juntos)}`];
    const m = matches.find((x) => x.estado !== "cerrado");
    if (!m) return ["match", matches.length ? "Buscarle otra persona" : "Buscar con quién encaja"];
    const l = lado(m), suya = l === "a" ? "b" : "a", pasada = !!m.fecha_cita && Date.parse(m.fecha_cita) <= t;
    if (pasada || m.estado === "cita_realizada" || m.estado === "feedback_registrado") {
      if (quierenRepetir(m, fecha)) return ["repetir", `Los dos quieren repetir: aceptar otra cita con ${otra(m)}`];
      return ["repetir", m[`quiere_repetir_${l}`] === null ? `Preguntarle si repite con ${otra(m)}` : m[`quiere_repetir_${suya}`] === null ? `Falta la respuesta de ${otra(m)}` : `Cerrar o seguir con ${otra(m)}`];
    }
    if (m.fecha_cita) return ["cita", `Cita con ${otra(m)} el ${dia(m.fecha_cita)}`];
    if (!m[`avisado_${l}_at`] && !m.presentado_at) return ["aviso", `Avisarle de su match con ${otra(m)}`];
    if (!m.informe_enviado_at) return ["informe", `Enviar el informe de afinidad con ${otra(m)}`];
    return ["cita", `Poner día a su cita con ${otra(m)}`];
  };
  const [ahora, siguiente] = toca();
  return { ahora, siguiente, pasos: PASOS_CAMINO.map(({ id, titulo }) => ({ id, titulo, hecho: detalle[id] !== null, ahora: id === ahora, detalle: detalle[id] })) };
}

type Tono = "bien" | "mal" | "espera";

/** Cómo está ahora la pareja, en pocas palabras. */
function situacionPareja(m: MatchConPersonas, citas: number, t: number): [string, Tono] {
  if (m.estado === "continuan") return ["Siguen juntos", "bien"];
  if (noRepiten(m)) return ["No repiten", "mal"];
  if (m.estado === "cerrado") return [citas ? "Cerrado" : "Cerrado sin cita", "mal"];
  if (quierenRepetir(m, new Date(t))) return ["Los dos quieren repetir", "bien"];
  if (m.estado === "cita_realizada" || m.estado === "feedback_registrado") return ["Falta saber si repiten", "espera"];
  if (m.fecha_cita) return Date.parse(m.fecha_cita) > t ? [`Cita el ${dia(m.fecha_cita)}`, "espera"] : ["Falta confirmar si quedaron", "espera"];
  return [numeroCita(m) > 1 ? `Pendiente de su ${numeroCita(m)}.ª cita` : "Pendiente de cita", "espera"];
}

/** Los matches que se le han propuesto y cómo ha ido cada cita: lo que dijo ella y lo que dijo la otra persona. */
export function resumenParejas(matches: MatchConPersonas[], perfilId: string, fecha = new Date()) {
  const { hechas, media } = citasDe(matches, perfilId, fecha);
  const opinion = (m: MatchConPersonas, l: "a" | "b") => ({ nota: m[`valoracion_${l}`], comentario: m[`feedback_${l}`]?.trim() || null, repite: m[`quiere_repetir_${l}`] });
  return {
    citas: hechas.length, media, mediaRecibida: opinionesRecibidas(hechas).media,
    parejas: matches.map((m) => {
      const suyas = hechas.filter((c) => c.match.id === m.id);
      const [situacion, tono] = situacionPareja(m, suyas.length, fecha.getTime());
      return {
        id: m.id, propuesto: m.created_at, otra: m.perfil_a === perfilId ? m.b : m.a, situacion, tono,
        citas: suyas.map(({ match, cita, lado: l }) => ({ cita, fecha: match.fecha_cita, lugar: match.lugar, suya: opinion(match, l), otra: opinion(match, l === "a" ? "b" : "a") })),
      };
    }),
  };
}
export type ResumenParejas = ReturnType<typeof resumenParejas>;

const dados = (c: Camino) => c.pasos.filter((x) => x.hecho).length;

/** Los caminos de todos, los activos y los que van más avanzados primero, con la fecha de su última sesión hecha. */
export function caminosDe(clientes: ClienteCamino[], sesiones: SesionCamino[], matches: MatchConPersonas[], fecha = new Date()) {
  return clientes.map((cliente) => {
    const suyas = sesiones.filter((s) => s.perfil_id === cliente.id);
    const susMatches = matches.filter((m) => m.perfil_a === cliente.id || m.perfil_b === cliente.id);
    return {
      cliente, ultimaSesion: sesionesHechas(suyas).at(-1)?.fecha_hora ?? null,
      camino: caminoDe(cliente, suyas, susMatches, fecha),
      parejas: resumenParejas(susMatches, cliente.id, fecha),
    };
  }).sort((a, b) => Number(b.cliente.estado_cliente === "activo") - Number(a.cliente.estado_cliente === "activo") || dados(b.camino) - dados(a.camino) || Date.parse(b.cliente.created_at) - Date.parse(a.cliente.created_at));
}
export type FilaCamino = ReturnType<typeof caminosDe>[number];
