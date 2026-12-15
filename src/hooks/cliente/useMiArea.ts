import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Cita, MiArea, MiMatch, TipoSolicitud } from "@/lib/areaCliente";
import type { MiPerfil, MisCondiciones, Preferencias } from "@/lib/cuestionario";
import type { MiRonda } from "@/lib/propuestas";
import { extensionFoto } from "../../../supabase/functions/_shared/acceso";
import { llamarFuncion } from "./accesoCliente";

/** Sesión actual; undefined mientras se lee. Se actualiza al entrar, salir o caducar. */
export function useSesion() {
  const [sesion, setSesion] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSesion(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return sesion;
}

/** T15.2 · Resumen del área del cliente (mi_area): null si la cuenta no tiene perfil. Con la cuenta en la clave. */
export function useMiArea(userId: string | undefined) {
  return useQuery({
    queryKey: ["mi-area", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("mi_area");
      if (error) throw error;
      return data as unknown as MiArea | null;
    },
    enabled: !!userId,
  });
}

/** "Quiero renovar": tarea y aviso para la psicóloga. Devuelve false si ya estaba pedido. */
export function usePedirRenovacion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("pedir_renovacion");
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["mi-area"] }),
  });
}

/** T16.3 · Pedir a la psicóloga pausar o reanudar, la baja o una copia de sus datos. Devuelve false si ya estaba pedido. */
export function usePedirAPsicologa() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (tipo: TipoSolicitud) => {
      const { data, error } = await supabase.rpc("pedir_a_psicologa", { _tipo: tipo });
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["mi-area"] }),
  });
}

/** T16.1 · Sus respuestas del cuestionario (mi_perfil): null con el área cerrada. */
export function useMiPerfil(userId: string | undefined) {
  return useQuery({
    queryKey: ["mi-perfil", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("mi_perfil");
      if (error) throw error;
      return data as unknown as MiPerfil | null;
    },
    enabled: !!userId,
  });
}

/** T16.2 · Guarda sus preferencias o sus condiciones de pareja (actualizar_mi_perfil valida todo). Devuelve lo que cambió. */
export function useActualizarMiPerfil() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (cambios: Preferencias | MisCondiciones) => {
      const { data, error } = await supabase.rpc("actualizar_mi_perfil", { _cambios: cambios });
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["mi-perfil"] }),
  });
}

/** T16.2 · Cambia su foto: URL firmada de foto-cliente, subida y confirmación (borra la anterior). */
export function useCambiarFoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (fichero: File) => {
      if (!extensionFoto(fichero.type)) throw new Error("Sube una foto en JPG, PNG o WebP.");
      if (fichero.size > 5 * 1024 * 1024) throw new Error("La foto no puede pasar de 5 MB.");
      const fallo = "No se pudo cambiar tu foto.";
      const subida = await llamarFuncion<{ ruta: string; token: string }>("foto-cliente", { accion: "subir", tipo: fichero.type }, fallo);
      const { error } = await supabase.storage.from("fotos-perfil").uploadToSignedUrl(subida.ruta, subida.token, fichero, { contentType: fichero.type });
      if (error) throw error;
      await llamarFuncion("foto-cliente", { accion: "confirmar", ruta: subida.ruta }, fallo);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["mi-perfil"] }),
  });
}

/** T17.1 · Sus citas (mis_citas): vacío con el área cerrada. */
export function useMisCitas(userId: string | undefined) {
  return useQuery({
    queryKey: ["mis-citas", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("mis_citas");
      if (error) throw error;
      return data as unknown as Cita[];
    },
    enabled: !!userId,
  });
}

/** T18.2 · Sus matches presentados (mis_matches), el más reciente primero. */
export function useMisMatches(userId: string | undefined) {
  return useQuery({
    queryKey: ["mis-matches", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("mis_matches");
      if (error) throw error;
      return data as unknown as MiMatch[];
    },
    enabled: !!userId,
  });
}

// La cita acordada sale también en su calendario.
const invalidarCitas = (queryClient: QueryClient) => Promise.all([
  queryClient.invalidateQueries({ queryKey: ["mis-matches"] }),
  queryClient.invalidateQueries({ queryKey: ["mis-citas"] }),
]);

/** F3.2 · Propone hasta 3 días y horas (ISO) y un sitio para la cita con un match; sustituye a la propuesta anterior. */
export function useProponerCita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (p: { matchId: string; franjas: string[]; lugar: string }) => {
      const { error } = await supabase.rpc("proponer_cita", { _match_id: p.matchId, _franjas: p.franjas, _lugar: p.lugar });
      if (error) throw error;
    },
    onSuccess: () => invalidarCitas(queryClient),
  });
}

/** F3.2 · Elige una de las horas que le han propuesto: la cita queda agendada. */
export function useAceptarCita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (p: { matchId: string; franja: string }) => {
      const { error } = await supabase.rpc("aceptar_cita", { _match_id: p.matchId, _franja: p.franja });
      if (error) throw error;
    },
    // También si falla: lo normal es que la propuesta haya cambiado, y así ve la última.
    onSettled: () => invalidarCitas(queryClient),
  });
}

/** T18.3 · Su feedback de la cita con un match (solo su lado). */
export function useDejarFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (f: { matchId: string; valoracion: number; quiereRepetir: boolean; comentario: string }) => {
      const { error } = await supabase.rpc("dejar_feedback", {
        _match_id: f.matchId, _valoracion: f.valoracion, _quiere_repetir: f.quiereRepetir, _comentario: f.comentario,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["mis-matches"] }),
  });
}

/** T19.3 · Su ronda de propuestas: la abierta con las personas, o a quién eligió en la última. */
export function useMiRonda(userId: string | undefined) {
  return useQuery({
    queryKey: ["mi-ronda", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("mi_ronda");
      if (error) throw error;
      return data as unknown as MiRonda | null;
    },
    enabled: !!userId,
  });
}

/** T19.3 · Responde la ronda: una persona, o ninguna (elegido null) con el motivo. */
export function useResponderRonda() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (r: { rondaId: string; elegido: string | null; motivo: string }) => {
      const { error } = await supabase.rpc("responder_ronda", { _ronda_id: r.rondaId, _elegido: r.elegido, _motivo: r.motivo });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["mi-ronda"] }),
  });
}
