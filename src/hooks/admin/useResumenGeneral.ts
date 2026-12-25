import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import type { ResumenGeneral } from "../../../supabase/functions/_shared/resumenGeneral";
import { mensajeDeFuncion } from "./mensajeDeFuncion";

// Cuelga de ["sesiones"]: también son datos de salud y se leen con una función que lo deja en auditoría.
const clave = (perfilId: string) => ["sesiones", "resumen-general", perfilId];

export function useResumenGeneral(perfilId: string) {
  return useQuery({
    queryKey: clave(perfilId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("leer_resumen_general", { _perfil_id: perfilId });
      if (error) throw error;
      return data[0] ?? null;
    },
  });
}

/** Hace (o rehace) con IA el resumen de todas las sesiones de la persona. */
export function useGenerarResumenGeneral(perfilId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<{ cortadas?: number[] }> => {
      const { data, error } = await supabase.functions.invoke("resumen-sesion", { body: { perfil_id: perfilId } });
      if (error) throw new Error(await mensajeDeFuncion(error, "No se pudo hacer el resumen"));
      return data;
    },
    onSuccess: ({ cortadas }) => {
      if (cortadas?.length) toast({ title: "Resumen hecho, pero faltan textos", description: `Las notas de la sesión ${cortadas.join(", ")} son muy largas y solo se ha leído el principio. Haz antes su resumen y vuelve a probar.` });
      return queryClient.invalidateQueries({ queryKey: clave(perfilId) });
    },
    onError: (error) => toast({ title: "No se pudo hacer el resumen", description: error.message, variant: "destructive" }),
  });
}

/** Lo que la psicóloga corrige o da por bueno. */
export function useGuardarResumenGeneral(perfilId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (resumen: ResumenGeneral) => {
      const { error } = await supabase.from("resumenes_generales").update({ resumen, revisado: true, updated_at: new Date().toISOString() }).eq("perfil_id", perfilId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Resumen guardado como revisado" });
      return queryClient.invalidateQueries({ queryKey: clave(perfilId) });
    },
    onError: (error) => toast({ title: "No se pudo guardar el resumen", description: error.message, variant: "destructive" }),
  });
}
