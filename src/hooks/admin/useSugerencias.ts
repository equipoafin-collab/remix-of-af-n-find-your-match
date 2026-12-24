import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { mensajeDeFuncion } from "./mensajeDeFuncion";
import { useActualizarAprendizaje } from "./useAprendizaje";

/** Respuesta de la Edge Function sugerencias-calcular (T4.4): contadores si recalcula, motivo si no. */
export interface ResultadoCalculo {
  recalculado: boolean;
  /** false si la IA no respondió y se guardaron solo las de reglas (T5.2). */
  ia?: boolean;
  pendientes?: number;
  nuevas?: number;
  caducadas?: number;
  motivo?: string;
}

async function calcular(perfilId: string, forzar: boolean): Promise<ResultadoCalculo> {
  const { data, error } = await supabase.functions.invoke("sugerencias-calcular", { body: { perfil_id: perfilId, forzar } });
  if (error) throw new Error(await mensajeDeFuncion(error, "No se pudieron calcular las sugerencias"));
  return data;
}

const PERSONA = "id, nombre_completo, edad, zona, ciudad, plan, foto_url, mostrar_en_propuestas, estado_cliente, disc_perfil, " +
  "condiciones, tabaco, alcohol, hijos, mascotas, religion, ideologia, importa_religion, religion_pareja, importa_politica, politica_pareja";

/**
 * Nadie de baja, en pausa o finalizado se propone. La base de datos ya caduca esas sugerencias al cambiar el estado;
 * esto evita enseñar una que se haya guardado justo a la vez. Las ya decididas se conservan como historial.
 */
const proponible = (s: { estado: string; candidato: { estado_cliente: string } | null }) =>
  s.estado !== "pendiente" || s.candidato?.estado_cliente === "activo";

// Las guardadas se leen al instante; las caducadas no se muestran.
export function useSugerencias(perfilId: string) {
  return useQuery({
    queryKey: ["sugerencias", perfilId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("match_sugerencias")
        .select(`*, candidato:perfiles!match_sugerencias_candidato_id_fkey(${PERSONA})`)
        .eq("perfil_id", perfilId)
        .neq("estado", "caducada")
        .order("score", { ascending: false });
      if (error) throw error;
      return data.filter(proponible);
    },
  });
}
export type Sugerencia = NonNullable<ReturnType<typeof useSugerencias>["data"]>[number];

const MAX_PENDIENTES = 200;

/** T9.1 · Compatibilidades: las pendientes de todos los clientes, las mejores primero (hasta 200, con el total). */
export function useSugerenciasPendientes() {
  return useQuery({
    queryKey: ["sugerencias", "pendientes"],
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from("match_sugerencias")
        .select(
          `*, candidato:perfiles!match_sugerencias_candidato_id_fkey(${PERSONA}), cliente:perfiles!match_sugerencias_perfil_id_fkey(${PERSONA})`,
          { count: "exact" },
        )
        .eq("estado", "pendiente")
        .order("score", { ascending: false })
        .limit(MAX_PENDIENTES);
      if (error) throw error;
      const sugerencias = data.filter(proponible);
      return { sugerencias, total: (count ?? data.length) - (data.length - sugerencias.length) };
    },
  });
}

export type SugerenciaConCliente = NonNullable<ReturnType<typeof useSugerenciasPendientes>["data"]>["sugerencias"][number];

/** Parejas que la psicóloga ya ha rechazado desde uno de los dos lados: no se le vuelven a preguntar desde el otro. */
export function useParejasRechazadas() {
  return useQuery({
    queryKey: ["sugerencias", "rechazadas"],
    queryFn: async () => {
      // ponytail: tope de 1.000 filas de PostgREST; las más recientes primero.
      const { data, error } = await supabase
        .from("match_sugerencias").select("perfil_id, candidato_id").eq("estado", "rechazada").order("decidido_at", { ascending: false });
      if (error) throw error;
      return data.map((s) => [s.perfil_id, s.candidato_id] as const);
    },
  });
}

// Las sugerencias cambian el contador de v_clientes (cuelga de ["perfiles"]); aceptar crea un match (T6.1)
// y, con un cliente Premium, su tarea de informe (T6.4). Todas las de ["sugerencias"]: también la vista global (T9.1).
function useInvalidarSugerencias() {
  const queryClient = useQueryClient();
  return () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ["sugerencias"] }),
    queryClient.invalidateQueries({ queryKey: ["perfiles"] }),
    queryClient.invalidateQueries({ queryKey: ["matches"] }),
    queryClient.invalidateQueries({ queryKey: ["tareas"] }),
  ]);
}

/**
 * Recalcula en segundo plano al abrir la ficha, una vez por visita. La función no hace nada si hay
 * sugerencias de menos de 24 h o el cliente no está activo, así que llamarla siempre es barato.
 */
export function useCalculoAutomatico(perfilId: string | undefined) {
  const invalidar = useInvalidarSugerencias();
  return useQuery({
    queryKey: ["sugerencias-calculo", perfilId],
    queryFn: async () => {
      const resultado = await calcular(perfilId as string, false);
      if (resultado.recalculado) await invalidar();
      return resultado;
    },
    enabled: !!perfilId,
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Botón "Recalcular": ignora la vigencia de 24 h. */
export function useRecalcularSugerencias() {
  const invalidar = useInvalidarSugerencias();
  return useMutation({
    mutationFn: (perfilId: string) => calcular(perfilId, true),
    onSuccess: (resultado) => {
      toast(resultado.recalculado
        ? {
          title: resultado.ia ? "Sugerencias recalculadas con IA" : "Sugerencias recalculadas solo por reglas",
          description: `${resultado.pendientes} pendientes · ${resultado.nuevas} nuevas · ${resultado.caducadas} caducadas${resultado.pendientes && !resultado.ia ? " · la IA no respondió" : ""}`,
        }
        : { title: "No se han recalculado", description: resultado.motivo });
      return invalidar();
    },
    onError: (error) => toast({ title: "No se pudieron recalcular", description: error.message, variant: "destructive" }),
  });
}

/** Aceptar o rechazar. Solo una pendiente: si caducó mientras tanto, avisa en vez de decidir. Después, aprende (T5.3). */
export function useDecidirSugerencia() {
  const invalidar = useInvalidarSugerencias();
  const aprender = useActualizarAprendizaje();
  return useMutation({
    mutationFn: async ({ id, estado, motivo }: { id: string; perfilId: string; estado: "aceptada" | "rechazada"; motivo: string | null }) => {
      const { data, error } = await supabase
        .from("match_sugerencias")
        .update({ estado, motivo_decision: motivo, decidido_at: new Date().toISOString() })
        .eq("id", id).eq("estado", "pendiente")
        .select("id");
      if (error) throw error;
      if (!data.length) throw new Error("Esta sugerencia ya no está pendiente. Recarga la lista.");
    },
    onSuccess: (_, { perfilId }) => {
      aprender.mutate(perfilId);
      return invalidar();
    },
    onError: (error) => toast({ title: "No se pudo guardar la decisión", description: error.message, variant: "destructive" }),
  });
}
