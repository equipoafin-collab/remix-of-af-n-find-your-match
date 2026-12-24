// Qué parejas de colores del DISC se proponen antes (criterio del equipo, 24/12/2026). Sin imports: lo usan el matching,
// la IA que reordena y el panel (src/lib/coloresDisc.ts lo reexporta).

export type Color = "D" | "I" | "S" | "C";
export const NOMBRE_COLOR: Record<Color, string> = { D: "Rojo", I: "Amarillo", S: "Verde", C: "Azul" };

export interface ParejaColores {
  /** De más a menos puntos: preferida, vecina, igual, opuesta. */
  tipo: "preferida" | "vecina" | "igual" | "opuesta";
  puntos: number;
  /** «Rojo + Amarillo». */
  nombre: string;
  aFavor: string;
  cuidar: string | null;
}

const PAREJAS: Record<string, Omit<ParejaColores, "nombre">> = {
  DI: { tipo: "preferida", puntos: 100, aFavor: "empuje y alcance", cuidar: "frenar un poco la improvisación" },
  SC: { tipo: "preferida", puntos: 100, aFavor: "continuidad y rigor", cuidar: "no atascarse en los detalles" },
  IS: { tipo: "vecina", puntos: 85, aFavor: "colores vecinos, comparten el foco en las personas", cuidar: null },
  DC: { tipo: "vecina", puntos: 85, aFavor: "colores vecinos, comparten el foco en las tareas", cuidar: null },
  DS: { tipo: "opuesta", puntos: 40, aFavor: "se complementan", cuidar: "que el rojo dé tiempo y el verde diga sus límites" },
  IC: { tipo: "opuesta", puntos: 40, aFavor: "se complementan", cuidar: "equilibrar ideas y datos, sin saturar ni revisar de más" },
};

/** Sin el DISC de los dos no se puede saber: ni suma ni resta. */
export const PUNTOS_SIN_DISC = 65;

const ORDEN = "DISC";

/** La pareja de colores de dos personas, en cualquier orden; null si falta el DISC de alguna. */
export function parejaColores(a: string | null | undefined, b: string | null | undefined): ParejaColores | null {
  if (!a || !b || !(a in NOMBRE_COLOR) || !(b in NOMBRE_COLOR)) return null;
  const [x, y] = [a, b].sort((m, n) => ORDEN.indexOf(m) - ORDEN.indexOf(n)) as [Color, Color];
  const nombre = `${NOMBRE_COLOR[x]} + ${NOMBRE_COLOR[y]}`;
  if (x === y) return { tipo: "igual", puntos: PUNTOS_SIN_DISC, nombre, aFavor: "mismo color, formas de ser parecidas", cuidar: null };
  return { ...PAREJAS[x + y], nombre };
}
