import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const PAGINA = 1000; // tope de filas de PostgREST por petición

/** Todos los tests DISC, con lo justo para calcular la conversión a pago (src/lib/embudo.ts). */
export function useTestsEmbudo() {
  return useQuery({
    queryKey: ["disc_results", "embudo"],
    queryFn: async () => {
      const pagina = async (desde: number) => {
        const { data, error } = await supabase
          .from("disc_results")
          .select("email, created_at, perfiles(id)")
          .order("created_at").order("id")
          .range(desde, desde + PAGINA - 1);
        if (error) throw error;
        return data;
      };
      const tests = await pagina(0);
      while (tests.length > 0 && tests.length % PAGINA === 0) {
        const siguiente = await pagina(tests.length);
        if (!siguiente.length) break;
        tests.push(...siguiente);
      }
      return tests;
    },
  });
}
