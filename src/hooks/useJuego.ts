import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { VERSION_CONSENTIMIENTO } from "@/lib/rgpd";
import type { DatosJugador, Sexo, VotoLocal } from "@/lib/juego";
import { prediccionDe } from "@/lib/juego";
import { ENTREGA_CONFIGURADA } from "@/lib/correosEncuesta";

/** ¿Se envía el resultado por correo al cierre? Solo se pregunta cuando el proyecto ya puede entregar correos. */
export function useResultadoPorCorreo() {
  const { data } = useQuery({
    queryKey: ["juego-resultado-por-correo"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("juego_resultado_por_correo");
      if (error) throw error;
      return data === true;
    },
    enabled: ENTREGA_CONFIGURADA,
    staleTime: 5 * 60_000,
  });
  return ENTREGA_CONFIGURADA && data === true;
}

/** ¿Sigue valiendo la llave de este dispositivo? Devuelve el sexo con el que juega, o null si ya no vale. */
export function useDispositivoJuego(llave: string | null) {
  return useQuery({
    queryKey: ["juego-dispositivo", llave],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("juego_dispositivo", { _llave: llave! });
      if (error) throw error;
      return (data as Sexo | null) ?? null;
    },
    enabled: !!llave,
    staleTime: Infinity,
    retry: 1,
  });
}

export type VotoPregunta = { encuestaId: string; voto: VotoLocal };
const votosRpc = (votos: VotoPregunta[]) => votos.map(({ encuestaId, voto }) => ({ encuesta_id: encuestaId, respuesta: voto.respuesta, prediccion: prediccionDe(voto) ?? 0 }));

/** Formulario del juego: guarda los datos y las tres respuestas del reto a la vez y devuelve la llave de este dispositivo. */
export function useGuardarJuego() {
  return useMutation({
    mutationFn: async ({ votos, datos }: { votos: VotoPregunta[]; datos: DatosJugador }) => {
      const { data, error } = await supabase.rpc("juego_guardar_reto", {
        _email: datos.email, _telefono: datos.telefono, _genero: votos[0].voto.genero, _mayor_edad: true, _privacidad: true,
        _privacidad_version: VERSION_CONSENTIMIENTO, _novedades: datos.novedades, _votos: votosRpc(votos),
      });
      if (error) throw error;
      return data as string;
    },
  });
}

/** Quien ya dejó sus datos en este dispositivo responde el reto solo con su llave. */
export function useVotarJuego() {
  return useMutation({
    mutationFn: async ({ llave, votos }: { llave: string; votos: VotoPregunta[] }) => {
      const { error } = await supabase.rpc("juego_votar_reto", { _llave: llave, _votos: votosRpc(votos) });
      if (error) throw error;
    },
  });
}
