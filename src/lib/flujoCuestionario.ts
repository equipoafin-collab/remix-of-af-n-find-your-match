// F2 (PLAN_FLUJO_CLIENTE) · Reglas del test DISC y del recorrido del cuestionario.
import { calculateDisc, resumenDisc, type DiscType } from "./disc";

/** Test de /quiz (fila de disc_results). */
export interface TestDisc {
  id: string;
  created_at: string;
  primary_style: string;
  secondary_style: string;
}

export interface ResultadoDisc {
  id: string;
  origen: "test" | "cuestionario";
  fecha: string;
  principal: string;
  secundario: string;
}

/**
 * F2.1 · Todos los resultados DISC de una persona, del más reciente al más antiguo: sus tests y el del cuestionario, si
 * respondió esas preguntas. `distintos` es true si no coinciden en el estilo principal.
 */
export function historialDisc(
  tests: TestDisc[],
  cuestionario: { fecha: string; respuestas: Record<number, DiscType> | null },
): { resultados: ResultadoDisc[]; distintos: boolean } {
  const resultados: ResultadoDisc[] = tests.map((t) => ({
    id: t.id, origen: "test", fecha: t.created_at, principal: t.primary_style, secundario: t.secondary_style,
  }));
  if (cuestionario.respuestas && Object.keys(cuestionario.respuestas).length) {
    const { primary, secondary } = resumenDisc(calculateDisc(cuestionario.respuestas).scores);
    resultados.push({ id: "cuestionario", origen: "cuestionario", fecha: cuestionario.fecha, principal: primary, secundario: secondary });
  }
  resultados.sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
  return { resultados, distintos: new Set(resultados.map((r) => r.principal)).size > 1 };
}

/** Pasos del cuestionario (/perfil) con las preguntas DISC. */
export const PASOS_DISC = [7, 8];

/** F2.2 · Paso al que se llega desde `paso` al avanzar (1) o retroceder (-1), sin los del DISC si ya hizo el test. */
export function pasoSiguiente(paso: number, dir: 1 | -1, saltarDisc: boolean, total: number): number {
  let destino = paso + dir;
  while (saltarDisc && PASOS_DISC.includes(destino)) destino += dir;
  return Math.min(Math.max(destino, 0), total);
}
