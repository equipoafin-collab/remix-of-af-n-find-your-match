import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://esm.sh/zod@3.23.8";
import { corsHeaders, json } from "../_shared/http.ts";

// «Crear o recuperar contraseña» de /admin/login (pública: aún no hay sesión). Envía al correo un enlace para
// elegir contraseña, solo si ese correo ya administra el panel o está en accesos_panel_pendientes. La respuesta
// es siempre la misma, para no revelar qué correos tienen acceso. Aquí no se concede ningún permiso: el rol lo
// da la base de datos cuando Auth verifica el correo (activar_acceso_panel). La cuenta nueva se crea SIN
// verificar y sin contraseña. No se registran correos en los logs.

const Entrada = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  volver: z.string().url().max(300),
});

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  try {
    const entrada = Entrada.safeParse(await req.json().catch(() => null));
    if (!entrada.success) return json({ error: "Escribe un correo válido." }, 400);
    const { email, volver } = entrada.data;
    const destino = new URL(volver);
    if (!["https:", "http:"].includes(destino.protocol) || destino.pathname !== "/admin/acceso") {
      return json({ error: "Dirección de vuelta no válida." }, 400);
    }
    const redirectTo = `${destino.origin}/admin/acceso`;

    const url = Deno.env.get("SUPABASE_URL")!;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: cuenta, error: errorCuenta } = await admin.rpc("usuario_por_email", { _email: email });
    if (errorCuenta) throw errorCuenta;
    const { data: pendiente, error: errorPendiente } = await admin
      .from("accesos_panel_pendientes").select("email").eq("email", email).maybeSingle();
    if (errorPendiente) throw errorPendiente;

    let esAdmin = false;
    if (cuenta) {
      const { data: rol, error } = await admin
        .from("user_roles").select("user_id").eq("user_id", cuenta).eq("role", "admin").maybeSingle();
      if (error) throw error;
      esAdmin = !!rol;
    }
    if (!esAdmin && !pendiente) return json({ ok: true });

    let errorEnvio: { status?: number; code?: string } | null = null;
    if (!cuenta) {
      // Invitación: cuenta sin verificar y sin contraseña; el panel se la pedirá al entrar.
      ({ error: errorEnvio } = await admin.auth.admin.inviteUserByEmail(email, {
        redirectTo,
        data: { debe_elegir_contrasena: true },
      }));
    } else {
      const anon = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
      ({ error: errorEnvio } = await anon.auth.resetPasswordForEmail(email, { redirectTo }));
    }
    if (errorEnvio) console.error("enlace-panel: no se pudo enviar", errorEnvio.status ?? "", errorEnvio.code ?? "");
    return json({ ok: true });
  } catch (e) {
    console.error("enlace-panel", e instanceof Error ? e.name : "error");
    return json({ error: "No hemos podido enviar el enlace. Inténtalo de nuevo en unos minutos." }, 500);
  }
});
