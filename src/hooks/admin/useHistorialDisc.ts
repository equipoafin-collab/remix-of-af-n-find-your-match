import { useQuery } from "@tanstack/react-query";
import type { DiscType } from "@/lib/disc";
import { historialDisc } from "@/lib/flujoCuestionario";
import type { Perfil } from "@/types/admin";
import { testsDisc } from "./useRgpd";

const consulta = (perfil: Perfil) => ({
  queryKey: ["disc_results", "historial", perfil.id, perfil.email, perfil.disc_result_id],
  queryFn: () => testsDisc(perfil),
});

/** Sus tests DISC tal cual, con los porcentajes de cada color. */
export const useTestsDisc = (perfil: Perfil) => useQuery(consulta(perfil));

/** F2.1 · Todos los resultados DISC de la persona: los tests de su email y el de su cuestionario. */
export function useHistorialDisc(perfil: Perfil) {
  return useQuery({
    ...consulta(perfil),
    select: (tests) =>
      historialDisc(tests, { fecha: perfil.created_at, respuestas: perfil.disc_respuestas as Record<number, DiscType> | null }),
  });
}
