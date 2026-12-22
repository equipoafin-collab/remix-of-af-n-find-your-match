import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Personas que han pedido desde «Mi perfil» que se borren sus datos del test DISC, de la más antigua a la más reciente. */
export function useSolicitudesBorradoDisc() {
  return useQuery({
    queryKey: ["perfiles_disc", "borrado"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("perfiles_disc")
        .select("id, nombre, email, borrado_solicitado_at")
        .not("borrado_solicitado_at", "is", null)
        .order("borrado_solicitado_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}
