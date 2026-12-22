import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { EncuestaAdmin } from "@/lib/encuesta";

const CLAVE = ["encuestas", "admin"];

/** Preguntas de la encuesta semanal con los totales de participación por grupo (nunca respuestas). */
export function useEncuestasAdmin() {
  return useQuery({
    queryKey: CLAVE,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("encuestas_admin");
      if (error) throw error;
      return data as unknown as EncuestaAdmin[];
    },
  });
}

export interface DatosEncuesta {
  /** Sin id, se crea. */
  id: string | null;
  /** Lunes de la semana, AAAA-MM-DD. */
  semana: string;
  pregunta: string;
  opciones: string[];
}

export function useGuardarEncuesta() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (datos: DatosEncuesta) => {
      const { error } = await supabase.rpc("guardar_encuesta", {
        // La función acepta nulo para crear; los tipos generados no lo reflejan.
        _id: datos.id as string,
        _semana: datos.semana,
        _pregunta: datos.pregunta,
        _opciones: datos.opciones,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE }),
  });
}

export function useBorrarEncuesta() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("borrar_encuesta", { _id: id });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE }),
  });
}
