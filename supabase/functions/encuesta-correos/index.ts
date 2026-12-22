import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/http.ts";
import { exigirAdminOCron } from "../_shared/auth.ts";
import {
  correoLunes, correoMiReto, correoPista, correoResultado, correosQueTocan, DIAS_RESULTADO_JUEGO, ENTREGA_CONFIGURADA,
  type Correo, type ResultadoEncuesta, type TipoCorreo, type VotoCorreo,
} from "../_shared/correosEncuesta.ts";

// Correos de la encuesta semanal: aviso del lunes, pista del miércoles y resultado del domingo.
// Además, al cierre, el resultado personal de «Lee la mente» a quien jugó esa pregunta (interruptor propio:
// configuracion.correos_resultado_juego_activos); quien lo recibe no recibe el resultado general, y al revés.
// DESACTIVADO por dos llaves: el interruptor del panel (configuracion.correos_encuesta_activos, apagado) y
// ENTREGA_CONFIGURADA (falso mientras el proyecto no tenga un dominio de envío). Con cualquiera de las dos cerrada
// no aparta ni envía nada. Solo la llaman el equipo o la tarea programada (que aún no existe).
// A quién se envía y que nadie reciba dos veces lo mismo lo decide la base de datos (reservar_envios_encuesta).
// No se registran correos ni nombres en los logs.

/** Entrega de un correo. Se conecta cuando haya dominio de envío; hasta entonces no se llega aquí. */
async function entregar(_para: string, _correo: Correo, _baja: string): Promise<void> {
  throw new Error("sin_dominio_de_envio");
}

async function enviarTipo(supabase: SupabaseClient, encuesta: { id: string; pregunta: string; opciones: string[] }, tipo: TipoCorreo) {
  let pista = "";
  let resultado: ResultadoEncuesta | null = null;
  if (tipo === "pista") {
    const { data } = await supabase.from("encuesta_pistas").select("texto, aprobada_at").eq("encuesta_id", encuesta.id).maybeSingle();
    if (!data?.aprobada_at) return 0;
    pista = data.texto;
  }
  if (tipo === "resultado") {
    const { data, error } = await supabase.rpc("resultado_encuesta", { _encuesta_id: encuesta.id });
    if (error) throw error;
    resultado = data as ResultadoEncuesta | null;
  }
  const { data: destinatarios, error } = await supabase.rpc("reservar_envios_encuesta", { _encuesta_id: encuesta.id, _tipo: tipo });
  if (error) throw error;

  let enviados = 0;
  for (const d of (destinatarios ?? []) as { envio_id: string; email: string; nombre: string | null; baja_token: string }[]) {
    const datos = { nombre: d.nombre, pregunta: encuesta.pregunta, opciones: encuesta.opciones, bajaToken: d.baja_token };
    const correo = tipo === "lunes" ? correoLunes(datos) : tipo === "pista" ? correoPista({ ...datos, pista }) : correoResultado({ ...datos, resultado });
    try {
      await entregar(d.email, correo, d.baja_token);
      await supabase.from("encuesta_envios").update({ enviado_at: new Date().toISOString() }).eq("id", d.envio_id);
      enviados += 1;
    } catch (e) {
      // Queda anotado sin reintento automático: reintentar podría duplicar un correo.
      await supabase.from("encuesta_envios").update({ error: e instanceof Error ? e.name : "error" }).eq("id", d.envio_id);
    }
  }
  return enviados;
}

/** Resultado personal del reto cerrado (sus tres preguntas), una vez por persona: la lista y los votos los da la base de datos. */
async function enviarMisResultados(supabase: SupabaseClient, encuesta: { id: string; semana: string }) {
  const { data: preguntas, error: errorPreguntas } = await supabase
    .from("encuestas").select("id, pregunta, opciones").eq("semana", encuesta.semana).eq("borrador", false).order("orden");
  if (errorPreguntas) throw errorPreguntas;
  const resultados = new Map<string, ResultadoEncuesta | null>();
  for (const q of preguntas ?? []) {
    const { data, error } = await supabase.rpc("resultado_encuesta", { _encuesta_id: q.id });
    if (error) throw error;
    resultados.set(q.id, data as ResultadoEncuesta | null);
  }
  const { data: destinatarios, error } = await supabase.rpc("reservar_resultados_reto", { _encuesta_id: encuesta.id });
  if (error) throw error;
  let enviados = 0;
  type Fila = { envio_id: string; email: string; nombre: string | null; baja_token: string; genero: string; votos: { encuesta_id: string; voto: Omit<VotoCorreo, "genero"> | null }[] };
  for (const d of (destinatarios ?? []) as Fila[]) {
    const correo = correoMiReto({
      nombre: d.nombre, bajaToken: d.baja_token,
      preguntas: (preguntas ?? []).map((q) => {
        const voto = d.votos?.find((v) => v.encuesta_id === q.id)?.voto ?? null;
        return { pregunta: q.pregunta, opciones: q.opciones, resultado: resultados.get(q.id) ?? null, voto: voto ? { ...voto, genero: d.genero } : null };
      }),
    });
    try {
      await entregar(d.email, correo, d.baja_token);
      await supabase.from("encuesta_envios").update({ enviado_at: new Date().toISOString() }).eq("id", d.envio_id);
      enviados += 1;
    } catch (e) {
      await supabase.from("encuesta_envios").update({ error: e instanceof Error ? e.name : "error" }).eq("id", d.envio_id);
    }
  }
  return enviados;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  try {
    const acceso = await exigirAdminOCron(req, "cron_encuesta_correos");
    if (acceso instanceof Response) return acceso;
    const { supabase } = acceso;

    const { data: interruptores, error: errorConfig } = await supabase.from("configuracion").select("clave, valor").in("clave", ["correos_encuesta_activos", "correos_resultado_juego_activos"]);
    if (errorConfig) throw errorConfig;
    const encendido = (clave: string) => (interruptores ?? []).some((i) => i.clave === clave && i.valor === true);
    const semanales = encendido("correos_encuesta_activos");
    const resultadosJuego = encendido("correos_resultado_juego_activos");
    if (!semanales && !resultadosJuego) return json({ enviados: 0, motivo: "desactivado" });
    if (!ENTREGA_CONFIGURADA) return json({ enviados: 0, motivo: "sin_dominio_de_envio" });

    // Un correo por reto, no por pregunta: se parte de la primera pregunta de cada reto en marcha o recién cerrado (el resultado se envía durante los dos días siguientes al cierre).
    const ahora = new Date();
    const { data: encuestas, error } = await supabase
      .from("encuestas").select("id, semana, pregunta, opciones, abre_at, cierra_at").eq("orden", 1).eq("borrador", false)
      .lte("abre_at", ahora.toISOString()).gte("cierra_at", new Date(ahora.getTime() - DIAS_RESULTADO_JUEGO * 24 * 3600_000).toISOString());
    if (error) throw error;

    let enviados = 0;
    for (const encuesta of encuestas ?? []) {
      // La pista se comprueba dentro (solo sale si está aprobada).
      // Primero el resultado personal: quien lo recibe ya no entra en el resultado general.
      if (resultadosJuego && new Date(encuesta.cierra_at) <= ahora) enviados += await enviarMisResultados(supabase, encuesta);
      if (semanales) for (const tipo of correosQueTocan(ahora, encuesta, true)) enviados += await enviarTipo(supabase, encuesta, tipo);
    }
    return json({ enviados });
  } catch (e) {
    console.error("encuesta-correos", e instanceof Error ? e.name : "error");
    return json({ error: "No se han podido preparar los correos." }, 500);
  }
});
