// T16.1 · Las respuestas del cuestionario (/perfil) tal como las ve el cliente en su área: por los pasos del
// cuestionario y con sus mismas preguntas. Solo lo que devuelve mi_perfil(): nada del CRM.
import type { Perfil } from "@/types/admin";
import { CLAVES_CUESTIONARIO, errorCondiciones, MASCOTAS, normalizarCondiciones, type Condiciones } from "./condiciones";
import type { DiscType } from "./disc";
import { MAX_VALORES, PROVINCIAS, VALORES_IMPORTANTES } from "./preguntasClave";

/** Columnas de perfiles que devuelve mi_perfil(): las mismas que su lista en la última migración que la define (lo comprueba un test). */
export const CAMPOS_MI_PERFIL = [
  "nombre_completo", "email", "telefono", "edad", "ciudad", "zona", "acepta_otras_zonas", "estatura", "peso", "genero",
  "foto_url", "tipo_relacion", "busca_genero", "hijos", "tabaco", "edad_min_busca", "edad_max_busca", "importa_vestir",
  "estilo_vestir", "estilo_vestir_pareja", "importa_politica", "politica_pareja", "tiene_tatuajes", "tatuajes_pareja",
  "religion", "importa_religion", "religion_pareja", "ideologia", "alcohol", "desea_casarse", "valores_importantes",
  "deseo_familia", "ambicion_profesional", "nivel_social", "estilo_vida_activo", "necesidad_independencia", "conflicto",
  "sentirse_querido", "relacion_sana", "fin_de_semana", "hobbies", "aprendizaje_ultima_relacion", "vida_en_10_anios",
  "disc_respuestas", "mascotas", "condiciones",
] as const satisfies readonly (keyof Perfil)[];

/** Lo que devuelve mi_perfil(). */
export type MiPerfil = Omit<Pick<Perfil, (typeof CAMPOS_MI_PERFIL)[number]>, "disc_respuestas"> & {
  disc_respuestas: Record<string, DiscType> | null;
};

export interface Campo {
  etiqueta: string;
  valor: (p: MiPerfil) => string | number | null | undefined;
  /** Escala de 1 a 5. */
  escala?: boolean;
}

const siNo = (v: boolean | null) => (v == null ? null : v ? "Sí" : "No");
const lista = (v: string[] | null) => (v?.length ? v.join(", ") : null);
const con = (v: number | null, unidad: string) => (v ? `${v} ${unidad}` : null);

export const SECCIONES_PERFIL: { titulo: string; campos: Campo[] }[] = [
  {
    titulo: "Datos básicos",
    campos: [
      { etiqueta: "Nombre completo", valor: (p) => p.nombre_completo },
      { etiqueta: "Email", valor: (p) => p.email },
      { etiqueta: "Teléfono", valor: (p) => p.telefono },
      { etiqueta: "Edad", valor: (p) => con(p.edad, "años") },
      { etiqueta: "Ciudad", valor: (p) => p.ciudad },
      { etiqueta: "Provincia", valor: (p) => p.zona },
      { etiqueta: "¿Aceptas personas de otras provincias?", valor: (p) => siNo(p.acepta_otras_zonas) },
      { etiqueta: "Estatura", valor: (p) => con(p.estatura, "cm") },
      { etiqueta: "Peso", valor: (p) => con(p.peso, "kg") },
      { etiqueta: "¿Cuál es tu género?", valor: (p) => p.genero },
    ],
  },
  {
    titulo: "Lo que buscas",
    campos: [
      { etiqueta: "¿Qué tipo de relación buscas?", valor: (p) => p.tipo_relacion },
      { etiqueta: "¿A quién buscas?", valor: (p) => p.busca_genero },
      { etiqueta: "Rango de edad que buscas", valor: (p) => (p.edad_min_busca && p.edad_max_busca ? `De ${p.edad_min_busca} a ${p.edad_max_busca} años` : null) },
      { etiqueta: "Hijos", valor: (p) => p.hijos },
      { etiqueta: "Tabaco", valor: (p) => p.tabaco },
    ],
  },
  {
    titulo: "Preferencias",
    campos: [
      { etiqueta: "¿Te importa la forma de vestir?", valor: (p) => siNo(p.importa_vestir) },
      { etiqueta: "¿Cómo te gusta vestirte normalmente?", valor: (p) => p.estilo_vestir },
      { etiqueta: "¿Cómo te gustaría que se vistiera tu pareja?", valor: (p) => p.estilo_vestir_pareja },
      { etiqueta: "¿Te importa la ideología política de tu pareja?", valor: (p) => siNo(p.importa_politica) },
      { etiqueta: "¿Qué ideales te gustaría que tuviera tu pareja?", valor: (p) => p.politica_pareja },
      { etiqueta: "¿Cómo describirías tu ideología?", valor: (p) => p.ideologia },
      { etiqueta: "¿Tienes tatuajes?", valor: (p) => siNo(p.tiene_tatuajes) },
      { etiqueta: "¿Te gustaría que tu pareja tuviera tatuajes?", valor: (p) => p.tatuajes_pareja },
      { etiqueta: "¿Cuál es tu religión o creencia?", valor: (p) => p.religion },
      { etiqueta: "¿Te importa que tu pareja comparta tu religión?", valor: (p) => siNo(p.importa_religion) },
      { etiqueta: "¿Qué religión prefieres en tu pareja?", valor: (p) => p.religion_pareja },
      { etiqueta: "¿Cuál es tu relación con el alcohol?", valor: (p) => p.alcohol },
      { etiqueta: "¿Deseas casarte?", valor: (p) => p.desea_casarse },
      { etiqueta: "¿Cuál es tu relación con las mascotas?", valor: (p) => p.mascotas },
    ],
  },
  {
    titulo: "Escala de valores",
    campos: [
      { etiqueta: "¿Qué valores son más importantes para ti?", valor: (p) => lista(p.valores_importantes) },
      { etiqueta: "Deseo de formar familia", valor: (p) => p.deseo_familia, escala: true },
      { etiqueta: "Ambición profesional", valor: (p) => p.ambicion_profesional, escala: true },
      { etiqueta: "Nivel social", valor: (p) => p.nivel_social, escala: true },
      { etiqueta: "Estilo de vida activo", valor: (p) => p.estilo_vida_activo, escala: true },
      { etiqueta: "Necesidad de independencia", valor: (p) => p.necesidad_independencia, escala: true },
    ],
  },
  {
    titulo: "Perfil emocional",
    campos: [
      { etiqueta: "En un conflicto tiendo a…", valor: (p) => lista(p.conflicto) },
      { etiqueta: "Para sentirme querido/a necesito…", valor: (p) => lista(p.sentirse_querido) },
    ],
  },
  {
    titulo: "Reflexiones",
    campos: [
      { etiqueta: "¿Qué significa para ti una relación sana?", valor: (p) => p.relacion_sana },
      { etiqueta: "¿Cómo sería un fin de semana normal para ti?", valor: (p) => p.fin_de_semana },
      { etiqueta: "¿Cuáles son tus hobbies e intereses?", valor: (p) => p.hobbies },
      { etiqueta: "¿Qué aprendiste de tu última relación?", valor: (p) => p.aprendizaje_ultima_relacion },
      { etiqueta: "¿Cómo te ves dentro de 10 años?", valor: (p) => p.vida_en_10_anios },
    ],
  },
];

