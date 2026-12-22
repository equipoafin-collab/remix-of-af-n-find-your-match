import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Jugador } from "@/lib/juego";

const PAGINA = 1000;

/** Quien ha jugado a «Lee la mente», del más reciente al más antiguo. Solo lo lee el equipo administrador. */
export function useJugadores() {
  return useQuery({
    queryKey: ["juego_jugadores"],
    queryFn: async () => {
      const todos: Jugador[] = [];
      for (;;) {
        const { data, error } = await supabase
          .from("juego_jugadores")
          .select("id, created_at, genero, email, telefono, mayor_edad_at, privacidad_version, privacidad_at, novedades, novedades_at")
          .order("created_at", { ascending: false })
          .order("id")
          .range(todos.length, todos.length + PAGINA - 1);
        if (error) throw error;
        todos.push(...data);
        if (data.length < PAGINA) return todos;
      }
    },
  });
}
