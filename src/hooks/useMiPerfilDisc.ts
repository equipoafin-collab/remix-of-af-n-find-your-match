import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { llamarFuncion } from "@/hooks/cliente/accesoCliente";
import type { MiPerfilDisc } from "@/lib/perfilDisc";

const clave = (userId: string | undefined) => ["mi-perfil-disc", userId];

/** «Mi perfil» del test DISC: solo lo de la persona que ha entrado con el enlace de su correo. */
export function useMiPerfilDisc(userId: string | undefined) {
  return useQuery({
    queryKey: clave(userId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("mi_perfil_disc");
      if (error) throw error;
      return data as unknown as MiPerfilDisc;
    },
    enabled: !!userId,
  });
}

/** Pide el enlace de entrada; la respuesta es la misma tenga o no perfil ese correo. */
export function usePedirEnlacePerfil(destino: "/mi-perfil" | "/encuesta" | "/quiz-en-directo" = "/mi-perfil") {
  return useMutation({
    mutationFn: (email: string) =>
      llamarFuncion<{ ok: true }>(
        "enlace-mi-perfil",
        { email, volver: `${window.location.origin}${destino}` },
        "No hemos podido enviar el enlace. Inténtalo de nuevo en unos minutos.",
      ),
  });
}

function useAccionPerfil(funcion: "retirar_permiso_correos" | "solicitar_borrado_datos", userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc(funcion);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: clave(userId) }),
  });
}

export const useRetirarPermisoCorreos = (userId: string | undefined) => useAccionPerfil("retirar_permiso_correos", userId);
export const useSolicitarBorrado = (userId: string | undefined) => useAccionPerfil("solicitar_borrado_datos", userId);
