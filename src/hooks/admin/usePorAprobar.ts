import { parejasPorAprobar } from "@/lib/matches";
import { useMatches } from "./useMatches";
import { useParejasRechazadas, useSugerenciasPendientes } from "./useSugerencias";

/** Las parejas que faltan por aprobar, una sola vez cada una; `data` es undefined hasta tenerlo todo. */
export function usePorAprobar() {
  const matches = useMatches();
  const pendientes = useSugerenciasPendientes();
  const rechazadas = useParejasRechazadas();
  const data = matches.data && pendientes.data && rechazadas.data
    ? parejasPorAprobar(pendientes.data.sugerencias, [...matches.data.map((m) => [m.perfil_a, m.perfil_b] as const), ...rechazadas.data])
    : undefined;
  return { data, error: matches.error ?? pendientes.error ?? rechazadas.error };
}
