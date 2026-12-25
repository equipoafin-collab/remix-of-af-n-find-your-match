import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import type { EnvioMatch, TipoCorreoMatch } from "../../../supabase/functions/_shared/correosMatch";
import { mensajeDeFuncion } from "./mensajeDeFuncion";

/** ¿Están puestos el dominio y la clave de envío? Mientras no, los mensajes se mandan a mano como siempre. */
export function useCorreoActivo(abierto: boolean) {
  return useQuery({
    queryKey: ["correo-activo"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("enviar-correos-match", { body: { accion: "estado" } });
      if (error) throw error;
      return !!data?.activo;
    },
    enabled: abierto,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

/** Quién ha recibido ya el informe por el envío automático: perfil → cuándo. */
export function useInformesPorCorreo(matchId: string, abierto: boolean) {
  return useQuery({
    queryKey: ["matches", "correos-informe", matchId],
    queryFn: async () => {
      const { data, error } = await supabase.from("emails_enviados").select("perfil_id, enviado_at").eq("match_id", matchId).eq("tipo", "informe").eq("estado", "enviado");
      if (error) throw error;
      return Object.fromEntries(data.map((e) => [e.perfil_id, e.enviado_at])) as Record<string, string | null>;
    },
    enabled: abierto,
  });
}

/** Manda el aviso o el informe a los dos, cada uno en su correo, y lo deja apuntado en el match. */
export function useEnviarCorreosMatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ matchId, tipo, cita }: { matchId: string; tipo: TipoCorreoMatch; cita?: number }) => {
      const { data, error } = await supabase.functions.invoke("enviar-correos-match", { body: { accion: "enviar", match_id: matchId, tipo, cita } });
      if (error) throw new Error(await mensajeDeFuncion(error, "No se pudieron enviar"));
      return data.envios as EnvioMatch[];
    },
    onSuccess: (envios) => { if (envios.every((e) => e.ok)) toast({ title: "Enviado a los dos" }); },
    onError: (e) => toast({ title: "No se pudieron enviar", description: e.message, variant: "destructive" }),
    onSettled: () => Promise.all([["matches"], ["perfiles"], ["tareas"], ["alertas"]].map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  });
}
