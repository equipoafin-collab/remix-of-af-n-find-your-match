import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from "https://esm.sh/zod@3.23.8";
import { exigirAdmin } from "../_shared/auth.ts";
import { corsHeaders, json } from "../_shared/http.ts";
import { htmlCorreo } from "../_shared/correosMatch.ts";
import { ASUNTOS_SESION, correoQueToca, impedimentoSesion, textoSesion } from "../_shared/correosSesion.ts";
import { ajustesCorreo, enviarCorreo } from "../_shared/email.ts";

// Avisa a la persona por correo cuando su sesión se programa, cambia de día o se cancela. La llama el panel al guardar;
// aquí se decide qué correo toca mirando la sesión y lo último que se le mandó, así que repetir la llamada no repite el correo.
const Entrada = z.object({ sesion_id: z.string().uuid() });
const ATASCADO_MS = 5 * 60 * 1000;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const admin = await exigirAdmin(req);
    if (admin instanceof Response) return admin;
    const { supabase, userId } = admin;
    const entrada = Entrada.safeParse(await req.json().catch(() => null));
    if (!entrada.success) return json({ error: "Petición no válida" }, 400);
    const ajustes = ajustesCorreo((nombre) => Deno.env.get(nombre));
    if (!ajustes) return json({ enviado: false });

    // Solo lo que va en el correo: nada de notas ni resúmenes.
    const { data: sesion, error } = await supabase.from("sesiones")
      .select("id, perfil_id, fecha_hora, duracion_min, estado, perfil:perfiles!sesiones_perfil_id_fkey(nombre_completo, email, estado_cliente)")
      .eq("id", entrada.data.sesion_id).maybeSingle();
    if (error) throw error;
    const p = sesion?.perfil as unknown as { nombre_completo: string; email: string | null; estado_cliente: string } | null;
    if (!sesion || !p) return json({ error: "No existe la sesión" }, 404);

    await supabase.from("emails_enviados").update({ estado: "error", error: "interrumpido" })
      .eq("sesion_id", sesion.id).eq("estado", "enviando").lt("created_at", new Date(Date.now() - ATASCADO_MS).toISOString());
    const { data: previos, error: errorPrevios } = await supabase.from("emails_enviados").select("tipo, fecha_sesion")
      .eq("sesion_id", sesion.id).eq("estado", "enviado").order("created_at", { ascending: false });
    if (errorPrevios) throw errorPrevios;
    const tipo = correoQueToca(sesion, previos?.[0] ?? null);
    if (!tipo) return json({ enviado: false });
    const motivo = impedimentoSesion(p);
    if (motivo) return json({ enviado: false, motivo });

    const { data: reserva, error: errorReserva } = await supabase.from("emails_enviados")
      .insert({ sesion_id: sesion.id, perfil_id: sesion.perfil_id, tipo, fecha_sesion: sesion.fecha_hora }).select("id").single();
    if (errorReserva) {
      if (errorReserva.code === "23505") return json({ enviado: false, motivo: "ya se está enviando otro correo de esta sesión" });
      throw errorReserva;
    }
    try {
      const texto = textoSesion(tipo, p.nombre_completo, sesion.fecha_hora, sesion.duracion_min);
      await enviarCorreo(ajustes, {
        para: p.email!.trim(), asunto: ASUNTOS_SESION[tipo], texto, html: htmlCorreo(ASUNTOS_SESION[tipo], texto),
        clave: `${tipo}/${sesion.id}/${previos?.length ?? 0}/${Date.parse(sesion.fecha_hora)}`,
      });
    } catch (e) {
      const porque = e instanceof Error ? e.message : "error";
      await supabase.from("emails_enviados").update({ estado: "error", error: porque }).eq("id", reserva.id);
      return json({ enviado: false, motivo: porque });
    }
    const { error: errorMarca } = await supabase.from("emails_enviados").update({ estado: "enviado", enviado_at: new Date().toISOString() }).eq("id", reserva.id);
    if (errorMarca) console.error("enviar-correo-sesion: enviado sin apuntar", reserva.id);
    await supabase.from("auditoria").insert({ user_id: userId, accion: `enviar_correo_${tipo}`, entidad: "sesiones", entidad_id: sesion.id });
    return json({ enviado: true });
  } catch (e) {
    console.error("enviar-correo-sesion error:", e instanceof Error ? e.message : (e as { code?: string })?.code ?? "error");
    return json({ error: "No se pudo enviar el correo" }, 500);
  }
});
