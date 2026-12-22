import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { MiEncuesta, MiHistorial, Voto } from "@/lib/encuesta";

const clave = (userId: string | undefined) => ["mi-encuesta", userId ?? "sin-sesion"];

/** Encuesta semanal: la pregunta abierta, mi voto, cuándo empieza la siguiente y las cerradas con sus resultados. */
export function useMiEncuesta(userId: string | undefined, lista: boolean) {
  return useQuery({
    queryKey: clave(userId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("mi_encuesta");
      if (error) throw error;
      return data as unknown as MiEncuesta;
    },
    enabled: lista,
  });
}

/** Guarda o cambia mi voto de la semana (la base de datos comprueba quién soy y que la encuesta sigue abierta). */
export function useVotar(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ encuestaId, voto }: { encuestaId: string; voto: Pick<Voto, "respuesta" | "prediccion_chicos" | "prediccion_chicas"> }) => {
      const { error } = await supabase.rpc("votar_encuesta", {
        _encuesta_id: encuestaId,
        _respuesta: voto.respuesta,
        _prediccion_chicos: voto.prediccion_chicos ?? undefined,
        _prediccion_chicas: voto.prediccion_chicas ?? undefined,
      });
      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: clave(userId) });
      queryClient.invalidateQueries({ queryKey: ["mi-historial-encuestas", userId] });
    },
  });
}

/** Responde el reto de la semana con mi sesión: tres respuestas de una vez y un solo intento. */
export function useVotarReto(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (votos: { encuestaId: string; voto: Pick<Voto, "respuesta" | "prediccion_chicos" | "prediccion_chicas"> }[]) => {
      const { error } = await supabase.rpc("votar_reto", {
        _votos: votos.map(({ encuestaId, voto }) => ({ encuesta_id: encuestaId, respuesta: voto.respuesta, prediccion_chicos: voto.prediccion_chicos, prediccion_chicas: voto.prediccion_chicas })),
      });
      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: clave(userId) });
      queryClient.invalidateQueries({ queryKey: ["mi-historial-encuestas", userId] });
    },
  });
}

/** Completa la fecha de nacimiento o el género que falten en mi perfil; no cambia lo ya guardado. */
export function useCompletarPerfil(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (datos: { fechaNacimiento?: string; genero?: string }) => {
      const { error } = await supabase.rpc("completar_mi_perfil_disc", { _fecha_nacimiento: datos.fechaNacimiento, _genero: datos.genero });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clave(userId) });
      queryClient.invalidateQueries({ queryKey: ["mi-perfil-disc", userId] });
      queryClient.invalidateQueries({ queryKey: ["mi-quiz"] });
    },
  });
}

/** «Mi perfil»: mis encuestas con su acierto, mi racha y mi «Radar». Solo lo mío; null sin perfil verificado. */
export function useMiHistorialEncuestas(userId: string | undefined) {
  return useQuery({
    queryKey: ["mi-historial-encuestas", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("mi_historial_encuestas");
      if (error) throw error;
      return data as unknown as MiHistorial | null;
    },
    enabled: !!userId,
  });
}

/** Baja de los correos con la llave del enlace: no necesita sesión. Devuelve si la llave existe. */
export function useBajaCorreos(token: string, soloResultados = false) {
  return useQuery({
    queryKey: ["baja-correos", token, soloResultados],
    queryFn: async () => {
      const { data, error } = await supabase.rpc(soloResultados ? "baja_resultados" : "baja_correos", { _token: token });
      if (error) throw error;
      return data;
    },
    enabled: /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(token),
    retry: false,
    staleTime: Infinity,
  });
}
