import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Cliente } from "@/types/admin";

/** Las sesiones de todas las personas, sin notas ni resúmenes: esos solo se leen dentro de su guía y quedan en auditoría. */
export function useSesionesTodas() {
  return useQuery({
    queryKey: ["sesiones", "todas"],
    queryFn: async () => {
      // Las más recientes primero, para que el tope de 1.000 filas nunca deje fuera las pendientes.
      const { data, error } = await supabase.from("sesiones").select("id, perfil_id, fecha_hora, tipo, estado, duracion_min").order("fecha_hora", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

/** Personas que trata la psicóloga: con plan, con alguna sesión hecha o con algo próximo en la agenda. */
export function usePacientes() {
  return useQuery({
    queryKey: ["perfiles", "pacientes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("v_clientes")
        .select("id, nombre_completo, foto_url, disc_perfil, estado_cliente, plan, sesiones_contratadas, sesiones_realizadas, proxima_cita")
        .or("plan.not.is.null,sesiones_realizadas.gt.0,proxima_cita.not.is.null").order("nombre_completo");
      if (error) throw error;
      return data as Pick<Cliente, "id" | "nombre_completo" | "foto_url" | "disc_perfil" | "estado_cliente" | "plan" | "sesiones_contratadas" | "sesiones_realizadas" | "proxima_cita">[];
    },
  });
}
export type Paciente = NonNullable<ReturnType<typeof usePacientes>["data"]>[number];
