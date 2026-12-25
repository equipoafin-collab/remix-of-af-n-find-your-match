// Lo innegociable de cada persona (lo que el matching usa como filtro) y si la otra lo cumple, para enseñarlo en el panel.
// Las reglas son las de supabase/functions/_shared/profileMatching.ts (hardFilterReason).
import type { Perfil } from "@/types/admin";
import { aceptaQueTengaHijos, chocaPorHijos, normalizarCondiciones, politicaQuePide, PREGUNTAS_CONDICION, religionQuePide, valorDe, type ClaveCondicion } from "./condiciones";

export type PersonaInnegociable = Pick<Perfil,
  "condiciones" | "tabaco" | "alcohol" | "hijos" | "mascotas" | "religion" | "ideologia" |
  "importa_religion" | "religion_pareja" | "importa_politica" | "politica_pareja">;

export interface Innegociable {
  id: string;
  clave: ClaveCondicion;
  etiqueta: string;
  /** Lo que acepta, para leerlo: «que no fume». */
  texto: string;
  /** Respuestas de la otra persona que valen. */
  acepta: (valor: string) => boolean;
}

// «Tabaco: No» no se entendería.
const TABACO: Record<string, string> = { No: "que no fume", Ocasional: "que fume a veces", Sí: "que fume" };

export const textoAcepta = (clave: ClaveCondicion, acepta: string[]) =>
  acepta.map((v) => (clave === "tabaco" ? TABACO[v] ?? v : v)).join(" / ");

export function innegociablesDe(p: PersonaInnegociable): Innegociable[] {
  const condiciones = normalizarCondiciones(p.condiciones);
  const lista: Innegociable[] = PREGUNTAS_CONDICION.flatMap(({ clave, etiqueta }) => {
    const c = condiciones[clave];
    return c?.importancia === "imprescindible"
      ? [{ id: clave, clave, etiqueta, texto: textoAcepta(clave, c.acepta), acepta: (v: string) => c.acepta.includes(v) }] : [];
  });
  // Las preguntas antiguas de religión y política, y el choque de hijos, que el matching también excluye.
  const religion = religionQuePide(p), politica = politicaQuePide(p);
  if (religion) lista.push({ id: "religion_pareja", clave: "religion", etiqueta: "Religión", texto: religion, acepta: (v) => v === religion });
  if (politica) lista.push({ id: "politica_pareja", clave: "politica", etiqueta: "Política", texto: politica, acepta: (v) => v === politica });
  if (p.hijos === "No quiero tener")
    lista.push({ id: "sin_hijos", clave: "hijos", etiqueta: "Hijos", texto: aceptaQueTengaHijos(p) ? "que no quiera tener más" : "que no tenga ni quiera tener", acepta: (v) => !chocaPorHijos(p, v) });
  return lista;
}

/** Cada cosa innegociable de `quien` y si `otro` la cumple; null si no se sabe porque no ha respondido. */
export const cumpleInnegociables = (quien: PersonaInnegociable, otro: PersonaInnegociable) =>
  innegociablesDe(quien).map((i) => {
    const valor = valorDe(otro, i.clave);
    return { id: i.id, clave: i.clave, etiqueta: i.etiqueta, texto: i.texto, cumple: valor === null ? null : i.acepta(valor) };
  });

/** Lo que se respeta siempre, lo pida o no: a quién busca, la edad y la zona. */
export function filtrosBasicos(p: Pick<Perfil, "busca_genero" | "edad_min_busca" | "edad_max_busca" | "zona" | "ciudad" | "acepta_otras_zonas">): string[] {
  const genero = p.busca_genero === "Ambos" ? "hombre o mujer" : p.busca_genero?.toLowerCase();
  const edad = p.edad_min_busca && p.edad_max_busca ? `de ${p.edad_min_busca} a ${p.edad_max_busca} años` : null;
  return [genero, edad, p.acepta_otras_zonas ? "de cualquier zona" : p.zona && p.zona !== "Otra" ? `de ${p.zona}` : null].filter((x): x is string => !!x);
}
