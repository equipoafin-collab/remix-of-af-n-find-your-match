import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { conFicha } from "@/lib/disc";

/** T10.5 · Quien ha hecho el test DISC, del más reciente al más antiguo, con su ficha si la tiene. */
export function useLeadsDisc() {
  return useQuery({
    queryKey: ["disc_results", "leads"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("disc_results")
        .select("id, created_at, name, email, telefono, genero, fecha_nacimiento, primary_style, secondary_style, score_d, score_i, score_s, score_c, percent_d, percent_i, percent_s, percent_c, pdf_path, perfiles(id)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return conFicha(data);
    },
  });
}
export type LeadDisc = NonNullable<ReturnType<typeof useLeadsDisc>["data"]>[number];
