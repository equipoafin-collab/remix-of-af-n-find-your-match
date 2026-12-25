import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { enElAire, movimientosDe } from "@/lib/pacientes";
import type { Perfil } from "@/types/admin";
import { useTestsDisc } from "./useHistorialDisc";
import { useMatches } from "./useMatches";
import { useSesionesTodas } from "./usePacientes";
import { usePagosPerfil } from "./usePagos";
import { useRondas } from "./usePropuestas";

const COLUMNAS = "id, match_id, perfil_id, tipo, cita, fecha_sesion, enviado_at";

/** Los informes de la cita ya mandados, de todas las parejas. */
export function useInformesCita() {
  return useQuery({
    queryKey: ["matches", "informes-cita"],
    queryFn: async () => {
      const { data, error } = await supabase.from("emails_enviados").select(COLUMNAS)
        .eq("tipo", "informe_cita").eq("estado", "enviado").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

/** La psicóloga lo mandó por su cuenta: apuntarlo, o deshacerlo. */
export function useApuntarInformeCita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ matchId, perfilId, cita }: { matchId: string; perfilId: string; cita: number }) => {
      const { error } = await supabase.from("emails_enviados")
        .insert({ match_id: matchId, perfil_id: perfilId, cita, tipo: "informe_cita", estado: "enviado", a_mano: true, enviado_at: new Date().toISOString() });
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["matches"] }),
    onError: (e) => toast({ title: "No se pudo apuntar", description: e.message, variant: "destructive" }),
  });
}

/** Todo lo que se sabe de una persona, junto y ordenado. */
export function useHistorial(perfil: Perfil) {
  const tests = useTestsDisc(perfil), pagos = usePagosPerfil(perfil.id), matches = useMatches(perfil.id), rondas = useRondas(perfil.id), todas = useSesionesTodas();
  const correos = useQuery({
    queryKey: ["matches", "correos", perfil.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("emails_enviados").select(COLUMNAS).eq("perfil_id", perfil.id).eq("estado", "enviado");
      if (error) throw error;
      return data;
    },
  });
  const consultas = [tests, pagos, matches, rondas, todas, correos];
  const datos = {
    perfil, tests: tests.data ?? [], pagos: pagos.data ?? [], matches: matches.data ?? [], rondas: rondas.data ?? [], correos: correos.data ?? [],
    sesiones: (todas.data ?? []).filter((s) => s.perfil_id === perfil.id),
  };
  return { datos, movimientos: movimientosDe(datos), avisos: enElAire(datos), cargando: consultas.some((c) => c.isPending && !c.error), error: consultas.some((c) => c.error) };
}
