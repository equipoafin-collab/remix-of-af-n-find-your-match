import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";
import { z } from "https://esm.sh/zod@3.23.8";
import { jsPDF } from "npm:jspdf@4.2.0";
import { exigirAdmin } from "../_shared/auth.ts";
import { corsHeaders, json } from "../_shared/http.ts";
import { AREA_MATCHES, ASUNTOS, avisoCita, avisoInforme, avisoNuevoMatch, dibujoAfinidad, htmlCorreo, impedimento, veInformeEnArea, type CitaInforme, type EnvioMatch } from "../_shared/correosMatch.ts";
import { ajustesCorreo, enviarCorreo } from "../_shared/email.ts";
import { validarInforme } from "../_shared/informe.ts";
import { construirInformePdf, nombreInformePdf, type ConstructorInforme } from "../_shared/informePdf.ts";

// T12.1/T12.3 · Manda a las dos personas de un match el aviso o el informe de afinidad, cada una en su correo.
// Solo el equipo, y solo al pulsar el botón: nada sale sin que la psicóloga lo decida. Los textos y el PDF salen
// de lo guardado; quien llama solo dice qué match y qué correo. Si uno falla, el otro sale igual y se puede reintentar.

const Entrada = z.union([
  z.object({ accion: z.literal("estado") }),
  z.object({ accion: z.literal("enviar"), match_id: z.string().uuid(), tipo: z.enum(["aviso", "informe"]) }),
  z.object({ accion: z.literal("enviar"), match_id: z.string().uuid(), tipo: z.literal("informe_cita"), cita: z.number().int().positive() }),
]);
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
    if (entrada.data.accion === "estado") return json({ activo: !!ajustes });
    if (!ajustes) return json({ error: "El envío automático aún no está activado" }, 409);
    const { match_id, tipo } = entrada.data;
    const cita = entrada.data.tipo === "informe_cita" ? entrada.data.cita : 0;

    const { data: match, error } = await supabase.from("matches")
      .select("id, estado, perfil_a, perfil_b, presentado_at, fecha_cita, informe, informe_enviado_at, avisado_a_at, avisado_b_at, lugar, valoracion_a, valoracion_b, quiere_repetir_a, quiere_repetir_b, citas_anteriores")
      .eq("id", match_id).maybeSingle();
    if (error) throw error;
    if (!match) return json({ error: "No existe el match" }, 404);
    // El informe de la cita sale también con el match cerrado: es justo lo que pasa cuando no repiten.
    const anteriores = (match.citas_anteriores ?? []) as Omit<CitaInforme, "cita">[];
    const suCita = !cita ? null : cita <= anteriores.length ? anteriores[cita - 1] : cita === anteriores.length + 1 ? match as Omit<CitaInforme, "cita"> : null;
    if (cita) {
      if (!suCita || typeof suCita.quiere_repetir_a !== "boolean" || typeof suCita.quiere_repetir_b !== "boolean")
        return json({ error: "Falta saber si los dos repiten" }, 409);
      if (match.estado === "cerrado" && suCita.quiere_repetir_a && suCita.quiere_repetir_b) return json({ error: "Este match está cerrado: escríbeles tú" }, 409);
    } else if (match.estado === "cerrado") return json({ error: "Este match está cerrado" }, 409);
    if (!cita && !match.presentado_at) return json({ error: "Primero escribe por qué encajan y preséntalos" }, 409);
    const informe = tipo === "informe" ? validarInforme(match.informe) : null;
    if (tipo === "informe" && !informe) return json({ error: "Primero prepara el informe" }, 409);

    const { data: personas, error: errorPersonas } = await supabase.from("v_clientes")
      .select("id, nombre_completo, email, estado_cliente, plan, con_area").in("id", [match.perfil_a, match.perfil_b]);
    if (errorPersonas) throw errorPersonas;
    const a = personas?.find((p) => p.id === match.perfil_a), b = personas?.find((p) => p.id === match.perfil_b);
    if (!a || !b) return json({ error: "Falta la ficha de una de las dos personas" }, 404);
    // De baja no se le presenta a nadie: tampoco se escribe al otro.
    if (!cita && [a, b].some((p) => p.estado_cliente === "baja")) return json({ error: "Una de las dos personas está de baja" }, 409);

    const enviarA = async (lado: "a" | "b"): Promise<EnvioMatch> => {
      const p = lado === "a" ? a : b;
      if (tipo === "aviso" && match[`avisado_${lado}_at`]) return { lado, ok: true };
      const motivo = impedimento(tipo, p);
      if (motivo) return { lado, ok: false, motivo };

      // Un envío que se quedó a medias (la función se cortó) deja de bloquear pasados unos minutos.
      await supabase.from("emails_enviados").update({ estado: "error", error: "interrumpido" })
        .eq("match_id", match.id).eq("perfil_id", p.id).eq("tipo", tipo).eq("cita", cita).eq("estado", "enviando")
        .lt("created_at", new Date(Date.now() - ATASCADO_MS).toISOString());
      const { data: reserva, error: errorReserva } = await supabase.from("emails_enviados")
        .insert({ match_id: match.id, perfil_id: p.id, tipo, cita }).select("id").single();
      if (errorReserva) {
        if (errorReserva.code !== "23505") throw errorReserva;
        const { data: previo } = await supabase.from("emails_enviados").select("estado")
          .eq("match_id", match.id).eq("perfil_id", p.id).eq("tipo", tipo).eq("cita", cita).neq("estado", "error").maybeSingle();
        return previo?.estado === "enviado" ? { lado, ok: true } : { lado, ok: false, motivo: "ya se está enviando; espera un momento" };
      }

      try {
        const enArea = veInformeEnArea(p);
        const texto = tipo === "aviso" ? avisoNuevoMatch(p.nombre_completo, AREA_MATCHES, !!match.fecha_cita)
          : suCita ? avisoCita(p.nombre_completo, (lado === "a" ? b : a).nombre_completo, { ...suCita, cita }, lado)
          : avisoInforme(p.nombre_completo, enArea ? AREA_MATCHES : undefined);
        const adjunto = informe && !enArea ? {
          nombre: nombreInformePdf(a.nombre_completo, b.nombre_completo),
          base64: encode(construirInformePdf(jsPDF as unknown as ConstructorInforme, informe, a.nombre_completo, b.nombre_completo).output("arraybuffer")),
        } : undefined;
        await enviarCorreo(ajustes, { para: p.email.trim(), asunto: ASUNTOS[tipo], texto, html: htmlCorreo(ASUNTOS[tipo], texto, informe ? dibujoAfinidad(informe, a.nombre_completo, b.nombre_completo) : ""), clave: `match-${tipo}${cita || ""}/${match.id}/${p.id}`, adjunto });
      } catch (e) {
        const porque = e instanceof Error ? e.message : "error";
        await supabase.from("emails_enviados").update({ estado: "error", error: porque }).eq("id", reserva.id);
        return { lado, ok: false, motivo: porque };
      }
      const { error: errorMarca } = await supabase.from("emails_enviados").update({ estado: "enviado", enviado_at: new Date().toISOString() }).eq("id", reserva.id);
      if (errorMarca) console.error("enviar-correos-match: enviado sin apuntar", reserva.id);
      return { lado, ok: true };
    };

    const envios = await Promise.all([enviarA("a"), enviarA("b")]);
    const ahora = new Date().toISOString();
    const cambios: Record<string, string> = {};
    if (tipo === "aviso") {
      for (const e of envios) if (e.ok && !match[`avisado_${e.lado}_at`]) cambios[`avisado_${e.lado}_at`] = ahora;
    } else if (tipo === "informe" && envios.some((e) => e.ok)) {
      // Con uno basta: hasta que el match no consta como enviado, su área no le enseña el informe. Quién falta, en emails_enviados.
      if (!match.informe_enviado_at) cambios.informe_enviado_at = ahora;
      if (match.estado === "propuesto") cambios.estado = "informe_enviado";
    }
    if (Object.keys(cambios).length) {
      const { error: errorMatch } = await supabase.from("matches").update(cambios).eq("id", match.id);
      if (errorMatch) throw errorMatch;
    }
    await supabase.from("auditoria").insert({ user_id: userId, accion: `enviar_correo_${tipo}`, entidad: "matches", entidad_id: match.id });
    return json({ envios });
  } catch (e) {
    console.error("enviar-correos-match error:", e instanceof Error ? e.message : (e as { code?: string })?.code ?? "error");
    return json({ error: "No se pudieron enviar los correos" }, 500);
  }
});