/** Los campos con respuesta, con su valor (las preguntas que no contestó no se enseñan). */
export function respondidos(campos: Campo[], p: MiPerfil) {
  return campos
    .map((c) => ({ ...c, v: c.valor(p) }))
    .filter((c): c is Campo & { v: string | number } => c.v !== null && c.v !== undefined && String(c.v).trim() !== "");
}

/** T16.2 · Lo que el cliente puede cambiar desde su área: la misma lista que actualizar_mi_perfil (lo comprueba un test). */
export const CAMPOS_EDITABLES = ["zona", "acepta_otras_zonas", "edad_min_busca", "edad_max_busca", "valores_importantes", "hobbies"] as const;

export type Preferencias = Pick<MiPerfil, (typeof CAMPOS_EDITABLES)[number]>;

/** El primer problema de las preferencias, con las mismas reglas que actualizar_mi_perfil; null si valen. */
export function errorPreferencias(p: Preferencias): string | null {
  if (!p.zona || !PROVINCIAS.includes(p.zona)) return "Elige una provincia de la lista";
  const { edad_min_busca: min, edad_max_busca: max } = p;
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 18 || max > 99 || min > max) {
    return "La edad que buscas va de 18 a 99 y la mínima no puede pasar de la máxima";
  }
  const valores = p.valores_importantes ?? [];
  if (!valores.length || valores.length > MAX_VALORES || new Set(valores).size < valores.length || valores.some((v) => !VALORES_IMPORTANTES.includes(v))) {
    return `Elige de 1 a ${MAX_VALORES} valores de la lista`;
  }
  if (!p.hobbies?.trim() || p.hobbies.trim().length > 1000) return "Cuéntanos tus aficiones (hasta 1.000 caracteres)";
  return null;
}

/** F1 · Lo otro que puede cambiar desde su área, en su propio formulario: también en la lista de actualizar_mi_perfil. */
export const CAMPOS_CONDICIONES = ["mascotas", "condiciones"] as const;

export type MisCondiciones = { mascotas: string | null; condiciones: Condiciones };

/** Lo guardado, con "me da igual" en lo que no haya respondido (fichas anteriores a F1): así el matching no cambia hasta que elija. */
export function misCondiciones(p: Pick<MiPerfil, (typeof CAMPOS_CONDICIONES)[number]>): MisCondiciones {
  const guardadas = normalizarCondiciones(p.condiciones);
  return {
    mascotas: p.mascotas,
    condiciones: Object.fromEntries(CLAVES_CUESTIONARIO.map((c) => [c, guardadas[c] ?? { importancia: "igual", acepta: [] }])),
  };
}

/** El primer problema de sus condiciones, con las mismas reglas que actualizar_mi_perfil; null si valen. */
export function errorMisCondiciones(m: MisCondiciones): string | null {
  if (!m.mascotas || !MASCOTAS.includes(m.mascotas)) return "Indica tu relación con las mascotas";
  return errorCondiciones(m.condiciones);
}
