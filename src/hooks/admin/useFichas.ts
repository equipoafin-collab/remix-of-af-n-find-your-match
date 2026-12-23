import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert } from "@/integrations/supabase/types";
import type { Cliente } from "@/types/admin";

const ULTIMAS = 8;

/** Las últimas personas con ficha, para el Dashboard. Cuelga de ["perfiles"]: se refresca con cualquier cambio de la ficha. */
export function useUltimasFichas() {
  return useQuery({
    queryKey: ["perfiles", "ultimas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("v_clientes").select("*").order("created_at", { ascending: false }).limit(ULTIMAS);
      if (error) throw error;
      return data as Cliente[];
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
