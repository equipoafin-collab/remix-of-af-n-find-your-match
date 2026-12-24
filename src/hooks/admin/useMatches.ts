import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { toast } from "@/hooks/use-toast";
import { mensajeDeFuncion } from "./mensajeDeFuncion";
import { useActualizarAprendizaje } from "./useAprendizaje";

const PERSONA = "id, nombre_completo, edad, zona, ciudad, plan, foto_url, telefono";

// Los del cliente en cualquier lado de la pareja (A aceptó la sugerencia, B era el candidato); sin cliente, todos (T9.1).
export function useMatches(perfilId?: string) {
  return useQuery({
    queryKey: ["matches", perfilId ?? "todos"],
    queryFn: async () => {
      let q = supabase
        .from("matches")
        .select(`*, a:perfiles!matches_perfil_a_fkey(${PERSONA}), b:perfiles!matches_perfil_b_fkey(${PERSONA})`);
      if (perfilId) q = q.or(`perfil_a.eq.${perfilId},perfil_b.eq.${perfilId}`);
      // ponytail: tope de 1.000 filas de PostgREST en la vista global; paginar cuando haya tantos matches.
      const { data, error } = await q.order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}
export type MatchConPersonas = NonNullable<ReturnType<typeof useMatches>["data"]>[number];

// La cita de un match cuenta como próxima cita de los dos en v_clientes (cuelga de ["perfiles"]) y los cambios
// de estado crean o completan tareas automáticas (T6.4).
const invalidarMatches = (queryClient: QueryClient) => Promise.all([
  queryClient.invalidateQueries({ queryKey: ["matches"] }),
  queryClient.invalidateQueries({ queryKey: ["perfiles"] }),
  queryClient.invalidateQueries({ queryKey: ["tareas"] }),
  queryClient.invalidateQueries({ queryKey: ["alertas"] }),
]);

export function useActualizarMatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, cambios }: { id: string; cambios: TablesUpdate<"matches"> }) => {
      const { error } = await supabase.from("matches").update(cambios).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => invalidarMatches(queryClient),
  });
}

/** Los dos quieren repetir y la psicóloga lo acepta: archiva la cita y el match vuelve a estar pendiente de cita para los dos. */
export function useAceptarRepetir() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (matchId: string) => {
      const { error } = await supabase.rpc("aceptar_repetir_cita", { _match_id: matchId });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Aceptado", description: "Los dos están pendientes de su próxima cita." });
      return invalidarMatches(queryClient);
    },
    onError: (error) => toast({ title: "No se pudo aceptar", description: error.message, variant: "destructive" }),
  });
}

/** T6.6 · Match creado a mano desde la ficha. Uno por pareja, como los de las sugerencias (índice único). */
export function useCrearMatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (match: TablesInsert<"matches">) => {
      const { error } = await supabase.from("matches").insert(match);
      if (error?.code === "23505") throw new Error("Ya tienen un match: está en su lista de matches.");
      if (error) throw error;
    },
    onSuccess: () => invalidarMatches(queryClient),
  });
}

/** compatibility-report (T6.3): genera el informe del match con IA y lo guarda en matches.informe. */
export function useGenerarInforme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (matchId: string) => {
      const { error } = await supabase.functions.invoke("compatibility-report", { body: { match_id: matchId } });
      if (error) throw new Error(await mensajeDeFuncion(error, "No se pudo generar el informe"));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["matches"] }),
    onError: (error) => toast({ title: "No se pudo generar el informe", description: error.message, variant: "destructive" }),
  });
}

export interface Feedback {
  feedback_a: string | null;
  feedback_b: string | null;
  valoracion_a: number | null;
  valoracion_b: number | null;
  quiere_repetir_a: boolean | null;
  quiere_repetir_b: boolean | null;
}

/**
 * T6.5 · Feedback de los dos tras la cita. Con el de ambos, el match pasa a "feedback registrado"; cada texto
 * completa la tarea de su lado y cuenta como seguimiento (triggers). Después aprende de los dos (T5.3).
 * El lado que cambia pasa a ser de la psicóloga (T19.7): el cliente ya no lo ve en su área como suyo.
 */
export function useGuardarFeedback() {
  const queryClient = useQueryClient();
  const aprender = useActualizarAprendizaje();
  return useMutation({
    mutationFn: async ({ match, feedback }: { match: MatchConPersonas; feedback: Feedback }) => {
      const ambos = !!feedback.feedback_a?.trim() && !!feedback.feedback_b?.trim();
      const cambia = (lado: "a" | "b") =>
        (["feedback", "valoracion", "quiere_repetir"] as const).some((c) => feedback[`${c}_${lado}`] !== match[`${c}_${lado}`]);
      const { error } = await supabase.from("matches").update({
        ...feedback,
        ...(cambia("a") && { feedback_a_cliente: false }),
        ...(cambia("b") && { feedback_b_cliente: false }),
        feedback_at: new Date().toISOString(),
        ...(ambos && match.estado === "cita_realizada" && { estado: "feedback_registrado" as const }),
      }).eq("id", match.id);
      if (error) throw error;
    },
    onSuccess: (_, { match }) => {
      aprender.mutate(match.perfil_a);
      aprender.mutate(match.perfil_b);
      return invalidarMatches(queryClient);
    },
    onError: (error) => toast({ title: "No se pudo guardar el feedback", description: error.message, variant: "destructive" }),
  });
}

/** T18.1 · Motivos de la sugerencia que originó el match. Desde T19.7 solo se enseñan a la psicóloga como referencia. */
export function useMotivosSugerencia(sugerenciaId: string | null, activo: boolean) {
  return useQuery({
    queryKey: ["motivos-sugerencia", sugerenciaId],
    queryFn: async () => {
      const { data, error } = await supabase.from("match_sugerencias").select("motivos").eq("id", sugerenciaId as string).maybeSingle();
      if (error) throw error;
      return data?.motivos ?? [];
    },
    enabled: activo && !!sugerenciaId,
  });
}
