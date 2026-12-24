/**
 * F1 (PLAN_FLUJO_CLIENTE) · Condiciones de pareja: "Imprescindible / Preferible / Me da igual".
 *
 * Sin imports: lo usan el cuestionario (src/lib/condiciones.ts lo reexporta), el matching y las Edge Functions.
 * Se guarda en perfiles.condiciones (jsonb): { tabaco: { importancia, acepta: [...] }, ... }.
 *   - imprescindible → filtro duro en los dos sentidos (profileMatching.hardFilterReason).
 *   - preferible     → suma puntos en la dimensión "preferencias".
 *   - igual          → no cuenta.
 * Religión y política siguen además con sus preguntas antiguas (importa_religion / importa_politica = imprescindible).
 */

export type Importancia = "imprescindible" | "preferible" | "igual";
export type ClaveCondicion = "tabaco" | "alcohol" | "hijos" | "mascotas" | "religion" | "politica";
// type (no interface) para que encaje en el tipo Json de Supabase.
export type Condicion = { importancia: Importancia; acepta: string[] };
export type Condiciones = Partial<Record<ClaveCondicion, Condicion>>;

export const IMPORTANCIAS: { valor: Importancia; etiqueta: string }[] = [
  { valor: "imprescindible", etiqueta: "Imprescindible" },
  { valor: "preferible", etiqueta: "Preferible" },
  { valor: "igual", etiqueta: "Me da igual" },
];

export const MASCOTAS = ["Tengo", "No tengo, pero me gustan", "No me gustan", "Tengo alergia"];

/** Preguntas que admiten importancia. `opciones` son las respuestas posibles del otro (lo que se puede aceptar). */
export const PREGUNTAS_CONDICION: { clave: ClaveCondicion; etiqueta: string; pregunta: string; opciones: string[] }[] = [
  { clave: "tabaco", etiqueta: "Tabaco", pregunta: "¿Qué aceptas en tu pareja respecto al tabaco?", opciones: ["No", "Ocasional", "Sí"] },
  { clave: "alcohol", etiqueta: "Alcohol", pregunta: "¿Qué aceptas en tu pareja respecto al alcohol?", opciones: ["Nunca", "Ocasional", "Social", "Habitual"] },
  { clave: "hijos", etiqueta: "Hijos", pregunta: "¿Qué aceptas en tu pareja respecto a los hijos?", opciones: ["Tengo", "No tengo", "Quiero tener", "No quiero tener"] },
  { clave: "mascotas", etiqueta: "Mascotas", pregunta: "¿Qué aceptas en tu pareja respecto a las mascotas?", opciones: MASCOTAS },
  { clave: "religion", etiqueta: "Religión", pregunta: "¿Qué religión o creencia aceptas en tu pareja?", opciones: ["Cristianismo", "Catolicismo", "Islam", "Judaísmo", "Budismo", "Hinduismo", "Agnóstico", "Ateo", "Espiritual", "Otra"] },
  { clave: "politica", etiqueta: "Política", pregunta: "¿Qué ideología aceptas en tu pareja?", opciones: ["Derechas", "Izquierdas", "Centro"] },
];

/** Las que pregunta el cuestionario en el bloque nuevo (religión y política tienen ya su propio bloque). */
export const CLAVES_CUESTIONARIO: ClaveCondicion[] = ["tabaco", "alcohol", "hijos", "mascotas"];

const ETIQUETA = Object.fromEntries(PREGUNTAS_CONDICION.map((p) => [p.clave, p.etiqueta])) as Record<ClaveCondicion, string>;

/** Respuesta de una persona a cada pregunta, para compararla con lo que acepta la otra. */
export interface RespuestasCondicion {
  tabaco?: string | null; alcohol?: string | null; hijos?: string | null; mascotas?: string | null;
  religion?: string | null; ideologia?: string | null;
}
export function valorDe(p: RespuestasCondicion, clave: ClaveCondicion): string | null {
  const v = clave === "politica" ? p.ideologia : p[clave];
  return v?.trim() || null;
}

/** Religión que exige: la que eligió para su pareja o, si dijo que le importa mucho y no eligió ninguna, la suya. */
export const religionQuePide = (p: { importa_religion?: boolean | null; religion_pareja?: string | null; religion?: string | null }) =>
  (p.importa_religion && (p.religion_pareja || p.religion)) || null;

