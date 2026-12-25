import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PostgrestError } from "@supabase/supabase-js";
import { toast } from "@/hooks/use-toast";
import type { TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export function useSesiones(perfilId: string) {
  return useQuery({
    queryKey: ["sesiones", perfilId],
    queryFn: async () => {
      // Notas de sesión y resúmenes son datos de salud: solo se leen con leer_sesiones, que lo deja en auditoría (T14.3).
      const { data, error } = await supabase.rpc("leer_sesiones", { _perfil_id: perfilId });
      if (error) throw error;
      return data;
    },
  });
}

// uq_sesiones_una_primera: solo una primera sesión no cancelada por cliente.
const errorSesion = (error: PostgrestError) =>
  error.code === "23505" ? new Error("Este cliente ya tiene una primera sesión. Cancélala para programar otra.") : error;

// Las sesiones mueven los contadores de v_clientes y el seguimiento del perfil, y reevalúan alertas y tareas (T7.4).
function useInvalidarSesiones() {
  const queryClient = useQueryClient();
  return () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ["sesiones"] }),
    queryClient.invalidateQueries({ queryKey: ["perfiles"] }),
    queryClient.invalidateQueries({ queryKey: ["alertas"] }),
    queryClient.invalidateQueries({ queryKey: ["tareas"] }),
  ]);
}

/**
 * Avisa a la persona por correo de que su sesión se ha programado, ha cambiado o se ha cancelado. El servidor decide si
 * toca (y no hace nada con el envío apagado). La sesión ya está guardada: si el correo falla, solo se dice.
 */
function useAvisarSesion() {
  const queryClient = useQueryClient();
  return async (id: string) => {
    const { data, error } = await supabase.functions.invoke("enviar-correo-sesion", { body: { sesion_id: id } });
    if (error || data?.motivo) toast({ title: "Sesión guardada, pero sin correo", description: data?.motivo ? `No se le ha avisado: ${data.motivo}.` : "No se le ha podido avisar por correo. Díselo tú.", variant: "destructive" });
    else if (data?.enviado) toast({ title: "Sesión guardada", description: "Se le ha avisado por correo." });
    if (data?.enviado) await queryClient.invalidateQueries({ queryKey: ["matches", "correos"] });
  };
}

export function useCrearSesion() {
  const invalidar = useInvalidarSesiones();
  const avisar = useAvisarSesion();
  return useMutation({
    mutationFn: async (sesion: TablesInsert<"sesiones">) => {
      const { data, error } = await supabase.from("sesiones").insert(sesion).select("id").single();
      if (error) throw errorSesion(error);
      return data.id;
    },
    onSuccess: (id, sesion) => {
      if (sesion.estado === "programada") void avisar(id);
      return invalidar();
    },
  });
}

export function useActualizarSesion() {
  const invalidar = useInvalidarSesiones();
  const avisar = useAvisarSesion();
  return useMutation({
    mutationFn: async ({ id, cambios }: { id: string; cambios: TablesUpdate<"sesiones"> }) => {
      const { error } = await supabase.from("sesiones").update(cambios).eq("id", id);
      if (error) throw errorSesion(error);
    },
    onSuccess: (_, { id, cambios }) => {
      if (cambios.fecha_hora || cambios.estado === "cancelada" || cambios.estado === "programada") void avisar(id);
      return invalidar();
    },
  });
}
