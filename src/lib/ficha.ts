// Ficha sencilla: qué toca hacer con cada persona y alta de la ficha a partir de su test DISC.
import type { TablesInsert } from "@/integrations/supabase/types";
import type { Cliente } from "@/types/admin";
import { CLAVES_CUESTIONARIO, errorCondiciones, normalizarCondiciones, type Condiciones } from "./condiciones";
import { edadCumplida, EDAD_MINIMA } from "./perfilDisc";

export type SituacionPago = "pagado" | "pendiente" | "solo_disc" | "sin_disc";

/** ¿Ha pagado o solo ha hecho el test? Cuenta un pago cobrado, no el plan: se le puede poner un plan antes de que pague. */
export const situacionPago = (p: Pick<Cliente, "plan" | "disc_perfil">, haPagado: boolean): SituacionPago =>
  haPagado ? "pagado" : p.plan ? "pendiente" : p.disc_perfil ? "solo_disc" : "sin_disc";

type DatosPaso = Pick<Cliente, "estado_cliente" | "disc_perfil" | "plan" | "sesiones_realizadas" | "proxima_cita" | "matches_abiertos" | "sugerencias_pendientes">;

/** Lo siguiente que hay que hacer con una persona, en una frase. */
export function siguientePaso(p: DatosPaso): string {
  if (p.estado_cliente === "baja") return "De baja: no se sugiere a nadie";
  if (p.estado_cliente === "pausado") return "En pausa";
  if (p.estado_cliente === "finalizado") return "Finalizado";
  if (!p.disc_perfil) return "Falta su test DISC";
  if (!p.plan) return "Contratar un plan";
  if (p.sesiones_realizadas === 0) return p.proxima_cita ? "Hacer la primera sesión" : "Programar la primera sesión";
  if (p.matches_abiertos > 0) return "Seguir su match";
  return p.sugerencias_pendientes > 0 ? "Revisar con quién encaja" : "Buscar con quién encaja";
}

/** Las sesiones que ya se han hecho, de la primera a la última; su posición es el número de sesión. */
export const sesionesHechas = <T extends { estado: string; fecha_hora: string }>(sesiones: T[]): T[] =>
  sesiones.filter((s) => s.estado === "realizada").sort((a, b) => Date.parse(a.fecha_hora) - Date.parse(b.fecha_hora));

/** Lo que se sabe de la persona por su test y lo imprescindible para poder buscarle pareja. */
export interface DatosFicha {
  nombre_completo: string;
  edad: string;
  genero: string;
  busca_genero: string;
  ciudad: string;
  zona: string;
  tipo_relacion: string;
  hijos: string;
  edad_min_busca: string;
  edad_max_busca: string;
  tabaco: string;
  alcohol: string;
  mascotas: string;
  condiciones: Condiciones;
}

interface TestDisc { name: string; email: string; telefono: string | null; genero: string | null; fecha_nacimiento: string | null }

const GENERO: Record<string, string> = { chica: "Mujer", chico: "Hombre" };

export function datosDesdeTest(t: TestDisc, hoy = new Date()): DatosFicha {
  const edad = t.fecha_nacimiento ? edadCumplida(t.fecha_nacimiento, hoy) : null;
  return {
    nombre_completo: t.name, edad: edad === null ? "" : String(edad), genero: t.genero ? GENERO[t.genero] ?? "Otro" : "", busca_genero: "",
    ciudad: "", zona: "", tipo_relacion: "", hijos: "", edad_min_busca: "", edad_max_busca: "", tabaco: "", alcohol: "", mascotas: "",
    condiciones: Object.fromEntries(CLAVES_CUESTIONARIO.map((c) => [c, { importancia: "igual", acepta: [] }])),
  };
}

const edadValida = (v: string) => /^\d+$/.test(v) && Number(v) >= EDAD_MINIMA && Number(v) <= 120;

/** Qué falta para poder crear la ficha, o null si está completa. */
export function errorFicha(d: DatosFicha): string | null {
  const vacio = ([
    ["nombre_completo", "el nombre"], ["genero", "el género"], ["busca_genero", "a quién busca"], ["ciudad", "la ciudad"], ["zona", "la provincia"],
    ["tipo_relacion", "el tipo de relación"], ["hijos", "su respuesta sobre hijos"], ["tabaco", "su respuesta sobre el tabaco"], ["alcohol", "su respuesta sobre el alcohol"], ["mascotas", "su respuesta sobre mascotas"],
  ] as const).find(([campo]) => !d[campo].trim());
  if (vacio) return `Falta ${vacio[1]}`;
  if (!edadValida(d.edad)) return `La edad tiene que ser de ${EDAD_MINIMA} años o más`;
  if (!edadValida(d.edad_min_busca) || !edadValida(d.edad_max_busca)) return `Indica el rango de edad que busca (desde ${EDAD_MINIMA})`;
  if (Number(d.edad_min_busca) > Number(d.edad_max_busca)) return "La edad mínima que busca no puede ser mayor que la máxima";
  return errorCondiciones(d.condiciones);
}

/**
 * Fila de `perfiles` lista para guardar. La base de datos la enlaza sola con el test de su email y copia su estilo (T10.5, F2.2).
 * Lo que solo pregunta el cuestionario largo queda vacío; las escalas de 1 a 5 son obligatorias y van al punto medio.
 */
export function fichaDesdeTest(t: TestDisc, d: DatosFicha): TablesInsert<"perfiles"> {
  return {
    nombre_completo: d.nombre_completo.trim(), email: t.email.trim(), telefono: t.telefono, disc_previo: true,
    edad: Number(d.edad), genero: d.genero, busca_genero: d.busca_genero, ciudad: d.ciudad.trim(), zona: d.zona,
    tipo_relacion: d.tipo_relacion, hijos: d.hijos, edad_min_busca: Number(d.edad_min_busca), edad_max_busca: Number(d.edad_max_busca),
    tabaco: d.tabaco, alcohol: d.alcohol, mascotas: d.mascotas, condiciones: normalizarCondiciones(d.condiciones),
    deseo_familia: 3, ambicion_profesional: 3, nivel_social: 3, estilo_vida_activo: 3, necesidad_independencia: 3,
    relacion_sana: "", aprendizaje_ultima_relacion: "", vida_en_10_anios: "",
  };
}
