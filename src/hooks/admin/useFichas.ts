import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert } from "@/integrations/supabase/types";
import type { Cliente } from "@/types/admin";

const ULTIMAS = 8;

/** Las últimas personas con ficha, para el Dashboard: las que han pagado y las que no, por separado. Cuelga de ["perfiles"]. */
export function useUltimasFichas() {
  return useQuery({
    queryKey: ["perfiles", "ultimas"],
    queryFn: async () => {
      // El filtro de pagos es sobre la tabla enlazada: !inner deja a quien tiene alguno cobrado; is null, a quien no tiene ninguno.
      const [si, no] = await Promise.all([
        supabase.from("v_clientes").select("*, pagos!inner(estado)").eq("pagos.estado", "pagado").order("created_at", { ascending: false }).limit(ULTIMAS),
        supabase.from("v_clientes").select("*, pagos(estado)").eq("pagos.estado", "pagado").is("pagos", null).order("created_at", { ascending: false }).limit(ULTIMAS),
      ]);
      if (si.error) throw si.error;
      if (no.error) throw no.error;
      return { pagados: si.data as unknown as Cliente[], sinPagar: no.data as unknown as Cliente[] };
    },
  });
}

/** Crea la ficha de quien hizo el test DISC; la base de datos la enlaza con su test. Devuelve su id. */
export function useCrearFicha() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ficha: TablesInsert<"perfiles">) => {
      const { data, error } = await supabase.from("perfiles").insert(ficha).select("id").single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ["perfiles"] }),
      queryClient.invalidateQueries({ queryKey: ["disc_results"] }),
    ]),
  });
}
