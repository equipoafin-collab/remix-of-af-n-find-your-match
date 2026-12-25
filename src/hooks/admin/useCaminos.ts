import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { caminosDe, type ClienteCamino } from "@/lib/caminoCliente";
import { useMatches } from "./useMatches";
import { useSesionesTodas } from "./usePacientes";

/** Todas las personas con los pasos que han dado. Sin textos de sesiones: el resumen de cada una se lee aparte y queda en auditoría. */
export function useCaminos() {
  const clientes = useQuery({
    queryKey: ["perfiles", "camino"],
    queryFn: async () => {
      // ponytail: tope de 1.000 filas de PostgREST; paginar en el servidor si algún día hay más personas.
      const { data, error } = await supabase.from("v_clientes")
        .select("id, nombre_completo, foto_url, disc_perfil, estado_cliente, plan, sesiones_contratadas, created_at, pagos(estado, pagado_at, fecha)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as ClienteCamino[];
    },
  });
  const sesiones = useSesionesTodas(), matches = useMatches();
  return {
    data: clientes.data && sesiones.data && matches.data ? caminosDe(clientes.data, sesiones.data, matches.data) : undefined,
    error: clientes.error ?? sesiones.error ?? matches.error,
  };
}