/** Ideología que exige en su pareja. */
export const politicaQuePide = (p: { importa_politica?: boolean | null; politica_pareja?: string | null }) =>
  (p.importa_politica && p.politica_pareja) || null;

/** No quiere hijos, pero ha marcado que acepta a quien ya los tiene. */
export const aceptaQueTengaHijos = (p: { condiciones?: unknown }) => !!normalizarCondiciones(p.condiciones).hijos?.acepta.includes("Tengo");

/** Quien no quiere hijos choca con quien quiere tenerlos y con quien ya los tiene, salvo que haya marcado que esto lo acepta. */
export const chocaPorHijos = (quien: { hijos?: string | null; condiciones?: unknown }, hijosDelOtro: string | null | undefined) =>
  quien.hijos === "No quiero tener" && (hijosDelOtro === "Quiero tener" || (hijosDelOtro === "Tengo" && !aceptaQueTengaHijos(quien)));

/** Limpia lo que llega de la BD o del formulario: claves conocidas, importancia válida y solo opciones existentes. */
export function normalizarCondiciones(raw: unknown): Condiciones {
  const res: Condiciones = {};
  if (!raw || typeof raw !== "object") return res;
  for (const { clave, opciones } of PREGUNTAS_CONDICION) {
    const c = (raw as Record<string, unknown>)[clave] as Partial<Condicion> | undefined;
    if (!c || !IMPORTANCIAS.some((i) => i.valor === c.importancia)) continue;
    const acepta = Array.isArray(c.acepta) ? [...new Set(c.acepta.filter((x): x is string => typeof x === "string" && opciones.includes(x)))] : [];
    // Exigir algo sin decir qué no tiene sentido: se trata como "me da igual".
    res[clave] = c.importancia !== "igual" && acepta.length ? { importancia: c.importancia!, acepta } : { importancia: "igual", acepta: [] };
  }
  return res;
}

/** Error del formulario, o null si está bien. Toda pregunta del bloque necesita importancia y, si cuenta, al menos una opción. */
export function errorCondiciones(c: Condiciones, claves: ClaveCondicion[] = CLAVES_CUESTIONARIO): string | null {
  for (const clave of claves) {
    const cond = c[clave];
    if (!cond) return `Indica cuánto te importa: ${ETIQUETA[clave].toLowerCase()}`;
    if (cond.importancia !== "igual" && cond.acepta.length === 0) return `Marca qué aceptas en tu pareja: ${ETIQUETA[clave].toLowerCase()}`;
    const opciones = PREGUNTAS_CONDICION.find((p) => p.clave === clave)!.opciones;
    if (cond.importancia !== "igual" && cond.acepta.length === opciones.length)
      return `En ${ETIQUETA[clave].toLowerCase()} aceptas todas las opciones: marca "Me da igual"`;
  }
  return null;
}

/**
 * Condiciones de `quien` que incumple `otro`. Sin dato del otro (perfiles antiguos, p. ej. mascotas) no se cuenta como
 * incumplida: se devuelve aparte en `sinDato` para avisar a la psicóloga.
 */
export function incumplidas(quien: { condiciones?: unknown }, otro: RespuestasCondicion, importancia: Exclude<Importancia, "igual">) {
  const conds = normalizarCondiciones(quien.condiciones);
  const fallan: { clave: ClaveCondicion; etiqueta: string; valor: string }[] = [];
  const sinDato: ClaveCondicion[] = [];
  const cumplen: ClaveCondicion[] = [];
  for (const [clave, c] of Object.entries(conds) as [ClaveCondicion, Condicion][]) {
    if (c.importancia !== importancia) continue;
    const valor = valorDe(otro, clave);
    if (!valor) sinDato.push(clave);
    else if (!c.acepta.includes(valor)) fallan.push({ clave, etiqueta: ETIQUETA[clave], valor });
    else cumplen.push(clave);
  }
  return { fallan, sinDato, cumplen };
}

export const etiquetaCondicion = (clave: ClaveCondicion) => ETIQUETA[clave];

/** Resumen legible para la ficha y el contexto de la IA: "Tabaco: imprescindible (No)". */
export function describirCondiciones(raw: unknown): string[] {
  return (Object.entries(normalizarCondiciones(raw)) as [ClaveCondicion, Condicion][])
    .filter(([, c]) => c.importancia !== "igual")
    .map(([clave, c]) => `${ETIQUETA[clave]}: ${c.importancia} (${c.acepta.join(", ")})`);
}
