import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { EncuestaAdmin, ResultadoEncuesta } from "@/lib/encuesta";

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

/** Crea un reto nuevo: tres preguntas, cada una con tres opciones, en un lunes libre. */
export function useGuardarReto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ semana, preguntas }: { semana: string; preguntas: { pregunta: string; opciones: string[] }[] }) => {
      const { error } = await supabase.rpc("guardar_reto", { _semana: semana, _preguntas: preguntas });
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

/** Guarda la pista del miércoles; aprobada o en borrador. Vacía, la borra. */
export function useGuardarPista() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ encuestaId, texto, aprobada }: { encuestaId: string; texto: string; aprobada: boolean }) => {
      const { error } = await supabase.rpc("guardar_pista", { _encuesta_id: encuestaId, _texto: texto, _aprobada: aprobada });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE }),
  });
}

const CLAVE_CORREOS = ["encuestas", "correos"];

/** Interruptor general de los correos y cuántas personas los recibirían (permiso aceptado y correo verificado). */
export function useCorreosEncuesta() {
  return useQuery({
    queryKey: CLAVE_CORREOS,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("encuesta_correos_resumen");
      if (error) throw error;
      return data as unknown as { activos: boolean; destinatarios: number; resultados_activos: boolean; esperando_resultado: number };
    },
  });
}

export function useActivarCorreosEncuesta() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (cambio: boolean | { resultadosJuego: boolean }) => {
      const fila = typeof cambio === "boolean" ? { clave: "correos_encuesta_activos", valor: cambio } : { clave: "correos_resultado_juego_activos", valor: cambio.resultadosJuego };
      const { error } = await supabase.from("configuracion").upsert(fila);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE_CORREOS }),
  });
}

/** Resultado general de una encuesta cerrada, para la vista previa del correo del domingo; null si sigue abierta. */
export function useResultadoEncuesta(encuestaId: string | null, cerrada: boolean) {
  return useQuery({
    queryKey: ["encuestas", "resultado", encuestaId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("resultado_encuesta", { _encuesta_id: encuestaId! });
      if (error) throw error;
      return data as unknown as ResultadoEncuesta | null;
    },
    enabled: !!encuestaId && cerrada,
  });
}
