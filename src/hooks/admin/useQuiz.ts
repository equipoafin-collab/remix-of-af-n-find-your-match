import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PreguntaQuiz, QuizAdmin } from "@/lib/quiz";

const CLAVE = ["quiz", "admin"];
const CLAVE_PREGUNTAS = ["quiz", "preguntas"];

/** Panel del quiz: interruptor, fase y personas conectadas por equipo. Se actualiza solo cada 2 segundos. */
export function useQuizAdmin() {
  return useQuery({
    queryKey: CLAVE,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("quiz_admin");
      if (error) throw error;
      const quiz = data as unknown as QuizAdmin;
      return { ...quiz, desfase: new Date(quiz.ahora).getTime() - Date.now() };
    },
    refetchInterval: 2000,
  });
}

export type AccionQuiz = "publicar" | "ocultar" | "empezar" | "siguiente" | "terminar";

/** Los botones del panel: publicar u ocultar, empezar, siguiente pregunta y terminar. */
export function useAccionQuiz() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (accion: AccionQuiz) => {
      const { error } =
        accion === "publicar" ? await supabase.rpc("quiz_publicar", { _publicado: true })
        : accion === "ocultar" ? await supabase.rpc("quiz_publicar", { _publicado: false })
        : accion === "empezar" ? await supabase.rpc("quiz_empezar")
        : accion === "siguiente" ? await supabase.rpc("quiz_siguiente")
        : await supabase.rpc("quiz_terminar");
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: CLAVE }),
  });
}

export type PreguntaQuizAdmin = PreguntaQuiz & { orden: number };

export function usePreguntasQuiz() {
  return useQuery({
    queryKey: CLAVE_PREGUNTAS,
    queryFn: async () => {
      const { data, error } = await supabase.from("quiz_preguntas").select("orden, pregunta, opciones").order("orden");
      if (error) throw error;
      return data as PreguntaQuizAdmin[];
    },
  });
}

export function useGuardarPreguntaQuiz() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (p: PreguntaQuizAdmin) => {
      const { error } = await supabase
        .from("quiz_preguntas")
        .update({ pregunta: p.pregunta.trim(), opciones: p.opciones.map((o) => o.trim()), updated_at: new Date().toISOString() })
        .eq("orden", p.orden);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE_PREGUNTAS }),
  });
}
