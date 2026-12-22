// Perfil DISC del cuestionario (/perfil): textos de cada tipo y cálculo del tipo principal, secundario y porcentajes.
// Lo usan el informe del final del cuestionario y el perfil del área del cliente (T16.1), con su PDF (generateDiscPdf).
// Los textos se dirigen siempre a la persona (tuteo), en lenguaje de calle, y hablan de querer: nunca usamos el verbo amar.

import { DISC_TEXTOS, porcentajesEnteros, type DiscType, type TextosDisc } from "../../supabase/functions/_shared/discTextos";

export { nombreArchivoPdfDisc, porcentajesEnteros } from "../../supabase/functions/_shared/discTextos";
export type { DiscType };

export const DISC_META: Record<DiscType, TextosDisc & { emoji: string; bg: string; text: string; gradient: string; ring: string }> = {
  D: { ...DISC_TEXTOS.D, emoji: "🎯", bg: "bg-red-50", text: "text-red-700", gradient: "from-red-500 to-red-600", ring: "ring-red-400" },
  I: { ...DISC_TEXTOS.I, emoji: "🥂", bg: "bg-amber-50", text: "text-amber-700", gradient: "from-amber-400 to-amber-500", ring: "ring-amber-400" },
  S: { ...DISC_TEXTOS.S, emoji: "🏡", bg: "bg-emerald-50", text: "text-emerald-700", gradient: "from-emerald-500 to-emerald-600", ring: "ring-emerald-400" },
  C: { ...DISC_TEXTOS.C, emoji: "🧭", bg: "bg-blue-50", text: "text-blue-700", gradient: "from-blue-500 to-blue-600", ring: "ring-blue-400" },
};

export interface DiscResult {
  respuestas: Record<number, DiscType>;
  perfil: string;
  scores: Record<DiscType, number>;
}

/** Puntuación y tipo principal a partir de las respuestas del cuestionario (/perfil). Empates en el orden D, I, S, C. */
export function calculateDisc(answers: Record<number, DiscType>): DiscResult {
  const scores: Record<DiscType, number> = { D: 0, I: 0, S: 0, C: 0 };
  Object.values(answers).forEach((d) => {
    scores[d]++;
  });
  const dominant = (Object.entries(scores) as [DiscType, number][])
    .sort((a, b) => b[1] - a[1])[0][0];
  return { respuestas: answers, perfil: dominant, scores };
}

/**
 * Tipo principal, secundario y porcentaje entero de cada uno (suman 100) a partir de las puntuaciones (respuestas de cada letra).
 * Empates en el orden D, I, S, C (como calculateDisc). Sin puntuaciones: D e I al 0 %.
 */
export function resumenDisc(scores: Record<DiscType, number> | null) {
  const orden = scores ? (Object.entries(scores) as [DiscType, number][]).sort((a, b) => b[1] - a[1]) : [];
  return {
    primary: orden[0]?.[0] ?? ("D" as DiscType),
    secondary: orden[1]?.[0] ?? ("I" as DiscType),
    percents: porcentajesEnteros(scores ?? { D: 0, I: 0, S: 0, C: 0 }),
  };
}

const normalizarEmail = (email: string) => email.trim().toLowerCase();

/**
 * T10.5 · Cada test con la ficha de su email. La base de datos enlaza la ficha con el test más reciente;
 * si la persona repitió el test, los anteriores llevan a la misma ficha.
 */
export function conFicha<T extends { email: string; perfiles: { id: string }[] }>(tests: T[]) {
  const fichas = new Map<string, string>();
  for (const t of tests) if (t.perfiles[0]) fichas.set(normalizarEmail(t.email), t.perfiles[0].id);
  return tests.map((t) => ({ ...t, ficha: fichas.get(normalizarEmail(t.email)) ?? null }));
}
