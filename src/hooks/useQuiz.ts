import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { MiQuiz, PartidaJugada } from "@/lib/quiz";

/** Estado del quiz con el desfase entre el reloj del servidor y el de este dispositivo (ms). */
export type MiQuizConReloj = MiQuiz & { desfase: number };

const clave = (userId: string | undefined) => ["mi-quiz", userId ?? "sin-sesion"];

async function pedir(entrar: boolean): Promise<MiQuizConReloj> {
  const { data, error } = await supabase.rpc("mi_quiz", { _entrar: entrar });
  if (error) throw error;
  const quiz = data as unknown as MiQuiz;
  return { ...quiz, desfase: quiz.publicado ? new Date(quiz.ahora).getTime() - Date.now() : 0 };
}

/** Quiz en directo: mi sitio en la sala o en la partida. Mientras juego, se vuelve a pedir cada 2 segundos. */
export function useMiQuiz(userId: string | undefined, lista: boolean) {
  return useQuery({
    queryKey: clave(userId),
    queryFn: () => pedir(false),
    enabled: lista,
    refetchInterval: (consulta) => {
      const datos = consulta.state.data;
      return datos?.publicado && datos.estado === "ok" ? 2000 : false;
    },
  });
}

/** Volver a la sala después de ver el final de una partida. */
export function useEntrarQuiz(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => pedir(true),
    onSuccess: (datos) => queryClient.setQueryData(clave(userId), datos),
  });
}

/** Mi respuesta a la pregunta en curso (el servidor comprueba el tiempo). */
export function useResponderQuiz(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (respuesta: number) => {
      const { error } = await supabase.rpc("quiz_responder", { _respuesta: respuesta });
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: clave(userId) }),
  });
}

/** «Mi perfil»: si el quiz está publicado y mi puntuación en cada partida. */
export function useMisPartidasQuiz(userId: string | undefined) {
  return useQuery({
    queryKey: ["mis-partidas-quiz", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("mis_partidas_quiz");
      if (error) throw error;
      return data as unknown as { publicado: boolean; partidas: PartidaJugada[] };
    },
    enabled: !!userId,
  });
}
